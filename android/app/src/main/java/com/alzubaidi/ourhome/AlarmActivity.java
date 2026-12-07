package com.alzubaidi.ourhome;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.lang.ref.WeakReference;
import java.util.Date;

/** Full-screen alarm over the lock screen, styled like the iPhone clock alarm. */
public class AlarmActivity extends Activity {
    private static WeakReference<AlarmActivity> current = new WeakReference<>(null);
    private String id, title, body;
    private TextView clock, titleView, bodyView;

    static void closeIfShowing(String id) {
        AlarmActivity a = current.get();
        if (a != null && id.equals(a.id)) a.runOnUiThread(a::finish);
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        current = new WeakReference<>(this);
        setContentView(build());
        bind(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); bind(intent); }

    @Override
    protected void onDestroy() { if (current.get() == this) current = new WeakReference<>(null); super.onDestroy(); }

    @Override
    public void onBackPressed() { /* use Stop or Snooze */ }

    private void bind(Intent i) {
        id = i.getStringExtra("id"); title = i.getStringExtra("title"); body = i.getStringExtra("body");
        String t = DateFormat.getTimeFormat(this).format(new Date()).replace(" AM", "").replace(" PM", "");
        clock.setText(t);
        titleView.setText(title == null ? "Reminder" : title);
        bodyView.setText(body == null ? "" : body);
        bodyView.setVisibility(body == null || body.isEmpty() ? View.GONE : View.VISIBLE);
    }

    private int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    private View build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(24), dp(90), dp(24), dp(56));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] {0xFF3A3A3C, 0xFF000000});
        root.setBackground(bg);

        TextView label = text("Alarm", 17, 0x99FFFFFF, Typeface.create("sans-serif-medium", Typeface.NORMAL));
        clock = text("", 88, Color.WHITE, Typeface.create("sans-serif-thin", Typeface.NORMAL));
        clock.setLetterSpacing(-0.03f);
        titleView = text("", 28, Color.WHITE, Typeface.create("sans-serif-medium", Typeface.NORMAL));
        titleView.setPadding(0, dp(8), 0, dp(4));
        bodyView = text("", 17, 0xA0FFFFFF, Typeface.DEFAULT);
        root.addView(label); root.addView(clock); root.addView(titleView); root.addView(bodyView);

        View spacer = new View(this);
        root.addView(spacer, new LinearLayout.LayoutParams(1, 0, 1f));

        Button snooze = new Button(this);
        snooze.setText("Snooze");
        snooze.setAllCaps(false);
        snooze.setTextColor(Color.WHITE);
        snooze.setTextSize(20);
        snooze.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        snooze.setStateListAnimator(null);
        GradientDrawable sb = new GradientDrawable(); sb.setColor(0xFFFF9500); sb.setCornerRadius(dp(16));
        snooze.setBackground(sb);
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(60));
        slp.bottomMargin = dp(24);
        root.addView(snooze, slp);

        Button stop = new Button(this);
        stop.setText("Stop");
        stop.setAllCaps(false);
        stop.setTextColor(Color.WHITE);
        stop.setTextSize(20);
        stop.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        stop.setStateListAnimator(null);
        GradientDrawable stb = new GradientDrawable(); stb.setShape(GradientDrawable.OVAL); stb.setColor(0x33FFFFFF);
        stop.setBackground(stb);
        root.addView(stop, new LinearLayout.LayoutParams(dp(100), dp(100)));

        snooze.setOnClickListener(v -> { ActionReceiver.handle(this, ActionReceiver.SNOOZE, id, title, body); finish(); });
        stop.setOnClickListener(v -> { ActionReceiver.handle(this, ActionReceiver.STOP, id, title, body); finish(); });
        return root;
    }

    private TextView text(String s, float sp, int color, Typeface tf) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(sp); t.setTextColor(color); t.setTypeface(tf); t.setGravity(Gravity.CENTER);
        return t;
    }
}
