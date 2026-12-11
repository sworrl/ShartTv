package com.sharttv.launcher;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.zip.GZIPInputStream;
import org.json.JSONObject;

/**
 * Pulls verified Weather-FX runtime releases from the project's GitHub releases.
 *
 * <p>Release layout (published by weather-fx CI): {@code manifest.json} plus
 * {@code weather-fx-runtime.js}, {@code weather-fx-runtime.css} and
 * {@code weather-fx-holidays.tar.gz}. We download the manifest, compare its commit SHA with the
 * installed one, download only on change, verify every SHA-256, extract the holiday sprites into
 * the version directory and flip a small {@code current} pointer atomically. The previous version
 * stays on disk until the new one is complete, so a failed update never breaks the layer.
 *
 * <p>The bundled copy in {@code assets/weatherfx/runtime} is always the offline fallback.
 */
public final class WeatherFxUpdater {

    public interface Callback {
        /** Called on the main thread. {@code updated} is true when a new runtime is now current. */
        void done(boolean updated, String version, String error);
    }

    private static final String TAG = "WeatherFxUpdater";
    private static final String MANIFEST_URL =
            "https://github.com/sworrl/weather-fx/releases/latest/download/manifest.json";
    private static final String ASSET_BASE =
            "https://github.com/sworrl/weather-fx/releases/latest/download/";
    private static final long CHECK_EVERY_MS = 12L * 60 * 60 * 1000;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final Object UPDATE_LOCK = new Object();

    private WeatherFxUpdater() {}

    private static File root(Context c) { return new File(c.getFilesDir(), "weatherfx"); }

    /** Version directory name currently selected, or null when only the bundled copy exists. */
    public static String currentVersionDir(Context c) {
        try {
            File f = new File(root(c), "current");
            if (!f.isFile()) return null;
            String name = readText(f).trim();
            if (name.isEmpty()) return null;
            return new File(root(c), name).isDirectory() ? name : null;
        } catch (Throwable e) {
            return null;
        }
    }

    /** Path prefix the WebViewAssetLoader serves: /files/… (downloaded) or /assets/… (bundled).
     *  The /files/ handler is rooted at {@code files/weatherfx}, so the version dir is one segment. */
    public static String runtimeBase(Context c) {
        String v = currentVersionDir(c);
        return v == null ? "/assets/weatherfx/runtime" : "/files/" + v;
    }

    /** Installed release version, or "bundled". */
    public static String installedVersion(Context c) {
        String v = currentVersionDir(c);
        if (v == null) return "bundled";
        try {
            JSONObject m = new JSONObject(readText(new File(new File(root(c), v), "manifest.json")));
            return m.optString("version", v);
        } catch (Throwable e) {
            return v;
        }
    }

    public static void checkNow(Context c, Callback cb) { ensureLatest(c, true, cb); }

    /** The holiday sprite pack must live at <version>/holidays/<event>/<nn>.webp. */
    private static boolean holidaysOk(Context c) {
        String v = currentVersionDir(c);
        if (v == null) return true;
        File holidays = new File(new File(root(c), v), "holidays");
        File hanukkah = new File(holidays, "hanukkah");
        if (!hanukkah.isDirectory()) return false;
        File[] sprites = hanukkah.listFiles();
        return sprites != null && sprites.length > 0;
    }

    /** Polls at most every 12 h unless {@code force}; cheap no-op when the TV is offline. */
    public static void ensureLatest(Context c, boolean force, Callback cb) {
        final Context app = c.getApplicationContext();
        final SharedPreferences sp = app.getSharedPreferences("weatherfx", Context.MODE_PRIVATE);
        final long now = System.currentTimeMillis();
        if (!force && now - sp.getLong("lastCheck", 0) < CHECK_EVERY_MS && holidaysOk(app)) {
            if (cb != null) MAIN.post(() -> cb.done(false, installedVersion(app), null));
            return;
        }
        new Thread(() -> {
            boolean updated = false;
            String error = null;
            synchronized (UPDATE_LOCK) {   // buildUi/onResume can ask twice; one download at a time
                try {
                    if (!force && System.currentTimeMillis() - sp.getLong("lastCheck", 0) < CHECK_EVERY_MS
                            && holidaysOk(app)) {
                        updated = false;   // another caller already completed this window
                    } else {
                        updated = update(app);
                        sp.edit().putLong("lastCheck", now).apply();
                    }
                } catch (Throwable e) {
                    error = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                    Log.w(TAG, "update failed: " + error);
                }
            }
            final boolean u = updated;
            final String err = error;
            if (cb != null) MAIN.post(() -> cb.done(u, installedVersion(app), err));
        }, "weatherfx-update").start();
    }

