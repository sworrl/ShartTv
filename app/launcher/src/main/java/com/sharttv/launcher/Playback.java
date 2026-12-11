package com.sharttv.launcher;

import org.json.JSONObject;

/**
 * One "continue watching" entry. Two sources feed it:
 * <ul>
 *   <li>a row another app published to the system's Watch Next table (title, episode, poster,
 *       playback position, duration, and a deep-link intent);</li>
 *   <li>a live media session, read through the notification listener (title, position, artwork).</li>
 * </ul>
 * Kept flat and JSON-serialisable so My List can store the same thing on the TV.
 */
public class Playback {

    public String id = "";            // stable key: package + title
    public String pkg = "";
    public String appLabel = "";
    public String title = "";
    public String subtitle = "";      // episode title, or "S2 E4"
    public long positionMs;
    public long durationMs;
    public long lastEngagement;       // epoch ms
    public String intentUri = "";     // deep link published by the app, if any
    public String artUri = "";        // poster / thumbnail URI (http, https or content)
    public int watchNextType;         // 0 continue, 1 next, 2 new
    public boolean live;              // a session with no duration (live stream)

    /** 0..1, or 0 when the duration is unknown. */
    public float progress() {
        if (durationMs <= 0 || positionMs <= 0) return 0f;
        return Math.max(0f, Math.min(1f, positionMs / (float) durationMs));
    }

    public boolean finished() {
        return durationMs > 0 && positionMs > durationMs * 0.97f;
    }

    /** Human "23 min left" / "1 h 12 min left"; empty when unknown. */
    public String remaining() {
        if (durationMs <= 0 || positionMs < 0) return "";
        long left = Math.max(0, durationMs - positionMs);
        long min = Math.round(left / 60000.0);
        if (min < 1) return "less than a minute left";
        if (min < 60) return min + " min left";
        long h = min / 60, m = min % 60;
        return h + " h" + (m > 0 ? " " + m + " min" : "") + " left";
    }

    /** Second caption line: episode, then time left (or LIVE). */
    public String meta() {
        StringBuilder sb = new StringBuilder(subtitle == null ? "" : subtitle.trim());
        String left = live ? "LIVE" : remaining();
        if (!left.isEmpty()) {
            if (sb.length() > 0) sb.append("  ·  ");
            sb.append(left);
        }
        if (sb.length() == 0 && appLabel != null) sb.append(appLabel);
        return sb.toString();
    }

    public JSONObject toJson() {
        JSONObject o = new JSONObject();
        try {
            o.put("id", id); o.put("pkg", pkg); o.put("app", appLabel);
            o.put("title", title); o.put("sub", subtitle);
            o.put("pos", positionMs); o.put("dur", durationMs);
            o.put("last", lastEngagement); o.put("intent", intentUri);
            o.put("art", artUri); o.put("type", watchNextType); o.put("live", live);
        } catch (Exception ignored) {}
        return o;
    }

    public static Playback fromJson(JSONObject o) {
        Playback p = new Playback();
        p.id = o.optString("id", "");
        p.pkg = o.optString("pkg", "");
        p.appLabel = o.optString("app", "");
        p.title = o.optString("title", "");
        p.subtitle = o.optString("sub", "");
        p.positionMs = o.optLong("pos", 0);
        p.durationMs = o.optLong("dur", 0);
        p.lastEngagement = o.optLong("last", 0);
        p.intentUri = o.optString("intent", "");
        p.artUri = o.optString("art", "");
        p.watchNextType = o.optInt("type", 0);
        p.live = o.optBoolean("live", false);
        return p;
    }
}
