package com.adwam.app.widget;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Bridge for src/lib/widget.ts: the app sends its snapshot and collects taps made in the widgets. */
@CapacitorPlugin(name = "AdwamWidget")
public class AdwamWidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("data missing");
            return;
        }
        WidgetStore.saveSnapshot(getContext(), data);
        Widgets.updateAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void takeActions(PluginCall call) {
        JSObject r = new JSObject();
        r.put("actions", WidgetStore.takeActions(getContext()));
        call.resolve(r);
        Widgets.updateAll(getContext());
    }
}
