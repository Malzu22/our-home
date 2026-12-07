package com.alzubaidi.ourhome;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationManagerCompat;

/** Stop / Snooze, from the notification buttons or the full-screen alarm. */
public class ActionReceiver extends BroadcastReceiver {
    static final String STOP = "com.alzubaidi.ourhome.STOP";
    static final String SNOOZE = "com.alzubaidi.ourhome.SNOOZE";
    static final long SNOOZE_MS = 9 * 60 * 1000L;

    @Override
    public void onReceive(Context c, Intent i) {
        handle(c, i.getAction(), i.getStringExtra("id"), i.getStringExtra("title"), i.getStringExtra("body"));
    }

    static void handle(Context c, String action, String id, String title, String body) {
        if (id == null) return;
        NotificationManagerCompat.from(c).cancel(Notifier.nid(id));
        AlarmActivity.closeIfShowing(id);
        String base = id.split("\\|")[0];
        if (SNOOZE.equals(action)) {
            long until = System.currentTimeMillis() + SNOOZE_MS;
            AlarmScheduler.schedule(c, base + "|s", title, body, until, false);
            Store.addAction(c, id, "snooze", until);
        } else {
            Store.addAction(c, id, "done", 0);
        }
        HomePlugin.emitAction();
    }
}
