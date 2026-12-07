package com.alzubaidi.ourhome;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Schedules reminders with the system alarm clock so they fire on time, even in Doze. */
final class AlarmScheduler {
    static final String ACTION_FIRE = "com.alzubaidi.ourhome.ALARM";
    private AlarmScheduler() {}

    static void replaceAll(Context c, JSONArray alarms) {
        JSONArray old = Store.array(c, "alarms");
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.optJSONObject(i);
            if (o != null) cancel(c, o.optString("id"));
        }
        Store.putArray(c, "alarms", alarms);
        rescheduleAll(c);
    }

    static void rescheduleAll(Context c) {
        JSONArray alarms = Store.array(c, "alarms");
        long now = System.currentTimeMillis();
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject o = alarms.optJSONObject(i);
            if (o == null || o.optLong("at") <= now) continue;
            schedule(c, o.optString("id"), o.optString("title"), o.optString("body"), o.optLong("at"), o.optBoolean("soft"));
        }
    }

    static PendingIntent fireIntent(Context c, String id, String title, String body, boolean soft) {
        Intent i = new Intent(c, AlarmReceiver.class)
            .setAction(ACTION_FIRE)
            .setData(Uri.parse("ourhome://alarm/" + Uri.encode(id)))
            .putExtra("id", id).putExtra("title", title).putExtra("body", body).putExtra("soft", soft);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c, String id, String title, String body, long at, boolean soft) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = fireIntent(c, id, title, body, soft);
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        try {
            if (!exact) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else if (soft) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                PendingIntent show = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    static void cancel(Context c, String id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(fireIntent(c, id, "", "", false));
    }
}
