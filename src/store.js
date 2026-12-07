// Data layer: Firebase (shared between both phones) or this device only.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, setDoc, deleteDoc, getDoc, updateDoc, onSnapshot, arrayUnion, arrayRemove, writeBatch
} from 'firebase/firestore';
import { FIREBASE_CONFIG } from './firebase-config.js';

export const COLS = ['events', 'reminders', 'shop', 'places'];
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => CODE_ABC[b % 32]).join('');

export const store = {
  state: { events: [], reminders: [], shop: [], places: [] },
  me: ls.get('oh_localId', null) || (() => { const id = 'local-' + uid(); ls.set('oh_localId', id); return id; })(),
  names: {},
  myName: ls.get('oh_name', ''),
  household: ls.get('oh_household', null),
  members: [],
  status: 'local',        // local | connecting | synced | offline | error
  error: '',
  _db: null, _unsubs: [], _listeners: [],

  onChange(fn) { this._listeners.push(fn); },
  _emit() { this._listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); },

  config() {
    const pasted = ls.get('oh_fbconfig', null);
    const c = pasted || FIREBASE_CONFIG;
    return c && c.apiKey && c.projectId ? c : null;
  },
  setConfig(text) {
    let c;
    try {
      // Accept raw JSON or the "const firebaseConfig = {...}" snippet from the Firebase console.
      const m = String(text).match(/\{[\s\S]*\}/);
      c = Function('"use strict";return (' + m[0] + ')')();
    } catch { throw new Error('That doesn’t look like a Firebase config.'); }
    if (!c.apiKey || !c.projectId) throw new Error('The config needs apiKey and projectId.');
    ls.set('oh_fbconfig', c);
  },

  async init() {
    COLS.forEach(c => this.state[c] = ls.get('oh_' + c, []));
    const cfg = this.config();
    if (!cfg) { this.status = 'local'; this._emit(); return; }
    this.status = 'connecting'; this._emit();
    try {
      const app = initializeApp(cfg);
      this._db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        experimentalAutoDetectLongPolling: true
      });
      const auth = getAuth(app);
      await new Promise((res, rej) => {
        const stop = onAuthStateChanged(auth, async u => {
          if (u) { stop(); this.me = u.uid; res(); }
          else signInAnonymously(auth).catch(e => { stop(); rej(e); });
        });
      });
      if (this.household) this._subscribe(); else { this.status = 'synced'; this._emit(); }
    } catch (e) {
      console.error(e); this.status = 'error'; this.error = e.message || String(e); this._emit();
    }
  },

  get cloud() { return !!(this._db && this.household); },

  _subscribe() {
    this._unsubs.forEach(u => u()); this._unsubs = [];
    const h = this.household;
    this._unsubs.push(onSnapshot(doc(this._db, 'households', h), s => {
      const d = s.data() || {};
      this.members = d.members || []; this.names = d.names || {};
      if (s.exists() && !this.members.includes(this.me)) { this._leaveLocal('You were removed from this home.'); return; }
      this._emit();
    }, e => { this.status = 'error'; this.error = e.message; this._emit(); }));
    COLS.forEach(col => this._unsubs.push(onSnapshot(collection(this._db, 'households', h, col), s => {
      this.state[col] = s.docs.map(d => ({ id: d.id, ...d.data() }));
      this.status = s.metadata.fromCache ? 'offline' : 'synced';
      this._emit();
    }, e => { this.status = 'error'; this.error = e.message; this._emit(); })));
  },

  async save(col, obj) {
    const id = obj.id || uid();
    const data = { ...obj }; delete data.id;
    data.by = data.by || this.me; data.at = data.at || Date.now();
    const list = this.state[col]; const i = list.findIndex(x => x.id === id);
    if (i >= 0) list[i] = { id, ...data }; else list.push({ id, ...data });
    this._emit();
    if (this.cloud) await setDoc(doc(this._db, 'households', this.household, col, id), data).catch(e => this._fail(e));
    else ls.set('oh_' + col, list);
    return id;
  },
  async del(col, id) {
    this.state[col] = this.state[col].filter(x => x.id !== id); this._emit();
    if (this.cloud) await deleteDoc(doc(this._db, 'households', this.household, col, id)).catch(e => this._fail(e));
    else ls.set('oh_' + col, this.state[col]);
  },
  _fail(e) { console.error(e); this.error = e.message; this._emit(); },

  async setName(n) {
    this.myName = n.trim(); ls.set('oh_name', this.myName);
    if (this.cloud) await updateDoc(doc(this._db, 'households', this.household), { ['names.' + this.me]: this.myName }).catch(e => this._fail(e));
    this._emit();
  },

  // Create a home and move whatever is on this phone into it.
  async createHousehold() {
    if (!this._db) throw new Error('Connect Firebase first.');
    const code = newCode();
    await setDoc(doc(this._db, 'households', code), { members: [this.me], names: { [this.me]: this.myName || 'Me' }, created: Date.now() });
    const batch = writeBatch(this._db);
    COLS.forEach(col => this.state[col].forEach(x => { const d = { ...x }; delete d.id; batch.set(doc(this._db, 'households', code, col, x.id), d); }));
    await batch.commit();
    this.household = code; ls.set('oh_household', code); this._subscribe();
    return code;
  },
  async joinHousehold(raw) {
    if (!this._db) throw new Error('Connect Firebase first.');
    const code = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 8) throw new Error('The code has 8 letters and numbers.');
    const ref = doc(this._db, 'households', code);
    const s = await getDoc(ref);
    if (!s.exists()) throw new Error('No home with that code.');
    if (!(s.data().members || []).includes(this.me))
      await updateDoc(ref, { members: arrayUnion(this.me), ['names.' + this.me]: this.myName || 'Me' });
    this.household = code; ls.set('oh_household', code); this._subscribe();
  },
  async leaveHousehold() {
    if (this.cloud) await updateDoc(doc(this._db, 'households', this.household), { members: arrayRemove(this.me) }).catch(() => {});
    this._leaveLocal('');
  },
  _leaveLocal(msg) {
    this._unsubs.forEach(u => u()); this._unsubs = [];
    this.household = null; ls.del('oh_household'); this.members = []; this.error = msg;
    COLS.forEach(c => this.state[c] = ls.get('oh_' + c, []));
    this._emit();
  },

  nameOf(id) {
    if (!id || id === 'both') return 'Both';
    if (id === this.me) return 'Me';
    return (this.names[id] || 'Partner').split(' ')[0];
  },
  people() {
    const ids = this.cloud ? this.members : [this.me];
    return ids.length ? ids : [this.me];
  },

  local: ls
};
