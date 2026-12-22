package com.sharttv.launcher;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import com.sharttv.launcher.ui.Semantic;
import com.sharttv.launcher.ui.WeatherSkin;
import com.sharttv.launcher.weather.Loc;
import com.sharttv.launcher.weather.TimeSky;
import com.sharttv.launcher.weather.WeatherEngine;
import com.sharttv.launcher.weather.WeatherView;
import com.sharttv.launcher.weather.Wx;
import java.io.FileInputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Shart TV launcher home. Ad-free, rich, liquid-glass + classical/gothic.
 *
 * Layout honors the real panel: 1920x1080 @ density 320 == 960x540 dp. The whole home is ONE
 * vertical scroller (stock Google TV pattern): a fixed glass top bar, then hero -> forecast ->
 * app/input/settings shelves as rows. Pressing DOWN scrolls the tall weather hero up off screen so
 * the shelves get the full panel, instead of the hero starving them into a sliver.
 */
public class LauncherActivity extends Activity {

    private Theme theme;
    private FrameLayout root;
    /** Everything that scrolls; the glass top bar overlays it and draws a blurred copy of it. */
    private FrameLayout stage;
    private FrameLayout topBarWrap;
    private View topBarBlur;
    private int topBarHeight;
    private final List<Tile> inputs = new ArrayList<>();
    private BroadcastReceiver inputChanged, packagesChanged;
    private UsageStore usage;
    private HomePrefs homePrefs;
    private WatchStore watchStore;
    private View menu;                 // the open long-press sheet, if any
    private TileAdapter appsAdapter;   // live app shelf, so reorder keeps focus

    private static String usageKey(Tile t) {
        String p = t.kind == Tile.Kind.APP ? "app:" : t.kind == Tile.Kind.INPUT ? "input:" : "set:";
        return p + t.key;
    }

    // weather + time-of-day
    private WeatherView weatherView;
    private WeatherFxOverlay weatherFx;
    private WeatherFxSkyView weatherFxSky;
    private WeatherEngine engine;
    private Wx curWx;
    private Loc curLoc;

    // chrome
    private TextView barDate, barWx;
    private com.sharttv.launcher.ui.HourClock barClock;
    // compact weather glance card on the home (full nerd dashboard lives in WeatherActivity)
    private TextView glanceTemp, glanceIcon, glanceCond, glanceHilo, glancePlace;
    private final java.util.LinkedHashMap<String, TextView> miniMetrics = new java.util.LinkedHashMap<>();
    private com.sharttv.launcher.weather.HourlyChart glanceHourly;
    private LinearLayout miniForecast;
    private int accentNow;

    // perf: cache the enumerated apps so the one slow pass (icon decode) only happens on a cold build;
    // only fully rebuild the tree on a real theme change, never on a plain resume.
    private final android.os.Handler ui = new android.os.Handler(android.os.Looper.getMainLooper());
    private HomeAdapter homeAdapter;
    private RecyclerView homeRv;
    private List<Tile> cachedApps;
    private boolean uiBuilt;
    private String themeSig = "";

    private String themeSig(Theme t) {
        return Profiles.currentId(this) + "|" + t.bgColor + "|" + t.accentColor + "|" + t.surfaceColor + "|" + t.textColor + "|" + t.textDimColor
                + "|" + t.tileWidthDp + "|" + t.tileHeightDp + "|" + t.cornerRadiusDp + "|" + t.listStyle
                + "|" + t.iconStyle + "|" + t.appArt + "|" + t.weather + "|" + t.radar + "|" + t.showForecast + "|" + t.showMostUsed
                + "|" + t.autoPromote + "|" + t.focusScale + "|" + t.clockStyle + "|" + t.clockFormat + "|" + (t.bgImagePath == null ? "" : t.bgImagePath)
                + "|" + t.continueWatching + "|" + t.myList + "|" + t.newBadges + "|" + t.weatherFx
                + "|" + t.weatherFxSky + "|" + t.backdrop;
    }


    private final android.os.Handler sky = new android.os.Handler();
    private final Runnable skyTick = new Runnable() {
        @Override public void run() {
            TimeSky.Sky s = TimeSky.now(curLoc);
            int tint = TimeSky.weatherAdjust(s.tint, curWx);
            accentNow = s.accent;
            if (weatherView != null) weatherView.setTint(tint);
            if (topBarBlur != null) topBarBlur.invalidate();   // keep the blurred sky strip current
            updateChrome();
            sky.postDelayed(this, 1000);   // once a second: cheap, never the same twice
        }
    };

    static class Section {
        static final int TILES = 0, WATCH = 1, MYLIST = 2;
        String title; List<Tile> tiles; List<Playback> watch; boolean recent; boolean appsRow; boolean inputsRow; int kind;
        String key;
        Section(String t, List<Tile> x){title=t;tiles=x;kind=TILES;}
        Section(String t, List<Playback> w, int k){title=t;watch=w;kind=k;}
    }

