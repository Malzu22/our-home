import { store } from './store.js';
import { native, isNative, searchPlaces } from './native.js';

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const today = () => ymd(new Date());
const fmtT = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + ap; };
const fmtD = s => {
  const d = parseYmd(s), t = parseYmd(today()), diff = Math.round((d - t) / 864e5);
  if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const S = store.state;

const I = {
  today: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm13 8H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9Zm-8 2.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm13 8H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9ZM7 12h2v2H7v-2Zm4 0h2v2h-2v-2Zm4 0h2v2h-2v-2ZM7 16h2v2H7v-2Zm4 0h2v2h-2v-2Z"/></svg>',
  reminders: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4 .5h13v2H8V6Zm-4 4.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4 .5h13v2H8v-2Zm-4 4.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4 .5h13v2H8v-2Z"/></svg>',
  lists: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h2.4a1 1 0 0 1 1 .8L5.8 6H21a1 1 0 0 1 1 1.2l-1.6 8A1 1 0 0 1 19.4 16H7.6l.4 2H19a1 1 0 1 1 0 2H7.2a1 1 0 0 1-1-.8L3.6 5H2a1 1 0 0 1 0-2Zm6 19a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm10 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/></svg>',
  places: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a8 8 0 0 1 8 8c0 5.3-6.2 11.1-7.3 12a1 1 0 0 1-1.4 0C10.2 21.1 4 15.3 4 10a8 8 0 0 1 8-8Zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m1 1 6 6-6 6"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  alarm: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm-1 4v5l4 2.5.9-1.6-2.9-1.7V8h-2ZM5.3 2.3l1.4 1.4-3 3-1.4-1.4 3-3Zm13.4 0 3 3-1.4 1.4-3-3 1.4-1.4Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a6 6 0 0 1 6 6v4.6l1.7 3A1 1 0 0 1 18.8 17H5.2a1 1 0 0 1-.9-1.4l1.7-3V8a6 6 0 0 1 6-6Zm-2.5 17h5a2.5 2.5 0 0 1-5 0Z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  person: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8 9c0-4 3.6-7 8-7s8 3 8 7H4Z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 9.5 4.8 4.8 0 0 1 18 19H7Z"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 3 3 10.5l7.5 3L13.5 21 21 3Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
};
const PALETTE = ['var(--orange)', 'var(--blue)', 'var(--green)', 'var(--purple)', 'var(--red)', 'var(--teal)', 'var(--indigo)'];
const placeColor = id => { const i = S.places.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).findIndex(p => p.id === id); return i < 0 ? 'var(--blue)' : PALETTE[i % PALETTE.length]; };
const placeName = id => S.places.find(p => p.id === id)?.name || '';

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------------- reminders logic ---------------- */
const baseDue = r => { if (!r.time || !r.date) return null; const d = parseYmd(r.date); const [h, m] = r.time.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
const dueAt = r => { const b = baseDue(r); if (b == null) return null; return r.snooze && r.snooze > b ? r.snooze : b; };
const forMe = r => !r.who || r.who === 'both' || r.who === store.me;
function complete(r) {
  if (r.done) return store.save('reminders', { ...r, done: false, snooze: 0 });
  if (r.repeat && r.repeat !== 'none' && r.date) {
    const d = parseYmd(r.date), step = r.repeat === 'daily' ? 1 : 7, now = Date.now();
    do d.setDate(d.getDate() + step); while (baseDue({ ...r, date: ymd(d) }) <= now);
    return store.save('reminders', { ...r, date: ymd(d), snooze: 0 });
  }
  return store.save('reminders', { ...r, done: true, doneAt: Date.now(), snooze: 0 });
}

/* ---------------- tabs ---------------- */
const TABS = [['today', 'Today'], ['calendar', 'Calendar'], ['reminders', 'Reminders'], ['lists', 'Shopping'], ['places', 'Places']];
let tab = store.local.get('oh_tab', 'today');
let listSel = 'all', month = new Date(), selDay = today(), showDone = false;
month.setDate(1);
$('#tabbar').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" aria-label="${n}">${I[k]}<span>${n}</span></button>`).join('');

function syncBadge() {
  const st = store.status, h = store.household;
  if (st === 'local' || (!h && st === 'synced')) return '<span class="sync"><i></i>On this phone only</span>';
  if (st === 'connecting') return '<span class="sync warn"><i></i>Connecting…</span>';
  if (st === 'error') return '<span class="sync bad"><i></i>Sync problem</span>';
  if (st === 'offline') return '<span class="sync warn"><i></i>Offline — will sync</span>';
  const other = store.members.filter(m => m !== store.me).map(m => store.nameOf(m));
  return `<span class="sync ok"><i></i>Shared${other.length ? ' with ' + esc(other.join(', ')) : ''}</span>`;
}

/* ---------------- rows ---------------- */
function remRow(r) {
  const c = r.place ? placeColor(r.place) : 'var(--blue)';
  const b = [];
  if (r.time) b.push(`<span class="badge alarm">${I.alarm}${esc(r.date ? fmtD(r.date) + ', ' : '')}${esc(fmtT(r.snooze && r.snooze > baseDue(r) ? new Date(r.snooze).toTimeString().slice(0, 5) : r.time))}</span>`);
  else if (r.date) b.push(`<span class="badge">${esc(fmtD(r.date))}</span>`);
  if (r.repeat && r.repeat !== 'none') b.push(`<span class="badge">${I.repeat}${r.repeat === 'daily' ? 'Daily' : 'Weekly'}</span>`);
  if (r.place) b.push(`<span class="badge loc">${I.places}${esc(placeName(r.place))}</span>`);
  if (store.cloud) b.push(`<span class="badge">${I.person}${esc(store.nameOf(r.who))}</span>`);
  const overdue = !r.done && r.time && dueAt(r) < Date.now();
  return `<div class="cell ${r.done ? 'done' : ''}" style="--inset:52px">
    <button class="circle-hit" data-act="toggleRem" data-id="${esc(r.id)}" aria-label="Complete"><span class="circle ${r.done ? 'on' : ''}" style="--c:${c}"></span></button>
    <button class="main" data-act="editRem" data-id="${esc(r.id)}" style="text-align:left"><span class="t" ${overdue ? 'style="color:var(--red)"' : ''}>${esc(r.title)}</span>${r.notes ? `<span class="s">${esc(r.notes)}</span>` : ''}<span class="badges">${b.join('')}</span></button></div>`;
}
function evRow(e) {
  return `<button class="cell agenda" data-act="editEv" data-id="${esc(e.id)}" style="--inset:84px"><span class="time">${e.time ? esc(fmtT(e.time)) : 'all-day'}</span><span class="bar" style="--c:${e.who === store.me ? 'var(--blue)' : e.who === 'both' || !e.who ? 'var(--purple)' : 'var(--orange)'}"></span><span class="main"><span class="t">${esc(e.title)}</span><span class="s">${esc([store.cloud ? store.nameOf(e.who) : '', e.where].filter(Boolean).join(' · '))}</span></span></button>`;
}
function itemRow(i, showList) {
  const c = i.list && i.list !== 'any' ? placeColor(i.list) : 'var(--blue)';
  const sub = [i.qty && i.qty !== '1' ? '×' + i.qty : '', showList ? (placeName(i.list) || 'Anywhere') : '', store.cloud ? 'added by ' + store.nameOf(i.by) : ''].filter(Boolean).join(' · ');
  return `<div class="cell ${i.done ? 'done' : ''}" style="--inset:52px"><button class="circle-hit" data-act="toggleItem" data-id="${esc(i.id)}" aria-label="Got it"><span class="circle ${i.done ? 'on' : ''}" style="--c:${c}"></span></button><button class="main" data-act="editItem" data-id="${esc(i.id)}" style="text-align:left"><span class="t">${esc(i.name)}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}</button></div>`;
}
const group = (rows, empty) => `<div class="group">${rows.length ? rows.join('') : `<div class="empty">${empty}</div>`}</div>`;

/* ---------------- screens ---------------- */
function vToday() {
  const t = today(), now = Date.now();
  const alarms = S.reminders.filter(r => !r.done && r.time && r.date && r.date <= t).sort((a, b) => dueAt(a) - dueAt(b));
  const evs = S.events.filter(e => e.date === t).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const up = S.events.filter(e => e.date > t).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 5);
  const sched = S.reminders.filter(r => !r.done && r.date).length;
  const toBuy = S.shop.filter(i => !i.done).length;
  const atPlace = S.reminders.filter(r => !r.done && r.place).length;
  const card = (n, l, ico, col, act) => `<button class="card" data-act="${act}"><span class="top"><span class="ico" style="background:${col};border-radius:50%">${ico}</span><span class="n">${n}</span></span><span class="l">${l}</span></button>`;
  return `<div class="wrap"><div class="navrow"><button class="navbtn" data-act="settings" aria-label="Settings">${I.gear}</button></div>
  <h1 class="large">${esc(new Date().toLocaleDateString(undefined, { weekday: 'long' }))}</h1>
  <p class="subtitle">${esc(new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' }))} · ${syncBadge()}</p>
  <div class="smart">${card(alarms.length, 'Today', I.alarm, 'var(--blue)', 'go:reminders')}${card(sched, 'Scheduled', I.calendar, 'var(--red)', 'go:calendar')}${card(toBuy, 'To buy', I.lists, 'var(--orange)', 'go:lists')}${card(atPlace, 'At a place', I.places, 'var(--green)', 'go:places')}</div>
  <div class="hdr big">Alarms</div>${group(alarms.map(remRow), 'No alarms left today.')}
  <div class="hdr big">Calendar</div>${group(evs.map(evRow), 'Nothing planned today.')}
  ${up.length ? `<div class="hdr">Coming up</div><div class="group">${up.map(e => `<button class="cell agenda" data-act="editEv" data-id="${esc(e.id)}" style="--inset:84px"><span class="time">${esc(fmtD(e.date))}</span><span class="bar" style="--c:var(--purple)"></span><span class="main"><span class="t">${esc(e.title)}</span><span class="s">${e.time ? esc(fmtT(e.time)) : 'all-day'}</span></span></button>`).join('')}</div>` : ''}
  ${!store.household && !store.local.get('oh_hideShare', false) ? `<div class="hdr"></div><div class="group"><button class="cell tall" data-act="settings"><span class="ico" style="background:var(--blue)">${I.cloud}</span><span class="main"><span class="t">Share with your wife</span><span class="s">Set up sync so you both see the same calendar and lists</span></span>${I.chev}</button></div>` : ''}
  </div>`;
}

