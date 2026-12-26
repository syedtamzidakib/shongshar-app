/* Saves everything on this device. Nothing here talks to a server. */
(function () {
  'use strict';
  const KEY = 'shongshar.v1', SPARE = 'shongshar.spare', BROKEN = 'shongshar.unreadable'; // renaming KEY would lose everyone's data
  const Store = { data: null, problem: '', onChange: null };

  function read(raw) {
    const r = JSON.parse(raw);
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('not saved data');
    if (r.v > 1) throw new Error('newer');
    return Logic.clean(r);
  }

  Store.load = function () {
    let raw = null; Store.problem = '';
    try { raw = localStorage.getItem(KEY); } catch (e) {
      Store.data = Logic.clean(null);
      Store.problem = 'This browser is blocking storage, so nothing can be saved. Try a normal window, not a private one.';
      return;
    }
    if (raw === null) { Store.data = Logic.clean(null); return; }
    try { Store.data = read(raw); return; } catch (e) { /* fall through to the spare copy */ }
    try { localStorage.setItem(BROKEN, raw); } catch (e) { /* full: carry on with what we have */ }
    try {
      Store.data = read(JSON.parse(localStorage.getItem(SPARE)).data);
      Store.problem = 'Your saved data was damaged, so the last spare copy was opened. Check your most recent changes.';
    } catch (e) {
      Store.data = Logic.clean(null);
      Store.problem = 'Your saved data couldn’t be read. If you have a backup file, restore it from More.';
    }
  };

  // Once a day, before the first change, the last good data is set aside as a spare copy.
  function keepSpare() {
    try {
      const raw = localStorage.getItem(KEY), today = Logic.isoDay(new Date());
      if (!raw || (localStorage.getItem(SPARE) || '').startsWith('{"day":"' + today + '"')) return;
      read(raw);
      localStorage.setItem(SPARE, JSON.stringify({ day: today, data: raw }));
    } catch (e) { /* the spare is extra: never stop a real save for it */ }
  }

  // Returns true only when the data is really on the device.
  Store.save = function () {
    const text = JSON.stringify(Store.data);
    keepSpare();
    try { localStorage.setItem(KEY, text); } catch (e) {
      try { localStorage.removeItem(SPARE); localStorage.setItem(KEY, text); } catch (e2) { return false; }
    }
    return true;
  };

  Store.backup = () => JSON.stringify(Object.assign({ app: 'shongshar' }, Store.data), null, 1);
  // Checks a backup file and returns its data, without changing anything yet.
  Store.open = function (text) {
    let r;
    try { r = JSON.parse(text); } catch (e) { r = null; }
    if (!r || r.app !== 'shongshar') throw new Error('That file isn’t a Shongshar backup. Nothing was changed.');
    if (r.v > 1) throw new Error('That backup is from a newer Shongshar. Update the app first. Nothing was changed.');
    return Logic.clean(r);
  };
  Store.wipe = function () {
    try { for (const k of [KEY, SPARE, BROKEN]) localStorage.removeItem(k); } catch (e) { return false; }
    Store.data = Logic.clean(null);
    return true;
  };

  // Another tab changed something: use the newer copy rather than overwriting it later.
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    Store.load();
    if (Store.onChange) Store.onChange();
  });
  window.Store = Store;
})();
