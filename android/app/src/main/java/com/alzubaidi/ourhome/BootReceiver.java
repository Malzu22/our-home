package com.alzubaidi.ourhome;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarms and geofences are cleared on restart or update; put them back. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        AlarmScheduler.rescheduleAll(c);
        GeofenceHelper.register(c);
    }
}
