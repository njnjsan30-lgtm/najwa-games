(() => {
const app = document.getElementById('app');
const UNITS = [
  ['الخلايا والمخلوقات الحية','1f9a0','#b8f28a','#57c84d'],
  ['جسم الإنسان والصحة','1fac0','#ffc1cf','#ff6f91'],
  ['الأنظمة البيئية','1f33f','#a8f0d8','#20bf8f'],
  ['الأرض ومواردها','1f30d','#ffd9a0','#ff9f43'],
  ['الطقس والمناخ ودورة الماء','26c5','#bfe6ff','#3fa9f5'],
  ['الفضاء','1f680','#d5c5ff','#8c6bf5'],
  ['المادة وتغيراتها','1f9ea','#ffc8f0','#e75cc0'],
  ['القوى والطاقة','26a1','#fff0a0','#f5b800']];
const CHARS = ['g1','g2','g3','g4','g5','g6'];
const RESERVED = ['sola'];
const src = c => (window.ASSETS && window.ASSETS[c]) || (CHARS.includes(c) ? `assets/chars/${c}.png` : `assets/icons/${c}.webp`);
const img = (c, cls='') => `<img class="${cls}" alt="" src="${src(c)}">`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ar = n => n.toLocaleString('ar-SA');
const shuffle = a => { a = [...a]; for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
let user = null, questions = [], store, muted = false, ac;
function beep(ok){ if (muted) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)();
  (ok ? [660,880,1175] : [300,220]).forEach((f,i) => { const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+i*.11;
    o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.2); }); } catch {} }
function speak(text){ try { speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='ar-SA'; speechSynthesis.speak(u); } catch {} }
function confetti(){ for (let k=0;k<36;k++){ const e=document.createElement('u'); e.style.cssText=`left:${Math.random()*100}%;background:hsl(${k*47},90%,62%);animation-delay:${Math.random()*.4}s`; document.body.append(e); setTimeout(()=>e.remove(),2200); } }
const floats = () => `<div class="float">${['1f680','1f9a0','1f30d','1fac0','1f308','1f52c'].map((c,i)=>img(c,'f'+i)).join('')}</div>`;
const BADGES = [['1f3af','أول إجابة',u=>u.points>=10],['1f525','٥٠ نقطة',u=>u.points>=50],['1f4a1','٢٠٠ نقطة',u=>u.points>=200],
  ['1f3c5','درس بثلاث نجوم',u=>Object.values(u.stars||{}).includes(3)],['1f48e','خمسمية نقطة',u=>u.points>=500],['1f947','نجوم كل الدروس',u=>Object.keys(u.stars||{}).length===UNITS.length]];

// وضع التجربة: يحفظ على الجهاز فقط
function localStore(){
  let mem = {};
  const load = () => { try { return JSON.parse(localStorage.getItem('njw') || '{}'); } catch { return mem; } };
  const save = d => { mem = d; try { localStorage.setItem('njw', JSON.stringify(d)); } catch {} };
  const hash = s => [...s].reduce((h,c) => (h*31 + c.codePointAt(0)) | 0, 7);
  return {
    async signup(name, pass){ const d=load(); d.users ||= {}; if (d.users[name]) throw 'الاسم مستخدم، اختاري غيره';
      d.users[name]={name, h:hash(pass), points:0, char:null}; d.me=name; save(d); return d.users[name]; },
    async login(name, pass){ const d=load(), u=d.users?.[name]; if (!u || u.h!==hash(pass)) throw 'الاسم أو الرقم السري غير صحيح';
      d.me=name; save(d); return u; },
    async current(){ const d=load(); return d.users?.[d.me] || null; },
    async save(u){ const d=load(); d.users[u.name]=u; save(d); },
    async logout(){ const d=load(); delete d.me; save(d); }
  };
}

async function fireStore(cfg){
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [A, Au, F] = await Promise.all(['app','auth','firestore'].map(m => import(`${base}firebase-${m}.js`)));
  const fb = A.initializeApp(cfg), auth = Au.getAuth(fb), db = F.getFirestore(fb);
  const mail = n => 'u' + [...new TextEncoder().encode(n)].map(b => b.toString(16).padStart(2,'0')).join('') + '@najwa-games.app';
  const ref = () => F.doc(db, 'users', auth.currentUser.uid);
  const read = async () => (await F.getDoc(ref())).data();
  const msg = e => ({'auth/email-already-in-use':'الاسم مستخدم، اختاري غيره','auth/invalid-credential':'الاسم أو الرقم السري غير صحيح',
    'auth/too-many-requests':'محاولات كثيرة، انتظري شوي'}[e.code] || 'تعذر الاتصال، حاولي مرة ثانية');
  return {
    async signup(name, pass){ try { await Au.createUserWithEmailAndPassword(auth, mail(name), pass);
      const u={name, points:0, char:null}; await F.setDoc(ref(), u); return u; } catch(e){ throw msg(e); } },
    async login(name, pass){ try { await Au.signInWithEmailAndPassword(auth, mail(name), pass);
      return (await read()) || {name, points:0, char:null}; } catch(e){ throw msg(e); } },
    async current(){ await auth.authStateReady(); return auth.currentUser ? (await read()) || null : null; },
    async save(u){ await F.setDoc(ref(), u); },
    async logout(){ await Au.signOut(auth); }
  };
}

