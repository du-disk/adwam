package com.adwam.app.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONException;
import org.json.JSONObject;

/** Taps inside the widgets, the once-a-minute tick, and clock changes. */
public class WidgetActions extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (Widgets.TOGGLE.equals(a)) toggle(c, i.getStringExtra("key"), i.getStringExtra("date"));
        else if (Widgets.TASBIH.equals(a)) tasbih(c);
        Widgets.updateAll(c);
    }

    private static void toggle(Context c, String key, String date) {
        if (key == null || date == null) return;
        WidgetState st = WidgetState.at(c, System.currentTimeMillis());
        // a tap on yesterday's widget after midnight does nothing
        if (!st.ok || !date.equals(st.date)) return;
        boolean on = !st.done.contains(key);
        WidgetStore.setOverride(c, date, key, on);
        try {
            WidgetStore.addAction(c, new JSONObject().put("t", "prayer").put("date", date).put("key", key).put("on", on));
        } catch (JSONException ignored) {
        }
    }

    private static void tasbih(Context c) {
        WidgetState st = WidgetState.at(c, System.currentTimeMillis());
        if (!st.ok) return;
        int n = WidgetStore.tasbih(c, st.winName);
        if (n >= 99) n = 0;
        else {
            n++;
            if (n == 99) {
                try {
                    WidgetStore.addAction(c, new JSONObject().put("t", "dzikir").put("date", st.date));
                } catch (JSONException ignored) {
                }
            }
        }
        WidgetStore.setTasbih(c, st.winName, n);
    }
}
