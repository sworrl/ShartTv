package com.sharttv.launcher;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.tv.TvContract;
import android.net.Uri;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Reads the system's Watch Next table: the same rows Google TV's "Continue watching" row is built
 * from. Apps publish them with {@code TvContract.WatchNextPrograms}; a normal app needs only the
 * {@code READ_TV_LISTINGS} runtime permission (not the privileged EPG permissions), and without a
 * selection it may read its own rows plus every row the publishing app marked searchable.
 *
 * <p>Read-only. Nothing is sent anywhere; posters are fetched from the URIs the apps themselves
 * published and cached on the TV by {@link ArtCache}.
 */
public final class WatchNext {

    private WatchNext() {}

    public static final String PERMISSION = "android.permission.READ_TV_LISTINGS";
    private static final long STALE_MS = 60L * 24 * 60 * 60 * 1000;   // rows linger for months
    private static final int MAX = 14;
    private static final Map<String, String> LABELS = new HashMap<>();
    /** Why the last read returned nothing, for the Appearance screen; "" when it worked. */
    public static volatile String lastError = "";

    public static boolean granted(Context c) {
        return c.checkSelfPermission(PERMISSION) == PackageManager.PERMISSION_GRANTED;
    }

    private static List<Playback> cached;
    private static long cachedAt;
    private static boolean cachedAllowed;

    /**
     * Rows other apps published, newest engagement first. Never throws: a missing table, a
     * withheld permission or a slow provider all degrade to an empty list. A two-second cache
     * keeps the home's onResume and its first layout from querying twice.
     */
    public static synchronized List<Playback> read(Context ctx) {
        boolean allowed = granted(ctx);
        long now = System.currentTimeMillis();
        if (cached != null && allowed == cachedAllowed && now - cachedAt < 2000) return cached;
        List<Playback> out = readUncached(ctx);
        cached = out;
        cachedAt = now;
        cachedAllowed = allowed;
        return out;
    }