const persist = () => { if (user && !user.guest) store.save(user).catch(() => alert('ما انحفظت النقاط، تأكدي من الإنترنت')); };

function authScreen(signup=false){
  app.innerHTML = `${floats()}
    <section class="h hero">${img('g1','girl')}<div><b>منصة الألعاب</b><p>لطالبات المعلمة نجوى الحريصي</p></div>${img('1f9ea','rk')}</section>
    <div class="card form"><h1>${signup ? 'يلا نسوي حسابك' : 'هلا فيك!'}</h1>
    <input id="n" placeholder="اسم المستخدم" maxlength="15" autocomplete="username">
    <input id="p" type="password" placeholder="الرقم السري (6 خانات أو أكثر)" autocomplete="${signup?'new-password':'current-password'}">
    ${signup ? '<p>لا تكتبين اسمك الكامل ولا رقم جوالك</p>' : ''}
    <p class="err" id="e"></p><button class="go" id="ok">${signup?'سجليني':'دخول'}</button>
    <button class="alt new" id="sw">${signup?'عندي حساب':'حساب جديد'}</button><button class="alt guest" id="guest">دخول كضيفة</button></div>`;
  const $ = id => document.getElementById(id);
  $('sw').onclick = () => authScreen(!signup);
  $('guest').onclick = () => { user={name:'ضيفة',points:0,char:CHARS[0],guest:true}; home(); };
  $('ok').onclick = async () => {
    const name = $('n').value.trim().toLowerCase(), pass = $('p').value;
    if (name.length < 3) return $('e').textContent = 'الاسم 3 أحرف على الأقل';
    if (pass.length < 6) return $('e').textContent = 'الرقم السري 6 خانات على الأقل';
    if (signup && RESERVED.includes(name)) return $('e').textContent = 'هذا الاسم محجوز';
    $('ok').disabled = true;
    try { user = await (signup ? store.signup(name,pass) : store.login(name,pass)); CHARS.includes(user.char) ? home() : charScreen(); }
    catch(e){ $('e').textContent = typeof e === 'string' ? e : 'صار خطأ، حاولي مرة ثانية'; $('ok').disabled = false; }
  };
  $('p').onkeydown = e => { if (e.key === 'Enter') $('ok').click(); };
}

function charScreen(){
  app.innerHTML = `${floats()}<div class="card"><h1>اختاري شخصيتك</h1><div class="chars">${CHARS.map((c,i) =>
    `<button class="c" data-c="${c}" style="--a:${UNITS[i][2]};--b:${UNITS[i][3]};--d:${i*.1}s"><span>${img(c)}</span></button>`).join('')}</div></div>`;
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { user.char=b.dataset.c; persist(); home(); });
}

function home(){
  const day = Math.floor((Date.now() + 3*3600e3) / 864e5), today = UNITS[day % UNITS.length];
  const level = Math.floor(user.points/100)+1, got = user.points%100;
  app.innerHTML = `${floats()}<header>${img('1f9ea')}<div><b>منصة الألعاب</b><p>لطالبات المعلمة نجوى الحريصي</p></div><span class="p">${img('2b50')}${ar(user.points)}</span></header>
  <section class="h">${img(user.char,'girl')}<div><b>هلا ${esc(user.name)}!</b><p>تحدي اليوم: ${today[0]}</p><button class="go" id="daily">ابدئي</button></div>${img(today[1],'rk')}</section>
  <div class="lv"><b>المستوى ${ar(level)}</b><div class="bar"><s style="width:${got}%"></s></div><small>باقي ${ar(100-got)} نقطة</small></div>
  <h2>اختاري مغامرتك</h2><div class="g">${UNITS.map(([n,c,a,b],i) =>
    `<button class="c" data-u="${i}" style="--a:${a};--b:${b};--d:${i*.08}s"><span>${img(c)}</span><b>${n}</b><em>${[0,1,2].map(k=>`<span class="${k<(user.stars?.[n]||0)?'':'off'}">${img('2b50')}</span>`).join('')}</em></button>`).join('')}</div>
  <h2>أوسمتي</h2><div class="badges">${BADGES.map(([c,n,f])=>`<div class="${f(user)?'':'lock'}">${img(c)}<small>${n}</small></div>`).join('')}</div>
  <p style="text-align:center"><button class="link" id="ch">غيري الشخصية</button><button class="link" id="snd">${muted?'شغلي الصوت':'اكتمي الصوت'}</button><button class="link" id="out">خروج</button></p>`;
  document.getElementById('daily').onclick = () => pick(today[0]);
  document.getElementById('ch').onclick = charScreen;
  document.getElementById('snd').onclick = () => { muted = !muted; home(); };
  document.getElementById('out').onclick = async () => { if (!user.guest) await store.logout(); user=null; authScreen(); };
  app.querySelectorAll('[data-u]').forEach(b => b.onclick = () => pick(UNITS[b.dataset.u][0]));
}

