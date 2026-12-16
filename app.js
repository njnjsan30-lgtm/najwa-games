const app = document.getElementById('app');
const UNITS = [
  ['الخلايا والمخلوقات الحية','1f9a0','#b8f28a','#57c84d'],['جسم الإنسان والصحة','1fac0','#ffc1cf','#ff6f91'],
  ['الأنظمة البيئية','1f33f','#a8f0d8','#20bf8f'],['الأرض ومواردها','1f30d','#ffd9a0','#ff9f43'],
  ['الطقس والمناخ ودورة الماء','26c5','#bfe6ff','#3fa9f5'],['الفضاء','1f680','#d5c5ff','#8c6bf5'],
  ['المادة وتغيراتها','1f9ea','#ffc8f0','#e75cc0'],['القوى والطاقة','26a1','#fff0a0','#f5b800']];
const CHARS = ['g1','g2','g3','g4','g5','g6'];
const SEQS = {
  'الخلايا والمخلوقات الحية':[['دورة حياة الفراشة',['بيضة','يرقة','عذراء','فراشة']],['من الأصغر إلى الأكبر',['خلية','نسيج','عضو','جهاز']],['نمو النبات',['بذرة','إنبات','نبتة صغيرة','نبات مزهر']]],
  'جسم الإنسان والصحة':[['رحلة الطعام',['الفم','المريء','المعدة','الأمعاء الدقيقة','الأمعاء الغليظة']]],
  'الأنظمة البيئية':[['سلسلة غذائية',['الشمس','العشب','الجرادة','الضفدع','الأفعى']]],
  'الأرض ومواردها':[['طبقات الأرض من الخارج إلى الداخل',['القشرة','الستار','اللب الخارجي','اللب الداخلي']]],
  'الطقس والمناخ ودورة الماء':[['دورة الماء',['تبخر','تكاثف','هطول','جريان وتجمع']]],
  'الفضاء':[['الكواكب من الأقرب للشمس',['عطارد','الزهرة','الأرض','المريخ','المشتري','زحل','أورانوس','نبتون']]],
  'المادة وتغيراتها':[['تسخين الثلج',['ثلج','ماء سائل','ماء يغلي','بخار']]],
  'القوى والطاقة':[['إضاءة المصباح',['نوصل الأسلاك بالبطارية','نغلق الدائرة','يمر التيار','يضيء المصباح']]]
};
const src = c => (window.ASSETS && window.ASSETS[c]) || (CHARS.includes(c) ? `assets/chars/${c}.png` : `assets/icons/${c}.webp`);
const img = (c, cls='') => `<img class="${cls}" alt="" src="${src(c)}">`;
const face = (c, cls='girl') => img(CHARS.includes(c) ? c : 'g1', cls);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ar = n => (Number(n) || 0).toLocaleString('ar-SA');
const shuffle = a => { a = [...a]; for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const $ = id => document.getElementById(id);
// خلط مكان الإجابة الصحيحة
const mix = q => { const o = shuffle(q.options.map((_,k) => k)); return {...q, options:o.map(k => q.options[k]), answer:o.indexOf(q.answer)}; };
// اللي ما شافتها أول
const fresh = list => shuffle(list).sort((a,b) => (user.seen?.[a.id]||0) - (user.seen?.[b.id]||0));
const seen = id => { (user.seen ||= {})[id] = (user.seen[id]||0) + 1; };
// حد النقاط اليومي
const DAILY = 300;
function award(n){
  const day = Math.floor((Date.now() + 3*3600e3) / 864e5);
  if (user.day !== day) { user.day = day; user.today = 0; }
  const got = Math.max(0, Math.min(n, DAILY - (user.today || 0)));
  user.today = (user.today || 0) + got; user.points += got; log('p', got);
  if (got) flyPoints(got);
  if (got < n) toast('وصلتي حد نقاط اليوم، كملي لعب وبكرة تنحسب من جديد');
  return got;
}
// سجل آخر أسبوعين للتقرير: n إجابات، c صح، p نقاط
function log(k, v){
  const day = Math.floor((Date.now() + 3*3600e3) / 864e5); user.log ||= {};
  const d = user.log[day] ||= {n:0, c:0, p:0}; d[k] += v;
  for (const x of Object.keys(user.log)) if (day - x > 13) delete user.log[x];
}
const track = ok => { log('n', 1); if (ok) log('c', 1); };
const buddy = () => `<div class="buddy" id="buddy">${avatar()}<b></b></div>`;
function react(ok){ const e = $('buddy'); if (!e) return; e.className = 'buddy'; void e.offsetWidth; e.className = 'buddy ' + (ok ? 'happy' : 'sad'); e.querySelector('b').textContent = ok ? 'أحسنتِ!' : 'ولا يهمك'; }
const on = (sel, f) => app.querySelectorAll(sel).forEach(b => b.onclick = () => f(b));
const cardName = (() => { try { return decodeURIComponent((location.hash.match(/^#u=(.+)$/) || [])[1] || ''); } catch { return ''; } })();
let user = null, uid = null, base = [], custom = [], hw = null, classes = [], store, muted = (() => { try { return localStorage.getItem('njw-mute') === '1'; } catch { return false; } })(), ac, unsubs = [];
const bank = () => [...base, ...custom];
const floats = () => `<div class="float">${['1f680','1f9a0','1f30d','1fac0','1f308','1f52c'].map((c,i)=>img(c,'f'+i)).join('')}</div>`;
function view(html){ unsubs.forEach(f => f()); unsubs = []; hush(); document.body.style.background = ''; app.className = ''; app.innerHTML = floats() + html; void app.offsetWidth; app.className = 'enter'; scrollTo(0,0); }
function redraw(html){ app.className = ''; app.innerHTML = floats() + html; }
function toast(t){ const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2600); }
function beep(ok){ if (muted) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)();
  (ok ? [660,880,1175] : [300,220]).forEach((f,i) => { const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+i*.11;
    o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.2); }); } catch {} }
const heard = new Set();
let voice = {}, turn = 0, greeted = false; const player = new Audio();
function hush(){ turn++; player.pause(); try { speechSynthesis.cancel(); } catch {} }
function device(text){ try { const u=new SpeechSynthesisUtterance(text); u.lang='ar-SA'; speechSynthesis.speak(u); } catch {} }
function playParts(parts){ const mine = turn; let k = 0; const next = () => { if (mine !== turn || k >= parts.length) return; const t = parts[k++];
    if (!voice[t]) { device(t); return next(); } player.src = `audio/${voice[t]}`; player.onended = next; player.play().catch(() => {}); }; next(); }
// تلقائي: بس إذا فيه تسجيل
function say(...parts){ hush(); if (!muted && parts.every(t => voice[t])) playParts(parts); }
// بزر "اسمعي"
function speak(...parts){ hush(); playParts(parts); }
function confetti(){ for (let k=0;k<36;k++){ const e=document.createElement('u'); e.style.cssText=`left:${Math.random()*100}%;background:hsl(${k*47},90%,62%);animation-delay:${Math.random()*.4}s`; document.body.append(e); setTimeout(()=>e.remove(),2200); } }
const BADGES = [['1f3af','أول إجابة',u=>u.points>=10],['1f525','٥٠ نقطة',u=>u.points>=50],['1f4a1','٢٠٠ نقطة',u=>u.points>=200],
  ['1f3c5','درس بثلاث نجوم',u=>Object.values(u.stars||{}).includes(3)],['1f48e','خمسمية نقطة',u=>u.points>=500],['1f947','نجوم كل الدروس',u=>Object.keys(u.stars||{}).length===UNITS.length]];

async function persist(){
  if (!user || user.guest) return;
  const {points, stars={}, wrong={}, char=null, hwDone='', spent=0, items=[], acc='', seen={}, day=0, today=0, cards=[], gift=0, chal=0, log: week={}, noteSeen=0} = user;
  try { await store.patch(`users/${uid}`, {points, stars, wrong, char, hwDone, spent, items, acc, seen, day, today, cards, gift, chal, log:week, noteSeen});
    await store.set(`board/${uid}`, {name:user.name, char, points, cls:user.cls || ''}); }
  catch { toast('ما انحفظت النقاط، تأكدي من الإنترنت'); }
}

async function loadShared(){
  try { custom = await store.list('questions'); classes = (await store.get('config/classes'))?.list || []; hw = await store.get('config/class');
    if (user?.cls && classes.some(c => c.id === user.cls)) { const mine = await store.get(`config/hw_${user.cls}`); if (mine?.unit) hw = mine; } } catch { custom = []; hw = null; classes = []; }
}

async function enter(name){
  if (store.isTeacher()) { await loadShared(); return teacherHome(); }
  let d = await store.get(`users/${uid}`);
  if (!d) { d = {name: name || 'طالبة', points:0, char:null}; await store.set(`users/${uid}`, d); }
  if (d.deleted) { await store.logout(); authScreen(); return toast('هذا الحساب موقوف، كلمي المعلمة'); }
  user = d; await loadShared();
  CHARS.includes(user.char) ? (persist(), home()) : charScreen();
}

function authScreen(signup=false){
  view(`<section class="h hero">${face('g1')}<div><b>منصة الألعاب</b><p>لطالبات المعلمة نجوى الحريصي</p></div>${img('1f9ea','rk')}</section>
    <div class="card form"><h1>${signup ? 'يلا نسوي حسابك' : 'هلا فيك!'}</h1>
    <input id="n" placeholder="اسم المستخدم" maxlength="15" autocomplete="username">
    <input id="p" type="password" placeholder="الرقم السري (6 خانات أو أكثر)" autocomplete="${signup?'new-password':'current-password'}">
    ${signup ? '<p>لا تكتبين اسمك الكامل ولا رقم جوالك</p>' : ''}
    <p class="err" id="e"></p><button class="go" id="ok">${signup?'سجليني':'دخول'}</button>
    <button class="alt new" id="sw">${signup?'عندي حساب':'حساب جديد'}</button><button class="alt guest" id="guest">دخول كضيفة</button></div>`);
  if (cardName && !signup) { $('n').value = cardName; $('p').focus(); }
  $('sw').onclick = () => authScreen(!signup);
  $('guest').onclick = () => { user = {name:'ضيفة',points:0,char:'g1',guest:true}; custom = []; hw = null; home(); };
  $('ok').onclick = async () => {
    const name = $('n').value.trim().toLowerCase(), pass = $('p').value;
    if (name.length < 3) return $('e').textContent = 'الاسم 3 أحرف على الأقل';
    if (pass.length < 6) return $('e').textContent = 'الرقم السري 6 خانات على الأقل';
    if (signup && name === TEACHER) return $('e').textContent = 'هذا الاسم محجوز';
    $('ok').disabled = true;
    try { uid = await (signup ? store.signup(name,pass) : store.login(name,pass)); await enter(name); }
    catch(e){ if ($('e')) { $('e').textContent = typeof e === 'string' ? e : 'صار خطأ، حاولي مرة ثانية'; $('ok').disabled = false; } }
  };
  $('p').onkeydown = e => { if (e.key === 'Enter') $('ok').click(); };
}

const AWARDS = {'1f31f':'نجمة التميز', '1f4aa':'المجتهدة', '1f52c':'العالمة الصغيرة', '1f91d':'المتعاونة'};
function passwordScreen(back){
  view(`<div class="card form">${img('1f512','big')}<h1>تغيير الرقم السري</h1><input id="o" type="password" placeholder="الرقم الحالي" autocomplete="current-password"><input id="w" type="password" placeholder="الرقم الجديد (6 خانات أو أكثر)" autocomplete="new-password"><p class="err" id="e"></p><button class="go" id="ok">احفظ</button><br><button class="link" id="back">رجوع</button></div>`);
  $('back').onclick = back;
  $('ok').onclick = async () => {
    if ($('w').value.length < 6) return $('e').textContent = 'الرقم الجديد 6 خانات على الأقل';
    $('ok').disabled = true;
    try { await store.changePassword($('o').value, $('w').value); back(); toast('تغير الرقم السري'); }
    catch(e){ if ($('e')) { $('e').textContent = typeof e === 'string' ? e : 'صار خطأ'; $('ok').disabled = false; } }
  };
}

async function logout(){ if (!user?.guest) await store.logout(); user = null; authScreen(); }

function charScreen(){
  setTimeout(() => say('اختاري شخصيتك'), 0);
  view(`<div class="card"><h1>اختاري شخصيتك</h1><div class="chars">${CHARS.map((c,i) =>
    `<button class="c" data-c="${c}" style="--a:${UNITS[i][2]};--b:${UNITS[i][3]};--d:${i*.1}s"><span>${img(c)}</span></button>`).join('')}</div></div>`);
  on('[data-c]', b => { user.char = b.dataset.c; persist(); home(); });
}

function home(){
  const day = Math.floor((Date.now() + 3*3600e3) / 864e5), today = UNITS[day % UNITS.length];
  const level = Math.floor(user.points/100)+1, got = user.points%100;
  const mistakes = Object.keys(user.wrong||{}).filter(id => bank().some(q => String(q.id) === id)).length;
  view(`<header>${img('1f9ea')}<div><b>منصة الألعاب</b><p>لطالبات المعلمة نجوى الحريصي</p></div><span class="p">${img('2b50')}${ar(user.points)}</span></header>
  <section class="h">${avatar()}<div><b>هلا ${esc(user.name)}!</b><p>تحدي اليوم: ${today[0]}<br><small>${user.chal === day ? 'أخذتي مكافأة اليوم' : 'المكافأة: ٢٠ نقطة وبطاقة'}</small></p><button class="go" id="daily">ابدئي</button></div>${img(today[1],'rk')}</section>
  <div class="lv"><b>المستوى ${ar(level)}</b><div class="bar"><s style="width:${got}%"></s></div><small>باقي ${ar(100-got)} نقطة</small></div>
  ${user.note && user.note.at !== user.noteSeen ? `<button class="hw note" id="note">${img(user.note.badge || '1f48c')}<span><b>رسالة من المعلمة</b><small>${esc(user.note.text)}</small><small>اضغطي إذا قريتيها</small></span></button>` : ''}
  ${hw?.unit ? `<button class="hw" id="hw">${img('1f4dd')}<span><b>واجب المعلمة: ${esc(hw.unit)}</b><small>${user.hwDone===hw.key ? 'خلصتيه، أحسنتِ!' : 'آخر موعد: ' + esc(hw.due || 'مفتوح')}</small></span></button>` : ''}
  ${user.gift === day ? '' : `<button class="hw gift" id="box">${img('1f381')}<span><b>هدية اليوم وصلت</b><small>اضغطي وافتحيها</small></span></button>`}
  <div class="g quick">${[['join','1f91d','تحدي الفصل'],['duel','1f3ae','تحدي صديقة'],['top','1f451','لوحة الشرف'],['rev','1f4da',`أخطائي (${ar(mistakes)})`],['map','1f5fa-fe0f','خريطتي'],['album','1f4d4','بطاقاتي'],['lab','1f52c','المختبر'],['shop','1f6cd-fe0f','المتجر'],['plant','1f331','نبتتي']].map(([id,c,n],i) =>
    `<button class="c" id="${id}" style="--a:#fff;--b:${UNITS[(i+4)%8][3]};--d:${i*.08}s"><span>${img(c)}</span><b>${n}</b></button>`).join('')}</div>
  <h2>اختاري مغامرتك</h2><div class="g">${UNITS.map(([n,c,a,b],i) =>
    `<button class="c" data-u="${i}" style="--a:${a};--b:${b};--d:${i*.08}s"><span>${img(c)}</span><b>${n}</b><em>${[0,1,2].map(k=>`<span class="${k<(user.stars?.[n]||0)?'':'off'}">${img('2b50')}</span>`).join('')}</em></button>`).join('')}</div>
  <h2>أوسمتي</h2><div class="badges">${(user.awards||[]).map(k => AWARDS[k] ? `<div>${img(k)}<small>${AWARDS[k]}</small></div>` : '').join('')}${BADGES.map(([c,n,f])=>`<div class="${f(user)?'':'lock'}">${img(c)}<small>${n}</small></div>`).join('')}</div>
  <p style="text-align:center"><button class="link" id="ch">غيري الشخصية</button><button class="link" id="snd">${muted?'شغلي الصوت':'اكتمي الصوت'}</button>${user.guest ? '' : '<button class="link" id="pw">تغيير الرقم السري</button>'}<button class="link" id="out">خروج</button></p>`);
  if ($('pw')) $('pw').onclick = () => passwordScreen(home);
  if ($('note')) $('note').onclick = () => { user.noteSeen = user.note.at; persist(); home(); };
  if (!greeted) { greeted = true; say('هلا فيك في منصة الألعاب'); }
  $('daily').onclick = () => quiz(today[0], 'daily');
  if ($('box')) $('box').onclick = openBox; $('album').onclick = albumScreen;
  $('ch').onclick = charScreen;
  $('snd').onclick = () => { muted = !muted; try { localStorage.setItem('njw-mute', muted ? '1' : ''); } catch {} home(); };
  $('out').onclick = logout;
  if ($('hw')) $('hw').onclick = () => quiz(hw.unit, 'hw');
  const need = f => () => user.guest ? toast('سجلي حساب عشان تلعبين مع البنات') : f();
  $('join').onclick = need(joinScreen); $('duel').onclick = need(duelScreen); $('top').onclick = need(boardScreen);
  $('rev').onclick = () => mistakes ? quiz(null, 'rev') : toast('ما عندك أخطاء، ممتازة!');
  $('map').onclick = mapScreen; $('lab').onclick = labScreen; $('shop').onclick = shopScreen; $('plant').onclick = plantScreen;
  on('[data-u]', b => pick(UNITS[b.dataset.u][0]));
}

function pick(unit){
  const u = UNITS.find(x => x[0] === unit);
  view(`<div class="card">${img(u[1],'big')}<h1>${unit}</h1><div class="lesson"><b>قبل ما تلعبين</b><p>${lessonOf(unit)}</p><button class="mini-b" id="les">اسمعي الشرح</button></div><p>وش تبين تلعبين؟</p>
    <button class="alt new" data-g="mc">اختاري الإجابة</button><button class="alt guest" data-g="tf">صح أو خطأ</button>
    <button class="alt pink" data-g="match">وصلي الإجابة</button><button class="alt sun" data-g="order">رتبي</button>
    <button class="alt violet" data-g="boss">زعيم الوحدة</button>${diagramsOf(unit).length ? '<button class="alt new" data-g="parts">سمي الأجزاء</button>' : ''}<br><button class="link" id="back">رجوع</button></div>`);
  theme(unit); $('les').onclick = () => speak(lessonOf(unit));
  if (heard.has(unit)) say(unit, 'وش تبين تلعبين؟'); else { heard.add(unit); say(unit, lessonOf(unit)); }
  on('[data-g]', b => ({mc:() => quiz(unit), tf:() => quiz(unit,'tf'), match:() => matchGame(unit), order:() => orderGame(unit), boss:() => quiz(unit,'boss'), parts:() => partsGame(unit)})[b.dataset.g]());
  $('back').onclick = home;
}

function finish(title, text, pts, extra = ''){
  setTimeout(() => say(title), 0);
  view(`<div class="card">${img('1f3c6','big')}<h1>${title}</h1><p>${text} وكسبتي ${ar(pts)} نقطة</p>${extra}<button class="go" id="h">الرئيسية</button></div>`);
  $('h').onclick = home;
}

function quiz(unit, mode){
  let set = mode === 'rev' ? bank().filter(q => user.wrong?.[q.id]) : bank().filter(q => q.unit === unit);
  set = fresh(set).slice(0, mode === 'boss' ? 8 : 5);
  if (!set.length) return toast('ما فيه أسئلة لهذا الدرس');
  if (mode === 'tf') set = set.map(q => { const yes = Math.random() < .5, shown = yes ? q.options[q.answer] : shuffle(q.options.filter((o,k) => k !== q.answer))[0];
    return { id:q.id, unit:q.unit, img:q.img, dia:q.dia, pic:q.pic, parts:[q.q, 'الإجابة', shown], after:['الجواب الصحيح', q.options[q.answer], ...(q.explain ? [q.explain] : [])], q: `${q.q} الإجابة: ${shown}`, options: ['صح','خطأ'], answer: yes ? 0 : 1, explain: `الجواب الصحيح: ${q.options[q.answer]}. ${q.explain || ''}` }; });
  else set = set.map(mix);
  let i = 0, right = 0, hearts = 3, earned = 0;
  const show = () => {
    const q = set[i];
    view(`<div class="card">${mode === 'boss' ? `<div class="boss" id="boss">${img('1f409','big')}</div><div class="bar"><s style="width:${100 - right/6*100}%"></s></div><p>${Array(hearts).fill(img('2764-fe0f','mini')).join('')}</p>` : ''}
      ${buddy()}<p>${esc(mode === 'rev' ? 'مراجعة أخطائي' : unit)} — سؤال ${ar(i+1)} من ${ar(set.length)}</p>${qArt(q)}<h1>${esc(q.q)}</h1><button class="link" id="say">اسمعي السؤال</button>
      ${q.options.map((o,k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}
      <p id="x"></p><button class="go" id="next" hidden>التالي</button><br><button class="link" id="back">رجوع</button></div>`);
    theme(q.unit || unit);
    const parts = q.parts || [q.q, ...q.options];
    $('say').onclick = () => speak(...parts); say(...parts);
    const opts = app.querySelectorAll('.opt');
    on('.opt', b => {
      const ok = +b.dataset.k === q.answer;
      opts.forEach(o => o.disabled = true); beep(ok); if (ok) confetti();
      opts[q.answer].classList.add('ok'); user.wrong ||= {}; seen(q.id); react(ok); track(ok);
      if (ok) { right++; earned += award(10); delete user.wrong[q.id]; }
      else { b.classList.add('no'); hearts--; user.wrong[q.id] = (user.wrong[q.id] || 0) + 1; }
      if ($('boss')) { $('boss').className = 'boss ' + (ok ? 'hit' : 'roar'); app.querySelector('.bar s').style.width = `${Math.max(0, 100 - right/6*100)}%`;
        app.querySelectorAll('.card .mini').forEach((h,k) => h.classList.toggle('lost', k >= hearts)); }
      persist();
      $('x').textContent = (ok ? 'أحسنتِ! ' : 'حاولي تتذكرين: ') + (q.explain || '');
      $('next').hidden = false;
      say(ok ? 'أحسنتِ!' : 'حاولي تتذكرين', ...(q.after || (q.explain ? [q.explain] : [])));
    });
    $('next').onclick = () => (mode === 'boss' && (hearts <= 0 || right >= 6)) || ++i >= set.length ? done() : show();
    $('back').onclick = home;
  };
  const done = () => {
    if (mode === 'boss') { const win = right >= 6; if (win) { earned += award(50); persist(); celebrate(); }
      return finish(win ? 'هزمتي الزعيم!' : 'الزعيم فاز هالمرة', `جاوبتي ${ar(right)} إجابات صح`, earned, win ? `<div class="boss down">${img('1f409','big')}</div>` : ''); }
    const n = right === set.length ? 3 : right >= set.length*.6 ? 2 : right ? 1 : 0;
    if (unit && n > (user.stars?.[unit]||0)) (user.stars ||= {})[unit] = n;
    if (mode === 'hw') user.hwDone = hw.key;
    let extra = n === 3 ? `<div class="stars">${[0,1,2].map(k => img('2b50','s'+k)).join('')}</div>` : '';
    if (mode === 'daily' && right >= 3 && user.chal !== today()) { user.chal = today(); earned += award(20); const c = giveCard(); if (c) extra += `<p>بطاقة التحدي</p>${cardHtml(c)}`; }
    persist(); if (n === 3) celebrate();
    finish(n === 3 ? 'ممتازة، كلها صح!' : 'خلصتي التحدي', `جاوبتي ${ar(right)} من ${ar(set.length)}`, earned, extra);
  };
  show();
}

function matchGame(unit){
  const set = [];
  for (const q of fresh(bank().filter(q => q.unit === unit && !hasArt(q)))) if (set.length < 4 && !set.some(s => s.options[s.answer] === q.options[q.answer])) set.push(q);
  let sel = null, left = set.length, tries = 0, earned = 0;
  view(`<div class="card">${buddy()}<h1>وصلي كل سؤال بإجابته</h1><p>اضغطي السؤال، وبعدين إجابته</p><div class="match"><div>${set.map((q,i) => `<button class="opt" data-q="${i}">${esc(q.q)}</button>`).join('')}</div>
    <div>${shuffle(set.map((q,i) => i)).map(i => `<button class="opt" data-a="${i}">${esc(set[i].options[set[i].answer])}</button>`).join('')}</div></div><button class="link" id="back">رجوع</button></div>`);
  theme(unit); $('back').onclick = home; say('وصلي كل سؤال بإجابته');
  on('[data-q]', b => { app.querySelectorAll('[data-q]').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; });
  on('[data-a]', b => {
    if (!sel) return toast('اختاري السؤال أول');
    const ok = sel.dataset.q === b.dataset.a; tries++; beep(ok); react(ok); track(ok);
    if (!ok) { b.classList.add('no'); return setTimeout(() => b.classList.remove('no'), 600); }
    for (const x of [sel,b]) { x.classList.remove('sel'); x.classList.add('ok'); x.disabled = true; }
    seen(set[b.dataset.a].id); sel = null; earned += award(10); persist();
    if (!--left) { confetti(); setTimeout(() => finish('وصلتيها كلها!', `بعدد ${ar(tries)} محاولات`, earned), 700); }
  });
}

function orderGame(unit){
  const [title, seq] = shuffle(SEQS[unit])[0]; let next = 0, miss = 0;
  view(`<div class="card">${buddy()}<h1>${title}</h1><p>اضغطي بالترتيب من الأول</p><ol id="done"></ol>${shuffle(seq).map(s => `<button class="opt">${s}</button>`).join('')}<button class="link" id="back">رجوع</button></div>`);
  theme(unit); $('back').onclick = home; say(title);
  on('.opt', b => {
    const ok = b.textContent === seq[next]; beep(ok); react(ok);
    if (!ok) { miss++; b.classList.add('no'); return setTimeout(() => b.classList.remove('no'), 600); }
    b.remove(); $('done').insertAdjacentHTML('beforeend', `<li>${seq[next++]}</li>`);
    if (next === seq.length) { const pts = award(miss ? 20 : 30); persist(); confetti(); setTimeout(() => finish('ترتيب صحيح!', `${miss ? `بعدد ${ar(miss)} أخطاء` : 'بدون أي خطأ'}`, pts), 900); }
  });
}

async function boardScreen(all = false){
  view(`<div class="card"><p>لحظة...</p></div>`);
  let rows; try { rows = (await store.list('board')).filter(r => all || !user.cls || r.cls === user.cls).sort((a,b) => b.points - a.points).slice(0,10); } catch { home(); return toast('تعذر تحميل اللوحة'); }
  view(`<div class="card">${img('1f451','big')}<h1>لوحة الشرف</h1>${user.cls ? `<button class="link" id="all">${all ? 'فصلي فقط' : 'كل الفصول'}</button>` : ''}${rows.map((r,i) => `<div class="row">${ar(i+1)} ${face(r.char,'av')}<b>${esc(r.name)}</b><span>${ar(r.points)} نقطة</span></div>`).join('') || '<p>لسا ما فيه أحد</p>'}<button class="go" id="h">الرئيسية</button></div>`);
  $('h').onclick = home; if ($('all')) $('all').onclick = () => boardScreen(!all);
}
