package com.alzubaidi.ourhome;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;
import org.json.JSONArray;
import org.json.JSONException;

@CapacitorPlugin(name = "HomeNative")
public class HomePlugin extends Plugin {
    private static WeakReference<HomePlugin> instance = new WeakReference<>(null);

    static void emitAction() {
        HomePlugin p = instance.get();
        if (p != null) p.notifyListeners("alarmAction", new JSObject());
    }

    @Override
    public void load() {
        instance = new WeakReference<>(this);
        Notifier.channels(getContext());
        if (getActivity() != null) checkIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        checkIntent(intent);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        GeofenceHelper.refreshIfPermissionChanged(getContext());
        AlarmScheduler.rescheduleAll(getContext()); // picks up "exact alarms" if it was just allowed
    }

    private void checkIntent(Intent i) {
        if (i == null || !i.hasExtra("arrivePlace")) return;
        String id = i.getStringExtra("arrivePlace");
        i.removeExtra("arrivePlace");
        if (hasListeners("arrive")) {
            JSObject o = new JSObject();
            o.put("placeId", id);
            notifyListeners("arrive", o);
        } else {
            Store.prefs(getContext()).edit().putString("launchPlace", id).apply();
        }
    }

    @PluginMethod
    public void scheduleAlarms(PluginCall call) {
        JSArray a = call.getArray("alarms", new JSArray());
        AlarmScheduler.replaceAll(getContext(), a);
        call.resolve();
    }

    @PluginMethod
    public void setPlaces(PluginCall call) {
        JSArray a = call.getArray("places", new JSArray());
        GeofenceHelper.setPlaces(getContext(), a);
        call.resolve();
    }

    @PluginMethod
    public void takePendingActions(PluginCall call) {
        JSONArray a = Store.takeActions(getContext());
        JSObject r = new JSObject();
        try { r.put("actions", new JSArray(a.toString())); } catch (JSONException e) { r.put("actions", new JSArray()); }
        call.resolve(r);
    }

    @PluginMethod
    public void takeLaunchPlace(PluginCall call) {
        String id = Store.prefs(getContext()).getString("launchPlace", null);
        Store.prefs(getContext()).edit().remove("launchPlace").apply();
        JSObject r = new JSObject();
        r.put("placeId", id);
        call.resolve(r);
    }

    private boolean granted(String perm) {
        return ContextCompat.checkSelfPermission(getContext(), perm) == PackageManager.PERMISSION_GRANTED;
    }

    private static String s(boolean b) { return b ? "granted" : "denied"; }

    @PluginMethod
    public void permissionStatus(PluginCall call) {
        Context c = getContext();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        JSObject r = new JSObject();
        r.put("notifications", s(NotificationManagerCompat.from(c).areNotificationsEnabled()));
        r.put("exactAlarms", s(Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms())));
        r.put("fullScreen", s(Build.VERSION.SDK_INT < 34 || (nm != null && nm.canUseFullScreenIntent())));
        r.put("location", s(granted(Manifest.permission.ACCESS_FINE_LOCATION)));
        r.put("backgroundLocation", s(GeofenceHelper.permitted(c)));
        call.resolve(r);
    }

    private void openSettings(String action, boolean withPackage) {
        Intent i = new Intent(action);
        if (withPackage) i.setData(Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); }
        catch (Exception e) {
            Intent d = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            d.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(d);
        }
    }

    /** Ask once with the system dialog; if Android won't show it again, open the settings page. */
    private void askOrSettings(String[] perms, int code, String key, Runnable settings) {
        boolean asked = Store.prefs(getContext()).getBoolean(key, false);
        boolean rationale = getActivity() != null && ActivityCompat.shouldShowRequestPermissionRationale(getActivity(), perms[0]);
        if (!asked || rationale) {
            Store.prefs(getContext()).edit().putBoolean(key, true).apply();
            ActivityCompat.requestPermissions(getActivity(), perms, code);
        } else settings.run();
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && !granted(Manifest.permission.POST_NOTIFICATIONS)) {
            askOrSettings(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 101, "askedNotif", () -> {
                Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            });
        } else if (!NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) {
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 31) openSettings(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, true);
        call.resolve();
    }

    @PluginMethod
    public void openFullScreenSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 34) openSettings(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, true);
        else openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true);
        call.resolve();
    }

    @PluginMethod
    public void requestLocation(PluginCall call) {
        if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) {
            askOrSettings(new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 102, "askedLoc",
                () -> openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true));
        }
        call.resolve();
    }

    @PluginMethod
    public void requestBackgroundLocation(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 29 && !granted(Manifest.permission.ACCESS_BACKGROUND_LOCATION)) {
            // On Android 11+ this opens the app's location page, where you pick "Allow all the time".
            askOrSettings(new String[] {Manifest.permission.ACCESS_BACKGROUND_LOCATION}, 103, "askedBg",
                () -> openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true));
        }
        call.resolve();
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true);
        call.resolve();
    }
}
