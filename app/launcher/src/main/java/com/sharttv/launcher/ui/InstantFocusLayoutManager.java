package com.sharttv.launcher.ui;

import android.content.Context;
import android.graphics.Rect;
import android.view.View;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

/**
 * LinearLayoutManager that reveals a newly focused item by jumping straight to it instead of
 * running RecyclerView's ~250 ms smooth scroll.
 *
 * <p>The Weather-FX snow and frost live in a transparent WebView above the native cards. That layer
 * cannot present frames in lockstep with a native scroll animation on this TV, so for the whole
 * animation the snow caps visibly trailed the cards they sit on. Scrolling immediately puts the
 * cards and the updated colliders into the same frame, which keeps the snow attached.
 */
public class InstantFocusLayoutManager extends LinearLayoutManager {

    public InstantFocusLayoutManager(Context context, int orientation, boolean reverseLayout) {
        super(context, orientation, reverseLayout);
    }

    @Override
    public boolean requestChildRectangleOnScreen(RecyclerView parent, View child, Rect rect,
                                                 boolean immediate, boolean focusedChildVisible) {
        // RecyclerView's LayoutManager uses scrollBy() for immediate requests and smoothScrollBy()
        // otherwise. Always take the immediate path for focus-reveal scrolling.
        return super.requestChildRectangleOnScreen(parent, child, rect, true, focusedChildVisible);
    }
}