function vCalendar() {
  const t = today(), start = new Date(month); start.setDate(1 - start.getDay());
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = ymd(d);
    const has = S.events.some(e => e.date === k) || S.reminders.some(r => r.date === k && !r.done);
    cells += `<button class="day ${d.getMonth() !== month.getMonth() ? 'out' : ''} ${k === t ? 'today' : ''} ${k === selDay ? 'sel' : ''}" data-act="day" data-day="${k}"><b>${d.getDate()}</b>${has ? '<i></i>' : ''}</button>`;
  }
  const evs = S.events.filter(e => e.date === selDay).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const rems = S.reminders.filter(r => r.date === selDay).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  return `<div class="wrap"><div class="navrow"><button class="navbtn" data-act="today">Today</button><button class="navbtn" data-act="newEv" aria-label="New event">${I.plus}</button></div>
  <h1 class="large">Calendar</h1>
  <div class="mhead"><h2>${esc(month.toLocaleDateString(undefined, { month: 'long' }))} <span>${month.getFullYear()}</span></h2><div class="arrows"><button data-act="mPrev" aria-label="Previous month">${I.left}</button><button data-act="mNext" aria-label="Next month">${I.right}</button></div></div>
  <div class="dows">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<span>${d}</span>`).join('')}</div>
  <div class="month">${cells}</div>
  <div class="hdr big">${esc(parseYmd(selDay).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</div>
  ${group(evs.map(evRow), 'No events. Tap + to add one.')}
  ${rems.length ? `<div class="hdr">Reminders</div>${group(rems.map(remRow), '')}` : ''}</div>`;
}

function vReminders() {
  const open = S.reminders.filter(r => !r.done);
  const timed = open.filter(r => r.time).sort((a, b) => dueAt(a) - dueAt(b));
  const placed = open.filter(r => !r.time && r.place);
  const other = open.filter(r => !r.time && !r.place).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const done = S.reminders.filter(r => r.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const sec = (n, a) => a.length ? `<div class="hdr big">${n}</div>${group(a.map(remRow), '')}` : '';
  return `<div class="wrap"><div class="navrow"><button class="navbtn" data-act="newRem" aria-label="New reminder">${I.plus}</button></div>
  <h1 class="large">Reminders</h1>
  ${open.length ? sec('Alarms', timed) + sec('When I arrive', placed) + sec('Anytime', other) : `<div class="group"><div class="empty">No reminders. Tap + and pick a time to make it ring, or a place to pop up when you arrive.</div></div>`}
  ${done.length ? `<div class="hdr"></div><div class="group"><button class="cell btn" data-act="toggleDone">${showDone ? 'Hide' : 'Show'} Completed (${done.length})</button></div>${showDone ? `<div class="hdr"></div>${group(done.slice(0, 50).map(remRow), '')}` : ''}` : ''}</div>`;
}

function vLists() {
  const lists = [['all', 'All'], ...S.places.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map(p => [p.id, p.name]), ['any', 'Anywhere']];
  if (!lists.some(l => l[0] === listSel)) listSel = 'all';
  const inList = i => listSel === 'all' || (i.list || 'any') === listSel;
  const items = S.shop.filter(inList).sort((a, b) => (a.done - b.done) || (a.at || 0) - (b.at || 0));
  const open = items.filter(i => !i.done), got = items.filter(i => i.done);
  const name = listSel === 'all' ? 'Shopping' : listSel === 'any' ? 'Anywhere' : placeName(listSel);
  return `<div class="wrap"><div class="navrow">${got.length ? `<button class="navbtn" data-act="clearGot">Clear ${got.length}</button>` : ''}</div>
  <h1 class="large" ${listSel !== 'all' && listSel !== 'any' ? `style="color:${placeColor(listSel)}"` : ''}>${esc(name)}</h1>
  <div class="chips">${lists.map(([k, n]) => { const c = S.shop.filter(i => !i.done && (k === 'all' || (i.list || 'any') === k)).length; return `<button class="chip ${k === listSel ? 'on' : ''}" data-act="list" data-id="${esc(k)}">${esc(n)}${c ? ' ' + c : ''}</button>`; }).join('')}</div>
  <div class="group">${open.map(i => itemRow(i, listSel === 'all')).join('')}
    <form class="cell qadd" id="qaddForm" style="--inset:52px"><span class="plus">+</span><input id="qadd" placeholder="Add item" autocomplete="off" enterkeyhint="done"></form></div>
  <p class="foot">Type “eggs x2” to set a quantity.${listSel === 'all' ? ' Items added here go on the Anywhere list.' : ''}</p>
  ${got.length ? `<div class="hdr">In the cart</div>${group(got.map(i => itemRow(i, listSel === 'all')), '')}` : ''}</div>`;
}

let permCache = null;
function vPlaces() {
  const ps = S.places.slice().sort((a, b) => (a.at || 0) - (b.at || 0));
  const p = permCache;
  const locOk = !isNative || (p && p.location === 'granted' && p.backgroundLocation === 'granted');
  return `<div class="wrap"><div class="navrow"><button class="navbtn" data-act="newPlace" aria-label="New place">${I.plus}</button></div>
  <h1 class="large">Places</h1>
  ${isNative && !locOk ? `<div class="group"><button class="cell tall" data-act="fixLocation"><span class="ico" style="background:var(--orange)">${I.target}</span><span class="main"><span class="t">Turn on arrival alerts</span><span class="s">Allow location “All the time” so your list pops up when you walk in</span></span>${I.chev}</button></div><div class="hdr"></div>` : ''}
  <div class="group">${ps.length ? ps.map(pl => {
    const n = S.shop.filter(i => !i.done && i.list === pl.id).length, r = S.reminders.filter(x => !x.done && x.place === pl.id).length;
    const sub = [plural(n, 'item'), r ? plural(r, 'reminder') : '', pl.lat ? (isNative ? (locOk ? 'Alert on arrival' : 'Alerts off') : '') : 'No location set'].filter(Boolean).join(' · ');
    return `<div class="cell tall" style="--inset:58px"><span class="ico" style="background:${placeColor(pl.id)}">${I.places}</span><button class="main" data-act="arrive" data-id="${esc(pl.id)}" style="text-align:left"><span class="t">${esc(pl.name)}</span><span class="s">${esc(sub)}</span></button><button class="navbtn" data-act="editPlace" data-id="${esc(pl.id)}" style="font-size:15px">Edit</button></div>`;
  }).join('') : '<div class="empty">Add the stores you go to, like Walmart or H-E-B. Each one gets its own list.</div>'}</div>
  <p class="foot">${isNative ? 'When you arrive at a place, its list and reminders come up on your phone. It can take a minute after you walk in.' : 'Tap a place to open its list. On the Android app, this pops up by itself when you arrive.'}</p></div>`;
}

const VIEWS = { today: vToday, calendar: vCalendar, reminders: vReminders, lists: vLists, places: vPlaces };
function render() {
  const a = document.activeElement, keep = a && a.id === 'qadd' ? a.value : null;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + tab));
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const el = $('#s-' + tab); el.innerHTML = VIEWS[tab]();
  if (keep !== null) { const q = $('#qadd'); q.value = keep; q.focus(); }
  if (takeoverPlace) showArrival(takeoverPlace, true);
}
function go(t) { tab = t; store.local.set('oh_tab', t); render(); $('#s-' + t).scrollTop = 0; }

/* ---------------- sheets ---------------- */
let sheetSave = null;
function openSheet({ title, right = 'Done', body, onSave, onMount }) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="grab"></div><div class="bar"><button data-act="sheetCancel">Cancel</button><h3>${esc(title)}</h3><button class="r" data-act="sheetSave" id="sheetSaveBtn">${esc(right)}</button></div><div class="body">${body}</div>`;
  sheetSave = onSave; sh.classList.add('on'); $('#scrim').classList.add('on');
  if (!onSave) $('#sheetSaveBtn').style.visibility = 'hidden';
  onMount && onMount(sh);
}
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); sheetSave = null; }
const val = n => $('#sheet [name="' + n + '"]')?.value ?? '';
const swRow = (name, label, on, ico, col) => `<button type="button" class="cell" data-act="sw" data-sw="${name}" style="--inset:58px"><span class="ico" style="background:${col}">${ico}</span><span class="main"><span class="t">${label}</span></span><span class="sw ${on ? 'on' : ''}" id="sw-${name}"></span></button>`;
const isOn = n => $('#sw-' + n)?.classList.contains('on');
const whoOptions = v => `<option value="both" ${!v || v === 'both' ? 'selected' : ''}>Both of us</option>` + store.people().map(m => `<option value="${esc(m)}" ${m === v ? 'selected' : ''}>${esc(m === store.me ? 'Me' : store.nameOf(m))}</option>`).join('');
const segHtml = (name, opts, v) => `<div class="seg" data-seg="${name}">${opts.map(([k, n]) => `<button type="button" data-act="seg" data-v="${k}" class="${k === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const segVal = n => $(`#sheet [data-seg="${n}"] .on`)?.dataset.v;

