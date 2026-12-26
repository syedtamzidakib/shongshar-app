/* Every rule and calculation. No page access here, so tests/unit.html can check all of it.
   Money is whole poisha. Days are 'YYYY-MM-DD' and months are 'YYYY-MM', both on the phone's own calendar. */
(function () {
  'use strict';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const EARLY = [7, 30, 60, 90];
  const MAX = 1e11; // ৳100 crore, in poisha

  /* ---- numbers and money ---- */
  const latin = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  // "1,250.50", "৳ 1250" or "১২৫০" to poisha. Anything unclear is null, never a guess.
  function poisha(s) {
    const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(latin(s).replace(/[,\s৳]/g, ''));
    return m ? +m[1] * 100 + +((m[2] || '') + '00').slice(0, 2) : null;
  }
  const taka = p => (p < 0 ? '−' : '') + '৳' + (Math.abs(p) / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

  /* ---- days and months ---- */
  const pad = n => String(n).padStart(2, '0');
  const isoDay = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const isMonth = s => typeof s === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(s);
  const daysIn = ym => new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate();
  const isDay = s => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && isMonth(s.slice(0, 7)) && +s.slice(8) >= 1 && +s.slice(8) <= daysIn(s.slice(0, 7));
  const monthOf = day => day.slice(0, 7);
  function addMonths(ym, n) {
    const t = +ym.slice(0, 4) * 12 + +ym.slice(5) - 1 + n;
    return Math.floor(t / 12) + '-' + pad(t % 12 + 1);
  }
  const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8));
  const between = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10); // utc in, utc out
  const weekday = s => new Date(utc(s)).getUTCDay();
  const monthText = ym => MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
  const dayText = (s, year) => +s.slice(8) + ' ' + MONTHS[+s.slice(5, 7) - 1].slice(0, 3) + (year ? ' ' + s.slice(0, 4) : '');
  const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  const whenText = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? 'in ' + n + ' days' : -n + ' days ago';

  /* ---- bills ---- */
  // Day 31 becomes the last day of a shorter month.
  const dueDay = (bill, ym) => ym + '-' + pad(Math.min(bill.day, daysIn(ym)));
  const payment = (bill, ym) => bill.paid.find(p => p.month === ym) || null;
  const billsIn = (bills, ym) => bills.filter(b => b.from <= ym).sort((a, b) => a.day - b.day);

  /* ---- house help ---- */
  // Pay can change over time. A new amount starts in its own month and leaves older months alone.
  function terms(p, ym) {
    let t = p.terms[0];
    for (const x of p.terms) if (x.from <= ym) t = x;
    return t;
  }
  function setTerms(p, ym, t) {
    const from = ym < monthOf(p.start) ? monthOf(p.start) : ym;
    p.terms = p.terms.filter(x => x.from < from).concat({ from, salary: t.salary, cut: t.cut, free: t.free });
  }
  function works(p, day) { return day >= p.start && (!p.end || day <= p.end); }
  // Part of a month is rounded to whole taka, the way it is paid.
  function earned(p, ym) {
    const size = daysIn(ym), t = terms(p, ym);
    const first = monthOf(p.start) === ym ? +p.start.slice(8) : 1, last = p.end && monthOf(p.end) === ym ? +p.end.slice(8) : size;
    const on = ym >= monthOf(p.start) && (!p.end || ym <= monthOf(p.end));
    const days = on ? Math.max(0, last - first + 1) : 0;
    const leave = p.leave.filter(d => monthOf(d) === ym && works(p, d)).length;
    const cutDays = t.cut ? Math.min(days, Math.max(0, leave - t.free)) : 0;
    return { salary: t.salary, days, size, leave, cutDays, pay: days === size && !cutDays ? t.salary : Math.round(t.salary * (days - cutDays) / size / 100) * 100 };
  }
  const paidIn = (p, ym) => sum(p.pay.filter(x => monthOf(x.date) === ym), x => x.amount);
  // Everything earned up to the end of a month, minus everything paid by then. Below zero means paid ahead.
  function balance(p, ym) {
    let total = 0;
    for (let m = monthOf(p.start); m <= ym; m = addMonths(m, 1)) total += earned(p, m).pay;
    return total - sum(p.pay.filter(x => monthOf(x.date) <= ym), x => x.amount);
  }
  // A month's pay is owed once the month is over, or once the person has stopped working.
  function owedNow(p, today) {
    const ym = monthOf(today);
    return p.end && p.end <= today ? balance(p, ym) : balance(p, addMonths(ym, -1)) - paidIn(p, ym);
  }

  /* ---- dhar: above zero means they owe you ---- */
  const owes = who => sum(who.entries, e => e.gave ? e.amount : -e.amount);

  /* ---- home screen ---- */
  function agenda(data, today, ahead) {
    const out = [], end = addDays(today, ahead);
    for (const b of data.bills) for (let m = b.from; m <= monthOf(end); m = addMonths(m, 1)) {
      const date = dueDay(b, m);
      if (date <= end && !payment(b, m)) out.push({ kind: 'bill', item: b, month: m, date, days: between(today, date), amount: b.amount });
    }
    for (const p of data.helpers) { const amount = owedNow(p, today); if (amount > 0) out.push({ kind: 'helper', item: p, date: today, days: 0, amount }); }
    for (const x of data.dates) { const days = between(today, x.date); if (days <= x.early) out.push({ kind: 'date', item: x, date: x.date, days, amount: 0 }); }
    return out.sort((a, b) => a.days - b.days);
  }
  function agendaText(a) {
    if (a.kind === 'helper') return 'Salary due';
    if (a.kind === 'date') return (a.days < 0 ? 'Ended ' : 'Ends ') + whenText(a.days);
    return a.days < 0 ? count(-a.days, 'day') + ' late' : 'Due ' + whenText(a.days);
  }
  function headline(list, ahead) {
    const a = list[0];
    if (!a) return 'Nothing due in the next ' + ahead + ' days';
    const n = a.item.name;
    if (a.kind === 'helper') return 'Salary is due for ' + n;
    if (a.kind === 'date') return n + (a.days < 0 ? ' has ended' : ' ends ' + whenText(a.days));
    return a.days < 0 ? n + ' is ' + count(-a.days, 'day') + ' late' : n + ' is due ' + whenText(a.days);
  }
  function spent(data, ym) {
    const bazar = sum(data.bazar.filter(x => x.done && monthOf(x.date) === ym), x => x.amount);
    const bills = sum(data.bills, b => sum(b.paid.filter(p => monthOf(p.date) === ym), p => p.amount));
    const helpers = sum(data.helpers, p => paidIn(p, ym));
    return { bazar, bills, helpers, total: bazar + bills + helpers };
  }

  // Long numbers look like an NID, passport or card number. Those must not be saved.
  const secretNumber = s => /\d{7,}/.test(latin(s).replace(/[\s-]/g, ''));

  // Opens Google Calendar with the details filled in. monthly repeats on that day (28 at most, so no month is skipped).
  function calendarUrl(title, day, monthly) {
    if (monthly && +day.slice(8) > 28) day = day.slice(0, 8) + '28';
    const f = s => s.replace(/-/g, '');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + f(day) + '/' + f(addDays(day, 1)) +
      (monthly ? '&recur=' + encodeURIComponent('RRULE:FREQ=MONTHLY') : '');
  }

  /* ---- saved data ---- */
  let last = 0;
  const id = () => (last = Math.max(last + 1, Date.now())).toString(36) + Math.random().toString(36).slice(2, 6);
  const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const list = (v, max) => Array.isArray(v) ? v.slice(0, max).filter(x => x && typeof x === 'object') : [];
  const money = v => Number.isInteger(v) && v >= 0 && v <= MAX ? v : 0;
  const whole = (v, a, b, or) => Number.isInteger(v) && v >= a && v <= b ? v : or;

  /* Everything loaded from the phone or a backup passes through here. Damaged or unknown values are
     dropped, so a bad file can't break the app. A field that isn't listed here is not kept. */
  function clean(raw) {
    const r = raw && typeof raw === 'object' ? raw : {}, seen = new Set();
    const key = v => { const k = typeof v === 'string' && /^[a-z0-9]{6,24}$/.test(v) && !seen.has(v) ? v : id(); seen.add(k); return k; };
    const named = (v, max) => list(v, max).filter(x => text(x.name, 60));
    return {
      v: 1,
      bazar: named(r.bazar, 50000).filter(x => x.done !== true || isDay(x.date)).map(x => ({
        id: key(x.id), name: text(x.name, 60), qty: text(x.qty, 20), done: x.done === true, amount: money(x.amount), date: x.done === true ? x.date : ''
      })),
      bills: named(r.bills, 200).filter(x => isMonth(x.from)).map(x => {
        const months = new Set();
        return {
          id: key(x.id), name: text(x.name, 60), amount: money(x.amount), day: whole(x.day, 1, 31, 1), from: x.from,
          paid: list(x.paid, 1200).filter(p => isMonth(p.month) && isDay(p.date) && !months.has(p.month) && months.add(p.month)).map(p => ({ month: p.month, amount: money(p.amount), date: p.date }))
        };
      }),
      helpers: named(r.helpers, 100).filter(x => isDay(x.start)).map(x => {
        const t = list(x.terms, 1200).filter(k => isMonth(k.from)).map(k => ({ from: k.from, salary: money(k.salary), cut: k.cut === true, free: whole(k.free, 0, 31, 0) })).sort((a, b) => a.from < b.from ? -1 : 1);
        return {
          id: key(x.id), name: text(x.name, 60), work: text(x.work, 60), start: x.start, end: isDay(x.end) && x.end >= x.start ? x.end : '',
          terms: t.length ? t : [{ from: monthOf(x.start), salary: 0, cut: false, free: 0 }],
          leave: [...new Set((Array.isArray(x.leave) ? x.leave : []).filter(isDay))].slice(0, 20000),
          pay: list(x.pay, 5000).filter(p => isDay(p.date) && money(p.amount)).map(p => ({ id: key(p.id), date: p.date, amount: p.amount, note: text(p.note, 80) }))
        };
      }),
      dates: named(r.dates, 1000).filter(x => isDay(x.date)).map(x => ({ id: key(x.id), name: text(x.name, 60), date: x.date, early: EARLY.includes(x.early) ? x.early : 30 })),
      dhar: named(r.dhar, 1000).map(x => ({
        id: key(x.id), name: text(x.name, 60),
        entries: list(x.entries, 5000).filter(e => isDay(e.date) && money(e.amount)).map(e => ({ id: key(e.id), gave: e.gave === true, amount: e.amount, date: e.date, note: text(e.note, 80) }))
      })),
      backupAt: whole(r.backupAt, 1, 1e14, 0)
    };
  }
  const size = d => d.bazar.length + d.bills.length + d.helpers.length + d.dates.length + d.dhar.length;

  window.Logic = {
    MONTHS, DAYS, EARLY, latin, poisha, taka, sum, isoDay, isDay, isMonth, daysIn, monthOf, addMonths, addDays, between, weekday, monthText, dayText,
    count, whenText, dueDay, payment, billsIn, terms, setTerms, works, earned, paidIn, balance, owedNow, owes, agenda, agendaText, headline, spent,
    secretNumber, calendarUrl, id, clean, size
  };
})();
