package com.sharttv.launcher.ui;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RenderEffect;
import android.graphics.Shader;
import android.os.Build;
import android.view.View;

/**
 * Live blurred backdrop for the glass top bar. The bar overlays the scrolling home, so this view
 * draws what is currently behind its strip (the sky and the scrolled cards) and Android's
 * RenderEffect blurs that copy on the render thread. The parent refreshes it when the home scrolls
 * or the sky changes.
 */
public class BlurBackdrop extends View {

    private final View source;
    private final Paint paint = new Paint();
    private final int[] srcLoc = new int[2];
    private final int[] myLoc = new int[2];

    public BlurBackdrop(Context c, View source, float radiusPx) {
        super(c);
        this.source = source;
        setWillNotDraw(false);
        if (Build.VERSION.SDK_INT >= 31) {
            setRenderEffect(RenderEffect.createBlurEffect(radiusPx, radiusPx, Shader.TileMode.CLAMP));
        }
    }

    @Override protected void onDraw(Canvas canvas) {
        if (source == null || getWidth() <= 0 || getHeight() <= 0) return;
        source.getLocationOnScreen(srcLoc);
        getLocationOnScreen(myLoc);
        canvas.save();
        canvas.translate(srcLoc[0] - myLoc[0], srcLoc[1] - myLoc[1]);
        // draw() paints the stage exactly as it appears on screen right now; our own bounds clip it.
        source.draw(canvas);
        canvas.restore();
    }
}