function remSheet(r = {}) {
  const isNew = !r.id;
  const hasDate = !!r.date || isNew, hasTime = !!r.time, hasPlace = !!r.place;
  openSheet({
    title: isNew ? 'New Reminder' : 'Details', right: isNew ? 'Add' : 'Done',
    body: `<div class="group"><div class="cell"><input name="title" placeholder="Title" value="${esc(r.title)}"></div><div class="cell"><textarea name="notes" placeholder="Notes" rows="2" style="min-height:60px">${esc(r.notes)}</textarea></div></div>
    <div class="hdr"></div><div class="group">
      ${swRow('date', 'Date', hasDate, I.calendar, 'var(--red)')}
      <div class="cell" id="row-date" style="--inset:58px;${hasDate ? '' : 'display:none'}"><span class="main">Day</span><input type="date" name="date" value="${esc(r.date || selDayOrToday())}"></div>
      ${swRow('time', 'Ring at a time', hasTime, I.alarm, 'var(--blue)')}
      <div class="cell" id="row-time" style="--inset:58px;${hasTime ? '' : 'display:none'}"><span class="main">Time</span><input type="time" name="time" value="${esc(r.time || nextHour())}"></div>
    </div>
    <div id="row-repeat" style="${hasTime ? '' : 'display:none'}"><div class="hdr">Repeat</div>${segHtml('repeat', [['none', 'Never'], ['daily', 'Daily'], ['weekly', 'Weekly']], r.repeat || 'none')}</div>
    <div class="hdr"></div><div class="group">
      ${swRow('place', 'When I arrive at a place', hasPlace, I.places, 'var(--orange)')}
      <div class="cell" id="row-place" style="--inset:58px;${hasPlace ? '' : 'display:none'}"><span class="main">Place</span><select name="place" style="flex:none;text-align:right;color:var(--ink2)">${S.places.length ? S.places.map(p => `<option value="${esc(p.id)}" ${p.id === r.place ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="">Add a place first</option>'}</select></div>
    </div>
    <div class="hdr"></div><div class="group"><div class="cell" style="--inset:58px"><span class="ico" style="background:var(--purple)">${I.person}</span><span class="main">For</span><select name="who" style="flex:none;text-align:right;color:var(--ink2)">${whoOptions(r.who)}</select></div></div>
    <p class="foot">Alarms ring on the phone of whoever it’s for. “Both of us” rings on both phones.</p>
    ${isNew ? '' : `<div class="hdr"></div><div class="group"><button class="cell danger" data-act="delRem" data-id="${esc(r.id)}">Delete Reminder</button></div>`}`,
    onMount: () => { if (isNew) setTimeout(() => $('#sheet [name=title]').focus(), 350); },
    onSave: () => {
      const title = val('title').trim(); if (!title) return toast('Add a title');
      const o = { ...r, title, notes: val('notes').trim(), who: val('who'), date: isOn('date') ? val('date') : '', time: isOn('time') ? val('time') : '', place: isOn('place') ? val('place') : '', repeat: isOn('time') ? segVal('repeat') : 'none', snooze: 0, done: false };
      if (o.time && !o.date) o.date = today();
      store.save('reminders', o); closeSheet(); toast(isNew ? 'Reminder added' : 'Saved');
    }
  });
}
const selDayOrToday = () => tab === 'calendar' ? selDay : today();
const nextHour = () => pad((new Date().getHours() + 1) % 24) + ':00';

function evSheet(e = {}) {
  const isNew = !e.id, allDay = !isNew && !e.time;
  openSheet({
    title: isNew ? 'New Event' : 'Edit Event', right: isNew ? 'Add' : 'Done',
    body: `<div class="group"><div class="cell"><input name="title" placeholder="Title" value="${esc(e.title)}"></div><div class="cell"><input name="where" placeholder="Location or note" value="${esc(e.where)}"></div></div>
    <div class="hdr"></div><div class="group">
      ${swRow('allday', 'All-day', allDay, I.today, 'var(--red)')}
      <div class="cell" style="--inset:58px"><span class="main">Day</span><input type="date" name="date" value="${esc(e.date || selDayOrToday())}"></div>
      <div class="cell" id="row-evtime" style="--inset:58px;${allDay ? 'display:none' : ''}"><span class="main">Time</span><input type="time" name="time" value="${esc(e.time || nextHour())}"></div>
      <div class="cell" style="--inset:58px"><span class="main">Remind me</span><select name="alert" style="flex:none;text-align:right;color:var(--ink2)">${[['', 'None'], ['0', 'At time of event'], ['15', '15 minutes before'], ['60', '1 hour before'], ['1440', '1 day before']].map(([k, n]) => `<option value="${k}" ${String(e.alert ?? '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    </div>
    <div class="hdr"></div><div class="group"><div class="cell" style="--inset:58px"><span class="ico" style="background:var(--purple)">${I.person}</span><span class="main">Who</span><select name="who" style="flex:none;text-align:right;color:var(--ink2)">${whoOptions(e.who)}</select></div></div>
    ${isNew ? '' : `<div class="hdr"></div><div class="group"><button class="cell danger" data-act="delEv" data-id="${esc(e.id)}">Delete Event</button></div>`}`,
    onMount: () => { if (isNew) setTimeout(() => $('#sheet [name=title]').focus(), 350); },
    onSave: () => {
      const title = val('title').trim(); if (!title) return toast('Add a title');
      const date = val('date') || today();
      store.save('events', { ...e, title, where: val('where').trim(), date, time: isOn('allday') ? '' : val('time'), who: val('who'), alert: val('alert') });
      closeSheet(); toast(isNew ? 'Event added' : 'Saved');
    }
  });
}

function itemSheet(i) {
  openSheet({
    title: 'Item', right: 'Done',
    body: `<div class="group"><div class="cell"><input name="name" value="${esc(i.name)}" placeholder="Item"></div><div class="cell"><span class="main">Quantity</span><input name="qty" inputmode="numeric" value="${esc(i.qty || '1')}" style="flex:none;width:80px;text-align:right"></div>
    <div class="cell"><span class="main">List</span><select name="list" style="flex:none;text-align:right;color:var(--ink2)"><option value="any">Anywhere</option>${S.places.map(p => `<option value="${esc(p.id)}" ${p.id === i.list ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div></div>
    <div class="hdr"></div><div class="group"><button class="cell danger" data-act="delItem" data-id="${esc(i.id)}">Delete Item</button></div>`,
    onSave: () => { const name = val('name').trim(); if (!name) return; store.save('shop', { ...i, name, qty: val('qty').trim() || '1', list: val('list') }); closeSheet(); }
  });
}

let placeDraft = null;
function placeSheet(p = {}) {
  const isNew = !p.id; placeDraft = { ...p, radius: p.radius || 150 };
  const locLine = () => placeDraft.lat ? `<span class="t">${esc(placeDraft.addr || 'Pinned location')}</span><span class="s">${placeDraft.lat.toFixed(5)}, ${placeDraft.lng.toFixed(5)}</span>` : '<span class="t" style="color:var(--ink2)">No location yet</span><span class="s">Search below or use where you are now</span>';
  openSheet({
    title: isNew ? 'New Place' : 'Edit Place', right: isNew ? 'Add' : 'Done',
    body: `<div class="group"><div class="cell"><input name="name" placeholder="Name, e.g. Walmart" value="${esc(p.name)}"></div></div>
    <div class="hdr">Location</div><div class="group"><div class="cell tall" style="--inset:58px"><span class="ico" style="background:var(--orange)">${I.places}</span><span class="main" id="locLine">${locLine()}</span></div>
      <button type="button" class="cell btn" data-act="useHere" style="--inset:58px"><span class="ico" style="background:var(--blue)">${I.target}</span><span class="main">Use my current location</span></button></div>
    <p class="foot">Easiest: stand inside the store and tap “Use my current location”.</p>
    <div class="hdr">Search</div><div class="group"><form class="cell" id="psearch"><input name="q" placeholder="Walmart Bandera Rd San Antonio" enterkeyhint="search"></form><div class="results" id="presults"></div></div>
    <div class="hdr">Alert distance</div>${segHtml('radius', [['100', 'Small · 100 m'], ['150', 'Store · 150 m'], ['300', 'Large · 300 m']], String(placeDraft.radius))}
    ${isNew ? '' : `<div class="hdr"></div><div class="group"><button class="cell danger" data-act="delPlace" data-id="${esc(p.id)}">Delete Place</button></div><p class="foot">Items on this list move to Anywhere.</p>`}`,
    onMount: () => {
      if (isNew) setTimeout(() => $('#sheet [name=name]').focus(), 350);
      $('#psearch').addEventListener('submit', async ev => {
        ev.preventDefault(); const q = $('#sheet [name=q]').value.trim(); if (!q) return;
        const box = $('#presults'); box.innerHTML = '<div class="empty">Searching…</div>';
        try {
          let near = null; try { near = isNative ? await native.here() : null; } catch {}
          const res = await searchPlaces(q, near);
          box.innerHTML = res.length ? res.map((x, k) => `<button type="button" class="cell" data-act="pickRes" data-k="${k}"><span class="main"><span class="t">${esc(x.name)}</span><span class="s">${esc(x.addr)}</span></span></button>`).join('') : '<div class="empty">No results. Try adding the city.</div>';
          box._res = res;
        } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message || 'Search failed')}</div>`; }
      });
    },
    onSave: () => {
      const name = val('name').trim(); if (!name) return toast('Add a name');
      store.save('places', { ...placeDraft, name, radius: +segVal('radius') || 150 }); closeSheet(); toast(isNew ? 'Place added' : 'Saved');
    }
  });
  placeSheet.refresh = () => { const l = $('#locLine'); if (l) l.innerHTML = locLine(); };
}

