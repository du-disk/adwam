package com.adwam.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.adwam.app.widget.AdwamWidgetPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdwamWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
