package com.adwam.app.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import com.adwam.app.MainActivity;
import com.adwam.app.R;
import org.json.JSONObject;

/** Builds every widget's view from {@link WidgetState} and keeps them ticking once a minute. */
public final class Widgets {
    static final String TOGGLE = "com.adwam.app.widget.TOGGLE";
    static final String TASBIH = "com.adwam.app.widget.TASBIH";
    static final String TICK = "com.adwam.app.widget.TICK";

    static final String[] TAS_LATIN = { "Subhanallah", "Alhamdulillah", "Allahu akbar" };
    static final String[] TAS_AR = { "سُبْحَانَ اللهِ", "الْحَمْدُ لِلّٰهِ", "اللهُ أَكْبَرُ" };

    static final Class<?>[] PROVIDERS = {
        SkyWidget.class, MiniWidget.class, RingWidget.class, TargetWidget.class, TasbihWidget.class, TodayWidget.class,
    };

    private Widgets() {}

    /** Redraw every Adwam widget on the home screen and plan the next minute's redraw. */
    public static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        long now = System.currentTimeMillis();
        WidgetState st = WidgetState.at(c, now);
        boolean any = false;
        for (Class<?> p : PROVIDERS) {
            int[] ids = m.getAppWidgetIds(new ComponentName(c, p));
            for (int id : ids) {
                any = true;
                update(c, m, id, kindOf(p), st);
            }
        }
        if (any) scheduleTick(c, now);
    }

    static boolean anyPlaced(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> p : PROVIDERS) if (m.getAppWidgetIds(new ComponentName(c, p)).length > 0) return true;
        return false;
    }

    static String kindOf(Class<?> p) {
        if (p == SkyWidget.class) return "sky";
        if (p == MiniWidget.class) return "mini";
        if (p == RingWidget.class) return "ring";
        if (p == TargetWidget.class) return "target";
        if (p == TasbihWidget.class) return "tasbih";
        return "today";
    }

    static void update(Context c, AppWidgetManager m, int id, String kind, WidgetState st) {
        RemoteViews v;
        try {
            v = build(c, m, id, kind, st);
        } catch (Exception e) {
            v = setup(c, id, "Buka Adwam", "Ketuk untuk memuat jadwal.", true);
        }
        m.updateAppWidget(id, v);
    }

    static RemoteViews build(Context c, AppWidgetManager m, int id, String kind, WidgetState st) {
        if (!st.ok) {
            boolean small = kind.equals("mini") || kind.equals("tasbih") || kind.equals("today");
            if (st.date != null && !st.placeSet) return setup(c, id, "Lokasi belum diatur", "Jadwal sholat butuh lokasi kamu sekali saja.", small);
            return setup(c, id, "Buka Adwam sekali", "Supaya jadwal sholat tersimpan di HP.", small);
        }
        Bundle o = m.getAppWidgetOptions(id);
        float dens = c.getResources().getDisplayMetrics().density;
        float s = Math.min(dens, 2.5f);
        int wdp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int hdp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        switch (kind) {
            case "sky": return sky(c, id, st, wdp > 0 ? wdp : 340, hdp > 0 ? hdp : 190, s);
            case "mini": return mini(c, id, st, s);
            case "ring": return ring(c, id, st, s);
            case "target": return target(c, id, st, s);
            case "tasbih": return tasbih(c, id, st);
            default: return today(c, id, st);
        }
    }

    // ---- opening the app and taps

    static PendingIntent open(Context c, int id, int slot, String path) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("com.adwam.app://buka/" + path), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, id * 32 + slot, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static PendingIntent broadcast(Context c, int id, int slot, String action, String key, String date) {
        Intent i = new Intent(c, WidgetActions.class).setAction(action);
        i.setData(Uri.parse("adwam-widget://" + id + "/" + slot));
        if (key != null) i.putExtra("key", key);
        if (date != null) i.putExtra("date", date);
        return PendingIntent.getBroadcast(c, id * 32 + slot, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void scheduleTick(Context c, long now) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, WidgetActions.class).setAction(TICK);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long next = (now / 60_000L + 1) * 60_000L + 500;
        // RTC (not _WAKEUP): runs only while the phone is awake, so it costs no battery when the screen is off.
        am.setWindow(AlarmManager.RTC, next, 5_000L, pi);
    }

    static void cancelTick(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, WidgetActions.class).setAction(TICK);
        am.cancel(PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }

    // ---- the widgets

    static RemoteViews setup(Context c, int id, String title, String sub, boolean small) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_setup);
        v.setTextViewText(R.id.title, title);
        v.setTextViewText(R.id.sub, sub);
        v.setViewVisibility(R.id.sub, small ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.btn, small ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "home"));
        return v;
    }

    static RemoteViews sky(Context c, int id, WidgetState st, int wdp, int hdp, float s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_sky);
        boolean done = st.allDone;
        v.setImageViewBitmap(R.id.art, Art.sky(st, Math.round(wdp * s), Math.round(hdp * s), s, done));
        if (done) {
            v.setTextViewText(R.id.sub, "Alhamdulillah");
            v.setTextViewText(R.id.big, "5/5");
            v.setTextViewText(R.id.unit, "sholat hari ini");
            v.setViewVisibility(R.id.extra, st.streak > 0 ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.extra, st.streak + " hari beruntun");
        } else {
            v.setTextViewText(R.id.sub, st.sub);
            v.setTextViewText(R.id.big, st.big);
            v.setTextViewText(R.id.unit, st.unit);
            v.setViewVisibility(R.id.extra, View.GONE);
        }
        boolean roomy = hdp >= 160;
        v.setViewVisibility(R.id.barBox, roomy && !done ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.winLabel, st.winLabel);
        v.setTextViewText(R.id.winRange, st.winRange);
        v.setProgressBar(R.id.winBar, 1000, Math.round(st.winPct * 1000), false);
        v.setContentDescription(R.id.root, st.sub + ", " + st.big + " " + st.unit + ". " + st.winLabel + " " + st.winRange);

        int[] pill = { R.id.pill0, R.id.pill1, R.id.pill2, R.id.pill3, R.id.pill4 };
        int[] name = { R.id.pname0, R.id.pname1, R.id.pname2, R.id.pname3, R.id.pname4 };
        int[] time = { R.id.ptime0, R.id.ptime1, R.id.ptime2, R.id.ptime3, R.id.ptime4 };
        int[] chk = { R.id.pchk0, R.id.pchk1, R.id.pchk2, R.id.pchk3, R.id.pchk4 };
        for (int i = 0; i < 5; i++) {
            String k = WidgetState.KEYS[i];
            boolean started = st.started(i), isDone = started && st.done.contains(k), cur = k.equals(st.curKey) && !st.winName.contains(WidgetState.dayKey(st.now, -1));
            v.setInt(pill[i], "setBackgroundResource", isDone ? R.drawable.w_pill_done : cur ? R.drawable.w_pill_cur : R.drawable.w_pill_off);
            v.setTextColor(name[i], isDone ? 0xFF0E5E4A : 0xFFFFFFFF);
            v.setTextColor(time[i], isDone ? 0xCC0E5E4A : 0xCCFFFFFF);
            v.setTextViewText(time[i], WidgetState.hm(st.t[WidgetState.TIDX[i]]));
            v.setViewVisibility(chk[i], isDone ? View.VISIBLE : View.GONE);
            v.setFloat(pill[i], "setAlpha", started ? 1f : 0.55f);
            String n = WidgetState.NAMES[i];
            v.setContentDescription(pill[i], started ? (isDone ? n + " sudah dicatat, ketuk untuk batal" : "Catat sholat " + n) : n + " belum masuk waktu");
            if (started) v.setOnClickPendingIntent(pill[i], broadcast(c, id, 1 + i, TOGGLE, k, st.date));
            else v.setOnClickPendingIntent(pill[i], open(c, id, 1 + i, "ibadah"));
        }
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "ibadah"));
        return v;
    }

    static RemoteViews mini(Context c, int id, WidgetState st, float s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_mini);
        v.setImageViewBitmap(R.id.icon, Art.horizon(st, Math.round(30 * s), s));
        Bundle o = AppWidgetManager.getInstance(c).getAppWidgetOptions(id);
        int wdp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), hdp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        v.setImageViewBitmap(R.id.art, Art.gradient(st, Math.round((wdp > 0 ? wdp : 176) * s), Math.round((hdp > 0 ? hdp : 84) * s), s));
        v.setTextViewText(R.id.name, WidgetState.NAMES[st.nextIdx] + " " + WidgetState.hm(st.nextAt));
        v.setTextViewText(R.id.big, st.mini);
        v.setContentDescription(R.id.root, st.sub + ", " + st.mini + " lagi");
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "ibadah"));
        return v;
    }

    static int sys(Context c, int res, int fallback) {
        return Build.VERSION.SDK_INT >= 31 ? c.getColor(res) : fallback;
    }

    static RemoteViews ring(Context c, int id, WidgetState st, float s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_ring);
        int track = 0xFFEDE3CB, col = 0xFFB8975A, ink = 0xFF2E2616, unit = 0xFF7A5A1E, sub = 0xFF6E5A33;
        if (Build.VERSION.SDK_INT >= 31 && st.wallpaper) {
            track = sys(c, android.R.color.system_accent1_100, track);
            col = sys(c, android.R.color.system_accent1_500, col);
            ink = sys(c, android.R.color.system_accent1_900, ink);
            unit = sub = sys(c, android.R.color.system_accent1_700, unit);
            v.setColorStateList(R.id.root, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent1_10, 0xFFFBF6EA)));
        }
        v.setImageViewBitmap(R.id.ring, Art.ring(Math.round(104 * s), s, st.winPct, track, col));
        v.setTextViewText(R.id.big, st.big);
        v.setTextViewText(R.id.unit, st.unit);
        v.setTextViewText(R.id.name, WidgetState.NAMES[st.nextIdx] + " · " + WidgetState.hm(st.nextAt));
        v.setTextViewText(R.id.sub, st.ringSub);
        v.setTextColor(R.id.big, ink);
        v.setTextColor(R.id.name, ink);
        v.setTextColor(R.id.unit, unit);
        v.setTextColor(R.id.sub, sub);
        v.setContentDescription(R.id.root, st.sub + ", " + st.big + " " + st.unit + ". " + st.ringSub);
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "ibadah"));
        return v;
    }

    static RemoteViews target(Context c, int id, WidgetState st, float s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_target);
        int[] cols = { 0xFF2F6F5A, 0xFF5E8C78, 0xFFA88B55 };
        int[] tracks = { 0xFFE4F1EB, 0xFFE9F0EC, 0xFFF2EDE2 };
        int[] text = { 0xFF2F6F5A, 0xFF5E8C78, 0xFF8A6A2E };
        int body = 0xFF5B6660, head = 0xFF3B4640;
        if (Build.VERSION.SDK_INT >= 31 && st.wallpaper) {
            cols = new int[] { sys(c, android.R.color.system_accent1_600, cols[0]), sys(c, android.R.color.system_accent2_500, cols[1]), sys(c, android.R.color.system_accent3_500, cols[2]) };
            tracks = new int[] { sys(c, android.R.color.system_accent1_100, tracks[0]), sys(c, android.R.color.system_accent2_100, tracks[1]), sys(c, android.R.color.system_accent3_100, tracks[2]) };
            text = cols;
            body = sys(c, android.R.color.system_neutral2_600, body);
            head = sys(c, android.R.color.system_neutral1_800, head);
            v.setColorStateList(R.id.root, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_neutral1_10, 0xFFFFFFFF)));
            v.setInt(R.id.flame, "setColorFilter", cols[0]);
        }
        v.setImageViewBitmap(R.id.rings, Art.rings(Math.round(76 * s), new float[] { st.sholatN / 5f, st.til / (float) st.tilT, st.bel / (float) st.belT }, tracks, cols));
        v.setTextViewText(R.id.l1, bold(st.sholatN + "/5", " sholat"));
        v.setTextViewText(R.id.l2, bold(Math.min(st.til, st.tilT) + "/" + st.tilT, " ayat"));
        v.setTextViewText(R.id.l3, bold(Math.min(st.bel, st.belT) + "/" + st.belT, " mnt"));
        int[] ls = { R.id.l1, R.id.l2, R.id.l3 };
        for (int i = 0; i < 3; i++) v.setTextColor(ls[i], body);
        v.setTextColor(R.id.title, head);
        v.setTextColor(R.id.streak, text[0]);
        v.setTextViewText(R.id.streak, st.streak > 0 ? st.streak + " hari beruntun" : "Mulai beruntun hari ini");
        v.setContentDescription(R.id.root, "Target hari ini: " + st.sholatN + " dari 5 sholat, " + st.til + " dari " + st.tilT + " ayat, " + st.bel + " dari " + st.belT + " menit belajar");
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "home"));
        return v;
    }

    private static CharSequence bold(String a, String b) {
        android.text.SpannableString sp = new android.text.SpannableString(a + b);
        sp.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), 0, a.length(), 0);
        return sp;
    }

    static RemoteViews tasbih(Context c, int id, WidgetState st) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_tasbih);
        int n = WidgetStore.tasbih(c, st.winName);
        boolean fin = n >= 99;
        int k = Math.min(2, n / 33);
        if (fin) {
            v.setTextViewText(R.id.name, "Selesai, masya Allah");
            v.setTextViewText(R.id.ar, "لَا إِلٰهَ إِلَّا اللهُ");
            v.setTextViewText(R.id.btn, "Ulang");
        } else {
            v.setTextViewText(R.id.name, bold(TAS_LATIN[k], "  " + (n - k * 33) + "/33"));
            v.setTextViewText(R.id.ar, TAS_AR[k]);
            v.setTextViewText(R.id.btn, "+1");
        }
        int[] bars = { R.id.b0, R.id.b1, R.id.b2 };
        for (int j = 0; j < 3; j++) v.setProgressBar(bars[j], 33, Math.max(0, Math.min(33, n - j * 33)), false);
        if (Build.VERSION.SDK_INT >= 31 && st.wallpaper) {
            v.setColorStateList(R.id.root, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent1_700, 0xFF0E5E4A)));
            v.setColorStateList(R.id.btn, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent3_200, 0xFFE3CD9A)));
            v.setTextColor(R.id.btn, sys(c, android.R.color.system_accent3_900, 0xFF2E2616));
        }
        v.setContentDescription(R.id.btn, fin ? "Ulangi tasbih" : "Tambah hitungan " + TAS_LATIN[k]);
        v.setOnClickPendingIntent(R.id.btn, broadcast(c, id, 6, TASBIH, null, st.date));
        v.setOnClickPendingIntent(R.id.root, open(c, id, 0, "tasbih"));
        return v;
    }

    static RemoteViews today(Context c, int id, WidgetState st) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_today);
        long S = st.t[0], D = st.t[2], A = st.t[3], M = st.t[4], I = st.t[5], now = st.now;
        String fastToday = st.fast != null ? st.fast.optString(st.date, "") : "";
        String fastTmrw = st.fast != null ? st.fast.optString(WidgetState.dayKey(now, 1), "") : "";
        boolean dzPagi = now >= S && now < D && !st.dz.optBoolean("pagi"), dzPetang = now >= A && now < I && !st.dz.optBoolean("petang");
        int bg = R.drawable.w_bg_white, tile = R.drawable.w_tile_green, icon = R.drawable.ic_w_book;
        String label, title, sub = null, btn = null, path;
        float bar = -1, sand = -1;
        if (!fastToday.isEmpty() && now < I) {
            bg = R.drawable.w_bg_cream; tile = R.drawable.w_tile_sand; icon = R.drawable.ic_w_fast; path = "puasa";
            if (now < S) { label = fastToday + " · sahur"; title = "Sahur sampai " + WidgetState.hm(S); sub = "Tidak ada imsak, makan sampai adzan Subuh"; btn = "Lihat"; }
            else if (now < M) { label = fastToday + " · berbuka " + WidgetState.hm(M); title = WidgetState.durLong(M - now) + " lagi"; sand = (now - S) / (float) (M - S); btn = "Doa"; }
            else { label = fastToday; title = "Waktunya berbuka"; sub = "Segerakan berbuka, baca doanya"; btn = "Doa"; }
        } else if (!fastTmrw.isEmpty() && now >= I) {
            bg = R.drawable.w_bg_cream; tile = R.drawable.w_tile_sand; icon = R.drawable.ic_w_fast; path = "puasa";
            label = "Besok"; title = fastTmrw; sub = "Sahur sampai adzan Subuh " + WidgetState.hm(st.tmrw[0]); btn = "Lihat";
        } else if (dzPagi || dzPetang) {
            tile = R.drawable.w_tile_sand; icon = dzPagi ? R.drawable.ic_w_sun : R.drawable.ic_w_moon;
            path = "pp?m=" + (dzPagi ? "pagi" : "petang");
            label = dzPagi ? "Dzikir pagi" : "Dzikir petang"; title = "Belum dibaca";
            sub = "Sampai " + (dzPagi ? "Dzuhur " + WidgetState.hm(D) : "Isya " + WidgetState.hm(I)); btn = "Mulai";
        } else {
            JSONObject L = st.last;
            if (L != null) {
                label = "Lanjut ngaji"; title = L.optString("name") + " · ayat " + L.optInt("a", 1);
                bar = L.optInt("a", 1) / (float) Math.max(1, L.optInt("total", 1));
                path = "quran?s=" + L.optInt("s", 1) + "&a=" + L.optInt("a", 1);
            } else {
                label = "Mulai ngaji"; title = "Al-Fatihah · ayat 1"; bar = 0; path = "quran?s=1&a=1";
            }
        }
        v.setInt(R.id.root, "setBackgroundResource", bg);
        v.setInt(R.id.tile, "setBackgroundResource", tile);
        v.setImageViewResource(R.id.icon, icon);
        v.setTextViewText(R.id.label, label);
        v.setTextViewText(R.id.title, title);
        v.setViewVisibility(R.id.sub, sub != null ? View.VISIBLE : View.GONE);
        if (sub != null) v.setTextViewText(R.id.sub, sub);
        v.setViewVisibility(R.id.bar, bar >= 0 ? View.VISIBLE : View.GONE);
        if (bar >= 0) v.setProgressBar(R.id.bar, 1000, Math.round(WidgetState.clamp(bar) * 1000), false);
        v.setViewVisibility(R.id.barSand, sand >= 0 ? View.VISIBLE : View.GONE);
        if (sand >= 0) v.setProgressBar(R.id.barSand, 1000, Math.round(WidgetState.clamp(sand) * 1000), false);
        boolean cream = bg == R.drawable.w_bg_cream;
        v.setTextColor(R.id.label, cream ? 0xFF7A5A1E : 0xFF5B6660);
        v.setTextColor(R.id.title, cream ? 0xFF2E2616 : 0xFF101814);
        v.setViewVisibility(R.id.play, btn == null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.btn, btn != null ? View.VISIBLE : View.GONE);
        if (btn != null) {
            v.setTextViewText(R.id.btn, btn);
            v.setInt(R.id.btn, "setBackgroundResource", cream ? R.drawable.w_btn_dark : R.drawable.w_btn_green);
            v.setTextColor(R.id.btn, cream ? 0xFFFBF6EA : 0xFFFFFFFF);
        }
        if (Build.VERSION.SDK_INT >= 31 && st.wallpaper && !cream) {
            v.setColorStateList(R.id.root, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_neutral1_10, 0xFFFFFFFF)));
            v.setColorStateList(R.id.tile, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent1_100, 0xFFE4F1EB)));
            v.setColorStateList(R.id.play, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent1_600, 0xFF0E5E4A)));
            v.setColorStateList(R.id.btn, "setBackgroundTintList", ColorStateList.valueOf(sys(c, android.R.color.system_accent1_600, 0xFF0E5E4A)));
        }
        PendingIntent go = open(c, id, 0, path);
        v.setOnClickPendingIntent(R.id.root, go);
        v.setOnClickPendingIntent(R.id.play, go);
        v.setOnClickPendingIntent(R.id.btn, go);
        v.setContentDescription(R.id.root, label + ", " + title + (sub != null ? ", " + sub : ""));
        return v;
    }
}