async function settingsSheet() {
  if (isNative) permCache = await native.status().catch(() => null);
  const st = store.status, cfg = store.config(), p = permCache;
  const permRow = (act, label, state, ico, col, hint) => `<button class="cell tall" data-act="${act}" style="--inset:58px"><span class="ico" style="background:${col}">${ico}</span><span class="main"><span class="t">${label}</span><span class="s">${hint}</span></span><span class="val" style="color:${state === 'granted' ? 'var(--green)' : 'var(--orange)'}">${state === 'granted' ? 'On' : 'Turn on'}</span></button>`;
  openSheet({
    title: 'Settings', right: 'Done',
    body: `<div class="hdr">You</div><div class="group"><div class="cell" style="--inset:58px"><span class="ico" style="background:var(--purple)">${I.person}</span><input name="myname" placeholder="Your first name" value="${esc(store.myName)}"></div></div>
    <p class="foot">Shown to your wife next to things you add.</p>
    <div class="hdr">Sharing</div>
    ${!cfg ? `<div class="group"><div class="cell tall"><span class="main"><span class="t">Connect Firebase</span><span class="s">One-time setup, about 10 minutes. Steps are in the README. Paste your web app config here:</span></span></div><div class="cell"><textarea name="fb" placeholder="{ apiKey: '…', authDomain: '…', projectId: '…', appId: '…' }" style="font-size:14px"></textarea></div><button class="cell btn" data-act="saveFb">Connect</button></div>`
      : store.household ? `<div class="group"><div class="cell tall"><span class="main"><span class="t">Home code</span><span class="s">Your wife enters this on her phone under Settings → Join a home</span></span></div><div class="code">${esc(store.household.slice(0, 4) + ' ' + store.household.slice(4))}</div><div class="cell"><span class="main">Members</span><span class="val">${esc(store.members.map(m => store.nameOf(m)).join(', '))}</span></div><div class="cell"><span class="main">Status</span>${syncBadge()}</div></div>
        <div class="hdr"></div><div class="group"><button class="cell danger" data-act="leave">Leave this home</button></div>`
      : `<div class="group"><button class="cell btn" data-act="createHome">Create our home</button></div><p class="foot">Moves everything on this phone into a shared home and gives you a code.</p>
         <div class="hdr">Join a home</div><div class="group"><form class="cell" id="joinForm"><input name="code" placeholder="8-letter code" autocapitalize="characters" style="letter-spacing:.1em"><button class="navbtn" type="submit">Join</button></form></div>`}
    ${st === 'error' && store.error ? `<p class="foot" style="color:var(--red)">${esc(store.error)}</p>` : ''}
    ${isNative && p ? `<div class="hdr">Alarms</div><div class="group">
      ${permRow('permNotif', 'Notifications', p.notifications, I.bell, 'var(--red)', 'Needed for alarms and arrival alerts')}
      ${permRow('permExact', 'Exact alarms', p.exactAlarms, I.alarm, 'var(--blue)', 'Rings at the exact minute')}
      ${permRow('permFull', 'Full-screen alarm', p.fullScreen, I.alarm, 'var(--indigo)', 'Shows the alarm over the lock screen')}</div>
      <div class="hdr">Arrival alerts</div><div class="group">
      ${permRow('permLoc', 'Location', p.location, I.target, 'var(--blue)', 'While using the app')}
      ${permRow('permBg', 'Location all the time', p.backgroundLocation, I.places, 'var(--orange)', 'Lets your list pop up when you arrive, with the app closed')}</div>
      <p class="foot">On Samsung phones, also set Our Home to “Unrestricted” under Settings → Apps → Our Home → Battery.</p>` : ''}
    ${!isNative ? `<p class="foot">This is the web version. Alarms ring only while this page is open. Install the Android app for real alarms and arrival alerts.</p>` : ''}
    <p class="foot" style="text-align:center;margin-top:30px">Our Home 1.0</p>`,
    onMount: () => { const f = $('#joinForm'); f && f.addEventListener('submit', async e => { e.preventDefault(); try { await saveName(); await store.joinHousehold(val('code')); closeSheet(); toast('Joined — you’re in sync'); } catch (err) { toast(err.message); } }); },
    onSave: async () => { await saveName(); closeSheet(); }
  });
}
async function saveName() { const n = val('myname').trim(); if (n !== store.myName) await store.setName(n); }

