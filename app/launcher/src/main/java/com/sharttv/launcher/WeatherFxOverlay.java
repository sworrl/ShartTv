package com.sharttv.launcher;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Weather-FX as a transparent, non-interactive layer over the native home.
 *
 * <p>The web runtime draws precipitation/frost/holiday effects and accumulates them on DOM
 * "surfaces". The launcher's real card views are tagged ({@code tag_wfx_surface}) and their exact
 * on-screen rects are pushed to the page as invisible colliders, so snow/rain land on the actual
 * ledges instead of guessed rows. The native WeatherView keeps the sky/sun/clouds behind it.
 *
 * <p>Fails closed: any WebView/runtime error callbacks to the activity, which removes the layer and
 * restores the native particle effects.
 */
public class WeatherFxOverlay extends WebView {

    public interface Callback { void onFailed(String reason); }

    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String HOST = ORIGIN + "/assets/weatherfx/host/index.html";

    private final Activity activity;
    private final View content;
    private final Theme theme;
    private com.sharttv.launcher.weather.Loc loc;
    private final Callback callback;    private final Handler h = new Handler(Looper.getMainLooper());
    private final float density;
    private final WebViewAssetLoader loader;
    private boolean ready, dead;
    private String lastJson = "[]";
    private int pollCount;

    private final Runnable poll = new Runnable() {
        @Override public void run() {
            if (!ready || dead) return;
            String json = surfacesJson();
            if (!json.equals(lastJson)) {
                lastJson = json;
                evaluateJavascript("window.shartWx&&window.shartWx.setSurfaces(" + json + ")", null);
            }
            if (++pollCount % 25 == 0) lastJson = "";   // force a resend now and then if JS missed one
            h.postDelayed(this, 120);
        }
    };