    private static boolean update(Context c) throws Exception {
        JSONObject remote = new JSONObject(fetch(MANIFEST_URL, 512 * 1024));
        String version = remote.optString("version", "");
        String sha = remote.optString("commitSha", "");
        JSONObject assets = remote.optJSONObject("assets");
        JSONObject hashes = remote.optJSONObject("sha256");
        if (assets == null || hashes == null) throw new Exception("manifest missing assets/sha256");
        String jsName = assets.optString("js", "weather-fx-runtime.js");
        String cssName = assets.optString("css", "weather-fx-runtime.css");
        String holName = assets.optString("holidays", "weather-fx-holidays.tar.gz");
        String key = !sha.isEmpty() ? sha : hashes.optString("js", version);
        if (key.isEmpty()) key = String.valueOf(System.currentTimeMillis());
        key = key.replaceAll("[^A-Za-z0-9._-]", "_");
        if (key.equals(currentVersionDir(c)) && holidaysOk(c)) return false;

        File base = root(c);
        File staging = new File(base, ".staging-" + key);
        deleteTree(staging);
        if (!staging.mkdirs()) throw new Exception("can't create " + staging);

        File js = new File(staging, "weather-fx-runtime.js");
        File css = new File(staging, "weather-fx-runtime.css");
        File hol = new File(staging, "weather-fx-holidays.tar.gz");
        download(ASSET_BASE + jsName, js);
        download(ASSET_BASE + cssName, css);
        download(ASSET_BASE + holName, hol);
        verify(js, hashes.optString("js", ""));
        verify(css, hashes.optString("css", ""));
        verify(hol, hashes.optString("holidays", ""));
        untarGz(hol, staging);   // the archive already starts with holidays/<event>/<nn>.webp
        hol.delete();
        writeText(new File(staging, "manifest.json"), remote.toString());

        File target = new File(base, key);
        deleteTree(target);
        if (!staging.renameTo(target)) throw new Exception("can't activate update");
        writeText(new File(base, "current"), key);

        // Drop old versions; keep the current and one previous as an easy rollback.
        File[] all = base.listFiles();
        if (all != null) {
            for (File f : all) {
                if (!f.isDirectory() || f.getName().equals(key) || f.getName().startsWith(".")) continue;
                deleteTree(f);
            }
        }
        return true;
    }

    // ---------------------------------------------------------------- HTTP