function pick(unit){
  const u = UNITS.find(x => x[0] === unit);
  app.innerHTML = `${floats()}<div class="card">${img(u[1],'girl')}<h1>${unit}</h1><p>وش تبين تلعبين؟</p>
    <button class="alt new" id="a">اختاري الإجابة</button><button class="alt guest" id="b">صح أو خطأ</button><button class="link" id="back">رجوع</button></div>`;
  document.getElementById('a').onclick = () => quiz(unit);
  document.getElementById('b').onclick = () => quiz(unit, true);
  document.getElementById('back').onclick = home;
}

function quiz(unit, tf){
  let set = shuffle(questions.filter(q => q.unit === unit)).slice(0,5);
  if (tf) set = set.map(q => { const yes = Math.random() < .5, shown = yes ? q.options[q.answer] : shuffle(q.options.filter((o,k) => k !== q.answer))[0];
    return { q: `${q.q} الإجابة: ${shown}`, options: ['صح','خطأ'], answer: yes ? 0 : 1, explain: `الجواب الصحيح: ${q.options[q.answer]}. ${q.explain}` }; });
  let i = 0, right = 0;
  const show = () => {
    const q = set[i];
    app.innerHTML = `<div class="card"><p>${unit} — سؤال ${ar(i+1)} من ${ar(set.length)}</p><h1>${esc(q.q)}</h1><button class="link" id="say">اسمعي السؤال</button>
      ${q.options.map((o,k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}
      <p id="x"></p><button class="go" id="next" hidden>التالي</button><br><button class="link" id="back">رجوع</button></div>`;
    const opts = app.querySelectorAll('.opt');
    document.getElementById('say').onclick = () => speak(tf ? q.q : `${q.q} ${q.options.join('، ')}`);
    opts.forEach(b => b.onclick = () => {
      const ok = +b.dataset.k === q.answer;
      opts.forEach(o => o.disabled = true); beep(ok); if (ok) confetti();
      opts[q.answer].classList.add('ok'); if (!ok) b.classList.add('no'); else { right++; user.points += 10; persist(); }
      document.getElementById('x').textContent = (ok ? 'أحسنتِ! ' : 'حاولي تتذكرين: ') + q.explain;
      document.getElementById('next').hidden = false;
    });
    document.getElementById('next').onclick = () => ++i < set.length ? show() : done();
    document.getElementById('back').onclick = home;
  };
  const done = () => {
    const n = right===5 ? 3 : right>=3 ? 2 : right ? 1 : 0;
    if (n > (user.stars?.[unit]||0)) { (user.stars ||= {})[unit] = n; persist(); }
    if (n === 3) confetti();
    app.innerHTML = `<div class="card">${img('1f3c6','girl')}<h1>${right===set.length?'ممتازة، كلها صح!':'خلصتي التحدي'}</h1>
      <p>جاوبتي ${ar(right)} من ${ar(set.length)} وكسبتي ${ar(right*10)} نقطة</p><button class="go" id="h">الرئيسية</button></div>`;
    document.getElementById('h').onclick = home;
  };
  show();
}

(async () => {
  try {
    questions = window.QUESTIONS || await (await fetch('data/questions.json')).json();
    store = window.FIREBASE_CONFIG ? await fireStore(window.FIREBASE_CONFIG) : localStore();
    user = await store.current();
    user ? (CHARS.includes(user.char) ? home() : charScreen()) : authScreen();
  } catch { app.innerHTML = '<div class="card">تعذر تحميل المنصة، تأكدي من الإنترنت وحدثي الصفحة</div>'; }
})();
})();
