package com.adwam.app.widget;

import android.content.Context;
import android.graphics.Color;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Everything the widgets show at one moment, worked out from the app's snapshot.
 * Mirrors the Ibadah hero in the app: same windows, same countdown wording, same sky palette.
 */
final class WidgetState {
    static final String[] KEYS = { "subuh", "dzuhur", "ashar", "maghrib", "isya" };
    static final String[] NAMES = { "Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya" };
    /** index into the 6 daily times [subuh, terbit, dzuhur, ashar, maghrib, isya] */
    static final int[] TIDX = { 0, 2, 3, 4, 5 };
    static final long MIN = 60_000L;

    /** Sky palettes, same as the app's hero: dawn, day, afternoon, dusk, night. */
    static final int[][] SKY = {
        { 0xFF3A4358, 0xFF5E6175, 0xFF776D79 },
        { 0xFF3C5966, 0xFF527280, 0xFF5F7D88 },
        { 0xFF3C5050, 0xFF5D6558, 0xFF72705D },
        { 0xFF433D4E, 0xFF67575C, 0xFF786360 },
        { 0xFF1F2833, 0xFF29323E, 0xFF323D4A },
    };
    static final int[] SUN = { 0xFFEBD9C6, 0xFFF0E9D2, 0xFFEAD7AE, 0xFFE8C9AE, 0xFFDCE2E8 };
    static final float[] STARS = { 0.8f, 0f, 0.15f, 0.5f, 1f };

    boolean ok;
    boolean placeSet;
    String place = "";
    long now;
    String date;
    long[] t; // today
    long[] tmrw;
    long[] yday;
    final Set<String> done = new HashSet<>();
    int sholatN;
    boolean allDone;

    // current window
    String curKey; // wajib key or null (terbit / dhuha)
    String winName = ""; // used for the tasbih reset
    String winLabel = "", winRange = "";
    float winPct;
    long winTo;

    // next adzan
    int nextIdx;
    long nextAt;
    boolean nextTomorrow;
    String big = "", unit = "", mini = "", sub = "", ringSub = "";

    // sky
    int[] sky = new int[3];
    int sunCol;
    float stars;
    boolean moon;
    float bodyT;
    float bodyAlpha = 1f;

    // other cards
    int til, tilT, bel, belT, streak;
    JSONObject last, fast, dz;
    boolean wallpaper;

    static WidgetState at(Context c, long now) {
        WidgetState s = new WidgetState();
        s.now = now;
        JSONObject snap = WidgetStore.snapshot(c);
        if (snap == null) return s;
        try {
            s.placeSet = snap.optBoolean("placeSet", true);
            s.place = snap.optString("place", "");
            s.date = dayKey(now, 0);
            JSONArray days = snap.getJSONArray("days");
            for (int i = 0; i < days.length(); i++) {
                JSONObject d = days.getJSONObject(i);
                String k = d.getString("d");
                if (k.equals(s.date)) s.t = times(d);
                else if (k.equals(dayKey(now, 1))) s.tmrw = times(d);
                else if (k.equals(dayKey(now, -1))) s.yday = times(d);
            }
            if (s.t == null || s.tmrw == null) return s;
            if (s.yday == null) s.yday = shift(s.t, -1);

            JSONObject logs = snap.optJSONObject("logs");
            JSONArray today = logs != null ? logs.optJSONArray(s.date) : null;
            if (today != null) for (int i = 0; i < today.length(); i++) s.done.add(today.getString(i));
            JSONObject ov = WidgetStore.overrides(c);
            for (String k : KEYS) {
                String id = s.date + ":" + k;
                if (ov.has(id)) {
                    if (ov.getBoolean(id)) s.done.add(k);
                    else s.done.remove(k);
                }
            }
            for (String k : KEYS) if (s.done.contains(k)) s.sholatN++;
            s.allDone = s.sholatN == 5;

            JSONArray til = snap.optJSONArray("til"), bel = snap.optJSONArray("bel");
            if (til != null) { s.til = til.getInt(0); s.tilT = Math.max(1, til.getInt(1)); }
            if (bel != null) { s.bel = bel.getInt(0); s.belT = Math.max(1, bel.getInt(1)); }
            s.streak = snap.optInt("streak", 0);
            s.last = snap.optJSONObject("last");
            s.fast = snap.optJSONObject("fast");
            JSONObject dz = snap.optJSONObject("dz");
            s.dz = dz != null && s.date.equals(dz.optString("d")) ? dz : new JSONObject();
            s.wallpaper = "wallpaper".equals(snap.optString("theme")) && android.os.Build.VERSION.SDK_INT >= 31;
            s.compute();
            s.ok = true;
        } catch (Exception e) {
            s.ok = false;
        }
        return s;
    }

    private static long[] times(JSONObject d) throws org.json.JSONException {
        JSONArray a = d.getJSONArray("t");
        long[] r = new long[6];
        for (int i = 0; i < 6; i++) r[i] = a.getLong(i);
        return r;
    }

    private static long[] shift(long[] a, int days) {
        long[] r = new long[6];
        for (int i = 0; i < 6; i++) r[i] = a[i] + days * 86_400_000L;
        return r;
    }

