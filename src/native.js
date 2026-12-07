// Bridge to the Android side: real alarms, arrival geofences, permissions.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

export const isNative = Capacitor.isNativePlatform();
const Home = isNative ? registerPlugin('HomeNative') : null;

export const native = {
  isNative,
  async scheduleAlarms(alarms) { if (Home) return Home.scheduleAlarms({ alarms }); },
  async setPlaces(places) { if (Home) return Home.setPlaces({ places }); },
  async takePendingActions() { return Home ? (await Home.takePendingActions()).actions || [] : []; },
  async takeLaunchPlace() { return Home ? (await Home.takeLaunchPlace()).placeId || null : null; },
  async status() {
    if (!Home) return null;
    return Home.permissionStatus();
  },
  async requestNotifications() { if (Home) return Home.requestNotifications(); },
  async openExactAlarmSettings() { if (Home) return Home.openExactAlarmSettings(); },
  async openFullScreenSettings() { if (Home) return Home.openFullScreenSettings(); },
  async requestLocation() { if (Home) return Home.requestLocation(); },
  async requestBackgroundLocation() { if (Home) return Home.requestBackgroundLocation(); },
  async openAppSettings() { if (Home) return Home.openAppSettings(); },
  onArrive(fn) { if (Home) Home.addListener('arrive', e => fn(e.placeId)); },
  onAction(fn) { if (Home) Home.addListener('alarmAction', () => fn()); },

  async here() {
    const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  }
};

// Address search with OpenStreetMap (no API key needed).
export async function searchPlaces(q, near) {
  const u = new URL('https://nominatim.openstreetmap.org/search');
  u.searchParams.set('format', 'jsonv2'); u.searchParams.set('q', q); u.searchParams.set('limit', '6');
  u.searchParams.set('countrycodes', 'us');
  if (near) { const d = 0.5; u.searchParams.set('viewbox', [near.lng - d, near.lat + d, near.lng + d, near.lat - d].join(',')); }
  const r = await fetch(u, { headers: { 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error('Search is busy, try again.');
  return (await r.json()).map(x => ({ name: x.name || x.display_name.split(',')[0], addr: x.display_name.split(',').slice(1, 4).join(',').trim(), lat: +x.lat, lng: +x.lon }));
}
