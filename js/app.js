/* Screens. Text always goes in as text (never as HTML), so nothing typed can run as code. */
(function () {
  'use strict';
  const L = Logic, AHEAD = 13; // Home looks at today and the next 13 days
  const $ = id => document.getElementById(id), main = $('main'), dialog = $('dialog'), toastBox = $('toast');
  const D = () => Store.data, today = () => L.isoDay(new Date()), thisMonth = () => L.monthOf(today());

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
  const link = (label, href) => h('a', { class: 'more', href }, label);

  let toastTimer;
  function toast(msg, action, label) {
    clearTimeout(toastTimer);
    toastBox.replaceChildren(h('div', null, h('span', null, msg), action && btn(label || 'Undo', () => { toastBox.replaceChildren(); action(); }, 'undo')));
    toastTimer = setTimeout(() => toastBox.replaceChildren(), action ? 10000 : 6000);
  }

  /* Every change goes through here. If the phone can't save it, the change is taken back, so the
     screen never shows something that isn't really kept. Returns an error sentence, or ''. */
  const NOT_SAVED = 'That wasn’t saved. This device’s storage is full or blocked.';
  function change(edit, msg, stay) {
    const before = JSON.stringify(D());
    edit(D());
    if (!Store.save()) { Store.data = JSON.parse(before); render(); toast(NOT_SAVED); return NOT_SAVED; }
    if (!stay) render();
    if (msg) toast(msg, () => { const now = Store.data; Store.data = JSON.parse(before); if (Store.save()) { render(); toast('Undone'); } else { Store.data = now; toast(NOT_SAVED); } });
    return '';
  }
  const drop = (a, x) => a.splice(a.findIndex(y => y.id === x.id), 1);

  let fieldNo = 0;
  function field(label, control, hint) {
    const id = control.id || (control.id = 'f' + ++fieldNo);
    const tip = hint && h('small', { id: id + '-hint' }, hint);
    if (tip) control.setAttribute('aria-describedby', tip.id);
    return h('div', { class: 'field' }, h('label', { for: id }, label), control, tip);
  }
  const input = (value, props) => h('input', Object.assign({ type: 'text', autocomplete: 'off', value }, props));
  const moneyIn = (p, props) => input(p ? String(p / 100) : '', Object.assign({ inputmode: 'decimal', maxlength: 16 }, props));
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
      h('div', { class: 'actions' }, h('button', { class: 'main' }, button), btn('Cancel', () => dialog.close(), 'quiet'),
        remove && btn(removeLabel || 'Delete', () => { dialog.close(); remove(); }, 'quiet danger'))));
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
  const noName = el => !el.value.trim() && [el, 'Write a name first.'];
  const badMoney = (el, optional) => {
    if (optional && !el.value.trim()) return null;
    const p = L.poisha(el.value);
    return p === null ? [el, 'Write the amount in numbers, like 1250.'] : !p && !optional ? [el, 'The amount has to be more than zero.'] : null;
  };
  const badDay = (el, past) => !L.isDay(el.value) ? [el, 'Choose a date.'] : past && el.value > today() ? [el, 'That date hasn’t come yet. Choose today or earlier.'] : null;

  const section = (title, action, ...kids) => h('section', null, h('div', { class: 'head' }, h('h2', null, title), action), kids);
  const empty = (text, label, go) => h('div', { class: 'empty' }, h('p', null, text), btn(label, go, 'main'));
  const page = (title, ...kids) => h('div', { class: 'wrap page' }, h('h1', { tabindex: -1 }, title), kids);
  const rows = items => h('ul', { class: 'rows' }, items);
  const row = (title, note, end, onclick, late) => h('li', null, h('button', { type: 'button', class: 'row', onclick },
    h('span', { class: 'what' }, title, note && h('small', { class: late ? 'late' : null }, note)), end && h('span', { class: 'sum' }, end)));
  const calendar = (title, day, monthly) => h('p', { class: 'note' }, h('a', { href: L.calendarUrl(title, day, monthly), target: '_blank', rel: 'noopener noreferrer' }, 'Add to Google Calendar'), ' to get a reminder on your phone. This sends the name and date to Google.');

  let month = thisMonth();
  function monthBar(limit) {
    const go = n => { month = L.addMonths(month, n); render(); };
    return h('div', { class: 'month' }, btn('‹', () => go(-1), 'quiet', { id: 'prev', 'aria-label': 'Month before', disabled: month <= '2000-01' }),
      h('strong', { role: 'status' }, L.monthText(month)), btn('›', () => go(1), 'quiet', { id: 'next', 'aria-label': 'Month after', disabled: month >= L.addMonths(thisMonth(), limit) }));
  }

  /* ---- home ---- */
  // Two weeks as window panes. A lit pane has something due that day.
  function panes(list) {
    const now = today();
    return h('ol', { class: 'panes', 'aria-label': 'The next 14 days' }, Array.from({ length: AHEAD + 1 }, (_, i) => {
      const day = L.addDays(now, i), due = list.filter(a => a.kind !== 'helper' && a.date === day);
      return h('li', { class: due.length ? 'lit' : null }, h('span', { 'aria-hidden': 'true' }, i ? L.DAYS[L.weekday(day)].slice(0, 3) : 'Today'), h('b', { 'aria-hidden': 'true' }, String(+day.slice(8))),
        h('span', { class: 'hide' }, L.dayText(day) + ': ' + (due.length ? due.map(a => a.item.name).join(', ') : 'nothing due')));
    }));
  }
  function agendaRow(a) {
    const note = L.agendaText(a) + (a.kind === 'helper' ? '' : ', ' + L.dayText(a.date, a.kind === 'date'));
    const open = { bill: () => payBill(a.item, a.month), helper: () => payHelper(a.item), date: () => editDate(a.item) }[a.kind];
    return row(a.item.name, note, a.amount ? L.taka(a.amount) : a.kind === 'bill' ? 'Amount varies' : '', open, a.days < 0);
  }
  // Two weeks since the last backup, and enough saved to be worth keeping.
  const backupDue = () => L.size(D()) >= 5 && Date.now() - D().backupAt > 14 * 864e5;

  const START = [
    ['Bazar list', 'What to buy and what it cost', () => { location.hash = '#bazar'; }],
    ['Bills', 'Gas, electricity, rent, internet', () => editBill()],
    ['House help', 'Leave, advances and salary', () => editHelper()],
    ['Important dates', 'Passport, licence, warranty', () => editDate()],
    ['Dhar', 'Who owes whom', () => editDhar()]
  ];
  function home() {
    const now = new Date(), list = L.agenda(D(), today(), AHEAD), s = L.spent(D(), thisMonth()), fresh = !L.size(D());
    const dhar = D().dhar.map(L.owes), get = L.sum(dhar.filter(v => v > 0), v => v), owe = -L.sum(dhar.filter(v => v < 0), v => v);
    const toBuy = D().bazar.filter(x => !x.done).length;
    return [h('div', { class: 'hero' }, h('div', { class: 'wrap' }, h('p', null, L.DAYS[now.getDay()] + ', ' + now.getDate() + ' ' + L.MONTHS[now.getMonth()]),
      h('h1', { tabindex: -1 }, fresh ? 'What should we keep track of first?' : L.headline(list, AHEAD + 1)), !fresh && panes(list))),
    fresh ? h('div', { class: 'wrap page' }, rows(START.map(x => row(x[0], x[1], '', x[2]))), h('p', { class: 'note' }, 'No sign-up. What you add stays on this device.'))
      : h('div', { class: 'wrap' },
        backupDue() && h('div', { class: 'nudge' }, h('p', null, 'Everything here is only on this device. Make a backup in case you lose it.'), h('a', { class: 'button main', href: '#more' }, 'Back up')),
        h('div', { class: 'cols' },
          section('Due soon', null, list.length ? rows(list.map(agendaRow)) : h('p', { class: 'muted' }, 'Nothing needs doing right now.')),
          section('Spent in ' + L.MONTHS[+thisMonth().slice(5) - 1], null, h('p', { class: 'big' }, L.taka(s.total)),
            rows([row('Bazar', toBuy ? L.count(toBuy, 'thing') + ' to buy' : '', L.taka(s.bazar), () => { location.hash = '#bazar'; }),
              row('Bills', '', L.taka(s.bills), () => { location.hash = '#bills'; }), row('House help', '', L.taka(s.helpers), () => { location.hash = '#helpers'; })]),
            (get > 0 || owe > 0) && h('p', { class: 'note' }, 'Dhar isn’t counted here. ', [get > 0 && 'You’ll get ' + L.taka(get), owe > 0 && 'You owe ' + L.taka(owe)].filter(Boolean).join('. ') + '. ', h('a', { href: '#dhar' }, 'See dhar')))))];
  }

  /* ---- bazar ---- */
  function editBazar(item, adding) {
    const name = input(item ? item.name : '', { maxlength: 60 }), qty = input(item ? item.qty : '', { maxlength: 20 });
    const amount = moneyIn(item && item.amount), date = dayIn(item && item.date || today()), bought = adding || item.done;
    form(adding ? 'Add a cost' : 'Edit ' + item.name, [field(adding ? 'What did you buy?' : 'Name', name, adding && 'One thing, or “Bazar” for the whole trip.'),
      !adding && field('How much (optional)', qty, 'Like 2 kg or 1 dozen.'), bought && h('div', { class: 'pair' }, field(adding ? 'Cost in taka' : 'Cost in taka (optional)', amount), field('Bought on', date))],
      adding ? 'Add cost' : 'Save changes', () => {
        const bad = noName(name) || bought && (badMoney(amount, !adding) || badDay(date, true));
        if (bad) return bad;
        const v = { name: name.value.trim(), qty: qty.value.trim() };
        if (bought) Object.assign(v, { amount: L.poisha(amount.value) || 0, date: date.value });
        if (bought) month = L.monthOf(date.value);
        return change(d => { if (item) Object.assign(d.bazar.find(x => x.id === item.id), v); else d.bazar.push(Object.assign({ id: L.id(), done: true }, v)); }, adding ? 'Cost added' : 'Saved');
      }, item && (() => change(d => drop(d.bazar, item), 'Deleted ' + item.name)));
    if (bought && !adding) amount.focus();
  }
  function bazar() {
    const list = D().bazar.filter(x => !x.done), done = D().bazar.filter(x => x.done && L.monthOf(x.date) === month).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    const name = input('', { id: 'new-item', maxlength: 60, list: 'known', enterkeyhint: 'done', placeholder: 'Rice, eggs, soap' }), qty = input('', { id: 'new-qty', maxlength: 20, placeholder: '2 kg', enterkeyhint: 'done' });
    const error = h('p', { class: 'error', role: 'alert' });
    const known = [...new Set(D().bazar.slice(-400).map(x => x.name))].slice(-100);
    const add = h('form', {
      class: 'add', novalidate: true, onsubmit: e => {
        e.preventDefault();
        if (!name.value.trim()) { error.textContent = 'Write what you need to buy.'; name.focus(); return; }
        const item = { id: L.id(), name: name.value.trim(), qty: qty.value.trim(), done: false, amount: 0, date: '' };
        if (!change(d => d.bazar.push(item), 'Added ' + item.name)) $('new-item').focus();
      }
    }, field('What to buy', name), field('How much', qty), h('datalist', { id: 'known' }, known.map(n => h('option', { value: n }))), h('button', { class: 'main' }, 'Add'), error);
    const buy = x => {
      const box = h('input', { type: 'checkbox', id: 'b-' + x.id, onchange: () => { month = thisMonth(); change(d => Object.assign(d.bazar.find(y => y.id === x.id), { done: true, date: today() }), 'Bought ' + x.name); } });
      return h('li', { class: 'task' }, h('label', { for: box.id }, box, h('span', { class: 'what' }, x.name, x.qty && h('small', null, x.qty))), btn('Edit', () => editBazar(x), 'quiet small', { 'aria-label': 'Edit ' + x.name }));
    };
    let day = '';
    return page('Bazar', add, h('div', { class: 'cols' },
      section('To buy', null, list.length ? h('ul', { class: 'rows' }, list.map(buy)) : h('p', { class: 'muted' }, 'Nothing on the list. Tick things off here as you buy them.')),
      section('Bought', btn('Add a cost', () => editBazar(null, true), 'quiet small'), monthBar(0), h('p', { class: 'big' }, L.taka(L.sum(done, x => x.amount))),
        done.length ? h('ul', { class: 'rows' }, done.map(x => {
          const top = x.date !== day && h('li', { class: 'day' }, L.DAYS[L.weekday(x.date)] + ', ' + L.dayText(x.date)); day = x.date;
          return [top, row(x.name, x.qty, x.amount ? L.taka(x.amount) : 'Add cost', () => editBazar(x))];
        })) : h('p', { class: 'muted' }, 'Nothing bought in ' + L.monthText(month) + '.'))));
  }

  /* ---- bills ---- */
  const ordinal = n => n + (n > 3 && n < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  function editBill(item) {
    const name = input(item ? item.name : '', { maxlength: 60, list: 'bill-names' }), amount = moneyIn(item && item.amount);
    const now = today(), day = select(String(item ? item.day : 10), Array.from({ length: 31 }, (_, i) => [i + 1, ordinal(i + 1)]));
    const first = select(thisMonth(), [[thisMonth(), L.monthText(thisMonth())], [L.addMonths(thisMonth(), 1), L.monthText(L.addMonths(thisMonth(), 1))]]);
    let chosen = false;
    const guess = () => { if (!chosen) first.value = +day.value < +now.slice(8) ? L.addMonths(thisMonth(), 1) : thisMonth(); };
    first.addEventListener('change', () => { chosen = true; }); day.addEventListener('change', guess); guess();
    form(item ? 'Edit ' + item.name : 'Add a monthly bill', [field('Name', name), h('datalist', { id: 'bill-names' }, ['Electricity', 'Gas', 'Water', 'Internet', 'House rent', 'Dish line', 'Service charge', 'School fee'].map(n => h('option', { value: n }))),
      field('Usual amount in taka (optional)', amount, 'Leave empty if it changes every month.'), h('div', { class: 'pair' }, field('Pay by', day), !item && field('Starting from', first)),
      item && calendar('Pay ' + item.name, L.dueDay(item, thisMonth()), true)], item ? 'Save changes' : 'Add bill', () => {
      const bad = noName(name) || badMoney(amount, true);
      if (bad) return bad;
      const v = { name: name.value.trim(), amount: L.poisha(amount.value) || 0, day: +day.value };
      if (!item) month = first.value;
      return change(d => { if (item) Object.assign(d.bills.find(x => x.id === item.id), v); else d.bills.push(Object.assign({ id: L.id(), from: first.value, paid: [] }, v)); }, item ? 'Saved' : v.name + ' added');
    }, item && (() => change(d => drop(d.bills, item), 'Deleted ' + item.name + ' and its payments')));
  }
  function payBill(bill, ym) {
    const p = L.payment(bill, ym), amount = moneyIn(p ? p.amount : bill.amount), date = dayIn(p ? p.date : today());
    const put = (d, v) => { const b = d.bills.find(x => x.id === bill.id); b.paid = b.paid.filter(x => x.month !== ym).concat(v || []); };
    form(bill.name + ', ' + L.monthText(ym), [h('div', { class: 'pair' }, field('Paid, in taka', amount), field('Paid on', date))], p ? 'Save changes' : 'Mark as paid', () => {
      const bad = badMoney(amount) || badDay(date, true);
      return bad || change(d => put(d, { month: ym, amount: L.poisha(amount.value), date: date.value }), bill.name + ' paid');
    }, p && (() => change(d => put(d), bill.name + ' is not paid')), 'Mark as not paid');
  }
  function bills() {
    const list = L.billsIn(D().bills, month), left = list.filter(b => !L.payment(b, month)), paid = list.filter(b => L.payment(b, month));
    const open = left.some(b => !b.amount), waiting = D().bills.filter(b => b.from > month);
    const edit = b => btn('Edit', () => editBill(b), 'quiet small', { 'aria-label': 'Edit ' + b.name });
    const line = (b, note, end, late) => { const r = row(b.name, note, end, () => payBill(b, month), late); r.classList.add('split'); r.append(edit(b)); return r; };
    if (!D().bills.length) return page('Bills', empty('Add each bill once. It comes back every month until you delete it.', 'Add your first bill', () => editBill()));
    return page('Bills', monthBar(1), h('p', { class: 'big' }, left.length ? [L.taka(L.sum(left, b => b.amount)), h('small', null, 'left to pay' + (open ? ', plus bills with no set amount' : ''))] : list.length ? 'All paid' : 'No bills this month'),
      h('div', { class: 'actions' }, btn('Add bill', () => editBill(), 'main')), h('div', { class: 'cols' },
        left.length > 0 && section('To pay', null, h('ul', { class: 'rows' }, left.map(b => { const day = L.dueDay(b, month), n = L.between(today(), day); return line(b, L.agendaText({ kind: 'bill', days: n }) + ', ' + L.dayText(day), b.amount ? L.taka(b.amount) : 'Pay', n < 0); }))),
        paid.length > 0 && section('Paid', null, h('ul', { class: 'rows' }, paid.map(b => { const p = L.payment(b, month); return line(b, 'Paid ' + L.dayText(p.date), L.taka(p.amount)); }))),
        waiting.length > 0 && section('Starts later', null, h('ul', { class: 'rows' }, waiting.map(b => { const r = row(b.name, 'From ' + L.monthText(b.from), b.amount ? L.taka(b.amount) : '', () => editBill(b)); return r; })))));
  }

  /* ---- house help ---- */
  function editHelper(item) {
    const t = item ? L.terms(item, thisMonth()) : { salary: 0, cut: false, free: 2 };
    const name = input(item ? item.name : '', { maxlength: 60 }), work = input(item ? item.work : '', { maxlength: 60 }), salary = moneyIn(t.salary);
    const start = dayIn(item ? item.start : thisMonth() + '-01'), end = dayIn(item ? item.end : '');
    const cut = tick('Cut pay for extra leave', t.cut, 'Off means full pay, however many days are missed.');
    const free = select(String(t.free), Array.from({ length: 32 }, (_, i) => [i, L.count(i, 'day')])), freeField = field('Leave allowed each month with full pay', free);
    const show = () => { freeField.hidden = !cut.box.checked; }; cut.box.addEventListener('change', show); show();
    form(item ? 'Edit ' + item.name : 'Add house help', [h('div', { class: 'pair' }, field('Name', name), field('Work (optional)', work)),
      field('Monthly salary in taka', salary, item && 'A new amount counts from ' + L.monthText(thisMonth()) + '. Earlier months stay the same.'), cut.el, freeField,
      field('Count salary from', start, !item && 'If they already work for you, keep the 1st of this month.'), item && field('Last day of work (optional)', end)], item ? 'Save changes' : 'Add', () => {
      const bad = noName(name) || badMoney(salary) || badDay(start) || item && end.value && (badDay(end) || end.value < start.value && [end, 'The last day has to be after the first day.']);
      if (bad) return bad;
      const v = { name: name.value.trim(), work: work.value.trim(), start: start.value, end: item ? end.value : '' }, n = { salary: L.poisha(salary.value), cut: cut.box.checked, free: +free.value };
      const id = item ? item.id : L.id();
      return change(d => {
        let p = d.helpers.find(x => x.id === id);
        if (!p) { p = { id, terms: [], leave: [], pay: [] }; d.helpers.push(p); }
        const same = item && n.salary === t.salary && n.cut === t.cut && n.free === t.free;
        Object.assign(p, v);
        if (!same) L.setTerms(p, thisMonth(), n);
      }, item ? 'Saved' : v.name + ' added');
    }, item && (() => { location.hash = '#helpers'; change(d => drop(d.helpers, item), 'Deleted ' + item.name + ' and all their records'); }));
  }
  function payHelper(p, old) {
    const due = L.owedNow(p, today()), amount = moneyIn(old ? old.amount : Math.max(0, due)), date = dayIn(old ? old.date : today()), note = input(old ? old.note : '', { maxlength: 80 });
    form(old ? 'Edit payment' : 'Pay ' + p.name, [!old && h('p', { class: 'muted' }, due > 0 ? L.taka(due) + ' is due now.' : 'Nothing is due yet, so this will count as an advance.'),
      h('div', { class: 'pair' }, field('Amount in taka', amount), field('Paid on', date)), field('Note (optional)', note)], old ? 'Save changes' : 'Save payment', () => {
      const bad = badMoney(amount) || badDay(date, true);
      if (bad) return bad;
      const v = { amount: L.poisha(amount.value), date: date.value, note: note.value.trim() };
      return change(d => { const x = d.helpers.find(y => y.id === p.id); if (old) Object.assign(x.pay.find(y => y.id === old.id), v); else x.pay.push(Object.assign({ id: L.id() }, v)); }, 'Payment saved');
    }, old && (() => change(d => drop(d.helpers.find(y => y.id === p.id).pay, old), 'Payment deleted')));
  }
  function helpers() {
    const now = today(), left = p => p.end && p.end < now;
    const line = p => { const v = L.owedNow(p, now); return row(p.name, p.work, v > 0 ? L.taka(v) + ' due' : v < 0 ? L.taka(-v) + ' advance' : left(p) ? '' : 'Nothing due', () => { location.hash = '#helper/' + p.id; }); };
    const on = D().helpers.filter(p => !left(p)), off = D().helpers.filter(left);
    if (!D().helpers.length) return page('House help', empty('Keep leave, advances and salary in one place, so the count is fair to both of you.', 'Add house help', () => editHelper()));
    return page('House help', h('div', { class: 'actions' }, btn('Add house help', () => editHelper(), 'main')), rows(on.map(line)), off.length > 0 && section('Stopped working', null, rows(off.map(line))));
  }
  function helper(id) {
    const p = D().helpers.find(x => x.id === id);
    if (!p) return helpers();
    const e = L.earned(p, month), before = L.balance(p, L.addMonths(month, -1)), paid = L.paidIn(p, month), end = before + e.pay - paid, now = today();
    const cells = Array.from({ length: L.weekday(month + '-01') }, () => h('span'));
    for (let i = 1; i <= e.size; i++) {
      const day = month + '-' + String(i).padStart(2, '0'), off = p.leave.includes(day);
      cells.push(btn(String(i), () => change(d => { const x = d.helpers.find(y => y.id === id); x.leave = off ? x.leave.filter(y => y !== day) : x.leave.concat(day); }, off ? 'Leave removed from ' + L.dayText(day) : 'Leave on ' + L.dayText(day)),
        day === now ? 'now' : null, { id: 'd-' + day, 'aria-pressed': String(off), 'aria-label': L.dayText(day) + (off ? ', on leave' : ''), disabled: !L.works(p, day) }));
    }
    const pays = p.pay.filter(x => L.monthOf(x.date) === month).sort((a, b) => a.date < b.date ? 1 : -1);
    const line = (k, v) => h('div', null, h('dt', null, k), h('dd', null, v));
    return page(p.name, p.work && h('p', { class: 'muted' }, p.work), h('div', { class: 'actions' }, btn('Pay or give advance', () => payHelper(p), 'main'), btn('Edit', () => editHelper(p), 'quiet')), monthBar(1), h('div', { class: 'cols' },
      section('Leave', h('span', { class: 'muted' }, L.count(e.leave, 'day')), h('p', { class: 'note' }, 'Tap a day they didn’t come. Tap again to undo.'),
        h('div', { class: 'grid', role: 'group', 'aria-label': 'Days in ' + L.monthText(month) }, L.DAYS.map(d => h('span', { class: 'dow', 'aria-hidden': 'true' }, d.slice(0, 3))), cells)),
      section('Salary', null, h('dl', null, before !== 0 && line(before > 0 ? 'Still due from before' : 'Paid ahead from before', L.taka(before)),
        line('Salary for ' + (e.days === e.size ? 'the month' : L.count(e.days, 'day')) + (e.cutDays ? ', less ' + L.count(e.cutDays, 'day') : ''), L.taka(e.pay)), line('Paid this month', L.taka(-paid)),
        h('div', { class: 'total' }, h('dt', null, end < 0 ? 'Paid ahead' : month < thisMonth() ? 'Due' : 'Due at the end of the month'), h('dd', null, L.taka(Math.abs(end))))),
        pays.length > 0 && [h('h3', null, 'Payments'), rows(pays.map(x => row(L.dayText(x.date), x.note, L.taka(x.amount), () => payHelper(p, x))))])));
  }

  /* ---- important dates ---- */
  function editDate(item) {
    const name = input(item ? item.name : '', { maxlength: 60, placeholder: 'Abbu’s passport' }), date = dayIn(item ? item.date : ''), early = select(String(item ? item.early : 30), L.EARLY.map(n => [n, n + ' days before']));
    form(item ? 'Edit ' + item.name : 'Add an important date', [field('What is it?', name, 'Only a name. Don’t write passport, NID or card numbers here.'), h('div', { class: 'pair' }, field('Ends on', date), field('Show it on Home', early)),
      item && calendar(item.name + ' ends ' + L.dayText(item.date, true), L.addDays(item.date, -item.early))], item ? 'Save changes' : 'Add date', () => {
      const bad = noName(name) || L.secretNumber(name.value) && [name, 'That looks like an ID or card number. Take it out to keep it safe.'] || badDay(date);
      if (bad) return bad;
      const v = { name: name.value.trim(), date: date.value, early: +early.value };
      return change(d => { if (item) Object.assign(d.dates.find(x => x.id === item.id), v); else d.dates.push(Object.assign({ id: L.id() }, v)); }, item ? 'Saved' : v.name + ' added');
    }, item && (() => change(d => drop(d.dates, item), 'Deleted ' + item.name)));
  }
  function dates() {
    const list = D().dates.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    if (!list.length) return page('Important dates', empty('Save when a passport, licence, insurance or warranty ends, and see it on Home before it’s too late.', 'Add a date', () => editDate()));
    return page('Important dates', h('div', { class: 'actions' }, btn('Add a date', () => editDate(), 'main')), rows(list.map(x => { const n = L.between(today(), x.date); return row(x.name, L.agendaText({ kind: 'date', days: n }), L.dayText(x.date, true), () => editDate(x), n < 0); })));
  }

  /* ---- dhar ---- */
  function editDhar(who, old, gave) {
    const name = input('', { maxlength: 60 }), way = select(String(old ? old.gave : gave !== false), [['true', 'I gave them money'], ['false', 'They gave me money']]);
    const amount = moneyIn(old && old.amount), date = dayIn(old ? old.date : today()), note = input(old ? old.note : '', { maxlength: 80 });
    form(old ? 'Edit' : who ? who.name : 'Add dhar', [!who && field('Person’s name', name), field('What happened?', way), h('div', { class: 'pair' }, field('Amount in taka', amount), field('Date', date)), field('Note (optional)', note)], old ? 'Save changes' : 'Save', () => {
      const bad = !who && noName(name) || badMoney(amount) || badDay(date, true);
      if (bad) return bad;
      const n = name.value.trim(), same = !who && D().dhar.find(x => x.name.toLowerCase() === n.toLowerCase()), id = who ? who.id : same ? same.id : L.id();
      const v = { gave: way.value === 'true', amount: L.poisha(amount.value), date: date.value, note: note.value.trim() };
      return change(d => {
        let x = d.dhar.find(y => y.id === id);
        if (!x) { x = { id, name: n, entries: [] }; d.dhar.push(x); }
        if (old) Object.assign(x.entries.find(y => y.id === old.id), v); else x.entries.push(Object.assign({ id: L.id() }, v));
      }, 'Saved');
    }, old && (() => change(d => drop(d.dhar.find(y => y.id === who.id).entries, old), 'Deleted')));
  }
  const oweText = v => v > 0 ? 'Owes you' : v < 0 ? 'You owe' : 'Settled';
  function dhar() {
    if (!D().dhar.length) return page('Dhar', empty('Write down money you lend or borrow, so nobody has to remember it.', 'Add dhar', () => editDhar()));
    const list = D().dhar.map(x => [x, L.owes(x)]).sort((a, b) => (b[1] !== 0) - (a[1] !== 0) || a[0].name.localeCompare(b[0].name));
    const get = L.sum(list.filter(x => x[1] > 0), x => x[1]), owe = -L.sum(list.filter(x => x[1] < 0), x => x[1]);
    return page('Dhar', h('div', { class: 'two' }, h('p', { class: 'big' }, L.taka(get), h('small', null, 'you’ll get back')), h('p', { class: 'big' }, L.taka(owe), h('small', null, 'you owe'))),
      h('div', { class: 'actions' }, btn('Add dhar', () => editDhar(), 'main')), rows(list.map(x => row(x[0].name, oweText(x[1]), x[1] ? L.taka(Math.abs(x[1])) : '', () => { location.hash = '#person/' + x[0].id; }))));
  }
  function person(id) {
    const x = D().dhar.find(y => y.id === id);
    if (!x) return dhar();
    const v = L.owes(x);
    return page(x.name, h('p', { class: 'big' }, v ? L.taka(Math.abs(v)) : 'Settled', v !== 0 && h('small', null, oweText(v).toLowerCase())),
      h('div', { class: 'actions' }, btn('I gave money', () => editDhar(x, null, true), 'main'), btn('They gave me money', () => editDhar(x, null, false), 'quiet')),
      rows(x.entries.slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).map(e => row(e.gave ? 'You gave' : 'You got', [L.dayText(e.date, true), e.note].filter(Boolean).join(', '), L.taka(e.amount), () => editDhar(x, e)))),
      h('div', { class: 'actions' }, btn('Delete ' + x.name, () => { location.hash = '#dhar'; change(d => drop(d.dhar, x), 'Deleted ' + x.name); }, 'quiet danger')));
  }

  /* ---- more: the other tools, backup and settings ---- */
  let install = null;
  function saveFile(text, name) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function restore(file) {
    let data;
    try {
      if (file.size > 2e7) throw new Error('That file is too big to be a Shongshar backup. Nothing was changed.');
      data = Store.open(await file.text());
    } catch (e) { toast(e.message || 'That file couldn’t be opened. Nothing was changed.'); return; }
    const go = () => change(() => { Store.data = data; }, 'Backup restored');
    if (!L.size(D())) { go(); return; }
    form('Replace what’s here?', [h('p', null, 'The backup has ' + L.count(L.size(data), 'record') + '. It will replace the ' + L.count(L.size(D()), 'record') + ' on this device now.')], 'Replace', go);
  }
  function more() {
    const file = h('input', { type: 'file', id: 'restore', accept: '.json,application/json', onchange: () => { const f = file.files[0]; if (f) restore(f); file.value = ''; } });
    const ago = D().backupAt ? L.between(L.isoDay(new Date(D().backupAt)), today()) : null;
    return page('More', rows([row('Important dates', 'Passport, licence, insurance, warranty', '', () => { location.hash = '#dates'; }), row('Dhar', 'Who owes whom', '', () => { location.hash = '#dhar'; })]),
      section('Backup', null, h('p', null, 'Everything is saved on this device only. If the phone is lost or the browser data is cleared, a backup is the only way to get it back.'),
        h('p', { class: 'note' }, ago === null ? 'No backup yet.' : 'Last backup: ' + L.whenText(-ago) + '.', ' The file isn’t locked, so keep it somewhere private.'),
        h('div', { class: 'actions' }, btn('Download backup', () => { saveFile(Store.backup(), 'Shongshar backup ' + today() + '.json'); if (!change(d => { d.backupAt = Date.now(); })) toast('Backup made. Check that it’s in your Downloads.'); }, 'main'), h('label', { class: 'button quiet', for: 'restore' }, file, 'Restore backup'))),
      install && section('Install', null, h('p', null, 'Put Shongshar on your home screen so it opens like an app.'), h('div', { class: 'actions' }, btn('Install app', async () => { const p = install; install = null; p.prompt(); await p.userChoice; render(); }, 'main'))),
      section('Privacy', null, h('p', null, 'There’s no account, and nothing you type is sent to us. Anyone who can open this phone can open Shongshar, so keep your screen lock on.'), link('Privacy policy', 'privacy.html')),
      section('Start over', null, h('p', null, 'Deletes everything you’ve added from this device.'), h('div', { class: 'actions' }, btn('Delete everything', () => form('Delete everything?', [h('p', null, 'This can’t be undone. Download a backup first if you might want any of it.')], 'Delete everything', () => {
        if (!Store.wipe()) return 'That couldn’t be deleted. This browser is blocking storage.';
        location.hash = '#home'; render(); toast('Everything was deleted'); return '';
      }), 'quiet danger'))));
  }

  /* ---- moving between screens ---- */
  const SCREENS = { home, bazar, bills, helpers, helper, dates, dhar, person, more };
  const TAB = { helper: 'helpers', dates: 'more', dhar: 'more', person: 'more' };
  function render() {
    const [name, id] = location.hash.slice(1).split('/'), r = Object.prototype.hasOwnProperty.call(SCREENS, name) ? name : 'home';
    const focus = document.activeElement && document.activeElement.id, y = scrollY;
    main.replaceChildren(...[SCREENS[r](id)].flat().filter(Boolean));
    if (focus && $(focus) && main.contains($(focus))) $(focus).focus({ preventScroll: true });
    scrollTo(0, y);
    for (const a of document.querySelectorAll('[data-tab]')) if (a.dataset.tab === (TAB[r] || r)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    const t = main.querySelector('h1');
    document.title = r === 'home' ? 'Shongshar' : t.textContent + ' | Shongshar';
  }
  let shown = today();
  $('skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); month = thisMonth(); render(); scrollTo(0, 0); const t = main.querySelector('h1'); if (t) t.focus({ preventScroll: true }); });
  // Opened again on another day: redraw, so "due today" is never yesterday's news.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== today()) { shown = today(); month = thisMonth(); if (!dialog.open) render(); } });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (location.hash === '#more' && !dialog.open) render(); });
  Store.onChange = () => { const open = dialog.open; if (open) dialog.close(); render(); toast(Store.problem || (open ? 'Shongshar changed in another tab, so the form was closed.' : 'Updated from another tab.')); };

  Store.load();
  render();
  if (Store.problem) toast(Store.problem, () => { }, 'OK');
  // Ask the browser not to clear the data when space runs low.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { /* not supported */ }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Shongshar was updated.', () => location.reload(), 'Reload'); });
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();
