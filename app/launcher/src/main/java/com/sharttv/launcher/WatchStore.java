package com.sharttv.launcher;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * What the household decided about the watch rows, per profile: rows dismissed from Continue
 * watching, and the titles saved to My List. Kept on the TV in SharedPreferences; no account, no
 * sync, no network. Continue watching itself is re-read from the system's Watch Next table, so
 * hiding a row never deletes the publishing app's own progress.
 */
public class WatchStore {

    private static final int MAX_LIST = 40;
    private final SharedPreferences sp;

    static String prefsFor(String profileId) {
        return Profiles.FIRST.equals(profileId) ? "sharttv_watch" : "sharttv_watch_" + profileId;
    }

    public WatchStore(Context c) {
        sp = c.getApplicationContext().getSharedPreferences(prefsFor(Profiles.currentId(c)), Context.MODE_PRIVATE);
    }

    // ---------- hidden Continue watching rows ----------

    public boolean isHidden(String id) {
        return id != null && hidden().contains(id);
    }

    public void hide(String id) {
        if (id == null || id.isEmpty()) return;
        Set<String> h = hidden();
        h.add(id);
        sp.edit().putStringSet("hidden", h).apply();
    }

    public void clearHidden() {
        sp.edit().remove("hidden").apply();
    }

    public int hiddenCount() {
        return hidden().size();
    }

    private Set<String> hidden() {
        Set<String> out = sp.getStringSet("hidden", null);
        return out == null ? new HashSet<String>() : new HashSet<>(out);
    }

    // ---------- My List ----------

    public List<Playback> myList() {
        List<Playback> out = new ArrayList<>();
        String raw = sp.getString("list", "");
        if (raw == null || raw.isEmpty()) return out;
        try {
            JSONArray a = new JSONArray(raw);
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.optJSONObject(i);
                if (o != null) out.add(Playback.fromJson(o));
            }
        } catch (Exception ignored) {}
        return out;
    }

    public boolean inList(String id) {
        if (id == null) return false;
        for (Playback p : myList()) if (id.equals(p.id)) return true;
        return false;
    }

    /** Saves a title; returns false when it was already there. */
    public boolean add(Playback p) {
        if (p == null || p.id == null || p.id.isEmpty()) return false;
        List<Playback> list = myList();
        for (Playback h : list) if (p.id.equals(h.id)) return false;
        list.add(0, p);
        while (list.size() > MAX_LIST) list.remove(list.size() - 1);
        save(list);
        return true;
    }

    public boolean remove(String id) {
        List<Playback> list = myList();
        boolean any = false;
        for (int i = list.size() - 1; i >= 0; i--) {
            if (list.get(i).id.equals(id)) { list.remove(i); any = true; }
        }
        if (any) save(list);
        return any;
    }

    public void clearList() {
        sp.edit().remove("list").apply();
    }

    public int listCount() {
        return myList().size();
    }

    private void save(List<Playback> list) {
        JSONArray a = new JSONArray();
        Set<String> seen = new LinkedHashSet<>();
        for (Playback p : list) {
            if (p.id == null || !seen.add(p.id)) continue;
            a.put(p.toJson());
        }
        sp.edit().putString("list", a.toString()).apply();
    }
}
