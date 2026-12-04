package de.radwetter.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.webkit.*;
import android.net.Uri;
import java.io.IOException;
import java.io.ByteArrayInputStream;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView page;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        FrameLayout viewport = new FrameLayout(this);
        int barColor = Color.rgb(25, 62, 48);
        viewport.setBackgroundColor(barColor);
        viewport.addView(page, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            viewport.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.rgb(19, 51, 40), Color.rgb(40, 84, 65), Color.rgb(75, 96, 59)}));
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsAppearance(0,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                    WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
            viewport.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        getWindow().setStatusBarColor(Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? Color.TRANSPARENT : barColor);
        getWindow().setNavigationBarColor(barColor);
        setContentView(viewport);
        viewport.requestApplyInsets();
        page.getSettings().setJavaScriptEnabled(true);
        page.getSettings().setDomStorageEnabled(true);
        page.getSettings().setAllowFileAccess(false);
        page.getSettings().setAllowContentAccess(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (HOST.equals(url.getHost()) && "/widget-place".equals(url.getPath())) {
                    if (request.isForMainFrame() && "https".equals(url.getScheme())) {
                        try {
                            String name = WeatherWidget.setPlace(MainActivity.this, url);
                            Toast.makeText(MainActivity.this, "Widget-Ort: " + name, Toast.LENGTH_SHORT).show();
                        } catch (RuntimeException invalid) {
                            Toast.makeText(MainActivity.this, "Widget-Ort konnte nicht gespeichert werden.", Toast.LENGTH_SHORT).show();
                        }
                    }
                    return true;
                }
                if (HOST.equals(url.getHost())) return false;
                if (request.isForMainFrame() && "https".equals(url.getScheme()) &&
                    "github.com".equals(url.getHost()) &&
                    "/OG-KrizNice/Radwetter/releases/latest".equals(url.getPath())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) return super.shouldInterceptRequest(view, request);
                String path = uri.getPath();
                if (path == null || !path.matches("/[a-zA-Z0-9._-]+")) return missing();
                String file = path.substring(1);
                String mime = file.endsWith(".js") ? "application/javascript" :
                    file.endsWith(".css") ? "text/css" : file.endsWith(".png") ? "image/png" :
                    file.endsWith(".webp") ? "image/webp" : file.endsWith(".ico") ? "image/x-icon" : file.endsWith(".webmanifest") ?
                    "application/manifest+json" : file.endsWith(".json") ? "application/json" : "text/html";
                try { return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8", getAssets().open(file)); }
                catch (IOException e) { return missing(); }
            }
            private WebResourceResponse missing() {
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
            }
        });
        page.loadUrl("https://" + HOST + "/index.html?android=1");
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri target = intent.getData();
        if (Intent.ACTION_VIEW.equals(intent.getAction()) && target != null &&
                "radwetter://weather/today".equals(target.toString())) {
            page.evaluateJavascript("document.querySelector('nav [data-home]').click()", null);
        }
    }
}
