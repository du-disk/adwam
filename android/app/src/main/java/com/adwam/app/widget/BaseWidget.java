package com.adwam.app.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Shared behaviour: any change redraws all Adwam widgets so they stay in step with each other. */
public abstract class BaseWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        Widgets.updateAll(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        Widgets.updateAll(c);
    }

    @Override
    public void onDisabled(Context c) {
        // the last widget of this kind is gone; stop ticking if no Adwam widget is left
        Widgets.updateAll(c);
        if (!Widgets.anyPlaced(c)) Widgets.cancelTick(c);
    }
}
