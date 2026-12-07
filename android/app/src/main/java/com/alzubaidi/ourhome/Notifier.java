package com.alzubaidi.ourhome;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONObject;

final class Notifier {
    static final String CH_ALARM = "alarm_ring_v1";
    static final String CH_ARRIVE = "arrival_v1";
    static final String CH_EVENT = "events_v1";
    private Notifier() {}

    static int nid(String id) { return id.hashCode(); }

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        Uri alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (alarmSound == null) alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        NotificationChannel alarm = new NotificationChannel(CH_ALARM, "Alarms", NotificationManager.IMPORTANCE_HIGH);
        alarm.setDescription("Reminders that ring until you stop them");
        alarm.setSound(alarmSound, new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        alarm.enableVibration(true);
        alarm.setVibrationPattern(new long[] {0, 600, 400, 600, 400, 600});
        alarm.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel arrive = new NotificationChannel(CH_ARRIVE, "Arrival lists", NotificationManager.IMPORTANCE_HIGH);
        arrive.setDescription("Your list when you arrive at a store");
        NotificationChannel ev = new NotificationChannel(CH_EVENT, "Calendar alerts", NotificationManager.IMPORTANCE_DEFAULT);
        nm.createNotificationChannel(alarm);
        nm.createNotificationChannel(arrive);
        nm.createNotificationChannel(ev);
    }

    private static void post(Context c, int id, Notification n) {
        try { NotificationManagerCompat.from(c).notify(id, n); } catch (SecurityException ignored) {}
    }

    private static PendingIntent action(Context c, String act, String id, String title, String body, int code) {
        Intent i = new Intent(c, ActionReceiver.class).setAction(act)
            .putExtra("id", id).putExtra("title", title).putExtra("body", body);
        return PendingIntent.getBroadcast(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void showAlarm(Context c, String id, String title, String body) {
        channels(c);
        int n = nid(id);
        Intent full = new Intent(c, AlarmActivity.class)
            .putExtra("id", id).putExtra("title", title).putExtra("body", body)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent fullPi = PendingIntent.getActivity(c, n, full, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notif = new NotificationCompat.Builder(c, CH_ALARM)
            .setSmallIcon(R.drawable.ic_stat_home)
            .setColor(0xFFFF9500)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setFullScreenIntent(fullPi, true)
            .setContentIntent(fullPi)
            .setOngoing(true)
            .setAutoCancel(false)
            .setTimeoutAfter(15 * 60 * 1000L)
            .addAction(0, "Snooze", action(c, ActionReceiver.SNOOZE, id, title, body, n + 1))
            .addAction(0, "Stop", action(c, ActionReceiver.STOP, id, title, body, n + 2))
            .build();
        notif.flags |= Notification.FLAG_INSISTENT; // keeps ringing until Stop or Snooze
        post(c, n, notif);
    }

    static void showEvent(Context c, String id, String title, String body) {
        channels(c);
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, nid(id), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        post(c, nid(id), new NotificationCompat.Builder(c, CH_EVENT)
            .setSmallIcon(R.drawable.ic_stat_home).setColor(0xFF007AFF)
            .setContentTitle(title).setContentText(body)
            .setCategory(NotificationCompat.CATEGORY_EVENT)
            .setContentIntent(pi).setAutoCancel(true).build());
    }

    static void showArrival(Context c, String placeId) {
        JSONObject p = Store.findPlace(c, placeId);
        if (p == null || p.optInt("count") <= 0) return;
        long last = Store.prefs(c).getLong("lastArrive_" + placeId, 0);
        if (System.currentTimeMillis() - last < 2 * 3600 * 1000L) return; // once per visit
        Store.prefs(c).edit().putLong("lastArrive_" + placeId, System.currentTimeMillis()).apply();
        channels(c);
        String name = p.optString("name", "this place");
        JSONArray lines = p.optJSONArray("lines");
        NotificationCompat.InboxStyle inbox = new NotificationCompat.InboxStyle();
        StringBuilder preview = new StringBuilder();
        if (lines != null) for (int i = 0; i < lines.length(); i++) {
            String l = lines.optString(i);
            inbox.addLine(l);
            if (i < 3) preview.append(i == 0 ? "" : ", ").append(l.replace("• ", ""));
        }
        int count = p.optInt("count");
        if (lines != null && count > lines.length()) inbox.setSummaryText("+" + (count - lines.length()) + " more");
        inbox.setBigContentTitle("You’re at " + name);
        Intent open = new Intent(c, MainActivity.class).putExtra("arrivePlace", placeId)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, nid("arrive:" + placeId), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        post(c, nid("arrive:" + placeId), new NotificationCompat.Builder(c, CH_ARRIVE)
            .setSmallIcon(R.drawable.ic_stat_home).setColor(0xFFFF9500)
            .setContentTitle("You’re at " + name)
            .setContentText(count + (count == 1 ? " thing" : " things") + " to get: " + preview)
            .setStyle(inbox)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentIntent(pi).setAutoCancel(true)
            .addAction(0, "Open list", pi)
            .build());
    }
}
