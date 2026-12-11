package com.sharttv.launcher;

import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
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
import androidx.recyclerview.widget.RecyclerView;
import com.sharttv.launcher.ui.CardFx;
import com.sharttv.launcher.ui.CardFrame;
import com.sharttv.launcher.ui.Fonts;
import com.sharttv.launcher.ui.Glass;
import com.sharttv.launcher.weather.WeatherView;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The Continue watching / My List shelf: 16:9 poster cards with the title, episode, time left and
 * a progress line, the publishing app's icon, and a RESUME hint on focus. Artwork comes from the
 * app's own poster URI via {@link ArtCache}; when there is none, the app icon stands in.
 */
public class WatchAdapter extends RecyclerView.Adapter<WatchAdapter.VH> {

    public interface Listener {
        void onOpen(Playback p);
        void onMenu(Playback p, View anchor);
    }

    private static final int W_DP = 276, H_DP = 155;
    private static final Map<String, Drawable> ICONS = new HashMap<>();

    private final Context ctx;
    private final Theme t;
    private final List<Playback> items;
    private final boolean myList;
    private final Listener listener;

    public WatchAdapter(Context ctx, Theme t, List<Playback> items, boolean myList, Listener l) {
        this.ctx = ctx;
        this.t = t;
        this.items = items;
        this.myList = myList;
        this.listener = l;
    }