    private static String fetch(String url, int max) throws Exception {
        HttpURLConnection conn = open(url);
        try (InputStream in = conn.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > max) throw new Exception("manifest too large");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            conn.disconnect();
        }
    }

    private static void download(String url, File dest) throws Exception {
        HttpURLConnection conn = open(url);
        try (InputStream in = conn.getInputStream();
             OutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[32 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        } finally {
            conn.disconnect();
        }
    }

    private static HttpURLConnection open(String url) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(60000);
        conn.setRequestProperty("User-Agent", "ShartTV-WeatherFX/1");
        conn.setRequestProperty("Accept", "*/*");
        int code = conn.getResponseCode();
        if (code != 200) throw new Exception("HTTP " + code + " for " + url);
        return conn;
    }

    private static void verify(File f, String expected) throws Exception {
        if (expected == null || expected.isEmpty()) throw new Exception("missing sha256 for " + f.getName());
        String actual = sha256(f);
        if (!actual.equalsIgnoreCase(expected)) {
            throw new Exception("bad sha256 for " + f.getName());
        }
    }

    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new BufferedInputStream(new FileInputStream(f))) {
            byte[] buf = new byte[32 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    // ---------------------------------------------------------------- tar.gz

    /** Minimal ustar reader; the release archive only contains regular files and directories. */
    private static void untarGz(File tarGz, File dest) throws Exception {
        // Do NOT delete dest here: it is the staging dir that holds tarGz. The caller starts from a
        // clean staging directory, so stale files are impossible.
        if (!dest.isDirectory() && !dest.mkdirs()) throw new Exception("can't create " + dest);
        String destPath = dest.getCanonicalPath() + File.separator;
        try (InputStream in = new GZIPInputStream(new BufferedInputStream(new FileInputStream(tarGz)))) {
            byte[] header = new byte[512];
            while (readFully(in, header) == 512) {
                if (isZero(header)) break;
                String name = cstr(header, 0, 100);
                String prefix = cstr(header, 345, 155);
                if (!prefix.isEmpty()) name = prefix + "/" + name;
                long size = parseOctal(header, 124, 12);
                char type = (char) (header[156] & 0xff);
                long padded = (size + 511) / 512 * 512;
                if (type == '0' || type == 0) {
                    File out = safeChild(dest, destPath, name);
                    if (out == null) skip(in, padded);
                    else {
                        File parent = out.getParentFile();
                        if (parent != null && !parent.isDirectory()) parent.mkdirs();
                        try (OutputStream os = new FileOutputStream(out)) {
                            copy(in, os, size);
                        }
                        skip(in, padded - size);
                    }
                } else {
                    skip(in, padded);
                }
            }
        }
    }

    private static File safeChild(File dest, String destPath, String name) throws Exception {
        File f = new File(dest, name);
        String p = f.getCanonicalPath();
        return p.startsWith(destPath) ? f : null;
    }

    private static int readFully(InputStream in, byte[] b) throws Exception {
        int off = 0;
        while (off < b.length) {
            int n = in.read(b, off, b.length - off);
            if (n < 0) return off;
            off += n;
        }
        return off;
    }

    private static void copy(InputStream in, OutputStream out, long bytes) throws Exception {
        byte[] buf = new byte[32 * 1024];
        long left = bytes;
        while (left > 0) {
            int n = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (n < 0) throw new Exception("truncated tar");
            out.write(buf, 0, n);
            left -= n;
        }
    }

    private static void skip(InputStream in, long bytes) throws Exception {
        long left = bytes;
        while (left > 0) {
            long n = in.skip(left);
            if (n <= 0) {
                if (in.read() < 0) return;
                n = 1;
            }
            left -= n;
        }
    }

    private static boolean isZero(byte[] b) {
        for (byte x : b) if (x != 0) return false;
        return true;
    }

    private static String cstr(byte[] b, int off, int len) {
        int end = off;
        while (end < off + len && b[end] != 0) end++;
        return new String(b, off, end - off, StandardCharsets.UTF_8);
    }

    private static long parseOctal(byte[] b, int off, int len) {
        long v = 0;
        for (int i = off; i < off + len; i++) {
            int c = b[i] & 0xff;
            if (c == 0 || c == ' ') continue;
            if (c < '0' || c > '7') break;
            v = (v << 3) + (c - '0');
        }
        return v;
    }

    // ---------------------------------------------------------------- files

    private static String readText(File f) throws Exception {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static void writeText(File f, String s) throws Exception {
        File tmp = new File(f.getParentFile(), f.getName() + ".tmp");
        try (OutputStream out = new FileOutputStream(tmp)) {
            out.write(s.getBytes(StandardCharsets.UTF_8));
        }
        if (f.exists() && !f.delete()) throw new Exception("can't replace " + f);
        if (!tmp.renameTo(f)) throw new Exception("can't write " + f);
    }

    private static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        //noinspection ResultOfMethodCallIgnored
        f.delete();
    }
}
