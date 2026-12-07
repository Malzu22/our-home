package com.alzubaidi.ourhome;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Small on-device store shared by the plugin, receivers and the alarm screen. */
final class Store {
    private Store() {}

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("ourhome", Context.MODE_PRIVATE);
    }

    static JSONArray array(Context c, String key) {
        try { return new JSONArray(prefs(c).getString(key, "[]")); }
        catch (JSONException e) { return new JSONArray(); }
    }

    static void putArray(Context c, String key, JSONArray value) {
        prefs(c).edit().putString(key, value.toString()).commit();
    }

    static JSONObject findPlace(Context c, String id) {
        JSONArray places = array(c, "places");
        for (int i = 0; i < places.length(); i++) {
            JSONObject p = places.optJSONObject(i);
            if (p != null && id.equals(p.optString("id"))) return p;
        }
        return null;
    }

    /** Records what the person did on the alarm (Stop / Snooze) so the app can update the shared data next time it opens. */
    static synchronized void addAction(Context c, String id, String action, long until) {
        JSONArray a = array(c, "actions");
        try {
            JSONObject o = new JSONObject();
            o.put("id", id);
            o.put("action", action);
            o.put("at", System.currentTimeMillis());
            if (until > 0) o.put("until", until);
            a.put(o);
        } catch (JSONException ignored) {}
        putArray(c, "actions", a);
    }

    static synchronized JSONArray takeActions(Context c) {
        JSONArray a = array(c, "actions");
        putArray(c, "actions", new JSONArray());
        return a;
    }
}
