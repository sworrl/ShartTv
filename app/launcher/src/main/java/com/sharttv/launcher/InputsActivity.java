package com.sharttv.launcher;

import android.app.Activity;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.CardFrame;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import com.sharttv.launcher.weather.Loc;
import com.sharttv.launcher.weather.TimeSky;
import com.sharttv.launcher.weather.WeatherEngine;
import com.sharttv.launcher.weather.WeatherView;
import com.sharttv.launcher.weather.Wx;
import java.util.List;

/**
 * Set up inputs: one row per HDMI/AV port with what the household called it and the card it uses.
 * OK opens the name-and-card editor for that port; the list refreshes on return. This is the
 * visible front door to the same store the home's long-press editor writes to.
 */
public class InputsActivity extends Activity {

    private Theme t;
    private LinearLayout list;
    private String focusKey;

    private int dp(float v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v,
                getResources().getDisplayMetrics());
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
        col.setPadding(dp(56), dp(28), dp(56), dp(20));
        root.addView(col, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        TextView title = new TextView(this);
        title.setTypeface(Fonts.display, Typeface.BOLD);
        title.setText("INPUTS");
        title.setTextColor(t.textColor);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24);
        title.setLetterSpacing(0.2f);
        col.addView(title);

        TextView sub = new TextView(this);
        sub.setTypeface(Fonts.body);
        sub.setText("Name what's plugged into each port and pick its card.");
        sub.setTextColor(t.textDimColor);
        sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        sub.setPadding(dp(2), dp(4), 0, dp(14));
        col.addView(sub);

        ScrollView scroll = new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.setClipChildren(false);
        scroll.setClipToPadding(false);
        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setClipChildren(false);
        scroll.addView(list);
        col.addView(scroll, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        TextView foot = new TextView(this);
        foot.setTypeface(Fonts.body);
        foot.setText("Hold OK on an input tile at home to do this there too  ·  BACK when done");
        foot.setTextColor(t.textDimColor);
        foot.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        foot.setLetterSpacing(0.04f);
        foot.setPadding(dp(2), dp(10), 0, 0);
        col.addView(foot);

        setContentView(root);
        buildList();
    }

    @Override protected void onResume() {
        super.onResume();
        if (list != null) buildList();   // names/cards may have changed in the editor
    }

    private void buildList() {
        list.removeAllViews();
        List<Tile> ins = Repo.inputs(this, t);
        // Stable, stock-like port order: HDMI 1..4, then composite/video, then anything else.
        ins.sort((a, b) -> Integer.compare(portRank(a.port), portRank(b.port)));
        if (ins.isEmpty()) {
            TextView none = new TextView(this);
            none.setTypeface(Fonts.body);
            none.setText("This TV reports no external inputs.");
            none.setTextColor(t.textColor);
            none.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
            list.addView(none);
            return;
        }
        for (Tile in : ins) list.addView(row(in));
        list.post(() -> {
            if (focusKey != null) {
                View again = list.findViewWithTag("in:" + focusKey);
                if (again != null) { again.requestFocus(); return; }
            }
            if (list.getChildCount() > 0) list.getChildAt(0).requestFocus();
        });
    }

    /** HDMI 1..4 first, then video/composite, then anything the TV reports without a number. */
    private static int portRank(String port) {
        String p = port == null ? "" : port.toLowerCase(java.util.Locale.US);
        if (p.startsWith("hdmi")) {
            String n = p.replaceAll("\\D+", "");
            if (!n.isEmpty()) try { return Integer.parseInt(n); } catch (Exception ignored) {}
        }
        if (p.contains("video") || p.contains("composite")) return 90;
        return 50;
    }

    private View row(final Tile in) {
        final float rad = dp(16);
        CardFrame card = new CardFrame(this);
        card.setRadius(rad);
        card.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
        card.setTag("in:" + in.key);
        card.setFocusable(true);
        card.setFocusableInTouchMode(true);
        card.setDefaultFocusHighlightEnabled(false);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(68));
        lp.setMargins(0, 0, 0, dp(6));
        card.setLayoutParams(lp);

        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(14), dp(8), dp(16), dp(8));

        ImageView art = new ImageView(this);
        art.setScaleType(ImageView.ScaleType.CENTER_CROP);
        if (in.art != 0) art.setImageResource(in.art);
        Glass.clipRound(art, dp(10));
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(dp(112), dp(63));
        alp.setMarginEnd(dp(16));
        r.addView(art, alp);

        final String custom = InputNames.name(this, in.key);
        LinearLayout text = new LinearLayout(this);
        text.setOrientation(LinearLayout.VERTICAL);
        TextView name = new TextView(this);
        name.setTypeface(Fonts.display, Typeface.BOLD);
        name.setText(custom.isEmpty() ? in.label : custom);
        name.setTextColor(t.textColor);
        name.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        name.setMaxLines(1);
        name.setEllipsize(TextUtils.TruncateAt.END);
        name.setAutoSizeTextTypeUniformWithConfiguration(13, 18, 1, TypedValue.COMPLEX_UNIT_SP);
        TextView port = new TextView(this);
        port.setTypeface(Fonts.body);
        port.setText(custom.isEmpty() ? "Not named yet — press OK" : in.port);
        port.setTextColor(custom.isEmpty() ? t.accentColor : t.textDimColor);
        port.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        port.setSingleLine(true);
        port.setEllipsize(TextUtils.TruncateAt.END);
        text.addView(name);
        text.addView(port);
        r.addView(text, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        TextView change = new TextView(this);
        change.setTypeface(Fonts.body, Typeface.BOLD);
        change.setText("CHANGE");
        change.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        change.setLetterSpacing(0.1f);
        change.setTextColor(t.accentColor);
        change.setPadding(dp(10), dp(5), dp(10), dp(5));
        GradientDrawable chip = new GradientDrawable();
        chip.setCornerRadius(dp(10));
        chip.setColor(Glass.withAlpha(t.accentColor, 0x22));
        change.setBackground(chip);
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        clp.setMarginStart(dp(12));
        r.addView(change, clp);

        card.addView(r, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        card.setOnFocusChangeListener((v, has) -> {
            ((CardFrame) v).setRing(has, t.accentColor);
            CardFx.focus(v, has, 1.01f, rad, t.accentColor, t.focusAnimMs);
            name.setTextColor(has ? t.accentColor : t.textColor);
        });
        card.setOnClickListener(v -> CardFx.click(v, rad, t.accentColor, () -> {
            focusKey = in.key;
            try {
                startActivity(new android.content.Intent(this, InputEditActivity.class)
                        .putExtra(InputEditActivity.EXTRA_ID, in.key)
                        .putExtra(InputEditActivity.EXTRA_PORT, in.port)
                        .putExtra(InputEditActivity.EXTRA_PORT_ART, in.portArt));
            } catch (Exception ignored) {}
        }));
        return card;
    }
}
