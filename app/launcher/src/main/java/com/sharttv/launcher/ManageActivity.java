package com.sharttv.launcher;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import com.sharttv.launcher.weather.Loc;
import com.sharttv.launcher.weather.WeatherEngine;
import com.sharttv.launcher.weather.WeatherView;
import com.sharttv.launcher.weather.Wx;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Manage home: reorder / rename / hide home rows, and reorder / hide / uninstall apps. Changes save
 * immediately; the home reads the same per-profile HomePrefs when it resumes. Reached from
 * Appearance > Home layout (and the app card menu on the home).
 */
public class ManageActivity extends Activity {

    private Theme t;
    private HomePrefs hp;
    private FrameLayout host;
    private LinearLayout pane;
    private TextView tabRows, tabApps;
    private int tab = 0;
    private List<Tile> appList;
    private String focusTag;

    private int dp(float v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v,
                getResources().getDisplayMetrics());
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        Fonts.load(this);
        Glass.init(this);
        t = Theme.load(this);
        hp = new HomePrefs(this);
        WeatherEngine we = new WeatherEngine(this);
        Wx wx = we.readCachedWx();
        Loc loc = we.readCachedLoc();

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(t.bgColor);
        WeatherView sky = new WeatherView(this);
        if (wx != null) sky.setWeather(wx);
        root.addView(sky, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        host = root;

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(46), dp(24), dp(46), dp(20));

        TextView title = new TextView(this);
        title.setTypeface(Fonts.display, Typeface.BOLD);
        title.setText("MANAGE HOME");
        title.setTextColor(t.textColor);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        title.setLetterSpacing(0.12f);
        col.addView(title);

        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setPadding(0, dp(10), 0, dp(6));
        tabRows = tabPill("Rows & Play Store card", 0);
        tabApps = tabPill("Apps", 1);
        tabs.addView(tabRows);
        tabs.addView(tabApps);
        col.addView(tabs);

        FrameLayout panel = new FrameLayout(this);
        float rad = dp(20);
        panel.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setClipToPadding(false);
        pane = new LinearLayout(this);
        pane.setOrientation(LinearLayout.VERTICAL);
        pane.setPadding(dp(24), dp(12), dp(24), dp(18));
        sv.addView(pane);
        panel.addView(sv, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        col.addView(panel, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(col, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        rebuild();
    }

    @Override protected void onResume() {
        super.onResume();
        if (pane != null) { appList = null; rebuild(); }
    }

    private TextView tabPill(String text, final int which) {
        final TextView p = new TextView(this);
        p.setTypeface(Fonts.body, Typeface.BOLD);
        p.setText(text);
        p.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        p.setLetterSpacing(0.04f);
        p.setGravity(Gravity.CENTER);
        p.setPadding(dp(18), dp(8), dp(18), dp(8));
        p.setFocusable(true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMarginEnd(dp(10));
        p.setLayoutParams(lp);
        p.setOnClickListener(v -> CardFx.click(v, dp(18), t.accentColor, () -> { tab = which; rebuild(); }));
        p.setOnFocusChangeListener((v, has) -> {
            styleTab((TextView) v, which == tab, has);
            CardFx.focus(v, has, 1.06f, dp(18), t.accentColor, t.focusAnimMs);
        });
        return p;
    }

    private void styleTab(TextView p, boolean selected, boolean focused) {
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(18));
        g.setColor(selected ? Glass.withAlpha(t.accentColor, 0x40) : Glass.withAlpha(t.surfaceColor, 0xB0));
        g.setStroke(dp(focused ? 2.5f : 1), focused ? t.accentColor
                : selected ? Glass.withAlpha(t.accentColor, 0xA0) : Glass.withAlpha(t.textColor, 0x30));
        p.setBackground(g);
        p.setTextColor(selected || focused ? t.accentColor : t.textColor);
    }

    private void rebuild() {
        if (pane == null) return;
        styleTab(tabRows, tab == 0, tabRows.hasFocus());
        styleTab(tabApps, tab == 1, tabApps.hasFocus());
        pane.removeAllViews();
        if (tab == 0) buildRowsTab(); else buildAppsTab();
        pane.post(() -> {
            View f = getCurrentFocus();
            if (f == null || !f.isAttachedToWindow()) focusFirst(pane);
        });
    }

    private boolean focusFirst(View v) {
        if (v == null) return false;
        if (v.isFocusable() && v.getVisibility() == View.VISIBLE && v.isEnabled()) {
            if (v.requestFocus()) return true;
        }
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) if (focusFirst(g.getChildAt(i))) return true;
        }
        return false;
    }

    // ---------- rows ----------