    private int dp(float v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v,
                ctx.getResources().getDisplayMetrics());
    }

    class VH extends RecyclerView.ViewHolder {
        final CardFrame card;
        final ImageView art, placeholder, badge;
        final TextView resume, title, meta;
        final ProgressLine bar;
        String key = "";
        VH(View v, CardFrame c, ImageView a, ImageView ph, ImageView b, TextView r, TextView ti,
           TextView me, ProgressLine p) {
            super(v);
            card = c; art = a; placeholder = ph; badge = b; resume = r; title = ti; meta = me; bar = p;
        }
    }

    @NonNull @Override public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        LinearLayout wrap = new LinearLayout(ctx);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.setClipChildren(false);
        RecyclerView.LayoutParams wlp = new RecyclerView.LayoutParams(dp(W_DP), dp(H_DP));
        wlp.setMargins(dp(8), dp(6), dp(8), dp(8));
        wrap.setLayoutParams(wlp);

        final CardFrame card = new CardFrame(ctx);
        card.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        final float rad = dp(t.cornerRadiusDp > 22 ? 22 : Math.max(10, t.cornerRadiusDp));
        card.setRadius(rad);
        card.setTag(R.id.tag_wfx_surface, Boolean.TRUE);
        card.setBackground(Glass.card(t.surfaceColor, t.accentColor, false, rad));
        card.setTag(WeatherView.OCCLUDE);
        card.setFocusable(true);
        card.setFocusableInTouchMode(true);
        card.setDefaultFocusHighlightEnabled(false);

        ImageView art = new ImageView(ctx);
        art.setScaleType(ImageView.ScaleType.CENTER_CROP);
        card.addView(art, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        ImageView ph = new ImageView(ctx);   // the app's own icon when it published no poster
        ph.setScaleType(ImageView.ScaleType.FIT_CENTER);
        ph.setAlpha(0.92f);
        FrameLayout.LayoutParams phlp = new FrameLayout.LayoutParams(dp(58), dp(58), Gravity.CENTER);
        card.addView(ph, phlp);

        // bottom scrim so the title reads over any poster
        View scrim = new View(ctx);
        scrim.setBackground(new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.BOTTOM_TOP,
                new int[]{0xF0000000, 0xB0000000, 0x00000000}));
        card.addView(scrim, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(96), Gravity.BOTTOM));

        LinearLayout text = new LinearLayout(ctx);
        text.setOrientation(LinearLayout.VERTICAL);
        text.setGravity(Gravity.BOTTOM);
        text.setPadding(dp(12), 0, dp(12), dp(12));
        TextView title = new TextView(ctx);
        title.setTypeface(Fonts.display, Typeface.BOLD);
        title.setTextColor(0xFFF7EFDF);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        title.setMaxLines(2);
        title.setEllipsize(TextUtils.TruncateAt.END);
        title.setAutoSizeTextTypeUniformWithConfiguration(11, 16, 1, TypedValue.COMPLEX_UNIT_SP);
        title.setShadowLayer(dp(6), 0, dp(1), 0xCC000000);
        TextView meta = new TextView(ctx);
        meta.setTypeface(Fonts.body, Typeface.BOLD);
        meta.setTextColor(0xFFD9CBB4);
        meta.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        meta.setLetterSpacing(0.06f);
        meta.setMaxLines(2);
        meta.setEllipsize(TextUtils.TruncateAt.END);
        meta.setShadowLayer(dp(4), 0, dp(1), 0xCC000000);
        text.addView(title);
        text.addView(meta);
        card.addView(text, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));

        TextView resume = new TextView(ctx);
        resume.setText("▶  RESUME");
        resume.setTypeface(Fonts.body, Typeface.BOLD);
        resume.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        resume.setLetterSpacing(0.12f);
        resume.setTextColor(t.bgColor);
        resume.setGravity(Gravity.CENTER);
        resume.setPadding(dp(9), dp(4), dp(10), dp(4));
        resume.setBackground(rounded(t.accentColor, dp(11)));
        resume.setAlpha(0f);
        FrameLayout.LayoutParams rlp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.START);
        rlp.setMargins(dp(10), dp(10), 0, 0);
        card.addView(resume, rlp);

        ImageView badge = new ImageView(ctx);   // the publishing app, small, top-right
        badge.setScaleType(ImageView.ScaleType.FIT_CENTER);
        Glass.clipRound(badge, dp(5));
        FrameLayout.LayoutParams blp = new FrameLayout.LayoutParams(dp(20), dp(20),
                Gravity.TOP | Gravity.END);
        blp.setMargins(0, dp(10), dp(10), 0);
        card.addView(badge, blp);

        ProgressLine bar = new ProgressLine(ctx);
        card.addView(bar, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(4), Gravity.BOTTOM));

        wrap.addView(card);
        VH vh = new VH(wrap, card, art, ph, badge, resume, title, meta, bar);
        vh.setIsRecyclable(true);
        return vh;
    }

    @Override public void onBindViewHolder(@NonNull final VH vh, int pos) {
        final Playback p = items.get(pos);
        vh.key = p.id;
        vh.card.setTag(R.id.tag_wfx_key, p.id);
        vh.title.setText(p.title);
        final String meta = p.meta();
        vh.meta.setText(myList ? (meta.isEmpty() ? "IN MY LIST" : meta.toUpperCase(java.util.Locale.US))
                : meta);
        vh.meta.setVisibility(meta.isEmpty() && !myList ? View.GONE : View.VISIBLE);
        vh.bar.set(p.progress(), p.live, t.accentColor);

        Drawable icon = icon(p.pkg);
        vh.badge.setImageDrawable(icon);
        vh.badge.setVisibility(icon == null ? View.GONE : View.VISIBLE);
        vh.placeholder.setImageDrawable(icon);
        vh.placeholder.setVisibility(icon == null ? View.GONE : View.VISIBLE);

        Bitmap cached = ArtCache.peek(p.id);
        if (cached != null) {
            vh.art.setImageBitmap(cached);
            vh.art.setVisibility(View.VISIBLE);
            vh.placeholder.setVisibility(View.GONE);
        } else {
            vh.art.setImageDrawable(null);
            vh.art.setVisibility(View.INVISIBLE);
            final String key = p.id;
            ArtCache.load(ctx, key, p.artUri, (k, bmp) -> {
                if (bmp == null || vh.key == null || !vh.key.equals(k)) return;
                vh.art.setImageBitmap(bmp);
                vh.art.setVisibility(View.VISIBLE);
                vh.placeholder.setVisibility(View.GONE);
            });
        }

        final float rad = dp(t.cornerRadiusDp > 22 ? 22 : Math.max(10, t.cornerRadiusDp));
        vh.card.setOnClickListener(v -> {
            if (listener != null) listener.onOpen(p);
        });
        vh.card.setOnLongClickListener(v -> {
            if (listener != null) listener.onMenu(p, vh.card);
            return true;
        });
        vh.card.setOnFocusChangeListener((v, has) -> {
            ((CardFrame) v).setRing(has, t.accentColor);
            CardFx.focus(v, has, 1.05f, rad, t.accentColor, t.focusAnimMs);
            vh.resume.animate().alpha(has ? 1f : 0f).setDuration(t.focusAnimMs).start();
            vh.title.setTextColor(has ? t.accentColor : 0xFFF7EFDF);
        });
        vh.resume.setAlpha(vh.card.isFocused() ? 1f : 0f);
    }

    @Override public int getItemCount() { return items == null ? 0 : items.size(); }

    private Drawable icon(String pkg) {
        if (pkg == null) return null;
        if (ICONS.containsKey(pkg)) return ICONS.get(pkg);
        Drawable d = null;
        try {
            d = ctx.getPackageManager().getApplicationIcon(pkg);
        } catch (Exception ignored) {}
        ICONS.put(pkg, d);
        return d;
    }

    private android.graphics.drawable.GradientDrawable rounded(int color, float rad) {
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(rad);
        return g;
    }

    /** A 4 dp progress line; a live stream shows a full bar instead of a position. */
    static class ProgressLine extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF rect = new RectF();
        private float frac;
        private boolean live, show;
        private int accent = Color.WHITE;

        ProgressLine(Context c) { super(c); }

        void set(float fraction, boolean isLive, int accentColor) {
            frac = Math.max(0f, Math.min(1f, fraction));
            live = isLive;
            accent = accentColor;
            show = live || frac > 0.001f;
            setVisibility(show ? View.VISIBLE : View.GONE);
            invalidate();
        }

        @Override protected void onDraw(Canvas cv) {
            if (!show) return;
            float w = getWidth(), h = getHeight();
            rect.set(0, 0, w, h);
            paint.setColor(0x8C000000);
            cv.drawRoundRect(rect, h / 2f, h / 2f, paint);
            paint.setColor(accent);
            float f = live ? 1f : frac;
            rect.set(0, 0, Math.max(h, w * f), h);
            cv.drawRoundRect(rect, h / 2f, h / 2f, paint);
        }
    }
}