    static String dayKey(long ms, int add) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(ms);
        c.add(Calendar.DAY_OF_MONTH, add);
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static String hm(long ms) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(ms);
        return String.format(Locale.US, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE));
    }

    /** "58 mnt", "1 jam 46", "2 jam" */
    static String durShort(long ms) {
        long m = (long) Math.ceil(ms / 60000.0);
        if (m < 60) return m + " mnt";
        long h = m / 60, r = m % 60;
        return h + " jam" + (r > 0 ? " " + r : "");
    }

    /** "58 mnt", "1 jam 12 mnt", "2 jam" */
    static String durLong(long ms) {
        long m = (long) Math.ceil(ms / 60000.0);
        if (m < 60) return m + " mnt";
        long h = m / 60, r = m % 60;
        return h + " jam" + (r > 0 ? " " + r + " mnt" : "");
    }

    boolean started(int i) {
        return t[TIDX[i]] <= now;
    }

    private void compute() {
        long S = t[0], T = t[1], D = t[2], A = t[3], M = t[4], I = t[5];
        long from, to;
        int pal;
        if (now < S) {
            curKey = "isya"; winName = "isya-" + dayKey(now, -1);
            from = yday[5]; to = S; pal = 4;
            winLabel = "Waktu Isya"; winRange = "sampai Subuh " + hm(S);
        } else if (now < T) {
            curKey = "subuh"; winName = "subuh";
            from = S; to = T; pal = 0;
            winLabel = "Waktu Subuh"; winRange = "sampai terbit " + hm(T);
        } else if (now < T + 15 * MIN) {
            curKey = null; winName = "terbit";
            from = T; to = T + 15 * MIN; pal = 1;
            winLabel = "Matahari terbit"; winRange = "dhuha mulai " + hm(to);
        } else if (now < D - 10 * MIN) {
            curKey = null; winName = "dhuha";
            from = T + 15 * MIN; to = D - 10 * MIN; pal = 1;
            winLabel = "Waktu dhuha"; winRange = "sampai " + hm(to);
        } else if (now < D) {
            curKey = null; winName = "dhuha";
            from = D - 10 * MIN; to = D; pal = 1;
            winLabel = "Menjelang Dzuhur"; winRange = "adzan " + hm(D);
        } else if (now < A) {
            curKey = "dzuhur"; winName = "dzuhur";
            from = D; to = A; pal = 1;
            winLabel = "Waktu Dzuhur"; winRange = "sampai " + hm(A);
        } else if (now < M) {
            curKey = "ashar"; winName = "ashar";
            from = A; to = M; pal = 2;
            winLabel = "Waktu Ashar"; winRange = "sampai " + hm(M);
        } else if (now < I) {
            curKey = "maghrib"; winName = "maghrib";
            from = M; to = I; pal = 3;
            winLabel = "Waktu Maghrib"; winRange = "sampai " + hm(I);
        } else {
            curKey = "isya"; winName = "isya";
            from = I; to = tmrw[0]; pal = 4;
            winLabel = "Waktu Isya"; winRange = "sampai Subuh " + hm(tmrw[0]);
        }
        if (!winName.contains("-")) winName = winName + "-" + date;
        winTo = to;
        winPct = clamp((now - from) / (float) Math.max(1, to - from));

        // next adzan
        nextIdx = -1;
        for (int i = 0; i < 5; i++) if (t[TIDX[i]] > now) { nextIdx = i; nextAt = t[TIDX[i]]; break; }
        if (nextIdx < 0) { nextIdx = 0; nextAt = tmrw[0]; nextTomorrow = true; }
        long left = nextAt - now;
        long mins = (long) Math.ceil(left / 60000.0);
        if (mins < 60) { big = String.valueOf(mins); unit = "menit"; mini = mins + " mnt"; }
        else { big = (mins / 60) + ":" + String.format(Locale.US, "%02d", mins % 60); unit = "jam"; mini = big + " jam"; }
        sub = "Menuju adzan " + NAMES[nextIdx] + (nextTomorrow ? " besok" : "") + (place.isEmpty() ? "" : " · " + place);

        if ("isya".equals(curKey)) ringSub = "Jangan lupa witir";
        else if (curKey != null) ringSub = NAMES[idx(curKey)] + " tinggal " + durShort(to - now);
        else if ("Menjelang Dzuhur".equals(winLabel)) ringSub = "Siapkan diri untuk Dzuhur";
        else if (winName.startsWith("terbit")) ringSub = "Matahari sedang terbit";
        else ringSub = "Waktu dhuha sekarang";

        // sky: blend into the next palette over the last 30 minutes of the window
        int nextPal = (pal + 1) % 5;
        float blend = curKey == null ? 0f : clamp(1f - (to - now) / (float) (30 * MIN));
        for (int k = 0; k < 3; k++) sky[k] = mix(SKY[pal][k], SKY[nextPal][k], blend);
        sunCol = mix(SUN[pal], SUN[nextPal], blend);
        stars = STARS[pal] + (STARS[nextPal] - STARS[pal]) * blend;

        // sun or moon on the arc (sun rises on the left, sets on the right)
        if (now >= T && now < M) { moon = false; bodyT = 0.03f + 0.94f * (now - T) / (float) (M - T); }
        else if (now >= M && now < I) { moon = false; bodyT = 0.97f + 0.06f * (now - M) / (float) (I - M); }
        else if (now >= S && now < T) { moon = true; float f = (now - S) / (float) (T - S); bodyT = 0.82f + 0.12f * f; bodyAlpha = 1f - 0.5f * f; }
        else {
            moon = true;
            long a = now >= I ? I : yday[5], b = now >= I ? tmrw[0] : S;
            bodyT = 0.12f + 0.7f * (now - a) / (float) Math.max(1, b - a);
        }
    }

    static int idx(String key) {
        for (int i = 0; i < 5; i++) if (KEYS[i].equals(key)) return i;
        return -1;
    }

    static float clamp(float v) {
        return Math.max(0f, Math.min(1f, v));
    }

    static int mix(int a, int b, float f) {
        return Color.rgb(
            Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * f),
            Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * f),
            Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * f));
    }
}
