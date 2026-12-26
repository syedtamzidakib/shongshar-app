/* Every word on screen, English first, then Bangla. Also how numbers, money, days and months are written.
   {n} is filled in by the caller. {n:day} adds an "s" in English when n isn't 1. */
(function () {
  'use strict';
  const L = Logic;
  const MONTHS = [['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']];
  const DAYS = [['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']];
  const SHORT = [['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']];

  const TEXT = {
    app: ['Shongshar', 'সংসার'], home: ['Home', 'সংসার'], back: ['Back', 'পেছনে'],
    bazar: ['Bazar', 'বাজার'], bills: ['Bills', 'বিল'], helpers: ['Helping hand', 'সাহায্যের হাত'], dates: ['Dates', 'দিন-তারিখ'], dhar: ['Dhar', 'ধার'], more: ['Settings', 'সেটিংস'], spent: ['Spent', 'খরচ'], 'spent.month': ['Spent this month', 'এ মাসের খরচ'],
    'say.bazar': ['With a list, you won’t forget the coriander.', 'ফর্দ সাথে থাকলে ধনেপাতা আর ভুল হবে না।'],
    'say.bills': ['Bills don’t forget. Reminding you is our job.', 'বিল ভোলে না, মনে করিয়ে দেওয়াটা আমাদের কাজ।'],
    'say.helpers': ['Clear accounts, good relations.', 'হিসাব পরিষ্কার, সম্পর্কও ভালো।'],
    'say.dates': ['No more scoldings for a forgotten birthday.', 'এবার আর জন্মদিন ভুলে বকা খেতে হবে না।'],
    'say.dhar': ['Spoken words are forgotten. Written ones aren’t.', 'মুখের কথা ভোলা যায়, খাতার কথা না।'],

    // home
    'p.bazar.new': ['Start a list', 'ফর্দ শুরু করুন'], 'p.bazar.left': ['{n} left to buy', '{n}টি কেনা বাকি'], 'p.bazar.none': ['Nothing to buy', 'কেনার কিছু নেই'],
    'p.bills.new': ['Add a bill', 'বিল যোগ করুন'], 'p.bills.late1': ['{name} is late', '{name} দেরি হয়েছে'], 'p.bills.late': ['{n} bills late', '{n}টি বিল দেরি'], 'p.bills.next': ['{name} {when}', '{name} {when}'], 'p.bills.none': ['Nothing due', 'দেওয়ার কিছু নেই'],
    'p.helpers.new': ['Add a person', 'নাম যোগ করুন'], 'p.helpers.due': ['{money} to pay', '{money} দিতে হবে'], 'p.helpers.none': ['Nothing due', 'দেওয়ার কিছু নেই'],
    'p.dates.new': ['Add a date', 'তারিখ যোগ করুন'], 'p.dates.next': ['{name} {when}', '{name} {when}'],
    'p.dhar.new': ['Write a loan', 'ধার লিখুন'], 'p.dhar.get': ['You get {money}', 'পাবেন {money}'], 'p.dhar.owe': ['You owe {money}', 'দেবেন {money}'], 'p.dhar.none': ['All settled', 'সব শোধ'], 'p.dhar.late': ['{name}: promised day has passed', '{name}: ফেরতের দিন পেরিয়েছে'],
    'home.private': ['No sign-up. What you write stays on this phone.', 'কোনো অ্যাকাউন্ট লাগে না। যা লিখবেন, এই ফোনেই থাকবে।'],
    'home.backup': ['Make a backup', 'ব্যাকআপ রাখুন'], 'home.backup.why': ['Everything is only on this phone', 'সব হিসাব শুধু এই ফোনে আছে'],
    night: ['Night mode', 'রাতের আলো'], day: ['Day mode', 'দিনের আলো'], skip: ['Skip to content', 'মূল অংশে যান'],

    // time
    today: ['today', 'আজ'], tomorrow: ['tomorrow', 'আগামীকাল'], yesterday: ['yesterday', 'গতকাল'], inDays: ['in {n:day}', '{n} দিন পর'], ago: ['{n:day} ago', '{n} দিন আগে'],
    dueToday: ['Due today', 'আজ দিতে হবে'], dueTomorrow: ['Due tomorrow', 'আগামীকাল দিতে হবে'], dueIn: ['Due in {n:day}', '{n} দিন পর দিতে হবে'], late: ['{n:day} late', '{n} দিন দেরি হয়েছে'],
    days: ['{n:day}', '{n} দিন'], monthBefore: ['Month before', 'আগের মাস'], monthAfter: ['Month after', 'পরের মাস'],

    // shared
    undo: ['Undo', 'ফিরিয়ে নিন'], undone: ['Undone', 'ফিরিয়ে নেওয়া হয়েছে'], ok: ['OK', 'ঠিক আছে'], cancel: ['Cancel', 'বাদ দিন'], save: ['Save', 'সেভ করুন'], saved: ['Saved', 'সেভ হয়েছে'], edit: ['Edit', 'বদলান'], editName: ['Edit {name}', '{name}: বদলান'], del: ['Delete', 'মুছুন'], deleted: ['Deleted {name}', '{name} মোছা হয়েছে'], added: ['Added {name}', '{name} যোগ হয়েছে'],
    name: ['Name', 'নাম'], note: ['Note (optional)', 'নোট (না লিখলেও চলবে)'], amount: ['Amount in taka', 'কত টাকা'], date: ['Date', 'তারিখ'], paidOn: ['Paid on', 'কবে দিয়েছেন'],
    'bad.name': ['Write a name first.', 'আগে নাম লিখুন।'], 'bad.money': ['Write the amount in numbers, like 1250.', 'টাকার পরিমাণ সংখ্যায় লিখুন, যেমন ১২৫০।'], 'bad.zero': ['The amount has to be more than zero.', 'টাকার পরিমাণ শূন্যের বেশি হতে হবে।'], 'bad.day': ['Choose a date.', 'তারিখ বেছে নিন।'], 'bad.future': ['That date hasn’t come yet. Choose today or earlier.', 'এই তারিখ এখনও আসেনি। আজ বা আগের কোনো দিন বেছে নিন।'],
    notSaved: ['That wasn’t saved. This phone’s storage is full or blocked.', 'সেভ হয়নি। ফোনের জায়গা ভরা, অথবা বন্ধ করা আছে।'],
    calendar: ['Add to Google Calendar', 'Google Calendar-এ যোগ করুন'], 'calendar.note': [' to get a reminder on your phone. This sends the name and date to Google.', ', তাহলে ফোনে মনে করিয়ে দেবে। এতে নাম ও তারিখ Google-এর কাছে যায়।'],

    // bazar
    'bazar.what': ['What to buy', 'কী কিনবেন'], 'bazar.qty': ['How much', 'কতটুকু'], 'bazar.eg': ['Rice, eggs, soap', 'চাল, ডিম, সাবান'], 'bazar.qtyEg': ['2', '২'], 'bazar.unit': ['Unit', 'মাপ'],
    'u.kg': ['kg', 'কেজি'], 'u.g': ['gram', 'গ্রাম'], 'u.l': ['litre', 'লিটার'], 'u.hali': ['hali', 'হালি'], 'u.dozen': ['dozen', 'ডজন'], 'u.pc': ['pcs', 'টা'], 'u.packet': ['packet', 'প্যাকেট'],
    'bazar.share': ['Share the list', 'ফর্দ পাঠান'], 'bazar.shareTitle': ['Bazar list', 'বাজারের ফর্দ'], 'bazar.copied': ['List copied. Paste it in any message.', 'ফর্দ কপি হয়েছে। যেকোনো মেসেজে পেস্ট করুন।'], 'bazar.noShare': ['This browser can’t share or copy the list.', 'এই ব্রাউজার থেকে ফর্দ পাঠানো বা কপি করা যাচ্ছে না।'],
    'bazar.reuse': ['Use last month’s list', 'গত মাসের ফর্দ আনুন'], 'bazar.reuseWhy': ['Untick what you don’t need this time.', 'এবার যা লাগবে না, তার টিক তুলে দিন।'], 'bazar.reuseDo': ['Add to the list', 'ফর্দে যোগ করুন'], 'bazar.reused': ['Added {n:thing}', '{n}টি জিনিস যোগ হয়েছে'], 'bazar.reuseNone': ['Tick at least one thing.', 'অন্তত একটা জিনিসে টিক দিন।'], add: ['Add', 'যোগ করুন'], 'bazar.need': ['Write what you need to buy.', 'কী কিনবেন, সেটা লিখুন।'],
    'bazar.list': ['To buy', 'কিনতে হবে'], 'bazar.empty': ['The list is empty. Tick things here as you buy them.', 'ফর্দ খালি। কেনা হলে এখানেই টিক দেবেন।'], 'bazar.bought': ['Bought', 'কেনা হয়েছে'], 'bazar.got': ['Bought {name}', '{name} কেনা হয়েছে'], 'bazar.nothing': ['Nothing bought in {month}.', '{month} মাসে কিছু কেনা হয়নি।'],
    'bazar.addCost': ['Add a cost', 'খরচ লিখুন'], 'bazar.costOf': ['Add cost', 'দাম লিখুন'], 'bazar.noCost': ['{n:item} with no cost written', '{n}টি জিনিসের দাম লেখা নেই'], 'bazar.did': ['What did you buy?', 'কী কিনেছেন?'], 'bazar.didHint': ['One thing, or “Bazar” for the whole trip.', 'একটা জিনিস, অথবা পুরো বাজারের জন্য শুধু “বাজার”।'], 'bazar.qtyOpt': ['How much (optional)', 'কতটুকু (না লিখলেও চলবে)'], 'bazar.cost': ['Cost in taka', 'কত টাকা লেগেছে'], 'bazar.costOpt': ['Cost in taka (optional)', 'কত টাকা (না লিখলেও চলবে)'], 'bazar.on': ['Bought on', 'কবে কিনেছেন'],

    // bills
    'bills.empty': ['Add each bill once. It comes back every month.', 'প্রতিটি বিল একবার লিখুন। প্রতি মাসে নিজেই ফিরে আসবে।'], 'bills.first': ['Add your first bill', 'প্রথম বিল যোগ করুন'], 'bills.add': ['Add a bill', 'বিল যোগ করুন'], 'bills.left': ['left to pay', 'দেওয়া বাকি'], 'bills.varies': [', plus bills with no set amount', ', সাথে যেসব বিলের টাকা ঠিক নেই'], 'bills.all': ['All paid', 'সব দেওয়া হয়েছে'], 'bills.no': ['No bills this month', 'এ মাসে কোনো বিল নেই'],
    'bills.topay': ['To pay', 'দিতে হবে'], 'bills.paid': ['Paid', 'দেওয়া হয়েছে'], 'bills.later': ['Starts later', 'পরে শুরু হবে'], 'bills.from': ['From {month}', '{month} থেকে'], 'bills.paidOn': ['Paid {day}', '{day} দিয়েছেন'], 'bills.pay': ['Pay', 'দিন'], 'bills.stop': ['This bill has stopped', 'এই বিল আর আসবে না'], 'bills.stopHint': ['It won’t come next month. Old payments stay.', 'সামনের মাস থেকে আসবে না। আগের হিসাব থেকে যাবে।'], 'bills.stopped': ['Stopped', 'বন্ধ হওয়া বিল'], 'bills.last': ['Last month was {month}', 'শেষ মাস ছিল {month}'],
    'bills.usual': ['Usual amount in taka (optional)', 'সাধারণত কত টাকা (না লিখলেও চলবে)'], 'bills.usualHint': ['Leave empty if it changes every month.', 'প্রতি মাসে বদলালে খালি রাখুন।'], 'bills.by': ['Pay by', 'কত তারিখের মধ্যে'], 'bills.start': ['Starting from', 'কোন মাস থেকে'], 'bills.how': ['Paid, in taka', 'কত টাকা দিয়েছেন'], 'bills.mark': ['Mark as paid', 'দিয়েছি'], 'bills.unmark': ['Mark as not paid', 'এখনও দিইনি'], 'bills.done': ['{name} paid', '{name} দেওয়া হয়েছে'], 'bills.undone': ['{name} is not paid', '{name} দেওয়া হয়নি'], 'bills.earlier': ['Unpaid from before', 'আগের মাসের বাকি'],
    'bills.names': ['Electricity|Gas|Water|Internet|House rent|Dish line|Service charge|School fee', 'বিদ্যুৎ|গ্যাস|পানি|ইন্টারনেট|বাসা ভাড়া|ডিশ লাইন|সার্ভিস চার্জ|স্কুলের বেতন'],

    // house help
    'help.empty': ['Keep leave, advances and salary in one place, so the count is fair to both of you.', 'ছুটি, অগ্রিম আর বেতন এক জায়গায় রাখুন, যাতে হিসাব দুজনের কাছেই ঠিক থাকে।'], 'help.add': ['Add a person', 'নাম যোগ করুন'], 'help.off': ['Stopped working', 'আর কাজ করেন না'], 'help.due': ['{money} due', '{money} পাবেন'], 'help.adv': ['{money} advance', '{money} অগ্রিম'], 'help.nodue': ['Nothing due', 'কিছু বাকি নেই'],
    'help.work': ['Work (optional)', 'কী কাজ (না লিখলেও চলবে)'], 'help.salary': ['Monthly salary in taka', 'মাসিক বেতন কত টাকা'], 'help.raise': ['A new amount counts from {month}. Earlier months stay the same.', 'নতুন বেতন {month} থেকে ধরা হবে। আগের মাসগুলো বদলাবে না।'], 'help.cut': ['When a day is missed', 'না এলে বেতন কি কাটা হবে?'], 'help.cutNone': ['Never cut pay', 'বেতন কাটা হবে না'], 'help.cutAll': ['Cut pay for every missed day', 'যত দিন আসেননি, সব দিনের কাটা হবে'], 'help.cutOver': ['Cut only after some days of leave', 'কয়েক দিন ছুটির পর কাটা হবে'], 'help.free': ['Leave allowed each month with full pay', 'মাসে কত দিন ছুটিতে বেতন কাটা হবে না'], 'help.start': ['Count salary from', 'কবে থেকে বেতন ধরবেন'], 'help.startHint': ['If they already work for you, keep the 1st of this month.', 'আগে থেকেই কাজ করলে এ মাসের ১ তারিখই রাখুন।'], 'help.end': ['Last day of work (optional)', 'কাজের শেষ দিন (না লিখলেও চলবে)'], 'bad.end': ['The last day has to be after the first day.', 'শেষ দিন শুরুর দিনের পরে হতে হবে।'],
    'help.pay': ['Pay or give advance', 'বেতন বা অগ্রিম দিন'], 'help.payTo': ['Pay {name}', '{name}: টাকা দিন'], 'help.isdue': ['{money} is due now.', 'এখন {money} পাবেন।'], 'help.isadv': ['Nothing is due yet, so this will count as an advance.', 'এখন কিছু বাকি নেই, তাই এটা অগ্রিম হিসেবে ধরা হবে।'], 'help.savePay': ['Save payment', 'সেভ করুন'], 'help.paid': ['Payment saved', 'টাকা দেওয়া লেখা হয়েছে'], 'help.editPay': ['Edit payment', 'টাকা দেওয়া বদলান'], 'help.payDel': ['Payment deleted', 'মোছা হয়েছে'],
    'help.leave': ['Days missed', 'যে দিন আসেননি'], 'help.tap': ['Tap once for a missed day, twice for half a day, and once more to clear it.', 'একবার চাপলে পুরো দিন আসেননি, দুবার চাপলে আধা দিন, আরেকবার চাপলে উঠে যাবে।'], 'help.half': ['Half day on {day}', '{day} আধা দিন'], 'help.halfed': [', half day', ', আধা দিন'],
    'help.kind': ['What is it for?', 'কিসের টাকা?'], 'help.kindPay': ['Salary or advance', 'বেতন বা অগ্রিম'], 'help.bonus': ['Festival bonus', 'উৎসব বোনাস'], 'help.bonusNote': ['A bonus is extra. It isn’t taken off the salary.', 'বোনাস আলাদা। বেতন থেকে কাটা হয় না।'],
    'help.how': ['{salary} ÷ {size:day} × {n:day} = {pay}', '{salary} ÷ {size} দিন × {n} দিন = {pay}'],
    'help.close': ['Close {month}', '{month} মাসের হিসাব বন্ধ করুন'], 'help.closeWhy': ['Salary {pay}, missed {n:day}. After closing, this month’s figures can’t change. If you find a mistake later, you can add a correction.', 'বেতন {pay}, আসেননি {n} দিন। বন্ধ করলে এই মাসের হিসাব আর বদলানো যাবে না। পরে ভুল পেলে সংশোধন লিখতে পারবেন।'], 'help.closeDo': ['Close the month', 'হিসাব বন্ধ করুন'], 'help.closed': ['{month} is closed', '{month} মাসের হিসাব বন্ধ'], 'help.locked': ['That month is closed. Add a correction instead.', 'ওই মাসের হিসাব বন্ধ। তার বদলে সংশোধন লিখুন।'], 'help.lockedDay': ['That month is closed. Choose a later date.', 'ওই মাসের হিসাব বন্ধ। পরের কোনো তারিখ বেছে নিন।'],
    'help.fix': ['Correct a mistake', 'ভুল সংশোধন করুন'], 'help.fixWhy': ['The closed month stays as it is. The correction is counted in {month}.', 'বন্ধ মাসের হিসাব আগের মতোই থাকবে। সংশোধনটা {month} মাসে ধরা হবে।'], 'help.fixWay': ['What was wrong?', 'কী ভুল ছিল?'], 'help.fixMore': ['They should get more', 'আরও পাওয়ার কথা'], 'help.fixLess': ['They should get less', 'কম পাওয়ার কথা'], 'help.fixReason': ['Reason', 'কারণ'], 'bad.reason': ['Write the reason, so both of you remember.', 'কারণটা লিখুন, যাতে দুজনেরই মনে থাকে।'], 'help.fixes': ['Corrections', 'সংশোধন'], 'help.fixAbout': ['About {month}', '{month} মাসের জন্য'], 'help.fixDel': ['Correction deleted', 'সংশোধন মোছা হয়েছে'], 'help.on': ['Missed {day}', '{day} আসেননি'], 'help.offday': ['Came on {day}', '{day} এসেছেন'], 'help.missed': [', missed', ', আসেননি'], 'help.daysIn': ['Days in {month}', '{month} মাসের দিন'],
    'help.sum': ['Salary', 'বেতন'], 'help.before': ['Still due from before', 'আগের বাকি'], 'help.ahead': ['Paid ahead from before', 'আগের অগ্রিম'], 'help.full': ['Salary for the month', 'এ মাসের বেতন'], 'help.part': ['Salary for {n:day}', '{n} দিনের বেতন'], 'help.less': [', less {n:day}', ', {n} দিন কেটে'], 'help.this': ['Paid this month', 'এ মাসে দিয়েছেন'], 'help.totA': ['Paid ahead', 'অগ্রিম দেওয়া'], 'help.totD': ['Due', 'বাকি'], 'help.totE': ['Due at the end of the month', 'মাস শেষে পাবেন'], 'help.pays': ['Payments', 'কবে কত দিয়েছেন'],

    // dates
    'dates.empty': ['Birthdays, school fees, passports and warranties. You’ll see them on Home before the day comes.', 'জন্মদিন, স্কুলের বেতন, পাসপোর্ট বা ওয়ারেন্টি। দিন আসার আগেই দেখতে পাবেন।'], 'dates.add': ['Add a date', 'তারিখ যোগ করুন'], 'dates.what': ['What is it?', 'কিসের তারিখ?'], 'dates.eg': ['Ammu’s birthday', 'আম্মুর জন্মদিন'], 'dates.hint': ['Only a name. Don’t write passport, NID or card numbers here.', 'শুধু নাম লিখুন। পাসপোর্ট, এনআইডি বা কার্ডের নম্বর লিখবেন না।'], 'dates.on': ['Next date', 'সামনের তারিখ'], 'dates.early': ['Show it early', 'কত দিন আগে জানাব'], 'dates.before': ['{n:day} before', '{n} দিন আগে'], 'dates.yearly': ['Comes every year', 'প্রতি বছর আসে'], 'dates.yearlyHint': ['For birthdays and yearly fees.', 'জন্মদিন বা বছরের ফি-র জন্য।'], 'dates.everyYear': ['{day}, every year', 'প্রতি বছর {day}'], 'bad.secret': ['That looks like an ID or card number. Take it out to keep it safe.', 'এটা আইডি বা কার্ডের নম্বর মনে হচ্ছে। নিরাপত্তার জন্য মুছে দিন।'],

    // dhar
    'dhar.empty': ['Write down money you lend or borrow, so nobody has to remember it.', 'ধার দিলে বা নিলে লিখে রাখুন, কাউকে মনে রাখতে হবে না।'], 'dhar.add': ['Write a loan', 'ধার লিখুন'], 'dhar.get': ['you’ll get back', 'ফেরত পাবেন'], 'dhar.owe': ['you owe', 'ফেরত দেবেন'], 'dhar.gotBack': ['Got money back', 'ফেরত পেয়েছি'], 'dhar.paidBack': ['Paid money back', 'ফেরত দিয়েছি'], 'dhar.listGet': ['You’ll get', 'আপনি পাবেন'], 'dhar.listOwe': ['You owe', 'আপনি দেবেন'], 'dhar.promise': ['Promised day to return (optional)', 'কবে ফেরত দেওয়ার কথা (না লিখলেও চলবে)'], 'dhar.promised': ['Return promised on {day}', '{day} ফেরত দেওয়ার কথা'], 'dhar.passed': ['Promised day was {day}', '{day} ফেরত দেওয়ার কথা ছিল'], 'bad.promise': ['The promised day can’t be before the money was given.', 'ফেরতের দিন টাকা দেওয়ার আগের হতে পারে না।'], 'dhar.who': ['Person’s name', 'কার নাম'], 'dhar.way': ['What happened?', 'কী হয়েছে?'], 'dhar.gave': ['I gave money', 'আমি দিয়েছি'], 'dhar.took': ['I got money', 'আমি নিয়েছি'], 'dhar.theyOwe': ['Owes you', 'আপনি পাবেন'], 'dhar.youOwe': ['You owe', 'আপনি দেবেন'], 'dhar.settled': ['Settled', 'শোধ হয়েছে'], 'dhar.youGave': ['You gave', 'আপনি দিয়েছেন'], 'dhar.youGot': ['You got', 'আপনি নিয়েছেন'], 'dhar.del': ['Delete {name}', '{name}: মুছুন'],

    // settings
    'set.light': ['Light', 'আলো'], 'set.auto': ['Automatic', 'নিজে থেকে'], 'set.day': ['Day', 'দিন'], 'set.night': ['Night', 'রাত'], 'set.autoNote': ['Automatic turns to night from 6 in the evening to 6 in the morning.', '“নিজে থেকে” রাখলে সন্ধ্যা ৬টা থেকে সকাল ৬টা রাতের আলো থাকে।'], 'set.lang': ['Language', 'ভাষা'], 'set.size': ['Text size', 'লেখার আকার'], 'set.normal': ['Normal', 'সাধারণ'], 'set.big': ['Large', 'বড়'], 'set.pic': ['Picture on Home', 'প্রথম পাতার ছবি'], 'pic.street': ['Street', 'রাস্তা'], 'pic.roof': ['Rooftop', 'ছাদ'], 'pic.eid': ['Eid', 'ঈদ'],
    'set.backup': ['Backup', 'ব্যাকআপ'], 'set.backupWhy': ['Everything is saved only on this phone. If the phone is lost, a backup is the only way to get it back.', 'সব হিসাব শুধু এই ফোনে থাকে। ফোন হারালে ব্যাকআপ ছাড়া ফেরত পাওয়া যাবে না।'], 'set.never': ['No backup yet.', 'এখনও ব্যাকআপ নেই।'], 'set.last': ['Last backup: {when}.', 'শেষ ব্যাকআপ: {when}।'], 'set.open': [' The file isn’t locked, so keep it somewhere private.', ' ফাইলটা তালা দেওয়া নয়, তাই নিরাপদ জায়গায় রাখুন।'], 'set.make': ['Make a backup', 'ব্যাকআপ রাখুন'], 'set.restore': ['Bring back a backup', 'ব্যাকআপ ফেরত আনুন'], 'set.made': ['Backup made. Check that it’s in your Downloads.', 'ব্যাকআপ হয়েছে। Downloads-এ আছে কি না দেখে নিন।'], 'set.restored': ['Backup restored', 'ব্যাকআপ ফেরত এসেছে'], 'set.replace': ['Replace what’s here?', 'এখনকার হিসাব বদলে দেবেন?'], 'set.replaceWhy': ['The backup has {a:record}. It will replace the {b:record} on this phone now.', 'ব্যাকআপে {a}টি হিসাব আছে। এই ফোনের এখনকার {b}টি হিসাব মুছে সেগুলো আসবে।'], 'set.replaceDo': ['Replace', 'বদলে দিন'],
    'set.install': ['Install', 'ফোনে রাখুন'], 'set.installWhy': ['Put Shongshar on your home screen so it opens like an app.', 'হোম স্ক্রিনে রাখলে অ্যাপের মতো খুলবে।'], 'set.installDo': ['Install app', 'অ্যাপ রাখুন'], 'set.privacy': ['Privacy', 'গোপনীয়তা'], 'set.privacyWhy': ['There’s no account, and nothing you type is sent to us. Anyone who can open this phone can open Shongshar, so keep your screen lock on.', 'কোনো অ্যাকাউন্ট নেই, আর যা লেখেন তা আমাদের কাছে আসে না। এই ফোন যে খুলতে পারে, সে সংসারও খুলতে পারে, তাই স্ক্রিন লক চালু রাখুন।'], 'set.policy': ['Privacy policy (in English)', 'গোপনীয়তার নিয়ম (ইংরেজিতে)'], 'set.wipe': ['Start over', 'নতুন করে শুরু'], 'set.wipeWhy': ['Deletes everything you’ve added from this phone.', 'এই ফোনে যা লিখেছেন, সব মুছে যাবে।'], 'set.wipeDo': ['Delete everything', 'সব মুছুন'], 'set.wipeAsk': ['Delete everything?', 'সব মুছে ফেলবেন?'], 'set.wipeSure': ['This can’t be undone. Make a backup first if you might want any of it.', 'মুছলে আর ফেরত আসবে না। দরকার হতে পারলে আগে ব্যাকআপ রাখুন।'], 'set.wiped': ['Everything was deleted', 'সব মোছা হয়েছে'], 'set.wipeBad': ['That couldn’t be deleted. This browser is blocking storage.', 'মোছা যায়নি। ব্রাউজার জায়গা ব্যবহার করতে দিচ্ছে না।'],

    // spent
    'spent.note': ['Counted by the day the money was paid. Dhar isn’t included.', 'যেদিন টাকা দিয়েছেন, সেদিনের হিসাবে। ধার এতে ধরা হয়নি।'],

    // trouble
    'store.blocked': ['This browser is blocking storage, so nothing can be saved. Try a normal window, not a private one.', 'ব্রাউজার জায়গা ব্যবহার করতে দিচ্ছে না, তাই কিছু সেভ হবে না। প্রাইভেট উইন্ডো ছেড়ে সাধারণ উইন্ডোতে খুলুন।'], 'store.spare': ['Your saved data was damaged, so the last spare copy was opened. Check your most recent changes.', 'সেভ করা হিসাব নষ্ট হয়েছিল, তাই আগের কপি খোলা হয়েছে। শেষ দিকের লেখাগুলো মিলিয়ে নিন।'], 'store.lost': ['Your saved data couldn’t be read. If you have a backup file, bring it back from Settings.', 'সেভ করা হিসাব পড়া যায়নি। ব্যাকআপ ফাইল থাকলে সেটিংস থেকে ফেরত আনুন।'],
    'file.wrong': ['That file isn’t a Shongshar backup. Nothing was changed.', 'এটা সংসারের ব্যাকআপ ফাইল নয়। কিছু বদলানো হয়নি।'], 'file.newer': ['That backup is from a newer Shongshar. Update the app first. Nothing was changed.', 'ব্যাকআপটা নতুন সংস্করণের। আগে অ্যাপ আপডেট করুন। কিছু বদলানো হয়নি।'], 'file.big': ['That file is too big to be a Shongshar backup. Nothing was changed.', 'ফাইলটা অনেক বড়, সংসারের ব্যাকআপ হতে পারে না। কিছু বদলানো হয়নি।'], 'file.bad': ['That file couldn’t be opened. Nothing was changed.', 'ফাইলটা খোলা যায়নি। কিছু বদলানো হয়নি।'],
    'tab.closed': ['Shongshar changed in another tab, so the form was closed.', 'অন্য ট্যাবে সংসার বদলেছে, তাই ফর্মটা বন্ধ হয়েছে।'], 'tab.updated': ['Updated from another tab.', 'অন্য ট্যাব থেকে নতুন হিসাব এসেছে।'], updated: ['Shongshar was updated.', 'সংসার আপডেট হয়েছে।'], reload: ['Reload', 'আবার খুলুন']
  };

  const Words = { bn: true, TEXT };
  const pick = pair => pair[Words.bn ? 1 : 0];
  const dig = s => Words.bn ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s);
  Words.dig = dig;
  Words.t = (key, v) => {
    if (!Object.prototype.hasOwnProperty.call(TEXT, key)) return key;
    return pick(TEXT[key]).replace(/\{(\w+)(?::(\w+))?\}/g, (_, k, unit) => {
      const x = v[k], s = typeof x === 'number' ? dig(x) : x;
      return unit ? s + ' ' + unit + (x === 1 ? '' : 's') : s;
    });
  };
  const t = Words.t;
  Words.taka = p => dig(L.taka(p));
  Words.qty = x => x.unit ? dig(x.qty) + ' ' + t('u.' + x.unit) : x.qty;
  Words.weekday = d => pick(DAYS)[d];
  Words.weekShort = d => pick(SHORT)[d];
  Words.month = ym => pick(MONTHS)[+ym.slice(5) - 1] + ' ' + dig(ym.slice(0, 4));
  Words.monthName = ym => pick(MONTHS)[+ym.slice(5, 7) - 1];
  Words.day = (s, year) => dig(+s.slice(8)) + ' ' + Words.monthName(s) + (year ? ' ' + dig(s.slice(0, 4)) : '');
  // The spaces don't break, so "5 days" never splits across two lines.
  Words.when = n => (n === 0 ? t('today') : n === 1 ? t('tomorrow') : n === -1 ? t('yesterday') : n > 0 ? t('inDays', { n }) : t('ago', { n: -n })).replace(/ /g, '\u00a0');
  Words.due = n => n < 0 ? t('late', { n: -n }) : n === 0 ? t('dueToday') : n === 1 ? t('dueTomorrow') : t('dueIn', { n });
  // "5th" in English, "৫ তারিখ" in Bangla.
  Words.nth = n => Words.bn ? dig(n) + ' তারিখ' : n + (n > 3 && n < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  window.Words = Words;
})();
