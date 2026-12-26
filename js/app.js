/* Screens. Text always goes in as text (never as HTML), so nothing typed can run as code. */
(function () {
  'use strict';
  const L = Logic, W = Words, t = W.t, taka = W.taka, AHEAD = 13; // Home looks at today and the next 13 days
  const $ = id => document.getElementById(id), main = $('main'), dialog = $('dialog'), toastBox = $('toast');
  const D = () => Store.data, today = () => L.isoDay(new Date()), thisMonth = () => L.monthOf(today());
  const go = hash => { location.hash = hash; };

  /* ---- small helpers ---- */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(3).filter(k => k !== null && k !== undefined && k !== false && k !== ''));
    return el;
  }
  const btn = (label, onclick, cls, extra) => h('button', Object.assign({ type: 'button', class: cls, onclick }, extra), label);
  function icon(d) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p);
    return s;
  }
  const LEFT = 'M14.5 5L7.5 12l7 7', RIGHT = 'M9.500 5l7 7-7 7', SUN = 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.500v2M12 20.500v2M1.500 12h2M20.500 12h2M4.600 4.600L6 6M18 18l1.400 1.400M4.600 19.400L6 18M18 6l1.400-1.400', MOON = 'M10 3a9 9 0 1 0 11 11A8 8 0 0 1 10 3z';

  let toastTimer;
  function toast(msg, action, label) {
    clearTimeout(toastTimer);
    toastBox.replaceChildren(h('div', null, h('span', null, msg), action && btn(label || t('undo'), () => { toastBox.replaceChildren(); action(); }, 'undo')));
    toastTimer = setTimeout(() => toastBox.replaceChildren(), action ? 10000 : 6000);
  }

  /* Every change goes through here. If the phone can't save it, the change is taken back, so the
     screen never shows something that isn't really kept. Returns an error sentence, or ''. */
  function change(edit, msg, stay) {
    const before = JSON.stringify(D());
    edit(D());
    if (!Store.save()) { Store.data = JSON.parse(before); render(); toast(t('notSaved')); return t('notSaved'); }
    if (!stay) render();
    if (msg) toast(msg, () => {
      const now = Store.data;
      Store.data = Object.assign(JSON.parse(before), { set: now.set }); // undo never changes language or light
      if (Store.save()) { render(); toast(t('undone')); } else { Store.data = now; toast(t('notSaved')); }
    });
    return '';
  }
  // Language, light and pictures. These apply even if the phone can't remember them.
  function setting(key, value) {
    D().set[key] = value;
    const kept = Store.save();
    toastBox.replaceChildren(); render();
    if (!kept) toast(t('notSaved'));
  }
  const drop = (a, x) => a.splice(a.findIndex(y => y.id === x.id), 1);
  const find = (a, x) => a.find(y => y.id === x.id);

  let fieldNo = 0;
  function field(label, control, hint) {
    const id = control.id || (control.id = 'f' + ++fieldNo);
    const tip = hint && h('small', { id: id + '-hint' }, hint);
    if (tip) control.setAttribute('aria-describedby', tip.id);
    return h('div', { class: 'field' }, h('label', { for: id }, label), control, tip);
  }
  const input = (value, props) => h('input', Object.assign({ type: 'text', autocomplete: 'off', value }, props));
  const moneyIn = p => input(p ? W.dig(p / 100) : '', { inputmode: 'decimal', maxlength: 16 });
  const dayIn = value => input(value, { type: 'date', min: '2000-01-01', max: '2099-12-31' });
  function select(value, options) {
    const s = h('select', null, options.map(o => h('option', { value: o[0] }, o[1])));
    s.value = value;
    return s;
  }
  function tick(label, on, hint) {
    const box = h('input', { type: 'checkbox' }); box.checked = on;
    return { box, el: h('label', { class: 'tick' }, box, h('span', null, label, hint && h('small', null, hint))) };
  }
  const pair = (...kids) => h('div', { class: 'pair' }, kids);
  const actions = (...kids) => h('div', { class: 'actions' }, kids);

  // Opens a form in a dialog. submit() returns [field, sentence] or a sentence when something is wrong.
  function form(title, fields, button, submit, remove, removeLabel) {
    const error = h('p', { class: 'error', role: 'alert' });
    dialog.replaceChildren(h('form', {
      novalidate: true, onsubmit: e => {
        e.preventDefault();
        for (const x of dialog.querySelectorAll('[aria-invalid]')) x.removeAttribute('aria-invalid');
        const bad = submit();
        if (!bad) { dialog.close(); return; }
        error.textContent = Array.isArray(bad) ? bad[1] : bad;
        if (Array.isArray(bad)) { bad[0].setAttribute('aria-invalid', 'true'); bad[0].focus(); }
      }
    }, h('h2', { id: 'dialog-title' }, title), fields, error,
      actions(h('button', { class: 'main' }, button), btn(t('cancel'), () => dialog.close(), 'quiet'),
        remove && btn(removeLabel || t('del'), () => { dialog.close(); remove(); }, 'quiet danger'))));
    dialog.showModal();
  }
  // Close only when a tap both starts and ends outside the form, so a stray tap never loses typing.
  const outside = e => { const r = dialog.getBoundingClientRect(); return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let began = false;
  // This event arrives a moment late, so check that a new form hasn’t opened since.
  dialog.addEventListener('close', () => { if (!dialog.open) dialog.replaceChildren(); });
  dialog.addEventListener('pointerdown', e => { began = outside(e); });
  dialog.addEventListener('click', e => { if (began && outside(e) && !dialog.querySelector('input')) dialog.close(); began = false; });

  // Shared checks. Each returns nothing when the value is fine.
  const noName = el => !el.value.trim() && [el, t('bad.name')];
  const badMoney = (el, optional) => {
    if (optional && !el.value.trim()) return null;
    const p = L.poisha(el.value);
    return p === null ? [el, t('bad.money')] : !p && !optional ? [el, t('bad.zero')] : null;
  };
  const badDay = (el, past) => !L.isDay(el.value) ? [el, t('bad.day')] : past && el.value > today() ? [el, t('bad.future')] : null;

  const isNight = () => { const s = D().set.look, hour = new Date().getHours(); return s === 'night' || s === 'auto' && (hour >= 18 || hour < 6); };
  const title = (text, typed) => h('h1', { tabindex: -1, class: typed ? 'typed' : null }, h('i', null, text));
  // One tool: its picture, its coloured name bar, then the content. typed is a name someone wrote.
  const page = (tool, typed, ...kids) => [h('div', { class: 'top' }, Art.picture({ bazar: 'bazar', bills: 'bill', helpers: 'help', dates: 'date', dhar: 'dhar' }[tool] || D().set.pic, tool === 'more' || tool === 'spent' ? '0 30 360 146' : '0 0 360 146', isNight())),
    h('div', { class: 'name' }, h('a', { class: 'back', href: typed ? '#' + tool : '#home' }, icon(LEFT), t(typed ? 'back' : 'home')), title(typed || t(tool), typed)),
    h('div', { class: 'body' }, !typed && Object.prototype.hasOwnProperty.call(W.TEXT, 'say.' + tool) && h('p', { class: 'say' }, t('say.' + tool)), kids)];
  const section = (head, action, ...kids) => h('section', null, h('div', { class: 'head' }, h('h2', null, head), action), kids);
  const empty = (text, label, open) => h('div', { class: 'empty' }, h('p', null, text), btn(label, open, 'main wide'));
  const rows = items => h('ul', { class: 'rows' }, items);
  const row = (what, note, end, onclick, late) => h('li', null, h('button', { type: 'button', class: 'row', onclick },
    h('span', { class: 'what' }, what, note && h('small', { class: late ? 'late' : null }, note)), end && h('span', { class: 'sum' }, end)));
  const muted = text => h('p', { class: 'muted' }, text);
  const big = (text, note) => h('p', { class: 'big' }, text, note && h('small', null, note));
  const calendar = (name, day, repeat) => h('p', { class: 'note' }, h('a', { href: L.calendarUrl(name, day, repeat), target: '_blank', rel: 'noopener noreferrer' }, t('calendar')), t('calendar.note'));

  let month = thisMonth();
  function monthBar(limit) {
    const move = n => { month = L.addMonths(month, n); render(); };
    return h('div', { class: 'month' }, btn(icon(LEFT), () => move(-1), 'quiet', { id: 'prev', 'aria-label': t('monthBefore'), disabled: month <= '2000-01' }),
      h('strong', { role: 'status' }, W.month(month)), btn(icon(RIGHT), () => move(1), 'quiet', { id: 'next', 'aria-label': t('monthAfter'), disabled: month >= L.addMonths(thisMonth(), limit) }));
  }

  /* ---- home ---- */
  // Two weeks since the last backup, and enough saved to be worth keeping.
  const backupDue = () => L.size(D()) >= 5 && Date.now() - D().backupAt > 14 * 864e5;
  const nextDates = () => D().dates.map(x => ({ item: x, date: L.nextDate(x, today()) })).sort((a, b) => a.date < b.date ? -1 : 1);

  // One short line for each tool: what needs doing, or what to do first.
  function status(tool) {
    const d = D(), list = L.agenda(d, today(), AHEAD);
    if (tool === 'bazar') { const n = d.bazar.filter(x => !x.done).length; return n ? t('p.bazar.left', { n }) : t(d.bazar.length ? 'p.bazar.none' : 'p.bazar.new'); }
    if (tool === 'bills') {
      if (!d.bills.length) return t('p.bills.new');
      const due = list.filter(a => a.kind === 'bill'), late = due.filter(a => a.days < 0);
      if (late.length) return late.length === 1 ? t('p.bills.late1', { name: late[0].item.name }) : t('p.bills.late', { n: late.length });
      return due.length ? t('p.bills.next', { name: due[0].item.name, when: W.when(due[0].days) }) : t('p.bills.none');
    }
    if (tool === 'helpers') { const owed = L.sum(list.filter(a => a.kind === 'helper'), a => a.amount); return !d.helpers.length ? t('p.helpers.new') : owed ? t('p.helpers.due', { money: taka(owed) }) : t('p.helpers.none'); }
    if (tool === 'dates') { const x = nextDates().find(y => y.date >= today()) || nextDates()[0]; return x ? t('p.dates.next', { name: x.item.name, when: W.when(L.between(today(), x.date)) }) : t('p.dates.new'); }
    const passed = d.dhar.find(x => x.due && x.due < today() && L.owes(x) > 0);
    if (passed) return t('p.dhar.late', { name: passed.name });
    const v = d.dhar.map(L.owes), get = L.sum(v.filter(x => x > 0), x => x), owe = -L.sum(v.filter(x => x < 0), x => x);
    return !d.dhar.length ? t('p.dhar.new') : get ? t('p.dhar.get', { money: taka(get) }) : owe ? t('p.dhar.owe', { money: taka(owe) }) : t('p.dhar.none');
  }
  function home() {
    const now = new Date(), dark = isNight(), date = W.weekday(now.getDay()) + ', ' + W.day(today());
    const panel = (tool, art) => h('a', { class: 'panel ' + tool, href: '#' + tool }, Art.picture(art, null, dark), h('span', null, h('b', null, h('i', null, t(tool))), h('small', null, status(tool))));
    return [h('div', { class: 'street' }, Art.picture(D().set.pic, null, dark), h('div', { class: 'hello' }, h('div', null, title(t('app')), h('p', null, date)),
      h('div', { class: 'tools' }, btn(icon(dark ? SUN : MOON), () => setting('look', dark ? 'day' : 'night'), 'light', { id: 'light', 'aria-label': t(dark ? 'day' : 'night') }), h('div', { class: 'lang', role: 'group', 'aria-label': t('set.lang') }, [[true, 'বাং', 'bn', 'বাংলা'], [false, 'EN', 'en', 'English']].map(([bn, short, code, full]) => btn(short, () => setting('bn', bn), null, { id: 'lang-' + code, lang: code, 'aria-label': full, 'aria-pressed': String(W.bn === bn) })))))),
    h('div', { class: 'trim' }),
    h('div', { class: 'panels' }, panel('bazar', 'bazar'), panel('bills', 'bill'), panel('helpers', 'help'), panel('dates', 'date'), panel('dhar', 'dhar')),
    h('div', { class: 'foot' }, rows([backupDue() && row(t('home.backup'), t('home.backup.why'), '', () => go('#more')), L.size(D()) > 0 && row(t('spent.month'), '', taka(L.spent(D(), thisMonth()).total), () => go('#spent')), row(t('more'), '', icon(RIGHT), () => go('#more'))]),
      !L.size(D()) && h('p', { class: 'note' }, t('home.private')))];
  }
  function spent() {
    const s = L.spent(D(), month);
    return page('spent', '', monthBar(0), big(taka(s.total)), rows(['bazar', 'bills', 'helpers'].map(k => row(t(k), '', taka(s[k]), () => go('#' + k)))), h('p', { class: 'note' }, t('spent.note')));
  }

  /* ---- bazar ---- */
  const unitIn = (value, id) => { const s = select(value, L.UNITS.map(u => [u, t('u.' + u)])); if (id) s.id = id; return s; };
  // A plain number takes the chosen unit. Anything else, like "one big bag", is kept as written.
  const amountOf = (qty, unit) => { const q = L.latin(qty.value.trim()); return /^\d+(\.\d+)?$/.test(q) ? { qty: q, unit: unit.value } : { qty: qty.value.trim(), unit: '' }; };
  const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase();
  function lastMonth() {
    const ym = L.addMonths(thisMonth(), -1), out = [];
    for (const x of D().bazar) if (x.done && L.monthOf(x.date) === ym && !out.some(y => same(x, y)) && !D().bazar.some(y => !y.done && same(x, y))) out.push(x);
    return out;
  }
  function reuse(old) {
    const ticks = old.map(x => tick(x.name, true, W.qty(x)));
    form(t('bazar.reuse'), [h('p', null, t('bazar.reuseWhy')), ticks.map(x => x.el)], t('bazar.reuseDo'), () => {
      const add = old.filter((_, i) => ticks[i].box.checked);
      if (!add.length) return t('bazar.reuseNone');
      return change(d => { for (const x of add) d.bazar.push({ id: L.id(), name: x.name, qty: x.qty, unit: x.unit, done: false, amount: 0, date: '' }); }, t('bazar.reused', { n: add.length }));
    });
  }
  async function share(list) {
    const text = t('bazar.shareTitle') + '\n' + list.map(x => '• ' + x.name + (x.qty ? ', ' + W.qty(x) : '')).join('\n');
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
    } catch (e) { if (e.name === 'AbortError') return; /* closed by the person; otherwise try copying */ }
    try { await navigator.clipboard.writeText(text); toast(t('bazar.copied')); } catch (e) { toast(t('bazar.noShare')); }
  }
  function editBazar(item, adding) {
    const name = input(item ? item.name : '', { maxlength: 60 }), qty = input(item ? item.unit ? W.dig(item.qty) : item.qty : '', { maxlength: 20 }), unit = unitIn(item && item.unit || 'kg');
    const amount = moneyIn(item && item.amount), date = dayIn(item && item.date || today()), bought = adding || item.done;
    form(adding ? t('bazar.addCost') : item.name, [field(t(adding ? 'bazar.did' : 'name'), name, adding && t('bazar.didHint')),
      !adding && pair(field(t('bazar.qtyOpt'), qty), field(t('bazar.unit'), unit)), bought && pair(field(t(adding ? 'bazar.cost' : 'bazar.costOpt'), amount), field(t('bazar.on'), date))],
      t('save'), () => {
        const bad = noName(name) || bought && (badMoney(amount, !adding) || badDay(date, true));
        if (bad) return bad;
        const v = Object.assign({ name: name.value.trim() }, amountOf(qty, unit));
        if (bought) { Object.assign(v, { amount: L.poisha(amount.value) || 0, date: date.value }); month = L.monthOf(date.value); }
        return change(d => { if (item) Object.assign(find(d.bazar, item), v); else d.bazar.push(Object.assign({ id: L.id(), done: true }, v)); }, t('saved'));
      }, item && (() => change(d => drop(d.bazar, item), t('deleted', { name: item.name }))));
    if (bought && !adding) amount.focus();
  }
  function bazar() {
    const list = D().bazar.filter(x => !x.done), done = D().bazar.filter(x => x.done && L.monthOf(x.date) === month).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    const name = input('', { id: 'new-item', maxlength: 60, list: 'known', enterkeyhint: 'done', placeholder: t('bazar.eg') }), qty = input('', { id: 'new-qty', maxlength: 20, placeholder: t('bazar.qtyEg'), enterkeyhint: 'done' }), unit = unitIn('kg', 'new-unit'), old = lastMonth();
    // The unit used last time for the same thing comes back by itself.
    name.addEventListener('change', () => { const was = D().bazar.slice().reverse().find(x => x.unit && same(x, { name: name.value.trim() })); if (was) unit.value = was.unit; });
    const error = h('p', { class: 'error', role: 'alert' }), free = done.filter(x => !x.amount).length;
    const known = [...new Set(D().bazar.slice(-400).map(x => x.name))].slice(-100);
    const add = h('form', {
      class: 'add', novalidate: true, onsubmit: e => {
        e.preventDefault();
        if (!name.value.trim()) { error.textContent = t('bazar.need'); name.focus(); return; }
        const item = Object.assign({ id: L.id(), name: name.value.trim(), done: false, amount: 0, date: '' }, amountOf(qty, unit));
        if (!change(d => d.bazar.push(item), t('added', { name: item.name }))) $('new-item').focus();
      }
    }, field(t('bazar.what'), name), field(t('bazar.qty'), qty), field(t('bazar.unit'), unit), h('datalist', { id: 'known' }, known.map(n => h('option', { value: n }))), h('button', { class: 'main' }, t('add')), error);
    const buy = x => {
      const box = h('input', { type: 'checkbox', id: 'b-' + x.id, onchange: () => { month = thisMonth(); change(d => Object.assign(find(d.bazar, x), { done: true, date: today() }), t('bazar.got', { name: x.name })); } });
      return h('li', { class: 'task' }, h('label', { for: box.id }, box, h('span', { class: 'what' }, x.name, x.qty && h('small', null, W.qty(x)))), btn(t('edit'), () => editBazar(x), 'quiet small', { 'aria-label': t('editName', { name: x.name }) }));
    };
    let day = '';
    return page('bazar', '', add, section(t('bazar.list'), null, list.length ? rows(list.map(buy)) : muted(t('bazar.empty')),
      (list.length > 0 || old.length > 0) && actions(list.length > 0 && btn(t('bazar.share'), () => share(list), 'quiet'), old.length > 0 && btn(t('bazar.reuse'), () => reuse(old), 'quiet'))),
      section(t('bazar.bought'), btn(t('bazar.addCost'), () => editBazar(null, true), 'quiet small'), monthBar(0), big(taka(L.sum(done, x => x.amount)), free > 0 && t('bazar.noCost', { n: free })),
        done.length ? rows(done.map(x => {
          const top = x.date !== day && h('li', { class: 'day' }, W.weekday(L.weekday(x.date)) + ', ' + W.day(x.date)); day = x.date;
          return [top, row(x.name, W.qty(x), x.amount ? taka(x.amount) : t('bazar.costOf'), () => editBazar(x))];
        })) : muted(t('bazar.nothing', { month: W.monthName(month) }))));
  }

  /* ---- bills ---- */
  function editBill(item) {
    const name = input(item ? item.name : '', { maxlength: 60, list: 'bill-names' }), amount = moneyIn(item && item.amount);
    const now = today(), day = select(String(item ? item.day : 10), Array.from({ length: 31 }, (_, i) => [i + 1, W.nth(i + 1)]));
    const next = L.addMonths(thisMonth(), 1), first = select(thisMonth(), [[thisMonth(), W.month(thisMonth())], [next, W.month(next)]]);
    const stop = tick(t('bills.stop'), !!item && !!item.until, t('bills.stopHint'));
    let chosen = false;
    const guess = () => { if (!chosen) first.value = +day.value < +now.slice(8) ? next : thisMonth(); };
    first.addEventListener('change', () => { chosen = true; }); day.addEventListener('change', guess); guess();
    form(item ? item.name : t('bills.add'), [field(t('name'), name), h('datalist', { id: 'bill-names' }, t('bills.names').split('|').map(n => h('option', { value: n }))),
      field(t('bills.usual'), amount, t('bills.usualHint')), pair(field(t('bills.by'), day), !item && field(t('bills.start'), first)), item && stop.el,
      item && calendar(item.name, L.dueDay(item, thisMonth()), 'MONTHLY')], t('save'), () => {
      const bad = noName(name) || badMoney(amount, true);
      if (bad) return bad;
      const v = { name: name.value.trim(), amount: L.poisha(amount.value) || 0, day: +day.value, until: !stop.box.checked ? '' : item.until || (item.from > thisMonth() ? item.from : thisMonth()) };
      if (!item) month = first.value;
      return change(d => { if (item) Object.assign(find(d.bills, item), v); else d.bills.push(Object.assign({ id: L.id(), from: first.value, paid: [] }, v)); }, item ? t('saved') : t('added', { name: v.name }));
    }, item && (() => change(d => drop(d.bills, item), t('deleted', { name: item.name }))));
  }
  function payBill(bill, ym) {
    const p = L.payment(bill, ym), amount = moneyIn(p ? p.amount : bill.amount), date = dayIn(p ? p.date : today());
    const put = (d, v) => { const b = find(d.bills, bill); b.paid = b.paid.filter(x => x.month !== ym).concat(v || []); };
    form(bill.name + ', ' + W.month(ym), [pair(field(t('bills.how'), amount), field(t('paidOn'), date))], t(p ? 'save' : 'bills.mark'), () => {
      const bad = badMoney(amount) || badDay(date, true);
      return bad || change(d => put(d, { month: ym, amount: L.poisha(amount.value), date: date.value }), t('bills.done', { name: bill.name }));
    }, p && (() => change(d => put(d), t('bills.undone', { name: bill.name }))), t('bills.unmark'));
  }
  function bills() {
    const list = L.billsIn(D().bills, month), left = list.filter(b => !L.payment(b, month)), paid = list.filter(b => L.payment(b, month));
    const open = left.some(b => !b.amount), stopped = D().bills.filter(b => b.until && b.until < month), waiting = D().bills.filter(b => b.from > month), old = month === thisMonth() ? L.agenda(D(), today(), 0).filter(a => a.kind === 'bill' && a.month < month) : [];
    const line = (b, note, end, late) => { const r = row(b.name, note, end, () => payBill(b, month), late); r.classList.add('split'); r.append(btn(t('edit'), () => editBill(b), 'quiet small', { 'aria-label': t('editName', { name: b.name }) })); return r; };
    if (!D().bills.length) return page('bills', '', empty(t('bills.empty'), t('bills.first'), () => editBill()));
    return page('bills', '', monthBar(1), left.length ? big(taka(L.sum(left, b => b.amount)), t('bills.left') + (open ? t('bills.varies') : '')) : big(t(list.length ? 'bills.all' : 'bills.no')),
      old.length > 0 && section(t('bills.earlier'), null, rows(old.map(a => row(a.item.name + ', ' + W.monthName(a.month), W.due(a.days), a.amount ? taka(a.amount) : t('bills.pay'), () => payBill(a.item, a.month), true)))),
      left.length > 0 && section(t('bills.topay'), null, rows(left.map(b => { const day = L.dueDay(b, month), n = L.between(today(), day); return line(b, W.due(n) + ', ' + W.day(day), b.amount ? taka(b.amount) : t('bills.pay'), n < 0); }))),
      paid.length > 0 && section(t('bills.paid'), null, rows(paid.map(b => { const p = L.payment(b, month); return line(b, t('bills.paidOn', { day: W.day(p.date) }), taka(p.amount)); }))),
      waiting.length > 0 && section(t('bills.later'), null, rows(waiting.map(b => row(b.name, t('bills.from', { month: W.month(b.from) }), b.amount ? taka(b.amount) : '', () => editBill(b))))),
      stopped.length > 0 && section(t('bills.stopped'), null, rows(stopped.map(b => row(b.name, t('bills.last', { month: W.month(b.until) }), '', () => editBill(b))))),
      btn(t('bills.add'), () => editBill(), 'main wide'));
  }

  /* ---- house help ---- */
  function editHelper(item) {
    const now = item ? L.terms(item, thisMonth()) : { salary: 0, cut: false, free: 2 };
    const name = input(item ? item.name : '', { maxlength: 60 }), work = input(item ? item.work : '', { maxlength: 60 }), salary = moneyIn(now.salary);
    const start = dayIn(item ? item.start : thisMonth() + '-01'), end = dayIn(item ? item.end : '');
    const cut = select(!now.cut ? 'none' : now.free ? 'over' : 'all', [['none', t('help.cutNone')], ['all', t('help.cutAll')], ['over', t('help.cutOver')]]);
    const free = select(String(now.free || 2), Array.from({ length: 31 }, (_, i) => [i + 1, t('days', { n: i + 1 })])), freeField = field(t('help.free'), free);
    const show = () => { freeField.hidden = cut.value !== 'over'; }; cut.addEventListener('change', show); show();
    form(item ? item.name : t('help.add'), [pair(field(t('name'), name), field(t('help.work'), work)),
      field(t('help.salary'), salary, item && t('help.raise', { month: W.month(thisMonth()) })), field(t('help.cut'), cut), freeField,
      field(t('help.start'), start, !item && t('help.startHint')), item && field(t('help.end'), end)], t('save'), () => {
      const bad = noName(name) || badMoney(salary) || badDay(start) || item && end.value && (badDay(end) || end.value < start.value && [end, t('bad.end')]);
      if (bad) return bad;
      const v = { name: name.value.trim(), work: work.value.trim(), start: start.value, end: item ? end.value : '' }, n = { salary: L.poisha(salary.value), cut: cut.value !== 'none', free: cut.value === 'over' ? +free.value : 0 };
      const id = item ? item.id : L.id();
      return change(d => {
        let p = find(d.helpers, { id });
        if (!p) { p = { id, terms: [], leave: [], half: [], pay: [], settled: [], fixes: [] }; d.helpers.push(p); }
        const same = item && n.salary === now.salary && n.cut === now.cut && n.free === now.free;
        Object.assign(p, v);
        if (!same) L.setTerms(p, thisMonth(), n);
      }, item ? t('saved') : t('added', { name: v.name }));
    }, item && (() => { go('#helpers'); change(d => drop(d.helpers, item), t('deleted', { name: item.name })); }));
  }
  const closed = (p, ym) => p.settled.some(s => s.month === ym);
  function closeMonth(p, ym) {
    const e = L.earned(p, ym);
    form(t('help.close', { month: W.month(ym) }), [h('p', null, t('help.closeWhy', { pay: taka(e.pay), n: e.leave }))], t('help.closeDo'),
      () => change(d => L.settle(find(d.helpers, p), ym), t('help.closed', { month: W.month(ym) })));
  }
  // A closed month is never edited. The difference is written down, with a reason, in the current month.
  function fixMonth(p, about, old) {
    const way = select(old && !old.more ? 'less' : 'more', [['more', t('help.fixMore')], ['less', t('help.fixLess')]]), amount = moneyIn(old && old.amount), note = input(old ? old.note : '', { maxlength: 80 });
    form(t('help.fix') + ', ' + W.month(about), [!old && muted(t('help.fixWhy', { month: W.month(thisMonth()) })), field(t('help.fixWay'), way), field(t('amount'), amount), field(t('help.fixReason'), note)], t('save'), () => {
      const bad = badMoney(amount) || !note.value.trim() && [note, t('bad.reason')];
      if (bad) return bad;
      const v = { more: way.value === 'more', amount: L.poisha(amount.value), note: note.value.trim() };
      return change(d => { const x = find(d.helpers, p); if (old) Object.assign(find(x.fixes, old), v); else x.fixes.push(Object.assign({ id: L.id(), month: thisMonth(), about }, v)); }, t('saved'));
    }, old && (() => change(d => drop(find(d.helpers, p).fixes, old), t('help.fixDel'))));
  }
  function payHelper(p, old) {
    const due = L.owedNow(p, today()), amount = moneyIn(old ? old.amount : Math.max(0, due)), date = dayIn(old ? old.date : today()), note = input(old ? old.note : '', { maxlength: 80 });
    const kind = select(old && old.bonus ? 'bonus' : 'pay', [['pay', t('help.kindPay')], ['bonus', t('help.bonus')]]);
    form(old ? t('help.editPay') : t('help.payTo', { name: p.name }), [!old && muted(due > 0 ? t('help.isdue', { money: taka(due) }) : t('help.isadv')),
      field(t('help.kind'), kind, t('help.bonusNote')), pair(field(t('amount'), amount), field(t('paidOn'), date)), field(t('note'), note)], t(old ? 'save' : 'help.savePay'), () => {
      const bad = badMoney(amount) || badDay(date, true) || closed(p, L.monthOf(date.value)) && [date, t('help.lockedDay')];
      if (bad) return bad;
      const v = { amount: L.poisha(amount.value), date: date.value, note: note.value.trim(), bonus: kind.value === 'bonus' };
      return change(d => { const x = find(d.helpers, p); if (old) Object.assign(find(x.pay, old), v); else x.pay.push(Object.assign({ id: L.id() }, v)); }, t('help.paid'));
    }, old && (() => change(d => drop(find(d.helpers, p).pay, old), t('help.payDel'))));
  }
  function helpers() {
    const now = today(), left = p => p.end && p.end < now;
    const line = p => { const v = L.owedNow(p, now); return row(p.name, p.work, v > 0 ? t('help.due', { money: taka(v) }) : v < 0 ? t('help.adv', { money: taka(-v) }) : left(p) ? '' : t('help.nodue'), () => go('#helper/' + p.id)); };
    const on = D().helpers.filter(p => !left(p)), off = D().helpers.filter(left);
    if (!D().helpers.length) return page('helpers', '', empty(t('help.empty'), t('help.add'), () => editHelper()));
    return page('helpers', '', rows(on.map(line)), off.length > 0 && section(t('help.off'), null, rows(off.map(line))), btn(t('help.add'), () => editHelper(), 'main wide'));
  }
  function helper(id) {
    const p = find(D().helpers, { id });
    if (!p) return helpers();
    const e = L.earned(p, month), before = L.balance(p, L.addMonths(month, -1)), paid = L.paidIn(p, month), fix = L.fixedIn(p, month), end = before + e.pay + fix - paid, now = today();
    const over = month < thisMonth() || !!p.end && p.end < now && month === thisMonth(), bonus = L.sum(p.pay.filter(x => x.bonus && L.monthOf(x.date) === month), x => x.amount);
    const cells = Array.from({ length: L.weekday(month + '-01') }, () => h('span'));
    for (let i = 1; i <= e.size; i++) {
      const day = month + '-' + String(i).padStart(2, '0'), off = p.leave.includes(day), half = p.half.includes(day);
      cells.push(btn([W.dig(i), half && h('small', { 'aria-hidden': 'true' }, '½')], () => change(d => {
        const x = find(d.helpers, p); x.leave = x.leave.filter(y => y !== day); x.half = x.half.filter(y => y !== day);
        if (off) x.half.push(day); else if (!half) x.leave.push(day);
      }, t(off ? 'help.half' : half ? 'help.offday' : 'help.on', { day: W.day(day) })),
        day === now ? 'now' : null, { id: 'd-' + day, 'aria-pressed': half ? 'mixed' : String(off), 'aria-label': W.day(day) + (off ? t('help.missed') : half ? t('help.halfed') : ''), disabled: !L.works(p, day) || !!e.closed }));
    }
    const pays = p.pay.filter(x => L.monthOf(x.date) === month).sort((a, b) => a.date < b.date ? 1 : -1);
    const line = (k, v) => h('div', null, h('dt', null, k), h('dd', null, v));
    return page('helpers', p.name, h('div', { class: 'head' }, muted(p.work), btn(t('edit'), () => editHelper(p), 'quiet small')), monthBar(1),
      section(t('help.leave'), h('span', { class: 'muted' }, t('days', { n: e.leave })), h('p', { class: 'note' }, e.closed ? t('help.closed', { month: W.month(month) }) : t('help.tap')),
        h('div', { class: 'grid', role: 'group', 'aria-label': t('help.daysIn', { month: W.month(month) }) }, [0, 1, 2, 3, 4, 5, 6].map(d => h('span', { class: 'dow', 'aria-hidden': 'true' }, W.weekShort(d))), cells)),
      section(t('help.sum'), null, h('dl', null, before !== 0 && line(t(before > 0 ? 'help.before' : 'help.ahead'), taka(before)),
        line((e.days === e.size ? t('help.full') : t('help.part', { n: e.days })) + (e.cutDays ? t('help.less', { n: e.cutDays }) : ''), taka(e.pay)), (e.cutDays > 0 || e.days > 0 && e.days < e.size) && h('p', { class: 'note' }, t('help.how', { salary: taka(e.salary), size: e.size, n: e.days - e.cutDays, pay: taka(e.pay) })),
        fix !== 0 && line(t('help.fixes'), taka(fix)), line(t('help.this'), taka(-paid)),
        h('div', { class: 'total' }, h('dt', null, t(end < 0 ? 'help.totA' : month < thisMonth() ? 'help.totD' : 'help.totE')), h('dd', null, taka(Math.abs(end)))), bonus > 0 && line(t('help.bonus'), taka(bonus))),
        e.closed ? actions(btn(t('help.fix'), () => fixMonth(p, month), 'quiet')) : over && e.days > 0 && actions(btn(t('help.close', { month: W.month(month) }), () => closeMonth(p, month), 'quiet'))),
      p.fixes.some(x => x.month === month) && section(t('help.fixes'), null, rows(p.fixes.filter(x => x.month === month).map(x => row(t('help.fixAbout', { month: W.month(x.about) }), x.note, taka(x.more ? x.amount : -x.amount), () => e.closed ? toast(t('help.locked')) : fixMonth(p, x.about, x))))),
      pays.length > 0 && section(t('help.pays'), null, rows(pays.map(x => row(W.day(x.date), [x.bonus && t('help.bonus'), x.note].filter(Boolean).join(', '), taka(x.amount), () => e.closed ? toast(t('help.locked')) : payHelper(p, x))))), btn(t('help.pay'), () => payHelper(p), 'main wide'));
  }

  /* ---- important dates ---- */
  function editDate(item) {
    const name = input(item ? item.name : '', { maxlength: 60, placeholder: t('dates.eg') }), date = dayIn(item ? L.nextDate(item, today()) : ''), early = select(String(item ? item.early : 30), L.EARLY.map(n => [n, t('dates.before', { n })]));
    const yearly = tick(t('dates.yearly'), !!item && item.yearly, t('dates.yearlyHint')), was = date.value;
    form(item ? item.name : t('dates.add'), [field(t('dates.what'), name, t('dates.hint')), pair(field(t('dates.on'), date), field(t('dates.early'), early)), yearly.el,
      item && calendar(item.name, was, item.yearly && 'YEARLY')], t('save'), () => {
      const bad = noName(name) || L.secretNumber(name.value) && [name, t('bad.secret')] || badDay(date);
      if (bad) return bad;
      // Keep the first date if it wasn't touched, so a 29 February birthday stays on the 29th.
      const v = { name: name.value.trim(), date: item && date.value === was && yearly.box.checked ? item.date : date.value, early: +early.value, yearly: yearly.box.checked };
      return change(d => { if (item) Object.assign(find(d.dates, item), v); else d.dates.push(Object.assign({ id: L.id() }, v)); }, item ? t('saved') : t('added', { name: v.name }));
    }, item && (() => change(d => drop(d.dates, item), t('deleted', { name: item.name }))));
  }
  function dates() {
    if (!D().dates.length) return page('dates', '', empty(t('dates.empty'), t('dates.add'), () => editDate()));
    return page('dates', '', rows(nextDates().map(({ item, date }) => { const n = L.between(today(), date); return row(item.name, item.yearly ? t('dates.everyYear', { day: W.day(date) }) : W.day(date, true), W.when(n), () => editDate(item)); })), btn(t('dates.add'), () => editDate(), 'main wide'));
  }

  /* ---- dhar ---- */
  function editDhar(who, old, gave) {
    const name = input('', { maxlength: 60 }), way = select(String(old ? old.gave : gave !== false), [['true', t('dhar.gave')], ['false', t('dhar.took')]]);
    const amount = moneyIn(old && old.amount), date = dayIn(old ? old.date : today()), note = input(old ? old.note : '', { maxlength: 80 }), due = dayIn(who ? who.due : '');
    form(who ? who.name : t('dhar.add'), [!who && field(t('dhar.who'), name), field(t('dhar.way'), way), pair(field(t('amount'), amount), field(t('date'), date)), field(t('dhar.promise'), due), field(t('note'), note)], t('save'), () => {
      const bad = !who && noName(name) || badMoney(amount) || badDay(date, true) || due.value && (badDay(due) || due.value !== (who && who.due) && due.value < date.value && [due, t('bad.promise')]);
      if (bad) return bad;
      const n = name.value.trim(), same = !who && D().dhar.find(x => x.name.toLowerCase() === n.toLowerCase()), id = who ? who.id : same ? same.id : L.id();
      const v = { gave: way.value === 'true', amount: L.poisha(amount.value), date: date.value, note: note.value.trim() };
      return change(d => {
        let x = find(d.dhar, { id });
        if (!x) { x = { id, name: n, due: '', entries: [] }; d.dhar.push(x); }
        if (old) Object.assign(find(x.entries, old), v); else x.entries.push(Object.assign({ id: L.id() }, v));
        if (who || due.value) x.due = due.value;
        if (!L.owes(x)) x.due = ''; // all paid back: the promise is over
      }, t('saved'));
    }, old && (() => change(d => drop(find(d.dhar, who).entries, old), t('help.payDel'))));
  }
  const promise = x => x.due && L.owes(x) ? t(x.due < today() ? 'dhar.passed' : 'dhar.promised', { day: W.day(x.due) }) : '';
  const oweText = v => t(v > 0 ? 'dhar.theyOwe' : v < 0 ? 'dhar.youOwe' : 'dhar.settled');
  function dhar() {
    if (!D().dhar.length) return page('dhar', '', empty(t('dhar.empty'), t('dhar.add'), () => editDhar()));
    const list = D().dhar.map(x => [x, L.owes(x)]).sort((a, b) => (b[1] !== 0) - (a[1] !== 0) || a[0].name.localeCompare(b[0].name));
    const get = L.sum(list.filter(x => x[1] > 0), x => x[1]), owe = -L.sum(list.filter(x => x[1] < 0), x => x[1]);
    return page('dhar', '', h('div', { class: 'two' }, big(taka(get), t('dhar.get')), big(taka(owe), t('dhar.owe'))),
      [['dhar.listGet', v => v > 0], ['dhar.listOwe', v => v < 0], ['dhar.settled', v => !v]].map(([head, test]) => { const part = list.filter(x => test(x[1])); return part.length > 0 && section(t(head), null, rows(part.map(([x, v]) => row(x.name, promise(x), v ? taka(Math.abs(v)) : '', () => go('#person/' + x.id), !!x.due && x.due < today())))); }), btn(t('dhar.add'), () => editDhar(), 'main wide'));
  }
  function person(id) {
    const x = find(D().dhar, { id });
    if (!x) return dhar();
    const v = L.owes(x);
    return page('dhar', x.name, v ? big(taka(Math.abs(v)), [oweText(v), promise(x)].filter(Boolean).join('. ')) : big(t('dhar.settled')),
      h('div', { class: 'two' }, btn(t(v < 0 ? 'dhar.paidBack' : 'dhar.gave'), () => editDhar(x, null, true), v > 0 ? 'quiet' : 'main'), btn(t(v > 0 ? 'dhar.gotBack' : 'dhar.took'), () => editDhar(x, null, false), v > 0 ? 'main' : 'quiet')),
      rows(x.entries.slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).map(e => row(t(e.gave ? 'dhar.youGave' : 'dhar.youGot'), [W.day(e.date, true), e.note].filter(Boolean).join(', '), taka(e.amount), () => editDhar(x, e)))),
      actions(btn(t('dhar.del', { name: x.name }), () => { go('#dhar'); change(d => drop(d.dhar, x), t('deleted', { name: x.name })); }, 'quiet danger')));
  }

  /* ---- settings, backup and privacy ---- */
  let install = null;
  function saveFile(text, name) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function restore(file) {
    let data;
    try {
      if (file.size > 2e7) throw new Error('file.big');
      data = Store.open(await file.text());
    } catch (e) { const known = /^file\.\w+$/.test(e.message); toast(t(known ? e.message : 'file.bad')); return; }
    const put = () => change(() => { data.set = D().set; Store.data = data; }, t('set.restored'));
    if (!L.size(D())) { put(); return; }
    form(t('set.replace'), [h('p', null, t('set.replaceWhy', { a: L.size(data), b: L.size(D()) }))], t('set.replaceDo'), put);
  }
  function more() {
    const file = h('input', { type: 'file', id: 'restore', accept: '.json,application/json', onchange: () => { const f = file.files[0]; if (f) restore(f); file.value = ''; } });
    const s = D().set, ago = D().backupAt ? L.between(L.isoDay(new Date(D().backupAt)), today()) : null;
    const choose = (key, options) => h('div', { class: 'choose', role: 'group' }, options.map((o, i) => btn(o[1], () => setting(key, o[0]), null, { id: key + i, 'aria-pressed': String(s[key] === o[0]) })));
    return page('more', '', section(t('set.lang'), null, choose('bn', [[true, 'বাংলা'], [false, 'English']])),
      section(t('set.light'), null, choose('look', [['auto', t('set.auto')], ['day', t('set.day')], ['night', t('set.night')]]), h('p', { class: 'note' }, t('set.autoNote'))),
      section(t('set.size'), null, choose('big', [[false, t('set.normal')], [true, t('set.big')]])),
      section(t('set.pic'), null, choose('pic', ['street', 'roof', 'eid'].map(k => [k, [Art.picture(k, '100 40 180 136', isNight()), h('span', null, t('pic.' + k))]]))),
      section(t('set.backup'), null, h('p', null, t('set.backupWhy')), h('p', { class: 'note' }, ago === null ? t('set.never') : t('set.last', { when: W.when(-ago) }), t('set.open')),
        actions(btn(t('set.make'), () => { saveFile(Store.backup(), 'Shongshar backup ' + today() + '.json'); if (!change(d => { d.backupAt = Date.now(); })) toast(t('set.made')); }, 'main'), h('label', { class: 'button quiet', for: 'restore' }, file, t('set.restore')))),
      install && section(t('set.install'), null, h('p', null, t('set.installWhy')), actions(btn(t('set.installDo'), async () => { const p = install; install = null; p.prompt(); await p.userChoice; render(); }, 'main'))),
      section(t('set.privacy'), null, h('p', null, t('set.privacyWhy')), h('a', { class: 'more', href: 'privacy.html' }, t('set.policy'))),
      section(t('set.wipe'), null, h('p', null, t('set.wipeWhy')), actions(btn(t('set.wipeDo'), () => form(t('set.wipeAsk'), [h('p', null, t('set.wipeSure'))], t('set.wipeDo'), () => {
        const keep = D().set;
        if (!Store.wipe()) return t('set.wipeBad');
        D().set = keep; go('#home'); render(); toast(t('set.wiped')); return '';
      }), 'quiet danger'))));
  }

  /* ---- moving between screens ---- */
  const SCREENS = { home, bazar, bills, helpers, helper, dates, dhar, person, spent, more };
  const TOOL = { helper: 'helpers', person: 'dhar' };
  function render() {
    const s = D().set, dark = isNight(), c = document.body.classList;
    W.bn = s.bn; document.documentElement.lang = s.bn ? 'bn' : 'en';
    c.toggle('en', !s.bn); c.toggle('dark', dark); document.documentElement.classList.toggle('large', s.big);
    $('skip').textContent = t('skip');
    const [name, id] = location.hash.slice(1).split('/'), r = Object.prototype.hasOwnProperty.call(SCREENS, name) ? name : 'home';
    document.body.dataset.tool = TOOL[r] || r;
    const focus = document.activeElement && document.activeElement.id, y = scrollY;
    main.replaceChildren(...[SCREENS[r](id)].flat().filter(Boolean));
    if (focus && $(focus) && main.contains($(focus))) $(focus).focus({ preventScroll: true });
    scrollTo(0, y);
    document.title = r === 'home' ? t('app') : main.querySelector('h1').textContent + ' | ' + t('app');
    const bar = document.querySelector('meta[name=theme-color]'); if (bar) bar.content = dark ? '#181b3d' : '#fff8ea';
  }
  const isNightNow = () => { const hour = new Date().getHours(); return hour >= 18 || hour < 6; };
  let shown = today() + isNightNow();
  $('skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); month = thisMonth(); render(); scrollTo(0, 0); const x = main.querySelector('h1'); if (x) x.focus({ preventScroll: true }); });
  // Opened again on another day, or after dark: redraw, so "due today" is never yesterday's news.
  document.addEventListener('visibilitychange', () => { const now = today() + isNightNow(); if (!document.hidden && shown !== now) { shown = now; month = thisMonth(); if (!dialog.open) render(); } });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (location.hash === '#more' && !dialog.open) render(); });
  Store.onChange = () => { const open = dialog.open; if (open) dialog.close(); render(); toast(Store.problem ? t(Store.problem) : t(open ? 'tab.closed' : 'tab.updated')); };

  Store.load();
  render();
  if (Store.problem) toast(t(Store.problem), () => { }, t('ok'));
  // Ask the browser not to clear the data when space runs low.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { /* not supported */ }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast(t('updated'), () => location.reload(), t('reload')); });
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();
