package com.alzubaidi.ourhome;

import android.Manifest;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingClient;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Registers each saved place as a geofence with Google Play services. */
final class GeofenceHelper {
    private GeofenceHelper() {}

    static boolean permitted(Context c) {
        boolean fine = ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean bg = Build.VERSION.SDK_INT < 29
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED;
        return fine && bg;
    }

    /** Saves the places; re-registers only when a location or the permission actually changed. */
    static void setPlaces(Context c, JSONArray places) {
        StringBuilder sig = new StringBuilder(permitted(c) ? "y" : "n");
        for (int i = 0; i < places.length(); i++) {
            JSONObject p = places.optJSONObject(i);
            if (p != null) sig.append(p.optString("id")).append(p.optDouble("lat")).append(p.optDouble("lng")).append(p.optInt("radius"));
        }
        Store.putArray(c, "places", places);
        String old = Store.prefs(c).getString("geoSig", "");
        if (!old.equals(sig.toString())) {
            Store.prefs(c).edit().putString("geoSig", sig.toString()).apply();
            register(c);
        }
    }

    static void refreshIfPermissionChanged(Context c) {
        String sig = Store.prefs(c).getString("geoSig", "");
        boolean was = sig.startsWith("y");
        if (was != permitted(c)) setPlaces(c, Store.array(c, "places"));
    }

    static PendingIntent pending(Context c) {
        Intent i = new Intent(c, GeofenceReceiver.class).setAction("com.alzubaidi.ourhome.GEOFENCE");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        return PendingIntent.getBroadcast(c, 7, i, flags);
    }

    static void register(Context c) {
        Context app = c.getApplicationContext();
        GeofencingClient client = LocationServices.getGeofencingClient(app);
        PendingIntent pi = pending(app);
        client.removeGeofences(pi).addOnCompleteListener(t -> add(app, client, pi));
    }

    private static void add(Context c, GeofencingClient client, PendingIntent pi) {
        if (!permitted(c)) return;
        JSONArray places = Store.array(c, "places");
        List<Geofence> list = new ArrayList<>();
        for (int i = 0; i < places.length() && list.size() < 100; i++) {
            JSONObject p = places.optJSONObject(i);
            if (p == null || !p.has("lat")) continue;
            list.add(new Geofence.Builder()
                .setRequestId(p.optString("id"))
                .setCircularRegion(p.optDouble("lat"), p.optDouble("lng"), (float) Math.max(100, p.optInt("radius", 150)))
                .setExpirationDuration(Geofence.NEVER_EXPIRE)
                .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER)
                .setNotificationResponsiveness(60_000)
                .build());
        }
        if (list.isEmpty()) return;
        GeofencingRequest req = new GeofencingRequest.Builder()
            .setInitialTrigger(0) // don't pop up just because you're already there when the list changes
            .addGeofences(list).build();
        try { client.addGeofences(req, pi); } catch (SecurityException ignored) {}
    }
}
