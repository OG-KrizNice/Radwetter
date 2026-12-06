package de.radwetter.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.widget.RemoteViews;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class WeatherWidget extends AppWidgetProvider {
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final String DEFAULT = "Wolfsburg|52.4245|10.781|Europe/Berlin";
    private static final DateTimeFormatter WEEKDAY = DateTimeFormatter.ofPattern("EEE", Locale.GERMAN);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private static final int[] DAY_VIEWS = {R.id.widget_day1, R.id.widget_day2, R.id.widget_day3};

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context, goAsync());
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        if (Build.VERSION.SDK_INT < 31) refresh(context, goAsync());
    }

    static void refresh(Context context, PendingResult pending) {
        Context app = context.getApplicationContext();
        WORKER.execute(() -> {
            try { update(app); }
            finally { if (pending != null) pending.finish(); }
        });
    }

    static String setPlace(Context context, Uri uri) {
        String name = uri.getQueryParameter("name");
        double lat = Double.parseDouble(uri.getQueryParameter("lat"));
        double lon = Double.parseDouble(uri.getQueryParameter("lon"));
        String zone = ZoneId.of(uri.getQueryParameter("tz")).getId();
        if (name == null || name.trim().isEmpty() || name.length() > 120 || name.contains("|")
                || !Double.isFinite(lat) || Math.abs(lat) > 90 || !Double.isFinite(lon) || Math.abs(lon) > 180) {
            throw new IllegalArgumentException("Ungültiger Wetterort");
        }
        preferences(context).edit().putString("place", name + "|" + lat + "|" + lon + "|" + zone).apply();
        refresh(context, null);
        return name;
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("widget_weather", Context.MODE_PRIVATE);
    }

    private static void update(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ForecastWidget.class));
        if (ids.length == 0) return;

        SharedPreferences prefs = preferences(context);
        String placeKey = prefs.getString("place", DEFAULT);
        String[] place = placeKey.split("\\|");
        ZoneId zone = ZoneId.of(place[3]);
        LocalDate today = LocalDate.now(zone);
        String cacheKey = placeKey + "|" + today;
        JSONObject data = null;
        long stamp = 0;
        if (cacheKey.equals(prefs.getString("cachePlace", ""))) {
            try { data = new JSONObject(prefs.getString("weather", "")); }
            catch (Exception ignored) {}
            stamp = prefs.getLong("stamp", 0);
        }
        boolean stale = false;
        if (data == null || System.currentTimeMillis() - stamp >= 15 * 60 * 1000L) {
            if (data == null) render(context, manager, ids, place[0], today, null, "Wetter lädt …");
            try {
                data = fetch(place, today);
                stamp = System.currentTimeMillis();
                prefs.edit().putString("cachePlace", cacheKey).putString("weather", data.toString())
                    .putLong("stamp", stamp).apply();
            } catch (Exception unavailable) {
                stale = true;
            }
        }
        if (!placeKey.equals(prefs.getString("place", DEFAULT))) return;
        String status = data == null ? "Keine Wetterdaten" : (stale ? "Gespeichert " : "")
            + TIME.format(java.time.Instant.ofEpochMilli(stamp).atZone(zone));
        render(context, manager, ids, place[0], today, data, status);
    }

    private static JSONObject fetch(String[] place, LocalDate today) throws Exception {
        Uri.Builder uri = Uri.parse("https://api.open-meteo.com/v1/forecast").buildUpon();
        uri.appendQueryParameter("latitude", place[1]).appendQueryParameter("longitude", place[2])
            .appendQueryParameter("timezone", place[3]).appendQueryParameter("forecast_days", "4")
            .appendQueryParameter("current", "temperature_2m,weather_code")
            .appendQueryParameter("daily", "temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max,wind_speed_10m_max");
        HttpURLConnection conn = (HttpURLConnection) new URL(uri.toString()).openConnection();
        conn.setConnectTimeout(3500);
        conn.setReadTimeout(3500);
        try (InputStream input = conn.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[2048];
            for (int length; (length = input.read(buffer)) != -1; ) {
                output.write(buffer, 0, length);
                if (output.size() > 65536) throw new IllegalStateException("Ungültige Wetterantwort");
            }
            JSONObject data = new JSONObject(new String(output.toByteArray(), StandardCharsets.UTF_8));
            if (!today.toString().equals(data.getJSONObject("daily").getJSONArray("time").optString(0))) {
                throw new IllegalStateException("Falsches Vorhersagedatum");
            }
            return data;
        } finally {
            conn.disconnect();
        }
    }

    private static final int TWO_ROWS = 96;
    private static final int THREE_ROWS = 154;

    private static void render(Context context, AppWidgetManager manager, int[] ids,
                               String place, LocalDate today, JSONObject data, String status) {
        Intent open = new Intent(context, MainActivity.class).setAction(Intent.ACTION_VIEW)
            .setData(Uri.parse("radwetter://weather/today"))
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent click = PendingIntent.getActivity(context, 0, open,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        RemoteViews compact = layout(context, place, today, data, status, click, 1);
        RemoteViews medium = layout(context, place, today, data, status, click, 2);
        RemoteViews tall = layout(context, place, today, data, status, click, 3);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> sizes = new LinkedHashMap<>();
            sizes.put(new SizeF(1, 1), compact);
            sizes.put(new SizeF(1, TWO_ROWS), medium);
            sizes.put(new SizeF(1, THREE_ROWS), tall);
            manager.updateAppWidget(ids, new RemoteViews(sizes));
            return;
        }
        for (int id : ids) {
            int height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT);
            manager.updateAppWidget(id, height >= THREE_ROWS ? tall : height >= TWO_ROWS ? medium : compact);
        }
    }

    private static RemoteViews layout(Context context, String place, LocalDate today, JSONObject data,
                                      String status, PendingIntent click, int rows) {
        JSONObject current = data == null ? null : data.optJSONObject("current");
        JSONObject daily = data == null ? null : data.optJSONObject("daily");
        int code = current == null ? -1 : current.optInt("weather_code", -1);
        String temperature = degrees(current == null ? Double.NaN : current.optDouble("temperature_2m"));
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.weather_widget);
        views.setTextViewText(R.id.widget_place, place);
        views.setTextViewText(R.id.widget_today, current == null ? status
            : symbol(code) + "  " + temperature + "  " + condition(code));
        views.setTextViewText(R.id.widget_status, status.length() == 5 ? "Stand " + status : status);
        views.setViewVisibility(R.id.widget_status, rows >= 2 && current != null ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.widget_days, rows >= 2 ? View.VISIBLE : View.GONE);
        for (int index = 1; index <= DAY_VIEWS.length; index++) {
            views.setViewVisibility(DAY_VIEWS[index - 1], index <= rows ? View.VISIBLE : View.GONE);
            views.setTextViewText(DAY_VIEWS[index - 1], forecast(daily, today, index, rows == 3));
        }
        views.setOnClickPendingIntent(R.id.widget_root, click);
        return views;
    }

    private static String forecast(JSONObject daily, LocalDate today, int index, boolean details) {
        LocalDate date = today.plusDays(index);
        String label = WEEKDAY.format(date);
        JSONArray times = daily == null ? null : daily.optJSONArray("time");
        if (times == null || !date.toString().equals(times.optString(index))) return label + "\n–";
        int code = (int) dailyValue(daily, "weather_code", index, -1);
        String forecast = label + " " + symbol(code) + "\n"
            + degrees(dailyValue(daily, "temperature_2m_min", index, Double.NaN)) + " / "
            + degrees(dailyValue(daily, "temperature_2m_max", index, Double.NaN));
        if (!details) return forecast;
        double rain = dailyValue(daily, "precipitation_probability_max", index, Double.NaN);
        double wind = dailyValue(daily, "wind_speed_10m_max", index, Double.NaN);
        return forecast + "\nRegen " + (Double.isFinite(rain) ? Math.round(rain) + " %" : "–")
            + "\nWind " + (Double.isFinite(wind) ? Math.round(wind) + " km/h" : "–");
    }

    private static String condition(int code) {
        if (code < 0) return "";
        if (code <= 1) return "Sonnig";
        if (code <= 3) return "Wolkig";
        if (code <= 48) return "Nebel";
        if (code >= 95) return "Gewitter";
        if ((code >= 71 && code <= 77) || code == 85 || code == 86) return "Schnee";
        return "Regen";
    }

    private static double dailyValue(JSONObject daily, String field, int index, double fallback) {
        JSONArray values = daily.optJSONArray(field);
        return values == null ? fallback : values.optDouble(index, fallback);
    }

    private static String degrees(double value) {
        return Double.isFinite(value) ? Math.round(value) + "°" : "–";
    }

    private static String symbol(int code) {
        if (code < 0) return "";
        if (code <= 1) return "☀";
        if (code == 2) return "⛅";
        if (code <= 3) return "☁";
        if (code <= 48) return "🌫";
        if ((code >= 71 && code <= 77) || code == 85 || code == 86) return "❄";
        if (code >= 95) return "⛈";
        return "☂";
    }
}
