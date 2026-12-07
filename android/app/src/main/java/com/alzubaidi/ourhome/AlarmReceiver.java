package com.alzubaidi.ourhome;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The system alarm went off: ring (or show a quiet event alert). */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra("id");
        if (id == null) return;
        String title = i.getStringExtra("title");
        String body = i.getStringExtra("body");
        if (i.getBooleanExtra("soft", false)) Notifier.showEvent(c, id, title, body);
        else Notifier.showAlarm(c, id, title, body);
    }
}
