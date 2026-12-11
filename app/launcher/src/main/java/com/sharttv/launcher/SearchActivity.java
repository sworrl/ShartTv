package com.sharttv.launcher;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.CardFrame;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import com.sharttv.launcher.weather.Loc;
import com.sharttv.launcher.weather.TimeSky;
import com.sharttv.launcher.weather.WeatherEngine;
import com.sharttv.launcher.weather.WeatherView;
import com.sharttv.launcher.weather.Wx;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Search: one field over apps, inputs, My List and Continue watching (plus the settings shortcuts).
 * Local and instant; no query leaves the TV. On a remote, OK opens the TV's own keyboard, BACK hides
 * it, DOWN drops into the results. Opening a result closes search so BACK from the app lands home.
 */
public class SearchActivity extends Activity {

    private Theme t;
    private EditText field;
    private RecyclerView list;
    private TextView empty;
    private ResultAdapter adapter;
    private final List<Item> all = new ArrayList<>();
    private final List<Item> shown = new ArrayList<>();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean appsLoaded;

    private int dp(float v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v,
                getResources().getDisplayMetrics());
    }

    static class Item {
        String title, sub, type, key;
        Drawable icon;
        Runnable action;
        boolean suggested;

        boolean matches(String q) {
            if (q.isEmpty()) return true;
            String hay = ((title == null ? "" : title) + " " + (sub == null ? "" : sub) + " "
                    + (key == null ? "" : key)).toLowerCase(Locale.US);
            return hay.contains(q);
        }
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        Fonts.load(this);
        Glass.init(this);
        t = Theme.load(this);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(t.bgColor));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(t.bgColor);

        WeatherEngine we = new WeatherEngine(this);
        Wx wx = we.readCachedWx();
        Loc loc = we.readCachedLoc();
        WeatherView sky = new WeatherView(this);
        if (wx != null) sky.setWeather(wx);
        sky.setTint(TimeSky.weatherAdjust(TimeSky.now(loc).tint, wx));
        root.addView(sky, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(64), dp(30), dp(64), dp(22));
        root.addView(col, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        TextView title = new TextView(this);
        title.setTypeface(Fonts.display, Typeface.BOLD);
        title.setText("SEARCH");
        title.setTextColor(t.textColor);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24);
        title.setLetterSpacing(0.2f);
        col.addView(title);

        final FrameLayout fieldWrap = new FrameLayout(this);
        final float frad = dp(16);
        fieldWrap.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, frad));
        Glass.clipRound(fieldWrap, frad);
        fieldWrap.setTag(WeatherView.OCCLUDE);
        field = new EditText(this);
        field.setHint("Apps, inputs, My List, Continue watching");
        field.setHintTextColor(Glass.withAlpha(t.textDimColor, 0xC0));
        field.setTextColor(t.textColor);
        field.setTypeface(Fonts.body);
        field.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        field.setSingleLine(true);
        field.setBackground(null);
        field.setPadding(dp(20), dp(12), dp(20), dp(12));
        field.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        field.setInputType(InputType.TYPE_CLASS_TEXT);
        fieldWrap.addView(field, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER_VERTICAL));
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(62));
        flp.topMargin = dp(12);
        col.addView(fieldWrap, flp);
        field.setOnFocusChangeListener((v, has) ->
                fieldWrap.setBackground(Glass.card(t.surfaceColor, t.accentColor, has, frad)));

        TextView hint = new TextView(this);
        hint.setTypeface(Fonts.body);
        hint.setText("Type to filter  ·  OK opens  ·  BACK closes");
        hint.setTextColor(t.textDimColor);
        hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        hint.setMaxLines(1);
        hint.setEllipsize(TextUtils.TruncateAt.END);
        hint.setLetterSpacing(0.06f);
        hint.setPadding(dp(4), dp(6), 0, dp(8));
        col.addView(hint);

        FrameLayout listWrap = new FrameLayout(this);
        listWrap.setClipChildren(false);
        list = new RecyclerView(this);
        list.setLayoutManager(new LinearLayoutManager(this, RecyclerView.VERTICAL, false));
        list.setClipChildren(false);
        list.setClipToPadding(false);
        list.setPadding(0, dp(2), 0, dp(8));
        adapter = new ResultAdapter();
        list.setAdapter(adapter);
        listWrap.addView(list, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        empty = new TextView(this);
        empty.setTypeface(Fonts.body);
        empty.setTextColor(t.textColor);
        empty.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        empty.setGravity(Gravity.CENTER);
        empty.setMaxLines(4);
        empty.setEllipsize(TextUtils.TruncateAt.END);
        empty.setPadding(dp(40), 0, dp(40), 0);
        empty.setAlpha(0.85f);
        empty.setVisibility(View.GONE);
        listWrap.addView(empty, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        col.addView(listWrap, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);

        field.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { refresh(); }
            @Override public void afterTextChanged(Editable s) {}
        });
        field.setOnKeyListener((v, code, e) -> {
            if (e.getAction() == KeyEvent.ACTION_DOWN && code == KeyEvent.KEYCODE_DPAD_DOWN) {
                focusFirstResult();
                return true;
            }
            return false;
        });

        loadQuickItems();
        loadApps();

        field.requestFocus();
        field.postDelayed(() -> {
            try {
                InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                if (imm != null) imm.showSoftInput(field, InputMethodManager.SHOW_IMPLICIT);
            } catch (Exception ignored) {}
        }, 300);
    }

    // ---------- index ----------

    private void loadQuickItems() {
        WatchStore store = new WatchStore(this);
        for (Playback p : WatchNext.read(this)) add(watchItem(p, "RESUME", true));
        for (Playback p : store.myList()) add(watchItem(p, "MY LIST", false));

        for (Tile in : Repo.inputs(this, t)) {
            Item it = new Item();
            it.title = in.label;
            it.sub = in.port.isEmpty() ? "Input" : in.port;
            it.type = "INPUT";
            it.key = in.key;
            it.icon = in.art != 0 ? art(in.art) : in.icon;
            final Intent launch = in.launch;
            it.action = () -> {
                new UsageStore(SearchActivity.this).record("input:" + in.key);
                try { if (launch != null) startActivity(launch); } catch (Exception ignored) {}
            };
            add(it);
        }
        for (Tile st : Repo.settings(this, t)) {
            Item it = new Item();
            it.title = st.label;
            it.sub = "Settings";
            it.type = "SETTING";
            final Intent launch = st.launch;
            it.action = () -> {
                try { if (launch != null) startActivity(launch); } catch (Exception ignored) {}
            };
            add(it);
        }
        refresh();
    }

    private void loadApps() {
        new Thread(() -> {
            final List<Tile> apps;
            try { apps = Repo.apps(SearchActivity.this, t); }
            catch (Throwable e) {
                ui.post(() -> { appsLoaded = true; refresh(); });
                return;
            }
            ui.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                for (Tile tile : apps) {
                    Item it = new Item();
                    it.title = tile.label;
                    it.sub = tile.key;
                    it.type = "APP";
                    it.key = tile.key;
                    it.icon = tile.icon;
                    final Intent launch = tile.launch;
                    it.action = () -> {
                        new UsageStore(SearchActivity.this).record("app:" + tile.key);
                        new HomePrefs(SearchActivity.this).markSeen(tile.key);
                        try { if (launch != null) startActivity(launch); } catch (Exception ignored) {}
                    };
                    all.add(it);
                }
                appsLoaded = true;
                refresh();
            });
        }, "search-apps").start();
    }

    private Item watchItem(Playback p, String type, boolean suggested) {
        Item it = new Item();
        it.title = p.title;
        String meta = p.meta();
        it.sub = (p.appLabel == null ? "" : p.appLabel) + (meta.isEmpty() ? "" : "  ·  " + meta);
        it.type = type;
        it.key = p.id;
        try { it.icon = getPackageManager().getApplicationIcon(p.pkg); } catch (Exception ignored) {}
        it.suggested = suggested;
        it.action = () -> {
            new UsageStore(SearchActivity.this).record("app:" + p.pkg);
            Intent i = WatchNext.launchIntent(SearchActivity.this, p);
            if (i != null) try { startActivity(i); } catch (Exception ignored) {}
        };
        return it;
    }

    private void add(Item it) {
        if (it.title != null && !it.title.isEmpty()) all.add(it);
    }

    private Drawable art(int res) {
        try { return getResources().getDrawable(res, getTheme()); } catch (Exception e) { return null; }
    }

    // ---------- filtering ----------

    private void refresh() {
        String q = field == null ? "" : field.getText().toString().trim().toLowerCase(Locale.US);
        shown.clear();
        for (Item it : all) {
            if (q.isEmpty() && !it.suggested) continue;
            if (!it.matches(q)) continue;
            shown.add(it);
            if (shown.size() >= 40) break;
        }
        if (adapter != null) adapter.notifyDataSetChanged();
        if (empty != null) {
            boolean none = shown.isEmpty();
            empty.setVisibility(none ? View.VISIBLE : View.GONE);
            if (none) {
                empty.setText(q.isEmpty()
                        ? (appsLoaded ? "Nothing to resume yet. Type an app name."
                                      : "Looking through your apps…")
                        : "No matches for \u201C" + q + "\u201D");
            }
        }
        list.scrollToPosition(0);
    }

    private void focusFirstResult() {
        if (shown.isEmpty()) return;
        list.post(() -> {
            RecyclerView.ViewHolder vh = list.findViewHolderForAdapterPosition(0);
            if (vh != null) vh.itemView.requestFocus();
        });
    }

    @Override public void onBackPressed() {
        // let the TV keyboard take the first BACK; then close search
        super.onBackPressed();
    }

    // ---------- rows ----------

    class ResultAdapter extends RecyclerView.Adapter<ResultAdapter.VH> {

        class VH extends RecyclerView.ViewHolder {
            final CardFrame card;
            final ImageView icon;
            final TextView title, sub, type;
            VH(View v, CardFrame c, ImageView i, TextView ti, TextView su, TextView ty) {
                super(v); card = c; icon = i; title = ti; sub = su; type = ty;
            }
        }

        @NonNull @Override public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            final float rad = dp(12);
            CardFrame card = new CardFrame(SearchActivity.this);
            card.setRadius(rad);
            card.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
            card.setTag(WeatherView.OCCLUDE);
            card.setFocusable(true);
            card.setFocusableInTouchMode(true);
            card.setDefaultFocusHighlightEnabled(false);

            LinearLayout row = new LinearLayout(SearchActivity.this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(16), dp(8), dp(16), dp(8));
            card.addView(row, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

            ImageView icon = new ImageView(SearchActivity.this);
            icon.setScaleType(ImageView.ScaleType.FIT_CENTER);
            LinearLayout.LayoutParams ilp = new LinearLayout.LayoutParams(dp(34), dp(34));
            ilp.setMarginEnd(dp(14));
            row.addView(icon, ilp);

            LinearLayout text = new LinearLayout(SearchActivity.this);
            text.setOrientation(LinearLayout.VERTICAL);
            TextView title = new TextView(SearchActivity.this);
            title.setTypeface(Fonts.body, Typeface.BOLD);
            title.setTextColor(t.textColor);
            title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            title.setMaxLines(1);
            title.setEllipsize(TextUtils.TruncateAt.END);
            title.setAutoSizeTextTypeUniformWithConfiguration(12, 16, 1, TypedValue.COMPLEX_UNIT_SP);
            TextView sub = new TextView(SearchActivity.this);
            sub.setTypeface(Fonts.body);
            sub.setTextColor(t.textDimColor);
            sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
            sub.setSingleLine(true);
            sub.setEllipsize(TextUtils.TruncateAt.END);
            text.addView(title);
            text.addView(sub);
            row.addView(text, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            TextView type = new TextView(SearchActivity.this);
            type.setTypeface(Fonts.body, Typeface.BOLD);
            type.setTextColor(t.accentColor);
            type.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
            type.setMaxLines(1);
            type.setLetterSpacing(0.14f);
            type.setPadding(dp(8), dp(3), dp(8), dp(3));
            GradientDrawable chip = new GradientDrawable();
            chip.setCornerRadius(dp(9));
            chip.setColor(Glass.withAlpha(t.accentColor, 0x22));
            type.setBackground(chip);
            LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            tlp.setMarginStart(dp(10));
            row.addView(type, tlp);

            RecyclerView.LayoutParams lp = new RecyclerView.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMargins(0, dp(3), 0, dp(3));
            card.setLayoutParams(lp);
            VH vh = new VH(card, card, icon, title, sub, type);
            vh.itemView.setLayoutParams(lp);
            return vh;
        }

        @Override public void onBindViewHolder(@NonNull VH vh, int pos) {
            final Item it = shown.get(pos);
            final float rad = dp(12);
            vh.icon.setImageDrawable(it.icon);
            vh.icon.setVisibility(it.icon == null ? View.GONE : View.VISIBLE);
            vh.title.setText(it.title);
            vh.sub.setText(it.sub == null ? "" : it.sub);
            vh.sub.setVisibility(it.sub == null || it.sub.isEmpty() ? View.GONE : View.VISIBLE);
            vh.type.setText(it.type);
            vh.card.setOnClickListener(v -> CardFx.click(v, rad, t.accentColor, () -> {
                if (it.action != null) it.action.run();
                finish();
            }));
            vh.card.setOnFocusChangeListener((v, has) -> {
                ((CardFrame) v).setRing(has, t.accentColor);
                CardFx.focus(v, has, 1.01f, rad, t.accentColor, t.focusAnimMs);
                vh.title.setTextColor(has ? t.accentColor : t.textColor);
            });
            vh.card.setOnKeyListener((v, code, e) -> {
                if (e.getAction() == KeyEvent.ACTION_DOWN && code == KeyEvent.KEYCODE_DPAD_UP
                        && pos == 0) {
                    field.requestFocus();
                    return true;
                }
                return false;
            });
        }

        @Override public int getItemCount() { return shown.size(); }
    }
}
