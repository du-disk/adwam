package com.adwam.app.widget;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the widgets keep on the phone: the app's snapshot, taps not yet seen by the app, tasbih count. */
final class WidgetStore {
    private static final String FILE = "adwam_widget";

    private WidgetStore() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    /** New data from the app. Local prayer overrides are dropped once the app has taken every queued tap. */
    static synchronized void saveSnapshot(Context c, String json) {
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit().putString("snap", json);
        if ("[]".equals(p.getString("actions", "[]"))) e.remove("ov");
        e.apply();
    }

    static JSONObject snapshot(Context c) {
        String s = prefs(c).getString("snap", null);
        if (s == null) return null;
        try {
            return new JSONObject(s);
        } catch (JSONException e) {
            return null;
        }
    }

    static synchronized void addAction(Context c, JSONObject a) {
        SharedPreferences p = prefs(c);
        try {
            JSONArray arr = new JSONArray(p.getString("actions", "[]"));
            arr.put(a);
            p.edit().putString("actions", arr.toString()).apply();
        } catch (JSONException ignored) {
        }
    }

    static synchronized String takeActions(Context c) {
        SharedPreferences p = prefs(c);
        String s = p.getString("actions", "[]");
        p.edit().putString("actions", "[]").apply();
        return s;
    }

    static JSONObject overrides(Context c) {
        try {
            return new JSONObject(prefs(c).getString("ov", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static synchronized void setOverride(Context c, String date, String key, boolean on) {
        JSONObject o = overrides(c);
        try {
            o.put(date + ":" + key, on);
        } catch (JSONException ignored) {
        }
        prefs(c).edit().putString("ov", o.toString()).apply();
    }

    /** Tasbih count for the current prayer window; a new window starts again from 0. */
    static int tasbih(Context c, String window) {
        SharedPreferences p = prefs(c);
        if (!window.equals(p.getString("tasKey", ""))) return 0;
        return p.getInt("tas", 0);
    }

    static void setTasbih(Context c, String window, int n) {
        prefs(c).edit().putString("tasKey", window).putInt("tas", n).apply();
    }
}