    // one flat row list for the single vertical scroller
    private static final int ROW_HERO = 0, ROW_FORECAST = 1, ROW_SECTION = 2;
    static class Row { int type; Section section; Row(int t, Section s){type=t;section=s;} }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        Fonts.load(this);
        Glass.init(this);
        usage = new UsageStore(this);
        homePrefs = new HomePrefs(this);
        watchStore = new WatchStore(this);
        theme = Theme.load(this);
        themeSig = themeSig(theme);
        // the weather follows the TV's network location (asked once; denying falls back to the seed).
        // READ_TV_LISTINGS is the normal runtime permission behind Continue watching.
        if (checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(WatchNext.PERMISSION) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{android.Manifest.permission.ACCESS_COARSE_LOCATION,
                    android.Manifest.permission.ACCESS_FINE_LOCATION, WatchNext.PERMISSION}, 7);
        accentNow = theme.accentColor;
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(theme.bgColor));
        buildUi();
    }

    /** True while the home is resumed; the HOME redirect ignores launcherx redraws behind us. */
    static volatile boolean inFront;

    @Override protected void onResume() {
        super.onResume();
        A11yGuard.ensure(this);   // self-heal the HOME redirect after an APK update/power cycle
        inFront = true;
        usage = new UsageStore(this);   // the profile may have changed
        homePrefs = new HomePrefs(this);
        watchStore = new WatchStore(this);
        Theme nt = Theme.load(this);
        String sig = themeSig(nt);
        boolean changed = !uiBuilt || !sig.equals(themeSig);
        theme = nt; themeSig = sig; accentNow = theme.accentColor;
        focusRecent = !backFromOwnScreen;   // coming home from an app: land on the app that was just running
        backFromOwnScreen = false;
        if (changed) {
            cachedApps = null;   // theme affects icon style etc. — reload
            buildUi();
        } else {
            refreshRows();       // same tree, re-ranked rows (recents/usage moved while we were away)
        }
        if (theme.weather) {
            if (engine == null) {
                engine = new WeatherEngine(this);
                engine.setListener((wx, loc) -> {
                    curWx = wx; curLoc = loc;
                    if (weatherView != null) weatherView.setWeather(wx);
                    if (weatherFx != null) weatherFx.setLoc(loc);
                    if (weatherFxSky != null) weatherFxSky.setLoc(loc);
                    if (loc != null && loc.valid) {
                        com.sharttv.launcher.weather.RadarPreloader.warm(loc.lat, loc.lon);
                    }
                    updateWeatherUi();
                });
            }
            engine.start();
            if (weatherView != null) weatherView.startAnim();
        }
        if (weatherFx != null) weatherFx.start();
        if (weatherFxSky != null) weatherFxSky.start();
        sky.removeCallbacks(skyTick);
        sky.post(skyTick);
    }

    @Override protected void onPause() {
        super.onPause();
        inFront = false;
        if (menu != null) MenuOverlay.close(menu);   // don't come back to a stale sheet
        sky.removeCallbacks(skyTick);
        if (engine != null) engine.stop();
        if (weatherView != null) weatherView.stopAnim();
        if (weatherFx != null) weatherFx.stop();
        if (weatherFxSky != null) weatherFxSky.stop();
    }

    private int dp(float v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    // single source of truth for horizontal gutters, so every block lines up
    private int edge() { return dp(40); }

    /** Grid columns that actually fit the card size (5 fixed columns overlapped Large tiles). */
    private int gridSpans() {
        int avail = Math.max(320, getResources().getConfiguration().screenWidthDp - 2 * 40);
        int span = avail / Math.max(1, theme.tileWidthDp + 14);
        return Math.max(2, Math.min(6, span));
    }

    private void buildUi() {
        Glass.ACCENT2 = theme.accentColor2;   // gradient glass edges
        if (weatherFx != null) {
            try { weatherFx.destroy(); } catch (Exception ignored) {}
            weatherFx = null;
        }
        if (weatherFxSky != null) {
            try { weatherFxSky.destroy(); } catch (Exception ignored) {}
            weatherFxSky = null;
        }
        weatherView = null;
        root = new FrameLayout(this);
        root.setBackgroundColor(theme.bgColor);
        stage = new FrameLayout(this);
        root.addView(stage, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        if (theme.weather) {
            if (theme.weatherFx && theme.weatherFxSky) {
                startWeatherFxSky();
            } else {
                weatherView = new WeatherView(this);
                weatherView.setBackdropMode(theme.backdrop);
                if (theme.weatherFx) weatherView.setBackdropOnly(true);
                stage.addView(weatherView, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                if (curWx != null) weatherView.setWeather(curWx);
                TimeSky.Sky s0 = TimeSky.now(curLoc);
                weatherView.setTint(TimeSky.weatherAdjust(s0.tint, curWx));
            }
        } else {
            applyWallpaper();
        }

        // one vertical scroller: hero -> forecast -> shelves. Paint the chrome IMMEDIATELY with just
        // the fixed rows; the app/input/settings shelves (which load icons) come in off-thread so the
        // first frame is never blocked on PackageManager icon decoding.
        RecyclerView home = new RecyclerView(this);
        home.setLayoutManager(new com.sharttv.launcher.ui.InstantFocusLayoutManager(
                this, RecyclerView.VERTICAL, false));
        home.setPadding(edge(), dp(4), edge(), dp(24));
        home.setClipToPadding(false);
        home.setItemViewCacheSize(8);

        List<Row> rows = buildRows();
        homeAdapter = new HomeAdapter(rows);
        home.setAdapter(homeAdapter);
        homeRv = home;
        home.addOnScrollListener(new RecyclerView.OnScrollListener() {
            @Override public void onScrolled(RecyclerView rv, int dx, int dy) {
                if (topBarBlur != null) topBarBlur.invalidate();
            }
        });
        stage.addView(home, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // The top bar is an overlay: cards scroll underneath it and are blurred by its glass. The
        // bar is measured up front so the scroller's top padding and the overlay height match it
        // exactly (a MATCH_PARENT blur child must not drive a WRAP_CONTENT parent's height).
        View bar = buildTopBar();
        bar.measure(View.MeasureSpec.makeMeasureSpec(
                        getResources().getDisplayMetrics().widthPixels, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        topBarHeight = Math.max(dp(40), bar.getMeasuredHeight());
        topBarWrap = new FrameLayout(this);
        topBarWrap.setClipChildren(true);
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            topBarBlur = new com.sharttv.launcher.ui.BlurBackdrop(this, stage, dp(20));
        } else {
            topBarBlur = new View(this);
            topBarBlur.setBackgroundColor(Glass.withAlpha(theme.bgColor, 0xE0));
        }
        topBarWrap.addView(topBarBlur, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        View tint = new View(this);
        tint.setBackground(new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Glass.withAlpha(theme.bgColor, 0xE6), Glass.withAlpha(theme.bgColor, 0xB8),
                        Glass.withAlpha(theme.bgColor, 0x5C)}));
        topBarWrap.addView(tint, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        topBarWrap.addView(bar, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(topBarWrap, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, topBarHeight, Gravity.TOP));
        home.setPadding(edge(), topBarHeight + dp(4), edge(), dp(24));

        setContentView(root);
        uiBuilt = true;
        registerInputChanged();
        registerPackagesChanged();
        updateChrome();
        if (theme.weather) updateWeatherUi();
        startWeatherFx();
    }

    /** Layers the Weather-FX web runtime over the native home; falls back to native effects. */
    private void startWeatherFx() {
        if (!theme.weatherFx || weatherFx != null || root == null) return;
        try {
            weatherFx = new WeatherFxOverlay(this, root, theme, curLoc, reason -> {
                WeatherFxOverlay old = weatherFx;
                weatherFx = null;
                if (old != null) {
                    try { root.removeView(old); } catch (Exception ignored) {}
                    try { old.destroy(); } catch (Exception ignored) {}
                }
                if (weatherView != null) weatherView.setBackdropOnly(false);
                android.util.Log.w("ShartTV", "Weather-FX unavailable: " + reason);
                try {
                    android.widget.Toast.makeText(this,
                            "Weather-FX couldn't start — using built-in effects",
                            android.widget.Toast.LENGTH_SHORT).show();
                } catch (Exception ignored) {}
            });
            // Above the cards but below the glass top bar, so the bar's blur covers the effects too.
            int fxIndex = topBarWrap == null ? -1 : root.indexOfChild(topBarWrap);
            if (fxIndex >= 0) root.addView(weatherFx, fxIndex, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            else root.addView(weatherFx, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            weatherFx.start();
        } catch (Throwable e) {
            weatherFx = null;
            if (weatherView != null) weatherView.setBackdropOnly(false);
            android.util.Log.w("ShartTV", "Weather-FX overlay failed", e);
            return;
        }
        if (theme.weatherFxAutoUpdate) {
            WeatherFxUpdater.ensureLatest(this, false, (updated, version, error) -> {
                if (updated && weatherFx != null) weatherFx.reloadRuntime();
                if (updated && weatherFxSky != null) weatherFxSky.reloadRuntime();
            });
        }
    }

    /** Full Weather-FX physical sky as the backdrop; the foreground layer draws on top of it. */
    private void startWeatherFxSky() {
        if (weatherFxSky != null || root == null) return;
        try {
            weatherFxSky = new WeatherFxSkyView(this, curLoc, this::weatherFxSkyFailed);
            (stage != null ? stage : root).addView(weatherFxSky, 0, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            weatherFxSky.start();
        } catch (Throwable e) {
            weatherFxSky = null;
            weatherFxSkyFailed(e.getMessage() == null ? "sky unavailable" : e.getMessage());
        }
    }

    /** WebGL/old WebView failure: fall back to the native sky (still under the effects layer). */
    private void weatherFxSkyFailed(String reason) {
        if (isFinishing() || isDestroyed()) return;
        WeatherFxSkyView old = weatherFxSky;
        weatherFxSky = null;
        if (old != null) {
            try { root.removeView(old); } catch (Exception ignored) {}
            try { old.destroy(); } catch (Exception ignored) {}
        }
        android.util.Log.w("ShartTV", "Weather-FX sky unavailable: " + reason);
        if (weatherView != null || root == null) return;
        weatherView = new WeatherView(this);
        weatherView.setBackdropMode(theme.backdrop);
        if (theme.weatherFx) weatherView.setBackdropOnly(true);
        (stage != null ? stage : root).addView(weatherView, 0, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (curWx != null) weatherView.setWeather(curWx);
        TimeSky.Sky s = TimeSky.now(curLoc);
        weatherView.setTint(TimeSky.weatherAdjust(s.tint, curWx));
        weatherView.startAnim();
    }

    private boolean focusRecent, backFromOwnScreen;

    /** Opening our own screens (weather, appearance, profiles) shouldn't yank focus to Recent on return. */
    @Override public void startActivity(Intent intent) {
        if (intent.getComponent() != null && getPackageName().equals(intent.getComponent().getPackageName()))
            backFromOwnScreen = true;
        super.startActivity(intent);
    }

    /** Re-rank the rows without touching the window tree or reloading app icons (unless an app was
     *  installed/removed, which drops the cache). */
    private void refreshRows() {
        if (homeAdapter == null) return;
        List<Row> rows = buildRows();
        homeAdapter.data.clear();
        homeAdapter.data.addAll(rows);
        homeAdapter.notifyDataSetChanged();
        // A row can disappear under the focused card (hide / remove). Don't leave the remote
        // without a focus target; land on the first card of the first shelf instead.
        if (homeRv != null) homeRv.postDelayed(() -> {
            View f = getCurrentFocus();
            if (f == null || !f.isAttachedToWindow()) focusAnyCard();
        }, 90);
    }

    private void focusAnyCard() {
        if (homeRv == null || homeAdapter == null) return;
        for (int i = 0; i < homeAdapter.getItemCount(); i++) {
            RecyclerView.ViewHolder vh = homeRv.findViewHolderForAdapterPosition(i);
            if (!(vh instanceof SectionVH)) continue;
            RecyclerView inner = ((SectionVH) vh).row;
            for (int c = 0; c < inner.getChildCount(); c++) {
                View item = inner.getChildAt(c);
                if (item instanceof ViewGroup && ((ViewGroup) item).getChildCount() > 0) {
                    if (((ViewGroup) item).getChildAt(0).requestFocus()) return;
                }
            }
        }
    }

    // Hione apps + learned most-used, merged into ONE featured strip that sits beside the weather card
    // (separate single-tile rows each wasted a full row of empty space).
    private List<Tile> featured = new ArrayList<>();

    private static boolean isHione(Tile t) {
        String k = t.key == null ? "" : t.key.toLowerCase(Locale.US);
        String l = t.label == null ? "" : t.label.toLowerCase(Locale.US);
        return k.startsWith("com.hione") || k.contains(".hione.") || l.contains("hione");
    }

    /** Inputs + Apps shelves, and the featured strip. Apps (the slow part — icon decode) are cached
     *  after the first build, so this is only costly on a cold start, never on resume. Settings live
     *  in the top bar, like stock Google TV. */
    private List<Section> buildSections() {
        inputs.clear();
        inputs.addAll(Repo.inputs(this, theme));
        if (cachedApps == null) cachedApps = Repo.apps(this, theme);
        List<Tile> apps = homePrefs.arrange(new ArrayList<>(cachedApps));

        if (theme.autoPromote) {
            UsageStore.KeyOf<Tile> ko = LauncherActivity::usageKey;
            usage.sortByScore(inputs, ko);
            if (!homePrefs.hasOrder()) usage.sortByScore(apps, ko);   // a hand-made order wins
        }
        for (Tile t : apps) t.isNew = theme.newBadges && homePrefs.isNew(t.key);
        for (Tile t : inputs) t.isNew = false;

        featured = new ArrayList<>();
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (Tile t : apps) if (isHione(t) && seen.add(usageKey(t))) featured.add(t);
        if (theme.showMostUsed && usage.hasData()) {
            java.util.Map<String, Tile> byKey = new java.util.HashMap<>();
            for (Tile t : inputs) byKey.put(usageKey(t), t);
            for (Tile t : apps) byKey.put(usageKey(t), t);
            for (String k : usage.topKeys(8)) {
                Tile t = byKey.get(k);
                if (t != null && seen.add(k)) featured.add(t);
            }
        }
        // A permanent Play Store card at the front of Featured — the way to install anything the TV
        // doesn't already have. It can be switched off in Manage home, and isn't tied to usage.
        if (homePrefs.showPlayStoreCard()) {
            for (Tile t : apps) {
                if ("com.android.vending".equals(t.key)) {
                    if (seen.add(usageKey(t))) featured.add(0, t);
                    break;
                }
            }
        }

        List<Section> sections = new ArrayList<>();

        // Continue watching, from the system's Watch Next table (what Google TV uses).
        if (theme.continueWatching) {
            List<Playback> cont = new ArrayList<>();
            for (Playback p : WatchNext.read(this)) if (!watchStore.isHidden(p.id)) cont.add(p);
            if (!cont.isEmpty()) {
                Section s = new Section(rowTitle(HomePrefs.ROW_WATCH, getString(R.string.continue_watching)),
                        cont, Section.WATCH);
                s.key = HomePrefs.ROW_WATCH;
                sections.add(s);
            }
        }

        // Recent: newest first, so the app that was just running is the first tile (and gets focus).
        java.util.Map<String, Tile> all = new java.util.HashMap<>();
        for (Tile t : inputs) all.put(usageKey(t), t);
        for (Tile t : apps) all.put(usageKey(t), t);
        List<Tile> recent = new ArrayList<>();
        for (String k : usage.recentKeys(12)) {
            Tile t = all.get(k);
            if (t != null && recent.size() < 8) recent.add(t);
        }
        if (!recent.isEmpty()) {
            Section rs = new Section(rowTitle(HomePrefs.ROW_RECENT, getString(R.string.recent)), recent);
            rs.recent = true;
            rs.key = HomePrefs.ROW_RECENT;
            sections.add(rs);
        }

        if (theme.myList) {
            List<Playback> mine = watchStore.myList();
            if (!mine.isEmpty()) {
                Section s = new Section(rowTitle(HomePrefs.ROW_MYLIST, getString(R.string.my_list)),
                        mine, Section.MYLIST);
                s.key = HomePrefs.ROW_MYLIST;
                sections.add(s);
            }
        }

        if (!inputs.isEmpty()) {
            Section ins = new Section(rowTitle(HomePrefs.ROW_INPUTS, getString(R.string.inputs)), inputs);
            ins.inputsRow = true;
            ins.key = HomePrefs.ROW_INPUTS;
            sections.add(ins);
        }
        Section as = new Section(rowTitle(HomePrefs.ROW_APPS, getString(R.string.apps)), apps);
        as.appsRow = true;
        as.key = HomePrefs.ROW_APPS;
        sections.add(as);

        // Apply the owner's row order / hidden set from Manage home.
        java.util.Map<String, Section> byKey = new java.util.HashMap<>();
        for (Section s : sections) if (s.key != null) byKey.put(s.key, s);
        List<Section> ordered = new ArrayList<>();
        for (String key : homePrefs.rowOrder()) {
            if (homePrefs.isRowHidden(key)) continue;
            Section s = byKey.get(key);
            if (s != null) ordered.add(s);
        }
        return ordered;
    }

    private String rowTitle(String key, String fallback) {
        String custom = homePrefs.rowName(key);
        return custom == null || custom.isEmpty() ? fallback : custom;
    }

    /** Build the vertical home from the owner's row order: hero + the visible sections. */
    private List<Row> buildRows() {
        List<Section> secs = buildSections();
        java.util.Map<String, Section> byKey = new java.util.HashMap<>();
        for (Section s : secs) if (s.key != null) byKey.put(s.key, s);
        List<Row> rows = new ArrayList<>();
        for (String key : homePrefs.rowOrder()) {
            if (homePrefs.isRowHidden(key)) continue;
            if (HomePrefs.ROW_HERO.equals(key)) {
                if (theme.weather) rows.add(new Row(ROW_HERO, null));
            } else {
                Section s = byKey.get(key);
                if (s != null) rows.add(new Row(ROW_SECTION, s));
            }
        }
        return rows;
    }

    // ---------- top bar ----------
    private View buildTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(edge(), dp(9), edge(), dp(7));

        // clock over the date, stacked: keeps the bar narrow enough for the weather, three
        // settings pills, search and the avatar, even with long month names
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setGravity(Gravity.CENTER_VERTICAL);
        barClock = new com.sharttv.launcher.ui.HourClock(this, 22);   // same animated clock as the hour chime
        barClock.setStyle(theme.clockStyle);
        barClock.setFormat(theme.clockFormat);
        barClock.setPalette(theme.textColor, theme.surfaceColor);
        barDate = new TextView(this);
        barDate.setTypeface(Fonts.body);
        barDate.setTextColor(theme.textDimColor);
        barDate.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        barDate.setLetterSpacing(0.12f);
        barDate.setPadding(dp(2), 0, 0, 0);
        barDate.setMaxLines(1);
        barDate.setEllipsize(TextUtils.TruncateAt.END);
        barDate.setMaxWidth(dp(160));
        left.addView(barClock, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        left.addView(barDate, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        bar.addView(left, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        barWx = new TextView(this);
        barWx.setTypeface(Fonts.body);
        barWx.setTextColor(theme.textColor);
        barWx.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        barWx.setGravity(Gravity.END);
        barWx.setMaxLines(1);
        barWx.setEllipsize(TextUtils.TruncateAt.END);
        barWx.setMaxWidth(dp(250));
        barWx.setAutoSizeTextTypeUniformWithConfiguration(13, 18, 1, TypedValue.COMPLEX_UNIT_SP);
        bar.addView(barWx, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // settings as small glass pills (Appearance / System / Network)
        for (final Tile s : Repo.settings(this, theme)) {
            final TextView pill = new TextView(this);
            pill.setTypeface(Fonts.body);
            pill.setTextColor(theme.textColor);
            pill.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            pill.setLetterSpacing(0.06f);
            pill.setText(s.label.toUpperCase(Locale.getDefault()));
            pill.setPadding(dp(12), dp(5), dp(12), dp(5));
            pill.setMaxLines(1);
            pill.setEllipsize(TextUtils.TruncateAt.END);
            pill.setMaxWidth(dp(116));
            pill.setAutoSizeTextTypeUniformWithConfiguration(9, 12, 1, TypedValue.COMPLEX_UNIT_SP);
            final float pr = dp(14);
            pill.setBackground(Glass.card(theme.surfaceColor, theme.accentColor, false, pr));
            pill.setFocusable(true);
            pill.setOnFocusChangeListener((v, has) -> {
                v.setBackground(Glass.card(theme.surfaceColor, accentNow, has, pr));
                pill.setTextColor(has ? accentNow : theme.textColor);
                CardFx.focus(v, has, 1.08f, pr, accentNow, theme.focusAnimMs);
            });
            pill.setOnClickListener(v -> CardFx.click(v, pr, accentNow,
                    () -> { try { startActivity(s.launch); } catch (Exception ignored) {} }));
            LinearLayout.LayoutParams plp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            plp.setMarginStart(dp(10));
            bar.addView(pill, plp);
        }

        // search: a round glass magnifier next to the profile, like Google TV's search button
        final FrameLayout searchBtn = new FrameLayout(this);
        final float srad = dp(17);
        searchBtn.setBackground(Glass.card(theme.surfaceColor, theme.accentColor, false, srad));
        searchBtn.setFocusable(true);
        final com.sharttv.launcher.ui.Magnifier mag = new com.sharttv.launcher.ui.Magnifier(this);
        mag.setColor(theme.textColor);
        int msz = dp(34) - dp(9) * 2;
        searchBtn.addView(mag, new FrameLayout.LayoutParams(msz, msz, Gravity.CENTER));
        searchBtn.setOnFocusChangeListener((v, has) -> {
            v.setBackground(Glass.card(theme.surfaceColor, accentNow, has, srad));
            mag.setColor(has ? accentNow : theme.textColor);
            CardFx.focus(v, has, 1.12f, srad, accentNow, theme.focusAnimMs);
        });
        searchBtn.setOnClickListener(v -> CardFx.click(v, srad, accentNow, () -> {
            try { startActivity(new Intent(this, SearchActivity.class)); } catch (Exception ignored) {}
        }));
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(dp(34), dp(34));
        slp.setMarginStart(dp(12));
        bar.addView(searchBtn, slp);

        // profile avatar, top-right like stock: opens "Who's watching?"
        Profiles.Profile prof = Profiles.current(this);
        final TextView av = new TextView(this);
        av.setTypeface(Fonts.display, Typeface.BOLD);
        av.setText(prof.initial());
        av.setGravity(Gravity.CENTER);
        av.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        av.setTextColor(theme.bgColor);
        av.setFocusable(true);
        av.setBackground(avatarBg(prof.color, false));
        av.setOnFocusChangeListener((v, has) -> {
            v.setBackground(avatarBg(prof.color, has));
            CardFx.focus(v, has, 1.18f, dp(14), accentNow, theme.focusAnimMs);
        });
        av.setOnClickListener(v -> CardFx.click(v, dp(14), accentNow,
                () -> { try { startActivity(new Intent(this, ProfilesActivity.class)); } catch (Exception ignored) {} }));
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(dp(28), dp(28));
        alp.setMarginStart(dp(12));
        bar.addView(av, alp);
        return bar;
    }

    private android.graphics.drawable.GradientDrawable avatarBg(int color, boolean focused) {
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
        g.setShape(android.graphics.drawable.GradientDrawable.OVAL);
        g.setColor(color);
        if (focused) g.setStroke(dp(2), theme.textColor);
        return g;
    }

    // ---------- hero band: rich weather card (left) + featured tiles (right) ----------
    private View buildHeroBand() {
        LinearLayout band = new LinearLayout(this);
        band.setOrientation(LinearLayout.HORIZONTAL);
        band.setGravity(Gravity.CENTER_VERTICAL);

        View wcard = buildWeatherCard();
        wcard.setTag(WeatherView.OCCLUDE);
        band.addView(wcard, new LinearLayout.LayoutParams(0, dp(196), featured.isEmpty() ? 1f : 1.22f));

        if (!featured.isEmpty()) {
            LinearLayout fcol = new LinearLayout(this);
            fcol.setOrientation(LinearLayout.VERTICAL);
            fcol.setPadding(dp(18), 0, 0, 0);
            TextView fh = new TextView(this);
            fh.setTypeface(Fonts.display, Typeface.BOLD);
            fh.setTextColor(theme.textColor);
            fh.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
            fh.setLetterSpacing(0.16f);
            fh.setText("FEATURED");
            fh.setPadding(dp(8), 0, 0, dp(2));
            fcol.addView(fh);
            RecyclerView fr = new RecyclerView(this);
            fr.setLayoutManager(new com.sharttv.launcher.ui.InstantFocusLayoutManager(
                    this, RecyclerView.HORIZONTAL, false));
            fr.setClipToPadding(false);
            fr.setClipChildren(false);
            fr.setAdapter(new TileAdapter(featured, 190, 107, true));
            fcol.addView(fr, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            band.addView(fcol, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        }
        return band;
    }

    private View buildWeatherCard() {
        FrameLayout wrap = new FrameLayout(this);
        final float rad = dp(22);
        wrap.setBackground(Glass.card(theme.surfaceColor, theme.accentColor, false, rad));
        Glass.clipRound(wrap, rad);
        wrap.setTag(R.id.tag_wfx_surface, Boolean.TRUE);
        wrap.setTag(R.id.tag_wfx_key, "hero");
        wrap.setTag(R.id.tag_wfx_radius, rad);
        if (!theme.weatherFx && curWx != null && curWx.valid())
            wrap.setForeground(new WeatherSkin(curWx.category, curWx.intensity, curWx.isFreezing(), Glass.D).radius(rad));
        wrap.setFocusable(true);
        wrap.setOnClickListener(v -> CardFx.click(v, rad, accentNow,
                () -> { try { startActivity(new Intent(this, WeatherActivity.class)); } catch (Exception ignored) {} }));
        wrap.setOnFocusChangeListener((v, has) -> {
            v.setBackground(Glass.card(theme.surfaceColor, accentNow, has, rad));
            CardFx.focus(v, has, theme.focusScale ? 1.02f : 1f, rad, accentNow, theme.focusAnimMs);
        });

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(20), dp(12), dp(20), dp(10));

        // row 1: icon · big temp · condition / H-L / place
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        glanceIcon = new TextView(this);
        glanceIcon.setTextSize(TypedValue.COMPLEX_UNIT_SP, 30);
        glanceIcon.setPadding(0, 0, dp(10), 0);
        top.addView(glanceIcon);
        glanceTemp = new TextView(this);
        glanceTemp.setTypeface(Fonts.display, Typeface.BOLD);
        glanceTemp.setTextColor(theme.textColor);
        glanceTemp.setTextSize(TypedValue.COMPLEX_UNIT_SP, 40);
        glanceTemp.setIncludeFontPadding(false);
        glanceTemp.setPadding(0, 0, dp(12), 0);
        top.addView(glanceTemp);
        LinearLayout mid = new LinearLayout(this);
        mid.setOrientation(LinearLayout.VERTICAL);
        glanceCond = new TextView(this);
        glanceCond.setTypeface(Fonts.display);
        glanceCond.setTextColor(theme.accentColor);
        glanceCond.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        glanceCond.setMaxLines(1); glanceCond.setEllipsize(TextUtils.TruncateAt.END);
        glanceCond.setAutoSizeTextTypeUniformWithConfiguration(10, 16, 1, TypedValue.COMPLEX_UNIT_SP);
        glanceHilo = new TextView(this);
        glanceHilo.setTypeface(Fonts.body);
        glanceHilo.setTextColor(theme.textColor);
        glanceHilo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        glanceHilo.setMaxLines(1); glanceHilo.setEllipsize(TextUtils.TruncateAt.END);
        glanceHilo.setAutoSizeTextTypeUniformWithConfiguration(11, 13, 1, TypedValue.COMPLEX_UNIT_SP);
        glancePlace = new TextView(this);
        glancePlace.setTypeface(Fonts.body);
        glancePlace.setTextColor(theme.textDimColor);
        glancePlace.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        glancePlace.setMaxLines(2); glancePlace.setEllipsize(TextUtils.TruncateAt.END);   // place, then model · updated
        glancePlace.setAutoSizeTextTypeUniformWithConfiguration(9, 11, 1, TypedValue.COMPLEX_UNIT_SP);
        // autosize only needs the width; letting the height wrap avoids clipping at large font scales
        mid.addView(glanceCond, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT));
        mid.addView(glanceHilo); mid.addView(glancePlace);
        top.addView(mid, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        // the next 8 hours fill the card's right side (the whole card opens the full Weather screen)
        glanceHourly = new com.sharttv.launcher.weather.HourlyChart(this);
        glanceHourly.setHours(8);
        glanceHourly.setFonts(Fonts.display, Fonts.body);
        glanceHourly.setColors(theme.textColor, theme.textDimColor, theme.accentColor);
        LinearLayout.LayoutParams ghl = new LinearLayout.LayoutParams(dp(140), dp(66));
        ghl.setMarginStart(dp(6));
        top.addView(glanceHourly, ghl);
        col.addView(top);

        // row 2: six semantic-colored metrics
        LinearLayout mx = new LinearLayout(this);
        mx.setOrientation(LinearLayout.HORIZONTAL);
        miniMetrics.clear();
        for (String k : new String[]{"FEELS", "WIND", "GUST", "HUMID", "DEW", "UV", "PRECIP", "AQI"}) miniMetrics.put(k, miniMetric(mx, k));
        LinearLayout.LayoutParams mxlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        mxlp.topMargin = dp(6);
        col.addView(mx, mxlp);

        // row 3: slim forecast
        View rule = new View(this);
        rule.setBackground(Glass.divider(Glass.withAlpha(theme.accentColor2, 0x4A)));
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(10));
        rlp.setMargins(0, dp(4), 0, dp(2));
        col.addView(rule, rlp);
        miniForecast = new LinearLayout(this);
        miniForecast.setOrientation(LinearLayout.HORIZONTAL);
        col.addView(miniForecast, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        wrap.addView(col, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER_VERTICAL));
        return wrap;
    }

    private TextView miniMetric(LinearLayout parent, String label) {
        LinearLayout cell = new LinearLayout(this);
        cell.setOrientation(LinearLayout.VERTICAL);
        cell.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView val = new TextView(this);
        val.setTypeface(Fonts.display, Typeface.BOLD);
        val.setTextColor(theme.textColor);
        val.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        val.setSingleLine(true); val.setGravity(Gravity.CENTER);
        val.setEllipsize(TextUtils.TruncateAt.END);
        val.setText("—");
        TextView lab = new TextView(this);
        lab.setTypeface(Fonts.body);
        lab.setTextColor(theme.textDimColor);
        lab.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        lab.setLetterSpacing(0.06f); lab.setGravity(Gravity.CENTER);
        lab.setSingleLine(true);
        lab.setEllipsize(TextUtils.TruncateAt.END);
        lab.setText(label);
        cell.addView(val); cell.addView(lab);
        parent.addView(cell, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        return val;
    }

    /** clock + tint, every second (cheap). */
    private void updateChrome() {
        Date now = new Date();
        if (barClock != null) barClock.setAccent(accentNow);   // 24-hour color shift
        if (barDate != null) barDate.setText(new SimpleDateFormat("EEE, MMM d", Locale.getDefault()).format(now).toUpperCase(Locale.getDefault()));
        if (barWx == null) updateWeatherUi();
    }

    private void mm(String k, String v, int color) {
        TextView t = miniMetrics.get(k);
        if (t != null) { t.setText(v); t.setTextColor(color); }
    }

    /** Update the top-bar readout + the hero weather card (cheap). Full dashboard is WeatherActivity. */
    private void updateWeatherUi() {
        boolean haveWx = curWx != null && curWx.valid();
        if (barWx != null) {
            if (haveWx) {
                barWx.setText(curWx.icon + "   " + f(curWx.tempC) + "°  ·  " + curWx.name);
                barWx.setTextColor(Semantic.temp(f(curWx.tempC)));
            } else { barWx.setText("Shart TV"); barWx.setTextColor(theme.textColor); }
        }
        if (glanceTemp == null) return;
        if (!haveWx) {
            glanceIcon.setText("·"); glanceTemp.setText("—"); glanceCond.setText("Weather");
            glanceHilo.setText(""); glancePlace.setText("waiting for a location fix");
            return;
        }
        glanceIcon.setText(curWx.icon);
        glanceTemp.setText(f(curWx.tempC) + "°");
        glanceTemp.setTextColor(Semantic.temp(f(curWx.tempC)));
        glanceCond.setText(curWx.name);
        glanceCond.setTextColor(accentNow);
        if (!Double.isNaN(curWx.tempMaxC) && !Double.isNaN(curWx.tempMinC))
            glanceHilo.setText("H " + f(curWx.tempMaxC) + "°   L " + f(curWx.tempMinC) + "°");
        else glanceHilo.setText("");
        glancePlace.setText(WeatherEngine.placeLine(this, curWx, curLoc, true));

        mm("FEELS", f(curWx.feelsC) + "°", Semantic.temp(f(curWx.feelsC)));
        int wmph = (int) Math.round(curWx.windKmh * 0.621);
        mm("WIND", compass(curWx.windDirDeg) + " " + wmph, Semantic.wind(wmph));
        if (Double.isNaN(curWx.windGust)) mm("GUST", "—", theme.textColor);
        else { int g = (int) Math.round(curWx.windGust * 0.621); mm("GUST", String.valueOf(g), Semantic.wind(g)); }
        mm("DEW", Double.isNaN(curWx.dewC) ? "—" : f(curWx.dewC) + "°",
                Double.isNaN(curWx.dewC) ? theme.textColor : Semantic.dew(f(curWx.dewC)));
        if (glanceHourly != null) glanceHourly.setWeather(curWx);
        mm("HUMID", curWx.humidity > 0 ? curWx.humidity + "%" : "—",
                curWx.humidity > 0 ? Semantic.humidity(curWx.humidity) : theme.textColor);
        mm("UV", Double.isNaN(curWx.uvIndex) ? "—" : String.valueOf((int) Math.round(curWx.uvIndex)),
                Double.isNaN(curWx.uvIndex) ? theme.textColor : Semantic.uv(curWx.uvIndex));
        mm("PRECIP", Double.isNaN(curWx.precipProb) ? "—" : (int) curWx.precipProb + "%",
                Double.isNaN(curWx.precipProb) ? theme.textColor : Semantic.precip(curWx.precipProb));
        mm("AQI", curWx.aqi < 0 ? "—" : String.valueOf(curWx.aqi),
                curWx.aqi < 0 ? theme.textColor : Semantic.aqi(curWx.aqi));

        if (miniForecast != null) {
            miniForecast.removeAllViews();
            if (curWx.fcDay != null) {
                int n = Math.min(5, curWx.fcDay.length);
                for (int i = 0; i < n; i++) {
                    TextView c = new TextView(this);
                    c.setTypeface(Fonts.body);
                    c.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
                    c.setAutoSizeTextTypeUniformWithConfiguration(8, 12, 1, TypedValue.COMPLEX_UNIT_SP);
                    c.setGravity(Gravity.CENTER);
                    c.setMaxLines(1);
                    c.setEllipsize(TextUtils.TruncateAt.END);
                    android.text.SpannableStringBuilder sb = new android.text.SpannableStringBuilder();
                    sb.append(curWx.fcDay[i].toUpperCase(Locale.getDefault())).append(" ")
                      .append(Wx.glyph(curWx.fcCode[i])).append(" ");
                    span(sb, Double.isNaN(curWx.fcMax[i]) ? "—" : f(curWx.fcMax[i]) + "°",
                            Double.isNaN(curWx.fcMax[i]) ? theme.textColor : Semantic.temp(f(curWx.fcMax[i])));
                    sb.append("/");
                    span(sb, Double.isNaN(curWx.fcMin[i]) ? "—" : f(curWx.fcMin[i]) + "°",
                            Double.isNaN(curWx.fcMin[i]) ? theme.textColor : Semantic.temp(f(curWx.fcMin[i])));
                    c.setTextColor(theme.textDimColor);
                    c.setText(sb);
                    miniForecast.addView(c, new LinearLayout.LayoutParams(0, dp(18), 1f));
                }
            }
        }
    }

    private static void span(android.text.SpannableStringBuilder sb, String s, int color) {
        int st = sb.length();
        sb.append(s);
        sb.setSpan(new android.text.style.ForegroundColorSpan(color), st, sb.length(),
                android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    private static int f(double c) { return (int) Math.round(c * 9 / 5 + 32); }
    private static String hm(int sec) {
        int h = sec / 3600, m = (sec % 3600) / 60; String ap = h < 12 ? "a" : "p";
        int h12 = h % 12; if (h12 == 0) h12 = 12;
        return h12 + ":" + String.format(Locale.US, "%02d", m) + ap;
    }
    private static String compass(double deg) {
        String[] d = {"N","NE","E","SE","S","SW","W","NW"};
        return d[(int) Math.round(deg / 45.0) % 8];
    }

    private void applyWallpaper() {
        if (theme.bgImagePath == null || theme.bgImagePath.isEmpty()) return;
        try {
            ImageView bg = new ImageView(this);
            bg.setScaleType(ImageView.ScaleType.CENTER_CROP);
            Drawable d;
            if (theme.bgImagePath.startsWith("content://")) {
                d = Drawable.createFromStream(getContentResolver().openInputStream(android.net.Uri.parse(theme.bgImagePath)), null);
            } else {
                d = Drawable.createFromStream(new FileInputStream(theme.bgImagePath), null);
            }
            if (d != null) {
                bg.setImageDrawable(d);
                root.addView(bg, 0, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                View dim = new View(this);
                dim.setBackgroundColor(Color.argb(140, 0, 0, 0));
                root.addView(dim, 1, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            }
        } catch (Exception ignored) {}
    }

    private void registerInputChanged() {
        if (inputChanged != null) return;
        inputChanged = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                String id = i.getStringExtra("inputId");
                if (id == null) id = i.getStringExtra("input_id");
                if (id == null) return;
                for (int k = 0; k < inputs.size(); k++) {
                    if (id.equals(inputs.get(k).key)) {
                        Tile t = inputs.remove(k); inputs.add(0, t); break;
                    }
                }
            }
        };
        try {
            registerReceiver(inputChanged,
                    new IntentFilter("com.sony.dtv.tvplayer.intent.action.INPUT_CHANGED"),
                    Context.RECEIVER_EXPORTED);
        } catch (Exception ignored) {}
    }

    /** Installs/uninstalls drop the app cache so the next home refresh re-enumerates. */
    private void registerPackagesChanged() {
        if (packagesChanged != null) return;
        packagesChanged = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { cachedApps = null; }
        };
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addDataScheme("package");
        try { registerReceiver(packagesChanged, f); } catch (Exception ignored) {}
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        if (inputChanged != null) { try { unregisterReceiver(inputChanged); } catch (Exception ignored) {} }
        if (packagesChanged != null) { try { unregisterReceiver(packagesChanged); } catch (Exception ignored) {} }
        sky.removeCallbacks(skyTick);
        if (engine != null) engine.stop();
        if (weatherFx != null) {
            try { weatherFx.destroy(); } catch (Exception ignored) {}
            weatherFx = null;
        }
        if (weatherFxSky != null) {
            try { weatherFxSky.destroy(); } catch (Exception ignored) {}
            weatherFxSky = null;
        }
    }

    @Override public void onBackPressed() {
        if (menu != null) { MenuOverlay.close(menu); menu = null; return; }
        /* HOME is the root; swallow BACK */
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code == 7) refreshRows();   // Continue watching can appear now
    }

    /** Bring the section holding the card we're about to focus into view (returning from an app). */
    private void scrollHome(final int rowPos) {
        if (homeRv != null) homeRv.post(() -> homeRv.scrollToPosition(rowPos));
    }

    private void focusCard(final RecyclerView row, final int pos) {        row.scrollToPosition(pos);
        row.post(() -> {
            View v = row.getLayoutManager() == null ? null : row.getLayoutManager().findViewByPosition(pos);
            if (v instanceof ViewGroup && ((ViewGroup) v).getChildCount() > 0)
                ((ViewGroup) v).getChildAt(0).requestFocus();
        });
    }

    private int indexOfLastApp(List<Playback> items) {
        List<String> keys = usage.recentKeys(1);
        if (keys.isEmpty() || !keys.get(0).startsWith("app:")) return -1;
        String pkg = keys.get(0).substring(4);
        for (int i = 0; i < items.size(); i++) if (pkg.equals(items.get(i).pkg)) return i;
        return -1;
    }

    private static int indexOfKey(List<Tile> tiles, String key) {
        for (int i = 0; i < tiles.size(); i++) if (key != null && key.equals(tiles.get(i).key)) return i;
        return -1;
    }

    // ---------- Continue watching / My List ----------

    private final WatchAdapter.Listener watchListener = new WatchAdapter.Listener() {
        @Override public void onOpen(Playback p) { openPlayback(p); }
        @Override public void onMenu(Playback p, View anchor) { showWatchMenu(p); }
    };

    private void openPlayback(Playback p) {
        if (p == null) return;
        usage.record("app:" + p.pkg);
        homePrefs.markSeen(p.pkg);
        // Resume the exact episode first; if the app can't resolve its published link, just open it.
        Intent deep = WatchNext.deepLinkIntent(p);
        if (deep != null) {
            try { startActivity(deep); return; } catch (Exception ignored) {}
        }
        Intent app = WatchNext.appIntent(this, p);
        if (app == null) { toast("Can't open " + p.appLabel); return; }
        try { startActivity(app); } catch (Exception e) { toast("Can't open " + p.appLabel); }
    }

    private void showWatchMenu(final Playback p) {
        dismissMenu();
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        labels.add("Resume");
        runs.add(() -> openPlayback(p));
        final boolean saved = watchStore.inList(p.id);
        labels.add(saved ? "Remove from My List" : "Save to My List");
        runs.add(() -> {
            if (saved) watchStore.remove(p.id); else watchStore.add(p);
            refreshRows();
        });
        if (!watchStore.isHidden(p.id)) {
            labels.add("Remove from Continue watching");
            runs.add(() -> { watchStore.hide(p.id); refreshRows(); });
        }
        labels.add("App info");
        runs.add(() -> appInfo(p.pkg));
        String sub = p.appLabel == null ? "" : p.appLabel;
        if (p.subtitle != null && !p.subtitle.isEmpty()) sub += "  ·  " + p.subtitle;
        menu = MenuOverlay.show(root, theme, p.title, sub, labels, runs, () -> menu = null);
    }

    private void dismissMenu() {
        if (menu != null) MenuOverlay.close(menu);
    }

    // ---------- app tiles: long-press sheet ----------

    private void showAppMenu(final Tile t) {
        dismissMenu();
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        labels.add("Open");
        runs.add(() -> launchTile(t));
        final boolean saved = watchStore.inList("app|" + t.key);
        labels.add(saved ? "Remove from My List" : "Save to My List");
        runs.add(() -> {
            if (saved) watchStore.remove("app|" + t.key); else watchStore.add(appPlayback(t));
            refreshRows();
        });
        labels.add("Move left");
        runs.add(() -> moveApp(t, -1));
        labels.add("Move right");
        runs.add(() -> moveApp(t, 1));
        if (!homePrefs.isHidden(t.key)) {
            labels.add("Hide from home");
            runs.add(() -> { homePrefs.hide(t.key); refreshRows(); });
        }
        labels.add("App info");
        runs.add(() -> appInfo(t.key));
        labels.add("Manage home…");
        runs.add(() -> {
            try { startActivity(new Intent(LauncherActivity.this, ManageActivity.class)); }
            catch (Exception ignored) {}
        });
        if (canUninstall(t.key)) {
            labels.add("Uninstall");
            runs.add(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_DELETE, android.net.Uri.parse("package:" + t.key))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception ignored) {}
            });
        }
        menu = MenuOverlay.show(root, theme, t.label, t.key, labels, runs, () -> menu = null);
    }

    private Playback appPlayback(Tile t) {
        Playback p = new Playback();
        p.pkg = t.key;
        p.appLabel = t.label;
        p.title = t.label;
        p.id = "app|" + t.key;
        p.lastEngagement = System.currentTimeMillis();
        return p;
    }

    private void launchTile(Tile t) {
        usage.record(usageKey(t));
        if (t.kind == Tile.Kind.APP) homePrefs.markSeen(t.key);
        try {
            if (t.launch != null) startActivity(t.launch);
        } catch (Exception ignored) {}
    }

    private void moveApp(Tile t, int dir) {
        if (appsAdapter == null) return;
        int i = indexOfKey(appsAdapter.tiles, t.key);
        int j = i + dir;
        if (i < 0 || j < 0 || j >= appsAdapter.tiles.size()) return;
        java.util.Collections.swap(appsAdapter.tiles, i, j);
        appsAdapter.notifyItemMoved(i, j);
        homePrefs.persistOrder(appsAdapter.tiles);   // an explicit order now beats learned sorting
    }

    private boolean canUninstall(String pkg) {
        try {
            android.content.pm.ApplicationInfo ai = getPackageManager().getApplicationInfo(pkg, 0);
            return (ai.flags & (android.content.pm.ApplicationInfo.FLAG_SYSTEM
                    | android.content.pm.ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) == 0;
        } catch (Exception e) { return false; }
    }

    private void appInfo(String pkg) {
        try {
            startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    android.net.Uri.parse("package:" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) {}
    }

    private void toast(String msg) {
        try { android.widget.Toast.makeText(this, msg, android.widget.Toast.LENGTH_SHORT).show(); }
        catch (Exception ignored) {}
    }

    // ===== Adapters =====

    class HomeAdapter extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        final List<Row> data;
        HomeAdapter(List<Row> d) { data = new ArrayList<>(d); }

        @Override public int getItemViewType(int pos) { return data.get(pos).type; }

        @NonNull @Override public RecyclerView.ViewHolder onCreateViewHolder(@NonNull ViewGroup p, int vt) {
            if (vt == ROW_HERO) {
                View hero = buildHeroBand();
                RecyclerView.LayoutParams lp = new RecyclerView.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                lp.bottomMargin = dp(4);
                hero.setLayoutParams(lp);
                RecyclerView.ViewHolder vh = new RecyclerView.ViewHolder(hero) {};
                vh.setIsRecyclable(false);   // keep hero field refs stable
                return vh;
            }
            return newSectionVH(p.getContext());
        }

        @Override public void onBindViewHolder(@NonNull RecyclerView.ViewHolder vh, int pos) {
            Row r = data.get(pos);
            if (r.type == ROW_HERO) { updateWeatherUi(); return; }
            SectionVH s = (SectionVH) vh;
            Section sec = r.section;
            s.header.setText(sec.title.toUpperCase(Locale.getDefault()));
            if (sec.inputsRow) {
                s.action.setVisibility(View.VISIBLE);
                s.action.setText("SET UP");
                s.action.setOnClickListener(v -> CardFx.click(v, dp(12), accentNow, () -> {
                    try { startActivity(new Intent(LauncherActivity.this, InputsActivity.class)); }
                    catch (Exception ignored) {}
                }));
            } else {
                s.action.setVisibility(View.GONE);
                s.action.setOnClickListener(null);
            }
            if (sec.kind == Section.TILES) {
                TileAdapter a = new TileAdapter(sec.tiles);
                s.row.setAdapter(a);
                if (sec.appsRow) appsAdapter = a;   // keep the live shelf for reordering
            } else {
                // watch rows are always horizontal shelves, even when app rows are a grid
                if (!(s.row.getLayoutManager() instanceof LinearLayoutManager))
                    s.row.setLayoutManager(new com.sharttv.launcher.ui.InstantFocusLayoutManager(LauncherActivity.this,
                            RecyclerView.HORIZONTAL, false));
                s.row.setAdapter(new WatchAdapter(LauncherActivity.this, theme, sec.watch,
                        sec.kind == Section.MYLIST, watchListener));
            }
            if (sec.recent && focusRecent) {
                focusRecent = false;
                scrollHome(pos);
                focusCard(s.row, 0);
            } else if (sec.kind == Section.WATCH && focusRecent) {
                // land on what was just playing, like Google TV, when the row has that app
                int idx = indexOfLastApp(sec.watch);
                if (idx >= 0) { focusRecent = false; scrollHome(pos); focusCard(s.row, idx); }
            }
        }
        @Override public int getItemCount() { return data.size(); }
    }

    static class SectionVH extends RecyclerView.ViewHolder {
        final TextView header; final RecyclerView row; final TextView action;
        SectionVH(View v, TextView h, RecyclerView r, TextView a) { super(v); header = h; row = r; action = a; }
    }

    /** section = gothic header + accent rule, then a horizontal shelf of tiles. */
    private SectionVH newSectionVH(Context ctx) {
        LinearLayout colv = new LinearLayout(ctx);
        colv.setOrientation(LinearLayout.VERTICAL);
        colv.setLayoutParams(new RecyclerView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        LinearLayout headRow = new LinearLayout(ctx);
        headRow.setOrientation(LinearLayout.HORIZONTAL);
        headRow.setGravity(Gravity.CENTER_VERTICAL);
        headRow.setPadding(dp(4), dp(8), 0, dp(0));
        TextView h = new TextView(ctx);
        h.setTypeface(Fonts.display, Typeface.BOLD);
        h.setTextColor(theme.textColor);
        h.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        h.setLetterSpacing(0.14f);
        headRow.addView(h);
        View rule = new View(ctx);
        rule.setBackground(Glass.divider(Glass.withAlpha(theme.accentColor, 0x77)));
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(0, dp(14), 1f);
        rlp.setMargins(dp(16), 0, dp(6), 0);
        headRow.addView(rule, rlp);

        // "Set up" lives in the Inputs header: a visible way into naming each port, instead of
        // relying on people discovering the long-press.
        TextView action = new TextView(ctx);
        action.setTypeface(Fonts.body, Typeface.BOLD);
        action.setText("");
        action.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        action.setLetterSpacing(0.08f);
        action.setTextColor(theme.accentColor);
        action.setPadding(dp(12), dp(5), dp(12), dp(5));
        final float arad = dp(12);
        action.setBackground(Glass.card(theme.surfaceColor, theme.accentColor, false, arad));
        action.setFocusable(true);
        action.setVisibility(View.GONE);
        action.setOnFocusChangeListener((v, has) -> {
            v.setBackground(Glass.card(theme.surfaceColor, accentNow, has, arad));
            CardFx.focus(v, has, 1.08f, arad, accentNow, theme.focusAnimMs);
        });
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        alp.setMarginStart(dp(10));
        headRow.addView(action, alp);
        colv.addView(headRow);

        RecyclerView r = new RecyclerView(ctx);
        if ("grid".equals(theme.listStyle)) {
            r.setLayoutManager(new GridLayoutManager(ctx, gridSpans()));
        } else {
            r.setLayoutManager(new com.sharttv.launcher.ui.InstantFocusLayoutManager(
                ctx, RecyclerView.HORIZONTAL, false));
        }
        r.setClipToPadding(false);
        r.setClipChildren(false);
        colv.setClipChildren(false);
        r.setPadding(0, 0, 0, dp(2));
        colv.addView(r, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        return new SectionVH(colv, h, r, action);
    }

    class TileAdapter extends RecyclerView.Adapter<TileAdapter.VH> {
        final List<Tile> tiles;
        final int wDp, hDp;
        final boolean alwaysLabel;
        TileAdapter(List<Tile> t) { this(t, theme.tileWidthDp, theme.tileHeightDp, false); }
        TileAdapter(List<Tile> t, int wDp, int hDp) { this(t, wDp, hDp, false); }
        TileAdapter(List<Tile> t, int wDp, int hDp, boolean alwaysLabel) {
            tiles = t; this.wDp = wDp; this.hDp = hDp; this.alwaysLabel = alwaysLabel;
        }

        class VH extends RecyclerView.ViewHolder {
            FrameLayout card; ImageView img; TextView glyph; TextView label;
            LinearLayout cap; TextView capTitle, capSub; ImageView capBadge; TextView newTag;
            android.graphics.drawable.Drawable skin;
            VH(View v, FrameLayout c, ImageView i, TextView g, TextView l, LinearLayout cp, TextView ct, TextView cs, ImageView cb, TextView nt) {
                super(v); card = c; img = i; glyph = g; label = l; cap = cp; capTitle = ct; capSub = cs; capBadge = cb; newTag = nt;
            }
        }

        @NonNull @Override public VH onCreateViewHolder(@NonNull ViewGroup p, int vt) {
            Context c = p.getContext();
            LinearLayout wrap = new LinearLayout(c);
            wrap.setOrientation(LinearLayout.VERTICAL);
            wrap.setClipChildren(false);   // a focused card scales past this wrapper
            int w = dp(wDp);
            RecyclerView.LayoutParams wlp = new RecyclerView.LayoutParams(w, ViewGroup.LayoutParams.WRAP_CONTENT);
            wlp.setMargins(dp(7), dp(6), dp(7), dp(6));
            wrap.setLayoutParams(wlp);

            com.sharttv.launcher.ui.CardFrame card = new com.sharttv.launcher.ui.CardFrame(c);
            card.setLayoutParams(new LinearLayout.LayoutParams(w, dp(hDp)));
            float rad = dp(theme.cornerRadiusDp);
            card.setBackground(Glass.card(theme.surfaceColor, accentNow, false, rad));
            card.setRadius(rad);   // rounds itself; outline clipping drops out on focused cards here
            card.setTag(R.id.tag_wfx_surface, Boolean.TRUE);
            card.setTag(WeatherView.OCCLUDE);
            card.setFocusable(true);
            card.setFocusableInTouchMode(true);
            card.setDefaultFocusHighlightEnabled(false);   // its square highlight showed in the rounded corners

            ImageView img = new ImageView(c);
            img.setScaleType(ImageView.ScaleType.CENTER_CROP);
            card.addView(img, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

            TextView glyph = new TextView(c);   // for inputs/settings: a centered gothic label
            glyph.setTypeface(Fonts.display, Typeface.BOLD);
            glyph.setTextColor(theme.textColor);
            glyph.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
            glyph.setGravity(Gravity.CENTER);
            glyph.setLetterSpacing(0.05f);
            glyph.setPadding(dp(10), dp(6), dp(10), dp(6));
            glyph.setMaxLines(2);
            glyph.setEllipsize(TextUtils.TruncateAt.END);
            // shrink long names to fit instead of spilling out of the card
            glyph.setAutoSizeTextTypeUniformWithConfiguration(10, 20, 1, TypedValue.COMPLEX_UNIT_SP);
            card.addView(glyph, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

            // name lives INSIDE the card on a soft scrim and fades in on focus (stock Google TV
            // behavior) — an external label row cost ~22dp under every card.
            TextView label = new TextView(c);
            label.setTypeface(Fonts.body, Typeface.BOLD);
            label.setTextColor(theme.textColor);
            label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            label.setMaxLines(1);
            label.setEllipsize(TextUtils.TruncateAt.END);
            label.setPadding(dp(10), dp(14), dp(10), dp(6));
            label.setBackground(new android.graphics.drawable.GradientDrawable(
                    android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                    new int[]{0x00000000, 0xCC000000}));
            label.setAlpha(0f);
            card.addView(label, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));

            // caption for cards with bespoke art: title + small caption, bottom-left on a scrim
            LinearLayout cap = new LinearLayout(c);
            cap.setOrientation(LinearLayout.VERTICAL);
            cap.setGravity(Gravity.BOTTOM | Gravity.START);
            cap.setPadding(dp(12), dp(8), dp(12), dp(9));
            cap.setBackground(new android.graphics.drawable.GradientDrawable(
                    android.graphics.drawable.GradientDrawable.Orientation.BL_TR,
                    new int[]{0xE6000000, 0x66000000, 0x00000000}));
            TextView capTitle = new TextView(c);
            capTitle.setTypeface(Fonts.display, Typeface.BOLD);
            capTitle.setTextColor(0xFFF4ECDC);
            capTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
            capTitle.setLetterSpacing(0.06f);
            capTitle.setMaxLines(2);
            capTitle.setEllipsize(TextUtils.TruncateAt.END);
            capTitle.setAutoSizeTextTypeUniformWithConfiguration(11, 14, 1, TypedValue.COMPLEX_UNIT_SP);
            capTitle.setShadowLayer(dp(6), 0, dp(1), 0xCC000000);
            TextView capSub = new TextView(c);
            capSub.setTypeface(Fonts.body, Typeface.BOLD);
            capSub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
            capSub.setLetterSpacing(0.16f);
            capSub.setSingleLine(true);
            capSub.setEllipsize(TextUtils.TruncateAt.END);
            capSub.setShadowLayer(dp(4), 0, dp(1), 0xCC000000);
            LinearLayout titleRow = new LinearLayout(c);
            titleRow.setOrientation(LinearLayout.HORIZONTAL);
            titleRow.setGravity(Gravity.CENTER_VERTICAL);
            ImageView capBadge = new ImageView(c);
            capBadge.setScaleType(ImageView.ScaleType.FIT_CENTER);
            Glass.clipRound(capBadge, dp(4));
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(dp(18), dp(18));
            blp.setMarginEnd(dp(7));
            titleRow.addView(capBadge, blp);
            titleRow.addView(capTitle, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            cap.addView(titleRow);
            cap.addView(capSub);
            card.addView(cap, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

            // "NEW" chip on apps installed in the last two weeks that haven't been opened yet
            TextView newTag = new TextView(c);
            newTag.setText("NEW");
            newTag.setTypeface(Fonts.body, Typeface.BOLD);
            newTag.setTextColor(theme.bgColor);
            newTag.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
            newTag.setLetterSpacing(0.14f);
            newTag.setGravity(Gravity.CENTER);
            newTag.setPadding(dp(7), dp(3), dp(7), dp(3));
            android.graphics.drawable.GradientDrawable nbg = new android.graphics.drawable.GradientDrawable();
            nbg.setColor(theme.accentColor);
            nbg.setCornerRadius(dp(10));
            newTag.setBackground(nbg);
            FrameLayout.LayoutParams nlp = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                    Gravity.TOP | Gravity.END);
            nlp.setMargins(0, dp(8), dp(8), 0);
            newTag.setVisibility(View.GONE);
            card.addView(newTag, nlp);

            wrap.addView(card);
            return new VH(wrap, card, img, glyph, label, cap, capTitle, capSub, capBadge, newTag);
        }

        @Override public void onBindViewHolder(@NonNull VH vh, int pos) {
            final Tile t = tiles.get(pos);
            vh.card.setTag(R.id.tag_wfx_key, t.key);
            final float rad = dp(theme.cornerRadiusDp);
            vh.label.setText(t.label);
            boolean showName = t.kind == Tile.Kind.APP && t.art == 0;   // art cards carry a caption
            vh.label.setAlpha(alwaysLabel && showName ? 1f : 0f);
            vh.cap.setVisibility(t.art != 0 ? View.VISIBLE : View.GONE);
            if (t.art != 0) {
                vh.img.setImageResource(t.art);
                vh.glyph.setText("");
                vh.capTitle.setText(t.label);
                vh.capSub.setText(t.sub.toUpperCase(java.util.Locale.US));
                vh.capSub.setTextColor(accentNow);
                vh.capSub.setVisibility(t.sub.isEmpty() ? View.GONE : View.VISIBLE);
                vh.capBadge.setImageDrawable(t.badge);
                vh.capBadge.setVisibility(t.badge != null ? View.VISIBLE : View.GONE);
            } else if (t.kind == Tile.Kind.APP && t.icon != null) {
                vh.img.setImageDrawable(t.icon);
                vh.glyph.setText("");
            } else {
                vh.img.setImageDrawable(null);
                vh.glyph.setText(t.label);   // gothic centered label for inputs/settings
            }
            final boolean fullBleed = t.art != 0 || (t.kind == Tile.Kind.APP && t.icon != null);
            // full-bleed cards have no glass behind them (nothing would show but its corners)
            vh.card.setBackground(fullBleed ? null : Glass.card(theme.surfaceColor, accentNow, false, rad));
            // organic weather treatment baked into every card (frost/rain/warm glow), kept subtle
            vh.skin = theme.weather && !theme.weatherFx && curWx != null && curWx.valid()
                    ? new WeatherSkin(curWx.category, curWx.intensity, curWx.isFreezing(), Glass.D).radius(rad) : null;
            vh.card.setForeground(vh.skin);
            vh.newTag.setVisibility(t.isNew ? View.VISIBLE : View.GONE);
            ((com.sharttv.launcher.ui.CardFrame) vh.card).setRing(vh.card.isFocused(), accentNow);
            vh.card.setOnClickListener(v -> CardFx.click(v, rad, accentNow, () -> {
                vh.newTag.setVisibility(View.GONE);
                launchTile(t);
            }));
            if (t.kind == Tile.Kind.INPUT) {
                // long-press OK: name this input and pick its card ("Steam Deck", "Mac mini", ...)
                vh.card.setOnLongClickListener(v -> {
                    try {
                        backFromOwnScreen = true;
                        startActivity(new Intent(LauncherActivity.this, InputEditActivity.class)
                                .putExtra(InputEditActivity.EXTRA_ID, t.key)
                                .putExtra(InputEditActivity.EXTRA_PORT, t.port)
                                .putExtra(InputEditActivity.EXTRA_PORT_ART, t.portArt));
                    } catch (Exception ignored) {}
                    return true;
                });
            } else if (t.kind == Tile.Kind.APP) {
                // long-press OK: open / save / move / hide / app info / uninstall
                vh.card.setOnLongClickListener(v -> {
                    showAppMenu(t);
                    return true;
                });
            } else vh.card.setOnLongClickListener(null);
            vh.card.setOnFocusChangeListener((v, has) -> {
                int ring = (theme.weather && curWx != null && curWx.isFreezing())
                        ? Color.parseColor("#9FE8FF") : accentNow;
                if (!fullBleed) v.setBackground(Glass.card(theme.surfaceColor, ring, has, rad));
                // the ring sits ABOVE the art (the background one is hidden under full-bleed images)
                ((com.sharttv.launcher.ui.CardFrame) v).setRing(has, ring);
                CardFx.focus(v, has, theme.focusScale ? theme.focusScaleAmount : 1f, rad, ring, theme.focusAnimMs);
                vh.label.animate().alpha((has || alwaysLabel) && showName ? 1f : 0f).setDuration(theme.focusAnimMs).start();
            });
        }
        @Override public int getItemCount() { return tiles.size(); }
    }
}
