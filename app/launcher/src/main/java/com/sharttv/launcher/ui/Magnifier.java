package com.sharttv.launcher.ui;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.View;

/** A tiny vector magnifier for the top bar's search button (no font or emoji dependency). */
public class Magnifier extends View {

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private int color = 0xFFFFFFFF;
    private final float density;

    public Magnifier(Context c) {
        super(c);
        density = c.getResources().getDisplayMetrics().density;
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
    }

    public void setColor(int c) {
        color = c;
        invalidate();
    }

    @Override protected void onDraw(Canvas cv) {
        float w = getWidth(), h = getHeight();
        float s = Math.min(w, h);
        if (s <= 0) return;
        float r = s * 0.27f;
        float cx = w * 0.44f, cy = h * 0.44f;
        paint.setColor(color);
        paint.setStrokeWidth(Math.max(1.6f * density, s * 0.09f));
        cv.drawCircle(cx, cy, r, paint);
        float dx = (float) (r * 0.72), dy = (float) (r * 0.72);
        cv.drawLine(cx + dx, cy + dy, w * 0.86f, h * 0.86f, paint);
    }
}