    private final Runnable watchdog = new Runnable() {
        @Override public void run() {
            if (!ready && !dead) fail("page did not start");
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    public WeatherFxOverlay(Activity a, View content, Theme t,
                            com.sharttv.launcher.weather.Loc loc, Callback cb) {
        super(a);
        this.activity = a;
        this.content = content;
        this.theme = t;
        this.loc = loc;
        this.callback = cb;
        this.density = a.getResources().getDisplayMetrics().density;

        setBackgroundColor(Color.TRANSPARENT);
        setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setFocusable(false);
        setFocusableInTouchMode(false);
        setClickable(false);
        setLongClickable(false);
        setOnTouchListener((v, e) -> true);   // the TV is remote-driven; don't let touches fall through

        WebSettings s = getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        loader = new WebViewAssetLoader.Builder()
                .setDomain("appassets.androidplatform.net")
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(a))
                .addPathHandler("/files/", new WebViewAssetLoader.InternalStoragePathHandler(
                        a, new File(a.getFilesDir(), "weatherfx")))
                .build();

        setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;   // this layer never navigates
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r != null && r.isForMainFrame()) fail("page error: " + (e == null ? "" : e.getDescription()));
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                fail("renderer gone");
                return true;
            }
        });
        addJavascriptInterface(new Bridge(), "ShartWxNative");

        String why = unsupportedWhy();
        if (why != null) {
            h.post(() -> fail(why));
            return;
        }
        loadUrl(hostUrl());
        h.postDelayed(watchdog, 20000);
    }

    /** Current WebView is too old/missing for the ESM+React runtime. */
    private String unsupportedWhy() {
        try {
            PackageInfo pi = WebView.getCurrentWebViewPackage();
            if (pi == null) return "no WebView installed";
            String v = pi.versionName == null ? "" : pi.versionName;
            int major = 0;
            try { major = Integer.parseInt(v.split("\\.")[0]); } catch (Exception ignored) {}
            if (major > 0 && major < 80) return "WebView " + v + " is too old";
            return null;
        } catch (Throwable e) {
            return "WebView unavailable";
        }
    }

    private String hostUrl() {
        String base = WeatherFxUpdater.runtimeBase(activity);
        Uri.Builder b = Uri.parse(HOST).buildUpon()
                .appendQueryParameter("runtime", base + "/weather-fx-runtime.js")
                .appendQueryParameter("css", base + "/weather-fx-runtime.css")
                .appendQueryParameter("holidays", base + "/holidays")
                .appendQueryParameter("tz", TimeZone.getDefault().getID());
        if (loc != null && loc.valid) {
            b.appendQueryParameter("lat", String.format(Locale.US, "%.4f", loc.lat));
            b.appendQueryParameter("lon", String.format(Locale.US, "%.4f", loc.lon));
            if (loc.place != null && !loc.place.isEmpty()) b.appendQueryParameter("name", loc.place);
        }
        return b.build().toString();
    }

    private final class Bridge {
        private int surfaceLogs;
        @JavascriptInterface public void ready(String version) {
            h.post(() -> {
                if (dead) return;
                h.removeCallbacks(watchdog);
                ready = true;
                lastJson = "[]";
                h.removeCallbacks(poll);
                h.post(poll);
            });
        }
        @JavascriptInterface public void surfaces(String n) {
            if (surfaceLogs++ < 5) android.util.Log.i("ShartTV", "Weather-FX colliders=" + n);
        }
        @JavascriptInterface public void failed(String why) {
            h.post(() -> fail(why == null ? "runtime error" : why));
        }
    }

    private void fail(String reason) {
        if (dead) return;
        dead = true;
        h.removeCallbacks(poll);
        h.removeCallbacks(watchdog);
        if (callback != null) callback.onFailed(reason);
    }

    public void start() {
        if (!dead) {
            onResume();
            if (ready) { h.removeCallbacks(poll); h.post(poll); }
        }
    }

    public void stop() {
        h.removeCallbacks(poll);
        if (!dead) onPause();
    }

    public void reloadRuntime() {
        if (dead) return;
        ready = false;
        lastJson = "[]";
        loadUrl(hostUrl());
        h.removeCallbacks(watchdog);
        h.postDelayed(watchdog, 20000);
    }

    /** The first location fix arrives after the home is built; reload once so effects use it. */
    public void setLoc(com.sharttv.launcher.weather.Loc l) {
        if (dead || l == null || !l.valid) return;
        if (loc != null && loc.valid) return;
        loc = l;
        if (ready) reloadRuntime();
    }

    @Override public void destroy() {
        dead = true;
        h.removeCallbacksAndMessages(null);
        try { removeJavascriptInterface("ShartWxNative"); } catch (Exception ignored) {}
        try { loadUrl("about:blank"); } catch (Exception ignored) {}
        super.destroy();
    }

    /** Colliders for every visible tagged card, in CSS px relative to this WebView. */
    private String surfacesJson() {
        List<String> out = new ArrayList<>();
        int[] base = new int[2];
        try { getLocationOnScreen(base); } catch (Exception ignored) {}
        collect(content, out, base);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < out.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(out.get(i));
        }
        return sb.append(']').toString();
    }

    private void collect(View v, List<String> out, int[] base) {
        if (v == null || v == this || v.getVisibility() != View.VISIBLE) return;
        if (Boolean.TRUE.equals(v.getTag(R.id.tag_wfx_surface))) {
            int w = v.getWidth(), hh = v.getHeight();
            if (w > 0 && hh > 0 && v.isShown()) {
                int[] p = new int[2];
                v.getLocationOnScreen(p);
                Object keyTag = v.getTag(R.id.tag_wfx_key);
                String key = keyTag == null ? "v" + v.hashCode() : String.valueOf(keyTag);
                float x = (p[0] - base[0]) / density;
                float y = (p[1] - base[1]) / density;
                out.add("{\"id\":\"" + esc(key) + "\",\"x\":" + f(x) + ",\"y\":" + f(y)
                        + ",\"w\":" + f(w / density) + ",\"h\":" + f(hh / density)
                        + ",\"r\":" + theme.cornerRadiusDp + "}");
                return;   // cards don't nest tagged surfaces
            }
        }
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) collect(g.getChildAt(i), out, base);
        }
    }

    private static String f(float v) { return String.format(Locale.US, "%.1f", v); }

    private static String esc(String s) {
        StringBuilder b = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(' ');
            else b.append(c);
        }
        return b.toString();
    }
}