    private static String defaultRowName(Activity a, String key) {
        switch (key) {
            case HomePrefs.ROW_HERO: return "Weather card";
            case HomePrefs.ROW_WATCH: return a.getString(R.string.continue_watching);
            case HomePrefs.ROW_RECENT: return a.getString(R.string.recent);
            case HomePrefs.ROW_MYLIST: return a.getString(R.string.my_list);
            case HomePrefs.ROW_INPUTS: return a.getString(R.string.inputs);
            case HomePrefs.ROW_APPS: return a.getString(R.string.apps);
            default: return key;
        }
    }

    private void buildRowsTab() {
        hint("Reorder, rename or hide what the home shows. Changes apply when you go back.");
        List<String> order = hp.rowOrder();
        for (int i = 0; i < order.size(); i++) addRowItem(order.get(i), i, order.size());

        label("Play Store card");
        final TextView ps = pill("Featured Play Store card: " + (hp.showPlayStoreCard() ? "On" : "Off"));
        ps.setOnClickListener(v -> CardFx.click(v, dp(18), t.accentColor, () -> {
            hp.setShowPlayStoreCard(!hp.showPlayStoreCard());
            rebuild();
        }));
        pane.addView(ps);
        hint("When on, the Play Store is pinned at the front of the Featured strip beside the weather card — "
                + "the quickest way to install another app.");
    }

    private void addRowItem(final String key, final int index, final int count) {
        final boolean hidden = hp.isRowHidden(key);
        String custom = hp.rowName(key);
        String base = defaultRowName(this, key);
        final String name = custom != null ? custom : base;
        String sub = (custom != null ? base + "  ·  " : "") + (hidden ? "Hidden" : "Shown")
                + "  ·  " + (index + 1) + " of " + count;
        View item = item(name, sub, null, "row:" + key);
        item.setOnClickListener(v -> CardFx.click(v, dp(14), t.accentColor, () -> {
            List<String> labels = new ArrayList<>();
            List<Runnable> runs = new ArrayList<>();
            labels.add("Rename…");
            runs.add(() -> promptRename(key));
            if (index > 0) {
                labels.add("Move up");
                runs.add(() -> moveRow(key, -1));
            }
            if (index < count - 1) {
                labels.add("Move down");
                runs.add(() -> moveRow(key, 1));
            }
            labels.add(hidden ? "Show row" : "Hide row");
            runs.add(() -> { hp.setRowHidden(key, !hidden); rebuild(); });
            MenuOverlay.show(host, t, name, sub, labels, runs, () -> {});
        }));
        pane.addView(item);
    }

    private void moveRow(String key, int dir) {
        List<String> order = hp.rowOrder();
        int i = order.indexOf(key), j = i + dir;
        if (i < 0 || j < 0 || j >= order.size()) return;
        Collections.swap(order, i, j);
        hp.persistRowOrder(order);
        rebuild();
    }

    private void promptRename(final String key) {
        final EditText et = new EditText(this);
        et.setSingleLine(true);
        et.setTypeface(Fonts.body);
        et.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        String cur = hp.rowName(key);
        et.setText(cur != null ? cur : defaultRowName(this, key));
        et.setSelectAllOnFocus(true);
        int pad = dp(14);
        et.setPadding(pad, pad, pad, pad);
        new AlertDialog.Builder(this)
                .setTitle("Name this row")
                .setView(et)
                .setPositiveButton("Save", (d, w) -> {
                    String s = et.getText().toString().trim();
                    hp.setRowName(key, s.isEmpty() || s.equalsIgnoreCase(defaultRowName(this, key)) ? null : s);
                    rebuild();
                })
                .setNegativeButton("Cancel", (d, w) -> rebuild())
                .show();
    }

    // ---------- apps ----------

    private void buildAppsTab() {
        hint("Reorder, hide or uninstall apps. The order here is the order of the APPS row on the home.");
        label("Installed apps");
        if (appList == null) appList = orderedApps();
        for (int i = 0; i < appList.size(); i++) addAppItem(i);
    }

    /** All launchable apps, owner's arranged ones first, then the rest alphabetically. */
    private List<Tile> orderedApps() {
        List<Tile> all = Repo.apps(this, t);
        final List<String> order = hp.order();
        final Map<String, Integer> idx = new HashMap<>();
        for (int i = 0; i < order.size(); i++) idx.put(order.get(i), i);
        Collections.sort(all, new Comparator<Tile>() {
            @Override public int compare(Tile a, Tile b) {
                Integer ia = idx.get(a.key), ib = idx.get(b.key);
                if (ia != null && ib != null) return Integer.compare(ia, ib);
                if (ia != null) return -1;
                if (ib != null) return 1;
                return a.label.compareToIgnoreCase(b.label);
            }
        });
        return all;
    }

