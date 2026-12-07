# Our Home

A shared home organizer for two phones: calendar, reminders that ring like an alarm, shopping lists for each store, and lists that pop up when you arrive at a store.

- **Android app**: real alarms (ring with the screen off, full-screen over the lock screen, Snooze / Stop), arrival alerts at Walmart, H-E-B and other places, works offline.
- **Web version**: the same app in a browser. Alarms ring only while the page is open.
- **Sync**: Firebase. Both phones join one "home" with an 8-letter code.

---

## 1. Firebase (done: project `our-home-9db9d`, config is in `src/firebase-config.js`)

Kept for reference if you ever need to set it up again:

1. Go to https://console.firebase.google.com and tap **Create a project**. Name it `our-home`. You can turn Google Analytics off.
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
3. **Build → Firestore Database → Create database.** Pick a US location and start in **production mode**.
4. Open the **Rules** tab, delete what's there, paste everything from `firestore.rules` in this folder, and tap **Publish**.
5. **Project settings (gear) → General → Your apps → Web (`</>`).** Name it `Our Home` and register it. You don't need Hosting yet.
6. Copy the `firebaseConfig` block it shows (`apiKey`, `authDomain`, `projectId`…).

You can paste that block into the app later (**Settings → Sharing → Connect Firebase**), or bake it into the build (step 2.3).

## 2. Build the APK on GitHub (no computer setup needed)

1. Create a **private** repository on GitHub called `our-home`.
2. Upload this folder to it (or ask Claude to push it once the repo exists).
3. Optional: **Settings → Secrets and variables → Actions → New repository secret**. Name it `FIREBASE_CONFIG_JSON` and paste the config as JSON, for example `{"apiKey":"…","authDomain":"…","projectId":"…","storageBucket":"…","messagingSenderId":"…","appId":"…"}`. With this secret set, nobody has to paste the config inside the app.
4. The **Actions** tab builds the app automatically. In about 5 minutes **Releases** will have `OurHome.apk`.
5. On each Android phone, open the release in the GitHub app or browser and download `OurHome.apk`. Open it and allow "install unknown apps" when asked.

Every push to `main` makes a new release. Because each build is signed with the same key (`android/app/ourhome-release.jks`), installing a new version updates the old one and keeps your data. Keep the repo private, since the key is stored in it.

## 3. First run

1. **Settings (gear on Today)**: type your first name.
2. **Sharing → Create our home.** You get a code like `K7QM 2XPA`.
3. On your wife's phone: **Settings → Join a home** → enter the code.
4. Allow the permissions on the Settings screen:
   - **Notifications**: needed for alarms and arrival alerts
   - **Exact alarms** and **Full-screen alarm**: makes it ring on time and over the lock screen
   - **Location → All the time**: lets the list pop up when you walk into a store
   - Samsung: **Settings → Apps → Our Home → Battery → Unrestricted**

## 4. Add your stores

**Places → +** → type the name, then either stand inside the store and tap **Use my current location**, or search for the address. Each place gets its own list under **Shopping**. Reminders can be tied to a place ("When I arrive at a place").

When you arrive, a notification shows that store's list. Tap it and the full list opens, ready to check off. It can take a minute or two after you walk in, and it shows at most once every two hours per store.

## How alarms work

- A reminder with a time rings on the phone of whoever it's for. **Both of us** rings on both phones.
- Stop marks it done for both of you. Snooze rings again in 9 minutes. A daily or weekly reminder moves on to the next time.
- The next 8 repeats of a daily or weekly reminder are scheduled ahead, so it keeps ringing even if you don't open the app for a while.
- Calendar events can also send a quiet alert (15 min, 1 hour or 1 day before).

## Optional: web version on your own link

```
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore:rules --project YOUR_PROJECT_ID
```

This gives you `https://YOUR_PROJECT_ID.web.app`, which shares data with the phones. Join the same home code there.

## For developers

```
npm install
npm run dev          # web version at http://localhost:5173
npm run sync         # build web + copy into android/
cd android && ./gradlew assembleRelease
```

- `src/` is the app (vanilla JS + Firebase, Apple-style UI)
- `android/app/src/main/java/com/alzubaidi/ourhome/` is the native side: alarm scheduling (`AlarmScheduler`, `AlarmReceiver`, `AlarmActivity`), arrival geofences (`GeofenceHelper`, `GeofenceReceiver`), and the bridge (`HomePlugin`)
- Capacitor 9, Android min 8.0 (API 26), target API 37
