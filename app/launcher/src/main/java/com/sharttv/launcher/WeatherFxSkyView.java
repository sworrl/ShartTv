package com.sharttv.launcher;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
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
import java.util.Locale;
import java.util.TimeZone;

/**
 * The full Weather-FX physical sky (WebGL) as an opaque backdrop BEHIND the native home. The
 * foreground {@link WeatherFxOverlay} keeps handling holiday/particle effects and card surfaces;
 * the native WeatherView is only the fallback if WebGL/this page fails.
 */
public class WeatherFxSkyView extends WebView {

    public interface Callback { void onFailed(String reason); }

    private static final String HOST = "https://appassets.androidplatform.net/assets/weatherfx/host/index.html";

    private final Activity activity;
    private final Callback callback;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final WebViewAssetLoader loader;
    private com.sharttv.launcher.weather.Loc loc;
    private boolean ready, dead;

    private final Runnable watchdog = new Runnable() {
        @Override public void run() {
            if (!ready && !dead) fail("sky page did not start");
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    public WeatherFxSkyView(Activity a, com.sharttv.launcher.weather.Loc loc, Callback cb) {
        super(a);
        this.activity = a;
        this.loc = loc;
        this.callback = cb;

        setBackgroundColor(Color.BLACK);
        setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setFocusable(false);
        setFocusableInTouchMode(false);
        setClickable(false);
        setLongClickable(false);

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
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r != null && r.isForMainFrame()) fail("sky error: " + (e == null ? "" : e.getDescription()));
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                fail("sky renderer gone");
                return true;
            }
        });
        addJavascriptInterface(new Bridge(), "ShartWxNative");
        loadUrl(hostUrl());
        h.postDelayed(watchdog, 25000);
    }

    private String hostUrl() {
        Uri.Builder b = Uri.parse(HOST).buildUpon()
                .appendQueryParameter("mode", "sky")
                .appendQueryParameter("credit", "0")
                .appendQueryParameter("runtime", WeatherFxUpdater.runtimeBase(activity) + "/weather-fx-runtime.js")
                .appendQueryParameter("css", WeatherFxUpdater.runtimeBase(activity) + "/weather-fx-runtime.css")
                .appendQueryParameter("holidays", WeatherFxUpdater.runtimeBase(activity) + "/holidays")
                .appendQueryParameter("tz", TimeZone.getDefault().getID());
        if (loc != null && loc.valid) {
            b.appendQueryParameter("lat", String.format(Locale.US, "%.4f", loc.lat));
            b.appendQueryParameter("lon", String.format(Locale.US, "%.4f", loc.lon));
            if (loc.place != null && !loc.place.isEmpty()) b.appendQueryParameter("name", loc.place);
        }
        return b.build().toString();
    }

    private final class Bridge {
        @JavascriptInterface public void ready(String mode) {
            h.post(() -> {
                if (dead) return;
                ready = true;
                h.removeCallbacks(watchdog);
            });
        }
        @JavascriptInterface public void failed(String why) {
            h.post(() -> fail(why == null ? "sky runtime error" : why));
        }
    }

    private void fail(String reason) {
        if (dead) return;
        dead = true;
        h.removeCallbacks(watchdog);
        if (callback != null) callback.onFailed(reason);
    }

    public void start() { if (!dead) onResume(); }
    public void stop() { if (!dead) onPause(); }

    public void setLoc(com.sharttv.launcher.weather.Loc l) {
        if (dead || l == null || !l.valid) return;
        if (loc != null && loc.valid) return;
        loc = l;
        if (ready) reloadRuntime();
    }

    public void reloadRuntime() {
        if (dead) return;
        ready = false;
        loadUrl(hostUrl());
        h.removeCallbacks(watchdog);
        h.postDelayed(watchdog, 25000);
    }

    @Override public void destroy() {
        dead = true;
        h.removeCallbacksAndMessages(null);
        try { removeJavascriptInterface("ShartWxNative"); } catch (Exception ignored) {}
        try { loadUrl("about:blank"); } catch (Exception ignored) {}
        super.destroy();
    }
}
