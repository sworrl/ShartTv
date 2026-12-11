package com.sharttv.launcher;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;

/**
 * The home's own layout, per profile: the owner's app order, apps hidden from the home, and which
 * freshly-installed apps have already been opened (so the NEW badge isn't permanent). Local only.
 * The input row and settings are never reordered here; this is about the app shelf.
 */
public class HomePrefs {

    private static final long NEW_WINDOW_MS = 14L * 24 * 60 * 60 * 1000;
    private final Context ctx;
    private final SharedPreferences sp;
    private Map<String, Boolean> newCache;
    private long newCacheAt;

    public HomePrefs(Context c) {
        ctx = c.getApplicationContext();
        sp = ctx.getSharedPreferences(prefsFor(Profiles.currentId(c)), Context.MODE_PRIVATE);
    }

    static String prefsFor(String profileId) {
        return Profiles.FIRST.equals(profileId) ? "sharttv_home" : "sharttv_home_" + profileId;
    }

    /** Order the owner arranged (package names, first to last). */
    public List<String> order() {
        List<String> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(sp.getString("order", "[]"));
            for (int i = 0; i < a.length(); i++) {
                String s = a.optString(i, "");
                if (!s.isEmpty()) out.add(s);
            }
        } catch (Exception ignored) {}
        return out;
    }

    public boolean hasOrder() {
        return !order().isEmpty();
    }

    public void persistOrder(List<Tile> tiles) {
        JSONArray a = new JSONArray();
        for (Tile t : tiles) if (t.kind == Tile.Kind.APP) a.put(t.key);
        sp.edit().putString("order", a.toString()).apply();
    }

    public boolean isHidden(String key) {
        Set<String> h = sp.getStringSet("hidden", null);
        return h != null && h.contains(key);
    }

    public void hide(String key) {
        if (key == null) return;
        Set<String> h = sp.getStringSet("hidden", null);
        h = h == null ? new HashSet<String>() : new HashSet<>(h);
        h.add(key);
        sp.edit().putStringSet("hidden", h).apply();
    }

    public void unhideAll() {
        sp.edit().remove("hidden").apply();
    }

    public int hiddenCount() {
        Set<String> h = sp.getStringSet("hidden", null);
        return h == null ? 0 : h.size();
    }

    /**
     * Applies the owner's order and hidden set. Apps never arranged (a fresh install) go after the
     * arranged ones, alphabetically; a full reorder is persisted, so every app gets a slot.
     */
    public List<Tile> arrange(List<Tile> apps) {
        List<Tile> out = new ArrayList<>();
        for (Tile t : apps) if (!isHidden(t.key)) out.add(t);
        final List<String> order = order();
        final Map<String, Integer> idx = new HashMap<>();
        for (int i = 0; i < order.size(); i++) idx.put(order.get(i), i);
        Collections.sort(out, new Comparator<Tile>() {
            @Override public int compare(Tile a, Tile b) {
                Integer ia = idx.get(a.key), ib = idx.get(b.key);
                if (ia != null && ib != null) return Integer.compare(ia, ib);
                if (ia != null) return -1;
                if (ib != null) return 1;
                return a.label.compareToIgnoreCase(b.label);
            }
        });
        return out;
    }

    /** True when the app was installed recently and hasn't been opened from the home yet. */
    public boolean isNew(String pkg) {
        if (pkg == null) return false;
        if (seen().contains(pkg)) return false;
        Boolean cached = cachedNew(pkg);
        return cached != null && cached;
    }

    public void markSeen(String pkg) {
        if (pkg == null) return;
        Set<String> s = seen();
        if (!s.add(pkg)) return;
        sp.edit().putStringSet("seen", s).apply();
    }

    private Set<String> seen() {
        Set<String> s = sp.getStringSet("seen", null);
        return s == null ? new HashSet<String>() : new HashSet<>(s);
    }

    private Boolean cachedNew(String pkg) {
        long now = System.currentTimeMillis();
        if (newCache == null || now - newCacheAt > 10 * 60 * 1000) {
            newCache = new HashMap<>();
            newCacheAt = now;
        }
        if (newCache.containsKey(pkg)) return newCache.get(pkg);
        boolean fresh = false;
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(pkg, 0);
            long installed = pi.firstInstallTime;
            fresh = installed > 0 && now - installed < NEW_WINDOW_MS;
        } catch (Exception ignored) {}
        newCache.put(pkg, fresh);
        return fresh;
    }
}