    private static List<Playback> readUncached(Context ctx) {
        List<Playback> out = new ArrayList<>();
        if (!granted(ctx)) {
            lastError = "permission";
            return out;
        }
        Uri uri = TvContract.WatchNextPrograms.CONTENT_URI;
        String[] proj = new String[]{
                TvContract.WatchNextPrograms._ID,
                TvContract.WatchNextPrograms.COLUMN_PACKAGE_NAME,
                TvContract.WatchNextPrograms.COLUMN_TITLE,
                TvContract.WatchNextPrograms.COLUMN_EPISODE_TITLE,
                TvContract.WatchNextPrograms.COLUMN_SEASON_DISPLAY_NUMBER,
                TvContract.WatchNextPrograms.COLUMN_EPISODE_DISPLAY_NUMBER,
                TvContract.WatchNextPrograms.COLUMN_DURATION_MILLIS,
                TvContract.WatchNextPrograms.COLUMN_LAST_PLAYBACK_POSITION_MILLIS,
                TvContract.WatchNextPrograms.COLUMN_POSTER_ART_URI,
                TvContract.WatchNextPrograms.COLUMN_THUMBNAIL_URI,
                TvContract.WatchNextPrograms.COLUMN_INTENT_URI,
                TvContract.WatchNextPrograms.COLUMN_WATCH_NEXT_TYPE,
                TvContract.WatchNextPrograms.COLUMN_LAST_ENGAGEMENT_TIME_UTC_MILLIS,
        };
        Cursor c = null;
        try {
            // No selection and no sort order: TvProvider throws if a caller without
            // ACCESS_ALL_EPG_DATA passes a selection, and sorting happens here anyway.
            c = ctx.getContentResolver().query(uri, proj, null, null, null);
            if (c == null) { lastError = "no provider"; return out; }
            int iPkg = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_PACKAGE_NAME);
            int iTitle = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_TITLE);
            int iEp = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_EPISODE_TITLE);
            int iSeason = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_SEASON_DISPLAY_NUMBER);
            int iEpisode = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_EPISODE_DISPLAY_NUMBER);
            int iDur = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_DURATION_MILLIS);
            int iPos = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_LAST_PLAYBACK_POSITION_MILLIS);
            int iPoster = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_POSTER_ART_URI);
            int iThumb = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_THUMBNAIL_URI);
            int iIntent = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_INTENT_URI);
            int iType = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_WATCH_NEXT_TYPE);
            int iWhen = c.getColumnIndex(TvContract.WatchNextPrograms.COLUMN_LAST_ENGAGEMENT_TIME_UTC_MILLIS);

            long now = System.currentTimeMillis();
            Map<String, Playback> byKey = new LinkedHashMap<>();
            while (c.moveToNext()) {
                String pkg = iPkg < 0 ? null : str(c, iPkg);
                String title = str(c, iTitle);
                if (pkg == null || pkg.isEmpty() || title == null || title.trim().isEmpty()) continue;
                if (pkg.equals(ctx.getPackageName())) continue;
                int type = iType < 0 ? 0 : c.getInt(iType);
                if (type == TvContract.WatchNextPrograms.WATCH_NEXT_TYPE_NEW) continue;   // "new", not "resume"

                long dur = iDur < 0 ? 0 : c.getLong(iDur);
                long pos = iPos < 0 ? 0 : c.getLong(iPos);
                long when = iWhen < 0 ? 0 : c.getLong(iWhen);
                if (when > 0 && now - when > STALE_MS) continue;
                if (dur > 0 && pos * 100 > dur * 97) continue;                           // finished

                Playback p = new Playback();
                p.pkg = pkg;
                p.title = title.trim();
                p.subtitle = episodeLine(str(c, iEp), str(c, iSeason), str(c, iEpisode));
                p.durationMs = dur;
                p.positionMs = Math.max(0, pos);
                p.lastEngagement = when;
                p.watchNextType = type;
                p.intentUri = str(c, iIntent) == null ? "" : str(c, iIntent);
                // A 16:9 thumbnail fits the card; poster art is usually 2:3, so it's the fallback.
                String thumb = str(c, iThumb);
                String poster = str(c, iPoster);
                p.artUri = thumb != null && !thumb.isEmpty() ? thumb
                        : (poster == null ? "" : poster);
                p.id = key(p.pkg, p.title, p.subtitle);
                p.appLabel = label(ctx, p.pkg);
                // One card per title per app; the newest engagement wins.
                Playback had = byKey.get(p.id);
                if (had == null || p.lastEngagement >= had.lastEngagement) byKey.put(p.id, p);
            }
            out.addAll(byKey.values());
            Collections.sort(out, new Comparator<Playback>() {
                @Override public int compare(Playback a, Playback b) {
                    return Long.compare(b.lastEngagement, a.lastEngagement);
                }
            });
            if (out.size() > MAX) out = new ArrayList<>(out.subList(0, MAX));
            lastError = "";
        } catch (SecurityException e) {
            lastError = "blocked by the TV";
        } catch (Exception e) {
            lastError = "unavailable";
        } finally {
            if (c != null) try { c.close(); } catch (Exception ignored) {}
        }
        return out;
    }

    private static String str(Cursor c, int col) {
        if (col < 0 || c.isNull(col)) return null;
        try { return c.getString(col); } catch (Exception e) { return null; }
    }

    private static String episodeLine(String episodeTitle, String season, String episode) {
        StringBuilder sb = new StringBuilder();
        if (episodeTitle != null && !episodeTitle.trim().isEmpty()) sb.append(episodeTitle.trim());
        String se = seasonLine(season, episode);
        if (!se.isEmpty()) {
            if (sb.length() > 0) sb.append("  ·  ");
            sb.append(se);
        }
        return sb.toString();
    }

    private static String seasonLine(String season, String episode) {
        boolean s = season != null && !season.trim().isEmpty();
        boolean e = episode != null && !episode.trim().isEmpty();
        if (!s && !e) return "";
        if (s && e) return "S" + season.trim() + " E" + episode.trim();
        return s ? "Season " + season.trim() : "Episode " + episode.trim();
    }

    /** Stable across position updates, so a saved My List row doesn't duplicate. */
    public static String key(String pkg, String title, String sub) {
        return pkg + "|" + title + "|" + (sub == null ? "" : sub);
    }

    /** The app's own name for the caption; cached because the row re-binds while scrolling. */
    public static String label(Context ctx, String pkg) {
        String had = LABELS.get(pkg);
        if (had != null) return had;
        String out = pkg;
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence l = pm.getApplicationLabel(ai);
            if (l != null && l.length() > 0) out = l.toString();
        } catch (Exception ignored) {}
        LABELS.put(pkg, out);
        return out;
    }

    /**
     * Resume exactly where the app said it stopped. Watch Next publishers hand back either an
     * {@code intent:} URI or a plain deep link (HBO Max, Disney+ and Prime Video all use
     * {@code https://} links), so both are honored. A link is always restricted to the row's own
     * package, and falls back to the app's launch intent if the app has nothing to handle it.
     */
    public static Intent launchIntent(Context ctx, Playback p) {
        Intent deep = deepLinkIntent(p);
        if (deep != null) return deep;
        return appIntent(ctx, p);
    }

    /** The publisher's deep link as an intent, or null if there isn't a usable one. */
    public static Intent deepLinkIntent(Playback p) {
        String raw = p.intentUri == null ? "" : p.intentUri.trim();
        if (raw.isEmpty()) return null;
        try {
            Intent i;
            if (raw.startsWith("intent:")) {
                i = Intent.parseUri(raw, Intent.URI_INTENT_SCHEME);
            } else if (raw.startsWith("#Intent;")) {
                i = Intent.parseUri("intent:" + raw, Intent.URI_INTENT_SCHEME);
            } else {
                // A plain deep link (usually https). Package-scoping keeps it in the app that
                // published the row instead of handing it to a browser.
                Uri uri = Uri.parse(raw);
                if (uri.getScheme() == null) return null;
                i = new Intent(Intent.ACTION_VIEW, uri);
            }
            if (i == null) return null;
            String target = i.getPackage();
            if (target == null && i.getComponent() != null) target = i.getComponent().getPackageName();
            if (target != null && !p.pkg.equals(target)) return null;   // never cross packages
            i.setPackage(p.pkg);
            // No RESET_TASK_IF_NEEDED: resetting the task can drop the deep link and land on home.
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            return i;
        } catch (Exception e) {
            return null;
        }
    }

    /** Just open the app (used when it published no deep link, or the link didn't resolve). */
    public static Intent appIntent(Context ctx, Playback p) {
        PackageManager pm = ctx.getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(p.pkg);
        if (i == null) i = pm.getLaunchIntentForPackage(p.pkg);
        if (i != null) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        return i;
    }
}
