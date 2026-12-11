package com.sharttv.launcher;

import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import java.util.List;

/**
 * A Google-TV-style action sheet for a long-pressed card: a glass panel on the right edge, a title,
 * and a short list of actions. D-pad trapped inside while it's open; BACK closes it and focus goes
 * back to the card that opened it.
 */
public final class MenuOverlay {

    private MenuOverlay() {}

    private static int dp(View v, float n) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, n,
                v.getResources().getDisplayMetrics());
    }

    /** Adds the sheet to {@code root}; returns the overlay view (remove it with {@link #close}). */
    public static View show(FrameLayout root, final Theme t, String title, String subtitle,
                            List<String> labels, List<Runnable> actions, Runnable onClosed) {
        if (labels == null || labels.isEmpty()) return null;
        final View before = root.findFocus();

        final FrameLayout overlay = new FrameLayout(root.getContext());
        overlay.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        overlay.setFocusable(false);
        overlay.setFocusableInTouchMode(false);
        overlay.setClickable(true);
        final View scrim = new View(root.getContext());
        scrim.setBackgroundColor(0xB3000000);
        scrim.setOnClickListener(v -> close(overlay));
        overlay.addView(scrim, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        final LinearLayout panel = new LinearLayout(root.getContext());
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(root, 22), dp(root, 18), dp(root, 22), dp(root, 16));
        final float rad = dp(root, 20);
        panel.setBackground(Glass.card(t.surfaceColor, t.accentColor, true, rad));
        Glass.clipRound(panel, rad);
        panel.setClipChildren(false);
        FrameLayout.LayoutParams plp = new FrameLayout.LayoutParams(
                dp(root, 392), ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER_VERTICAL | Gravity.END);
        plp.setMarginEnd(dp(root, 46));
        overlay.addView(panel, plp);

        TextView head = new TextView(root.getContext());
        head.setTypeface(Fonts.display, Typeface.BOLD);
        head.setText(title == null ? "" : title);
        head.setTextColor(t.textColor);
        head.setTextSize(TypedValue.COMPLEX_UNIT_SP, 19);
        head.setLetterSpacing(0.04f);
        head.setMaxLines(2);
        head.setEllipsize(android.text.TextUtils.TruncateAt.END);
        head.setAutoSizeTextTypeUniformWithConfiguration(14, 19, 1, TypedValue.COMPLEX_UNIT_SP);
        panel.addView(head);

        if (subtitle != null && !subtitle.isEmpty()) {
            TextView sub = new TextView(root.getContext());
            sub.setTypeface(Fonts.body);
            sub.setText(subtitle);
            sub.setTextColor(t.textDimColor);
            sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
            sub.setMaxLines(1);
            sub.setEllipsize(android.text.TextUtils.TruncateAt.END);
            sub.setPadding(0, dp(root, 2), 0, dp(root, 4));
            panel.addView(sub);
        }

        View rule = new View(root.getContext());
        rule.setBackground(Glass.divider(t.accentColor));
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(root, 12));
        rlp.setMargins(0, dp(root, 6), 0, dp(root, 4));
        panel.addView(rule, rlp);

        final TextView[] rows = new TextView[labels.size()];
        for (int i = 0; i < labels.size(); i++) {
            final String label = labels.get(i);
            final Runnable action = actions == null || i >= actions.size() ? null : actions.get(i);
            final TextView row = new TextView(root.getContext());
            rows[i] = row;
            row.setTypeface(Fonts.body, Typeface.BOLD);
            row.setText(label);
            row.setTextColor(t.textColor);
            row.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
            row.setMaxLines(1);
            row.setEllipsize(android.text.TextUtils.TruncateAt.END);
            row.setAutoSizeTextTypeUniformWithConfiguration(11, 15, 1, TypedValue.COMPLEX_UNIT_SP);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(root, 14), dp(root, 10), dp(root, 14), dp(root, 10));
            row.setFocusable(true);
            final float rr = dp(root, 11);
            row.setBackground(menuRow(t, false, rr));
            row.setMinimumHeight(dp(root, 44));
            row.setOnFocusChangeListener((v, has) -> {
                v.setBackground(menuRow(t, has, rr));
                row.setTextColor(has ? t.accentColor : t.textColor);
                CardFx.focus(v, has, 1.03f, rr, t.accentColor, t.focusAnimMs);
            });
            row.setOnClickListener(v -> CardFx.click(v, rr, t.accentColor, () -> {
                close(overlay);
                if (action != null) action.run();
            }));
            final int idx = i;
            row.setOnKeyListener((v, code, e) -> {
                if (e.getAction() != KeyEvent.ACTION_DOWN) return false;
                if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_ESCAPE) {
                    close(overlay);
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_DOWN) {
                    if (idx + 1 < rows.length) rows[idx + 1].requestFocus();
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_UP) {
                    if (idx > 0) rows[idx - 1].requestFocus();
                    else rows[0].requestFocus();
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_LEFT || code == KeyEvent.KEYCODE_DPAD_RIGHT) return true;
                return false;
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.topMargin = dp(root, 4);
            panel.addView(row, lp);
        }

        overlay.setTag(new Object[]{before, onClosed});
        overlay.setAlpha(0f);
        root.addView(overlay);
        overlay.post(() -> {
            overlay.animate().alpha(1f).setDuration(140).start();
            panel.setTranslationX(dp(root, 28));
            panel.animate().translationX(0f).setDuration(180).start();
            if (rows.length > 0) rows[0].requestFocus();
        });
        return overlay;
    }

    public static void close(View overlay) {
        if (overlay == null) return;
        ViewGroup parent = (ViewGroup) overlay.getParent();
        if (parent == null) return;
        Object tag = overlay.getTag();
        View before = null;
        Runnable onClosed = null;
        if (tag instanceof Object[]) {
            Object[] parts = (Object[]) tag;
            if (parts.length > 0 && parts[0] instanceof View) before = (View) parts[0];
            if (parts.length > 1 && parts[1] instanceof Runnable) onClosed = (Runnable) parts[1];
        }
        parent.removeView(overlay);
        if (before != null && before.isAttachedToWindow() && before.isShown()) before.requestFocus();
        if (onClosed != null) onClosed.run();
    }

    private static GradientDrawable menuRow(Theme t, boolean focused, float rad) {
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(rad);
        g.setColor(focused ? Glass.withAlpha(t.accentColor, 0x33) : 0x00000000);
        g.setStroke(dp2(t, focused ? 1.6f : 0f), focused ? Glass.withAlpha(t.accentColor, 0xAA) : 0x00000000);
        return g;
    }

    private static int dp2(Theme t, float n) {
        // Only used for a 1-2 px stroke; Glass.D is the screen density set at startup.
        return (int) Math.max(0, n * Glass.D);
    }
}