/* ---------------- arrival + alarm takeovers ---------------- */
let takeoverPlace = null, ringing = null;
function showArrival(pid, refresh) {
  const p = S.places.find(x => x.id === pid); if (!p) return;
  takeoverPlace = pid; const el = $('#takeover'); el.className = 'takeover on arrive';
  const items = S.shop.filter(i => i.list === pid || (i.list || 'any') === 'any').sort((a, b) => (a.done - b.done) || (a.at || 0) - (b.at || 0));
  const rems = S.reminders.filter(r => !r.done && r.place === pid);
  const left = items.filter(i => !i.done).length;
  el.innerHTML = `<div class="wrap" style="width:100%"><div class="pin" style="background:${placeColor(pid)}">${I.places}</div><h2>${esc(p.name)}</h2><p>${left ? plural(left, 'thing') + ' to get' : 'All done here'}</p>
    ${rems.length ? `<div class="hdr">Reminders</div>${group(rems.map(remRow), '')}` : ''}
    <div class="hdr">Shopping list</div>${group(items.map(i => itemRow(i, false)), 'Nothing on the list.')}
    <button class="done-btn" data-act="closeTakeover">Done</button></div>`;
}
let ac = null, beepT = null;
document.addEventListener('pointerdown', () => { if (!isNative && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } }, { once: true });
function tone(f, d, at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.05); }
function ring(r) {
  ringing = r; const el = $('#takeover'); el.className = 'takeover on';
  el.innerHTML = `<div class="bell">${I.bell}</div><div class="clock">${esc(fmtT(new Date().toTimeString().slice(0, 5)).replace(/ (AM|PM)/, ''))}</div><h2>${esc(r.title)}</h2><p>${esc(r.notes || 'For ' + store.nameOf(r.who))}</p><div class="spacer"></div><button class="snooze" data-act="aSnooze">Snooze</button><button class="stop" data-act="aStop">Stop</button>`;
  const beep = () => { tone(880, 0.12); tone(880, 0.12, 0.2); tone(880, 0.12, 0.4); try { navigator.vibrate?.([200, 100, 200]); } catch {} };
  beep(); beepT = setInterval(beep, 1300);
}
function closeTakeover() { clearInterval(beepT); ringing = null; takeoverPlace = null; $('#takeover').className = 'takeover'; }
const fired = new Set(store.local.get('oh_fired', []));
function webAlarmCheck() {
  if (isNative || ringing || takeoverPlace) return;
  const now = Date.now();
  const r = S.reminders.find(x => !x.done && x.time && forMe(x) && dueAt(x) <= now && now - dueAt(x) < 6 * 36e5 && !fired.has(x.id + '@' + dueAt(x)));
  if (r) { fired.add(r.id + '@' + dueAt(r)); store.local.set('oh_fired', [...fired].slice(-200)); ring(r); }
}
setInterval(webAlarmCheck, 10000);