    private void addAppItem(final int index) {
        final Tile a = appList.get(index);
        final boolean hidden = hp.isHidden(a.key);
        String sub = hidden ? "Hidden from home" : "Shown in APPS";
        View item = item(a.label, sub, a.icon, "app:" + a.key);
        item.setOnClickListener(v -> CardFx.click(v, dp(14), t.accentColor, () -> {
            List<String> labels = new ArrayList<>();
            List<Runnable> runs = new ArrayList<>();
            if (index > 0) {
                labels.add("Move up");
                runs.add(() -> { Collections.swap(appList, index, index - 1); hp.persistOrder(appList); rebuild(); });
            }
            if (index < appList.size() - 1) {
                labels.add("Move down");
                runs.add(() -> { Collections.swap(appList, index, index + 1); hp.persistOrder(appList); rebuild(); });
            }
            labels.add(hidden ? "Show on home" : "Hide from home");
            runs.add(() -> {
                if (hidden) hp.show(a.key); else hp.hide(a.key);
                rebuild();
            });
            if (canUninstall(a.key)) {
                labels.add("Uninstall");
                runs.add(() -> {
                    try {
                        startActivity(new Intent(Intent.ACTION_DELETE,
                                android.net.Uri.parse("package:" + a.key))
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    } catch (Exception ignored) {}
                });
            }
            labels.add("App info");
            runs.add(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            android.net.Uri.parse("package:" + a.key))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception ignored) {}
            });
            MenuOverlay.show(host, t, a.label, a.key, labels, runs, () -> {});
        }));
        pane.addView(item);
    }

    private boolean canUninstall(String pkg) {
        try {
            android.content.pm.ApplicationInfo ai = getPackageManager().getApplicationInfo(pkg, 0);
            return (ai.flags & (android.content.pm.ApplicationInfo.FLAG_SYSTEM
                    | android.content.pm.ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) == 0;
        } catch (Exception e) { return false; }
    }

    // ---------- widgets ----------

    private void label(String s) {
        TextView tv = new TextView(this);
        tv.setTypeface(Fonts.body, Typeface.BOLD);
        tv.setText(s.toUpperCase(java.util.Locale.getDefault()));
        tv.setLetterSpacing(0.08f);
        tv.setTextColor(t.accentColor);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        tv.setPadding(0, dp(14), 0, dp(6));
        pane.addView(tv);
    }

    private void hint(String s) {
        TextView tv = new TextView(this);
        tv.setTypeface(Fonts.body);
        tv.setText(s);
        tv.setTextColor(t.textDimColor);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        tv.setLineSpacing(0, 1.12f);
        tv.setPadding(0, dp(4), dp(8), dp(6));
        pane.addView(tv);
    }

    private TextView pill(String text) {
        final TextView p = new TextView(this);
        p.setTypeface(Fonts.body, Typeface.BOLD);
        p.setText(text);
        p.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        p.setGravity(Gravity.CENTER);
        p.setMaxLines(1);
        p.setEllipsize(TextUtils.TruncateAt.END);
        p.setPadding(dp(18), dp(8), dp(18), dp(8));
        p.setFocusable(true);
        final float rad = dp(18);
        p.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
        p.setOnFocusChangeListener((v, has) -> {
            v.setBackground(Glass.card(t.surfaceColor, t.accentColor, has, rad));
            p.setTextColor(has ? t.accentColor : t.textColor);
            CardFx.focus(v, has, 1.06f, rad, t.accentColor, t.focusAnimMs);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, dp(2), 0, dp(2));
        p.setLayoutParams(lp);
        return p;
    }

    /** One focusable list row: optional app icon, title, subtitle. */
    private View item(String title, String sub, Drawable icon, String tag) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setFocusable(true);
        row.setTag(tag);
        row.setPadding(dp(14), dp(8), dp(14), dp(8));
        final float rad = dp(14);
        row.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
        if (icon != null) {
            ImageView iv = new ImageView(this);
            iv.setImageDrawable(icon);
            LinearLayout.LayoutParams ilp = new LinearLayout.LayoutParams(dp(34), dp(34));
            ilp.setMarginEnd(dp(14));
            row.addView(iv, ilp);
        }
        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        TextView tv = new TextView(this);
        tv.setTypeface(Fonts.display, Typeface.BOLD);
        tv.setText(title);
        tv.setTextColor(t.textColor);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        tv.setMaxLines(1);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setAutoSizeTextTypeUniformWithConfiguration(11, 16, 1, TypedValue.COMPLEX_UNIT_SP);
        texts.addView(tv);
        TextView st = new TextView(this);
        st.setTypeface(Fonts.body);
        st.setText(sub);
        st.setTextColor(t.textDimColor);
        st.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        st.setMaxLines(1);
        st.setEllipsize(TextUtils.TruncateAt.END);
        texts.addView(st);
        row.addView(texts, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        row.setOnFocusChangeListener((v, has) -> {
            row.setBackground(Glass.card(t.surfaceColor, t.accentColor, has, rad));
            tv.setTextColor(has ? t.accentColor : t.textColor);
            CardFx.focus(v, has, 1.03f, rad, t.accentColor, t.focusAnimMs);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, dp(3), 0, dp(3));
        row.setLayoutParams(lp);
        return row;
    }
}
