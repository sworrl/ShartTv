package com.sharttv.launcher;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Poster art for Continue watching: downloaded once from the URI the app published, scaled down,
 * cached as a JPEG in the app's private files dir, then held in memory for the row. No analytics;
 * the only network requests are the image URIs themselves. Failures are remembered so a dead CDN
 * doesn't get retried every bind.
 */
public final class ArtCache {

    private ArtCache() {}

    public interface Callback { void done(String key, Bitmap bmp); }

    private static final LruCache<String, Bitmap> MEM = new LruCache<>(12);
    private static final Set<String> FAILED = Collections.synchronizedSet(new HashSet<String>());
    private static final Set<String> LOADING = Collections.synchronizedSet(new HashSet<String>());
    private static final ExecutorService POOL = Executors.newFixedThreadPool(2);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final long MAX_BYTES = 12L * 1024 * 1024;

    public static Bitmap peek(String key) {
        return key == null ? null : MEM.get(key);
    }

    /** Loads the art for {@code key}, calling back on the main thread (also on failure, with null). */
    public static void load(final Context ctx, final String key, final String uri, final Callback cb) {
        if (key == null || key.isEmpty()) { post(cb, key, null); return; }
        Bitmap mem = MEM.get(key);
        if (mem != null) { post(cb, key, mem); return; }
        if (FAILED.contains(key)) { post(cb, key, null); return; }

        final File f = fileFor(ctx, key);
        if (!LOADING.add(key)) return;   // a load is already in flight; the bind will get it from MEM
        POOL.execute(() -> {
            Bitmap bmp = null;
            try {
                if (f.exists() && f.length() > 0) {
                    bmp = decode(readFile(f));
                } else if (uri != null && !uri.isEmpty()) {
                    byte[] bytes = fetch(ctx, uri);
                    if (bytes != null && bytes.length > 0) {
                        bmp = decode(bytes);
                        if (bmp != null) save(f, bmp);
                    }
                }
            } catch (Throwable ignored) {
            } finally {
                LOADING.remove(key);
            }
            if (bmp != null) MEM.put(key, bmp); else FAILED.add(key);
            post(cb, key, bmp);
        });
    }

    private static void post(final Callback cb, final String key, final Bitmap bmp) {
        if (cb == null) return;
        MAIN.post(() -> cb.done(key, bmp));
    }

    static File fileFor(Context ctx, String key) {
        return new File(dir(ctx), hash(key) + ".jpg");
    }

    private static File dir(Context ctx) {
        File d = new File(ctx.getFilesDir(), "watchart");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private static String hash(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] h = md.digest(s.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : h) sb.append(String.format("%02x", b & 0xff));
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(s.hashCode());
        }
    }

    private static byte[] readFile(File f) throws Exception {
        InputStream in = new java.io.FileInputStream(f);
        try { return readAll(in, (int) Math.min(f.length() + 16, MAX_BYTES)); }
        finally { in.close(); }
    }

    private static byte[] fetch(Context ctx, String uri) throws Exception {
        if (uri.startsWith("content://") || uri.startsWith("file://") || uri.startsWith("/")) {
            Uri u = uri.startsWith("/") ? Uri.fromFile(new File(uri)) : Uri.parse(uri);
            InputStream in = ctx.getContentResolver().openInputStream(u);
            if (in == null) return null;
            try { return readAll(in, 0); } finally { in.close(); }
        }
        if (!uri.startsWith("http://") && !uri.startsWith("https://")) return null;
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(uri).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(15000);
            c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", "ShartTV/1.0 (Android TV)");
            int code = c.getResponseCode();
            if (code < 200 || code >= 300) return null;
            InputStream in = c.getInputStream();
            try { return readAll(in, 0); } finally { in.close(); }
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static byte[] readAll(InputStream in, int hint) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream(hint > 0 ? hint : 64 * 1024);
        byte[] buf = new byte[16 * 1024];
        long total = 0;
        int n;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > MAX_BYTES) throw new IllegalStateException("artwork too large");
            bos.write(buf, 0, n);
        }
        return bos.toByteArray();
    }

    private static Bitmap decode(byte[] bytes) {
        if (bytes == null || bytes.length == 0) return null;
        BitmapFactory.Options probe = new BitmapFactory.Options();
        probe.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, probe);
        if (probe.outWidth <= 0 || probe.outHeight <= 0) return null;
        int sample = 1;
        while (probe.outWidth / sample > 720) sample *= 2;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inSampleSize = sample;
        o.inPreferredConfig = Bitmap.Config.ARGB_8888;
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.length, o);
    }

    private static void save(File f, Bitmap bmp) {
        OutputStream out = null;
        try {
            out = new FileOutputStream(f);
            bmp.compress(Bitmap.CompressFormat.JPEG, 86, out);
        } catch (Throwable ignored) {
        } finally {
            if (out != null) try { out.close(); } catch (Exception ignored) {}
        }
    }

    /** Forget cached art (used when the owner clears the rows). */
    public static void clear(Context ctx) {
        MEM.evictAll();
        FAILED.clear();
        File d = dir(ctx);
        File[] fs = d.listFiles();
        if (fs != null) for (File f : fs) try { f.delete(); } catch (Exception ignored) {}
    }
}