/* ---------------- native sync ---------------- */
let nativeT;
function scheduleNativeSync() { clearTimeout(nativeT); nativeT = setTimeout(syncNative, 600); }
async function syncNative() {
  if (!isNative) return;
  const now = Date.now(), alarms = [];
  for (const r of S.reminders) {
    if (r.done || !r.time || !r.date || !forMe(r)) continue;
    const base = baseDue(r);
    if (r.snooze && r.snooze > now && r.snooze > base) alarms.push({ id: r.id + '|s', title: r.title, body: r.notes || 'Snoozed', at: r.snooze });
    const step = r.repeat === 'daily' ? 864e5 : r.repeat === 'weekly' ? 7 * 864e5 : 0;
    for (let k = 0, t = base; k < (step ? 8 : 1); k++, t = addDays(r.date, r.time, k * (step / 864e5))) {
      if (t > now && !(k === 0 && r.snooze && r.snooze > base)) alarms.push({ id: r.id + '|' + k, title: r.title, body: r.notes || (r.place ? 'Also at ' + placeName(r.place) : 'Reminder'), at: t });
    }
  }
  for (const e of S.events) {
    if (e.alert === '' || e.alert == null || !forMe(e)) continue;
    const d = parseYmd(e.date); if (e.time) { const [h, m] = e.time.split(':').map(Number); d.setHours(h, m); } else d.setHours(9, 0);
    const at = d.getTime() - (+e.alert) * 6e4;
    if (at > now) alarms.push({ id: 'ev:' + e.id, title: e.title, body: (e.time ? fmtT(e.time) : 'All day') + (e.where ? ' · ' + e.where : ''), at, soft: true });
  }
  const places = S.places.filter(p => p.lat && p.lng).map(p => {
    const items = S.shop.filter(i => !i.done && (i.list === p.id || (i.list || 'any') === 'any'));
    const rems = S.reminders.filter(r => !r.done && r.place === p.id && forMe(r));
    return { id: p.id, name: p.name, lat: p.lat, lng: p.lng, radius: p.radius || 150, lines: [...rems.map(r => '• ' + r.title), ...items.map(i => i.name + (i.qty && i.qty !== '1' ? ' ×' + i.qty : ''))].slice(0, 7), count: items.length + rems.length };
  });
  try { await native.scheduleAlarms(alarms.sort((a, b) => a.at - b.at).slice(0, 60)); await native.setPlaces(places); } catch (e) { console.error(e); }
}
function addDays(date, time, n) { const d = parseYmd(date); d.setDate(d.getDate() + n); const [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); }

