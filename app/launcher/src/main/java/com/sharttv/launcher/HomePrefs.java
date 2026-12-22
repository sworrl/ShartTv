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
import org.json.JSONObject;

/**
 * The home's own layout, per profile: the owner's app order, apps hidden from the home, and which
 * freshly-installed apps have already been opened (so the NEW badge isn't permanent). Local only.
 * The input row and settings are never reordered here; this is about the app shelf.
 */
public class HomePrefs {

    private static final long NEW_WINDOW_MS = 14L * 24 * 60 * 60 * 1000;
    /** Stable ids for the home's rows, used by the row manager (order, names, visibility). */
    public static final String ROW_HERO = "hero", ROW_WATCH = "watch", ROW_RECENT = "recent",
            ROW_MYLIST = "mylist", ROW_INPUTS = "inputs", ROW_APPS = "apps";
    public static final String[] ROW_KEYS = {
            ROW_HERO, ROW_WATCH, ROW_RECENT, ROW_MYLIST, ROW_INPUTS, ROW_APPS};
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

    // ---------- home rows: order, custom names, visibility ----------

    /** The owner's row order; any row not in the saved list follows in the default order. */
    public List<String> rowOrder() {
        List<String> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(sp.getString("row_order", "[]"));
            for (int i = 0; i < a.length(); i++) {
                String k = a.optString(i, "");
                if (!k.isEmpty() && !out.contains(k)) out.add(k);
            }
        } catch (Exception ignored) {}
        for (String k : ROW_KEYS) if (!out.contains(k)) out.add(k);
        return out;
    }

    public void persistRowOrder(List<String> keys) {
        JSONArray a = new JSONArray();
        for (String k : keys) a.put(k);
        sp.edit().putString("row_order", a.toString()).apply();
    }

    public boolean isRowHidden(String key) {
        Set<String> h = sp.getStringSet("row_hidden", null);
        return h != null && h.contains(key);
    }

    public void setRowHidden(String key, boolean hidden) {
        if (key == null) return;
        Set<String> h = sp.getStringSet("row_hidden", null);
        h = h == null ? new HashSet<String>() : new HashSet<>(h);
        if (hidden) h.add(key); else h.remove(key);
        sp.edit().putStringSet("row_hidden", h).apply();
    }

    public String rowName(String key) {
        try {
            JSONObject o = new JSONObject(sp.getString("row_names", "{}"));
            String s = o.optString(key, "");
            return s.isEmpty() ? null : s;
        } catch (Exception e) {
            return null;
        }
    }

    public void setRowName(String key, String name) {
        try {
            JSONObject o = new JSONObject(sp.getString("row_names", "{}"));
            if (name == null || name.trim().isEmpty()) o.remove(key);
            else o.put(key, name.trim());
            sp.edit().putString("row_names", o.toString()).apply();
        } catch (Exception ignored) {}
    }

    /** Whether the dedicated Play Store card is pinned at the front of Featured. */
    public boolean showPlayStoreCard() { return sp.getBoolean("pin_play_store", true); }

    public void setShowPlayStoreCard(boolean on) {
        sp.edit().putBoolean("pin_play_store", on).apply();
    }

    public void hide(String key) {
        if (key == null) return;
        Set<String> h = sp.getStringSet("hidden", null);
        h = h == null ? new HashSet<String>() : new HashSet<>(h);
        h.add(key);
        sp.edit().putStringSet("hidden", h).apply();
    }

    public void show(String key) {
        if (key == null) return;
        Set<String> h = sp.getStringSet("hidden", null);
        if (h == null) return;
        h = new HashSet<>(h);
        h.remove(key);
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
