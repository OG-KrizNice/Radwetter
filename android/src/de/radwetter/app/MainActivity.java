package de.radwetter.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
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
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import android.database.Cursor;
import android.provider.OpenableColumns;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int THEME_PICKER = 4002;
    private WebView page;
    private ThemeViewport viewport;

    private static final class ThemeViewport extends FrameLayout {
        private final Paint paint = new Paint();
        private int status = Color.TRANSPARENT;
        private int navigation = Color.TRANSPARENT;
        private boolean themed;

        ThemeViewport(Activity activity) {
            super(activity);
            setWillNotDraw(false);
        }

        void setBars(int status, int navigation) {
            this.status = status;
            this.navigation = navigation;
            themed = true;
            invalidate();
        }

        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            if (!themed) return;
            paint.setColor(status);
            canvas.drawRect(0, 0, getWidth(), getPaddingTop(), paint);
            paint.setColor(navigation);
            canvas.drawRect(0, getHeight() - getPaddingBottom(), getWidth(), getHeight(), paint);
            canvas.drawRect(0, getPaddingTop(), getPaddingLeft(), getHeight() - getPaddingBottom(), paint);
            canvas.drawRect(getWidth() - getPaddingRight(), getPaddingTop(), getWidth(), getHeight() - getPaddingBottom(), paint);
        }
    }

    private void updateBars(Uri url) {
        String status = url.getQueryParameter("status");
        String nav = url.getQueryParameter("nav");
        if (status == null || nav == null || !status.matches("#[0-9A-Fa-f]{6}") || !nav.matches("#[0-9A-Fa-f]{6}"))
            return;
        int statusColor = Color.parseColor(status);
        int navColor = Color.parseColor(nav);
        boolean darkStatus = "1".equals(url.getQueryParameter("darkStatusIcons"));
        boolean darkNav = "1".equals(url.getQueryParameter("darkNavIcons"));

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            viewport.setBars(statusColor, navColor);
            // API 35 draws transparent system bars over our inset backgrounds.
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int statusAppearance = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
                int navAppearance = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance((darkStatus ? statusAppearance : 0) |
                    (darkNav ? navAppearance : 0), statusAppearance | navAppearance);
            }
        } else {
            getWindow().setStatusBarColor(statusColor);
            getWindow().setNavigationBarColor(navColor);
            int flags = getWindow().getDecorView().getSystemUiVisibility();
            flags &= ~(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            if (darkStatus) flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (darkNav) flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            getWindow().getDecorView().setSystemUiVisibility(flags);
        }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        viewport = new ThemeViewport(this);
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
                if (HOST.equals(url.getHost()) && "/theme-import".equals(url.getPath())) {
                    if (request.isForMainFrame() && "https".equals(url.getScheme())) openThemePicker();
                    return true;
                }
                if (HOST.equals(url.getHost()) && "/theme-bars".equals(url.getPath())) {
                    if (request.isForMainFrame() && "https".equals(url.getScheme())) updateBars(url);
                    return true;
                }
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
        page.loadUrl("https://" + HOST + "/index.html?android=1&androidDark=" +
            (systemIsDark(getResources().getConfiguration()) ? "1" : "0"));
    }

    private static boolean systemIsDark(Configuration config) {
        return (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        if (page != null) page.evaluateJavascript(
            "document.dispatchEvent(new CustomEvent('radwetter:system-mode',{detail:" +
            systemIsDark(config) + "}))", null);
    }

    private void openThemePicker() {
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        picker.addCategory(Intent.CATEGORY_OPENABLE);
        picker.setType("*/*"); // The app validates both JSON and size before importing.
        picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivityForResult(picker, THEME_PICKER); }
        catch (ActivityNotFoundException ignored) {
            Toast.makeText(this, "Dateiauswahl ist nicht verfügbar.", Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent intent) {
        super.onActivityResult(requestCode, resultCode, intent);
        if (requestCode != THEME_PICKER || resultCode != RESULT_OK || intent == null) return;
        Uri uri = intent.getData();
        if (uri == null || !"content".equals(uri.getScheme())) return;
        new Thread(() -> {
            try {
                String name = "Android-Design.json";
                try (Cursor metadata = getContentResolver().query(uri,
                        new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                    if (metadata != null && metadata.moveToFirst() && !metadata.isNull(0))
                        name = metadata.getString(0);
                }
                try (InputStream input = getContentResolver().openInputStream(uri);
                     ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                    if (input == null) throw new IOException("Keine Datei verfügbar.");
                    byte[] chunk = new byte[4096];
                    for (int length; (length = input.read(chunk)) != -1;) {
                        if (bytes.size() + length > 65536) throw new IOException("Die Design-Datei darf höchstens 64 KiB groß sein.");
                        bytes.write(chunk, 0, length);
                    }
                    String detail = "[" + JSONObject.quote(name) + "," + JSONObject.quote(bytes.toString("UTF-8")) + "]";
                    runOnUiThread(() -> {
                        if (!isFinishing() && !isDestroyed()) page.evaluateJavascript(
                            "document.dispatchEvent(new CustomEvent('radwetter:theme-file',{detail:" + detail + "}))", null);
                    });
                }
            } catch (IOException | RuntimeException error) {
                runOnUiThread(() -> {
                    if (!isFinishing() && !isDestroyed()) Toast.makeText(this,
                        "Design-Datei konnte nicht gelesen werden (maximal 64 KiB).", Toast.LENGTH_SHORT).show();
                });
            }
        }, "radwetter-theme-import").start();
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