async function applyNativeEvents() {
  if (!isNative) return;
  // Keep actions whose reminder hasn't synced in yet, and retry on the next change.
  const acts = [...store.local.get('oh_pendingActs', []), ...await native.takePendingActions().catch(() => [])];
  const later = [];
  for (const a of acts) {
    const rid = String(a.id).split('|')[0]; const r = S.reminders.find(x => x.id === rid);
    if (!r) { if (Date.now() - (a.at || 0) < 2 * 864e5) later.push(a); continue; }
    if (a.action === 'done') await complete(r);
    if (a.action === 'snooze') await store.save('reminders', { ...r, snooze: a.until });
  }
  store.local.set('oh_pendingActs', later);
  const pid = await native.takeLaunchPlace().catch(() => null);
  if (pid) { showArrival(pid); }
}

/* ---------------- events ---------------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (t.dataset.tab) return go(t.dataset.tab);
  const a = t.dataset.act, id = t.dataset.id;
  const r = id && S.reminders.find(x => x.id === id), it = id && S.shop.find(x => x.id === id);
  switch (a) {
    case 'settings': return settingsSheet();
    case 'newRem': return remSheet();
    case 'newEv': return evSheet();
    case 'newPlace': return placeSheet();
    case 'editRem': return r && remSheet(r);
    case 'editEv': { const ev = S.events.find(x => x.id === id); return ev && evSheet(ev); }
    case 'editItem': return it && itemSheet(it);
    case 'editPlace': { const p = S.places.find(x => x.id === id); return p && placeSheet(p); }
    case 'toggleRem': if (r) { complete(r); if (!r.done) toast(r.repeat && r.repeat !== 'none' ? 'Moved to next time' : 'Completed'); } return;
    case 'toggleItem': return it && store.save('shop', { ...it, done: !it.done });
    case 'toggleDone': showDone = !showDone; return render();
    case 'clearGot': S.shop.filter(i => i.done && (listSel === 'all' || (i.list || 'any') === listSel)).forEach(i => store.del('shop', i.id)); return toast('Cleared');
    case 'list': listSel = id; return render();
    case 'day': selDay = t.dataset.day; return render();
    case 'today': month = new Date(); month.setDate(1); selDay = today(); return render();
    case 'mPrev': month.setMonth(month.getMonth() - 1); return render();
    case 'mNext': month.setMonth(month.getMonth() + 1); return render();
    case 'arrive': return showArrival(id);
    case 'closeTakeover': return closeTakeover();
    case 'aSnooze': if (ringing) { store.save('reminders', { ...ringing, snooze: Date.now() + 9 * 6e4 }); toast('Snoozed 9 minutes'); } return closeTakeover();
    case 'aStop': if (ringing) complete(ringing); return closeTakeover();
    case 'sheetCancel': return closeSheet();
    case 'sheetSave': return sheetSave && sheetSave();
    case 'sw': {
      const n = t.dataset.sw, s = $('#sw-' + n); s.classList.toggle('on'); const on = s.classList.contains('on');
      if (n === 'date') $('#row-date').style.display = on ? '' : 'none';
      if (n === 'time') { $('#row-time').style.display = on ? '' : 'none'; $('#row-repeat').style.display = on ? '' : 'none'; if (on && !isOn('date')) { $('#sw-date').classList.add('on'); $('#row-date').style.display = ''; } }
      if (n === 'place') { $('#row-place').style.display = on ? '' : 'none'; if (on && !S.places.length) toast('Add a place in the Places tab first'); }
      if (n === 'allday') $('#row-evtime').style.display = on ? 'none' : '';
      return;
    }
    case 'seg': t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); return;
    case 'delRem': store.del('reminders', id); closeSheet(); return toast('Deleted');
    case 'delEv': store.del('events', id); closeSheet(); return toast('Deleted');
    case 'delItem': store.del('shop', id); return closeSheet();
    case 'delPlace': S.shop.filter(i => i.list === id).forEach(i => store.save('shop', { ...i, list: 'any' })); S.reminders.filter(x => x.place === id).forEach(x => store.save('reminders', { ...x, place: '' })); store.del('places', id); closeSheet(); return toast('Place deleted');
    case 'useHere': try { toast('Finding you…'); const h = await native.here(); Object.assign(placeDraft, h, { addr: 'Where I was standing' }); placeSheet.refresh(); toast('Location set'); } catch { toast('Allow location to use this'); } return;
    case 'pickRes': { const x = $('#presults')._res?.[+t.dataset.k]; if (!x) return; Object.assign(placeDraft, { lat: x.lat, lng: x.lng, addr: x.name + ', ' + x.addr }); if (!val('name').trim()) $('#sheet [name=name]').value = x.name; placeSheet.refresh(); $('#presults').innerHTML = ''; return; }
    case 'saveFb': try { store.setConfig(val('fb')); closeSheet(); toast('Connecting…'); location.reload(); } catch (err) { toast(err.message); } return;
    case 'createHome': try { await saveName(); const c = await store.createHousehold(); toast('Home created'); settingsSheet(); } catch (err) { toast(err.message); } return;
    case 'leave': await store.leaveHousehold(); closeSheet(); return toast('Left the home');
    case 'permNotif': await native.requestNotifications(); return setTimeout(settingsSheet, 800);
    case 'permExact': return native.openExactAlarmSettings();
    case 'permFull': return native.openFullScreenSettings();
    case 'permLoc': await native.requestLocation(); return setTimeout(settingsSheet, 800);
    case 'permBg': case 'fixLocation': {
      const p = await native.status().catch(() => null);
      if (p && p.location !== 'granted') { await native.requestLocation(); toast('Then tap again for “All the time”'); }
      else { toast('Choose “Allow all the time”'); await native.requestBackgroundLocation(); }
      return setTimeout(async () => { permCache = await native.status().catch(() => null); render(); }, 1200);
    }
  }
  if (a.startsWith('go:')) go(a.slice(3));
});
$('#scrim').addEventListener('click', closeSheet);
document.addEventListener('submit', e => {
  if (e.target.id !== 'qaddForm') return; e.preventDefault();
  let name = $('#qadd').value.trim(); if (!name) return;
  let qty = '1'; const m = name.match(/\s*[x×]\s*(\d+)$/i); if (m) { qty = m[1]; name = name.slice(0, m.index).trim(); }
  store.save('shop', { name, qty, list: listSel === 'all' ? 'any' : listSel, done: false });
  $('#qadd').value = ''; $('#qadd').focus();
});

/* ---------------- start ---------------- */
store.onChange(() => { render(); scheduleNativeSync(); if (isNative && store.local.get('oh_pendingActs', []).length) applyNativeEvents(); });
native.onArrive(pid => showArrival(pid));
native.onAction(() => applyNativeEvents());
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  if (isNative) { permCache = await native.status().catch(() => permCache); applyNativeEvents(); }
  render(); webAlarmCheck();
});
(async () => {
  render();
  await store.init();
  if (isNative) { permCache = await native.status().catch(() => null); if (permCache && permCache.notifications !== 'granted') native.requestNotifications(); }
  render(); scheduleNativeSync(); applyNativeEvents();
  setTimeout(webAlarmCheck, 1500);
})();
