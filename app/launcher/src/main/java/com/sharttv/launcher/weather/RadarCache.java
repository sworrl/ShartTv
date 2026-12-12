package com.sharttv.launcher.weather;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.LruCache;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Shared radar tile/manifest cache. The home preloads the tiles ({@link RadarPreloader}); when the
 * weather screen opens, {@link RadarView} builds its bitmaps from here instead of waiting on the
 * network.
 */
public final class RadarCache {

    static final String MANIFEST = "https://api.rainviewer.com/public/weather-maps.json";
    private static final int MAX_BYTES = 24 * 1024 * 1024;
    private static final LruCache<String, byte[]> BYTES = new LruCache<String, byte[]>(MAX_BYTES) {
        @Override protected int sizeOf(String key, byte[] value) { return value.length; }
    };
    private static final Map<String, String> TEXTS = Collections.synchronizedMap(new HashMap<>());
    private static final Map<String, Long> TEXT_AT = Collections.synchronizedMap(new HashMap<>());
    private static final Set<String> IN_FLIGHT = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private static final ExecutorService POOL = Executors.newFixedThreadPool(4);
    private static final String UA = "ShartTV/0.1";

    private RadarCache() {}

    static Bitmap bitmap(String url) {
        byte[] data = bytes(url);
        if (data == null) return null;
        try {
            return BitmapFactory.decodeByteArray(data, 0, data.length);
        } catch (Throwable t) {
            return null;
        }
    }

    static byte[] bytes(String url) {
        if (url == null) return null;
        byte[] hit = BYTES.get(url);
        if (hit != null) return hit;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(8000);
            c.setRequestProperty("User-Agent", UA);
            if (c.getResponseCode() != 200) return null;
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                byte[] data = out.toByteArray();
                BYTES.put(url, data);
                return data;
            }
        } catch (Throwable t) {
            return null;
        }
    }

    /** Queue a tile download without blocking; duplicate/queued URLs are ignored. */
    static void prefetch(String url) {
        if (url == null || BYTES.get(url) != null) return;
        if (!IN_FLIGHT.add(url)) return;
        POOL.execute(() -> {
            try { bytes(url); } finally { IN_FLIGHT.remove(url); }
        });
    }

    static String text(String url, long ttlMs) {
        long now = System.currentTimeMillis();
        Long at = TEXT_AT.get(url);
        String cached = TEXTS.get(url);
        if (cached != null && at != null && now - at < ttlMs) return cached;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(8000);
            c.setRequestProperty("User-Agent", UA);
            if (c.getResponseCode() != 200) return cached;
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                String text = out.toString("UTF-8");
                TEXTS.put(url, text);
                TEXT_AT.put(url, now);
                return text;
            }
        } catch (Throwable t) {
            return cached;
        }
    }

    static int cachedTiles() { return BYTES.size(); }
}
