// لوحة المعلمة
function tShell(title, body){
  view(`<header>${img('1f451')}<div><b>لوحة المعلمة</b><p>${title}</p></div></header><div class="card">${body}<br><button class="link" id="back">رجوع</button></div>`);
  $('back').onclick = teacherHome;
}

function teacherHome(){
  user = null;
  view(`<header>${img('1f451')}<div><b>لوحة المعلمة</b><p>أهلاً أستاذة نجوى</p></div></header><div class="g" style="margin-top:22px">${[['st','1f467','الطالبات'],['lv','1f91d','تحدي الفصل'],['qs','1f4da','الأسئلة'],['hwk','1f4dd','الواجب'],['rp','1f4a1','تقرير الأخطاء'],['wk','1f4ca','التقرير الأسبوعي'],['wh','1f3a1','عجلة الأسماء'],['cl','1f3eb','الفصول'],['ms','1f48c','رسائل وأوسمة'],['qr','1f4f2','بطاقات الدخول']].map(([id,c,n],i) =>
    `<button class="c" id="${id}" style="--a:${UNITS[i%8][2]};--b:${UNITS[i%8][3]};--d:${i*.08}s"><span>${img(id === 'st' ? 'g1' : c)}</span><b>${n}</b></button>`).join('')}</div>
    <p style="text-align:center"><button class="link" id="pw">تغيير كلمة المرور</button><button class="link" id="out">خروج</button></p>`);
  $('st').onclick = tStudents; $('lv').onclick = tLive; $('qs').onclick = tQuestions; $('hwk').onclick = () => tHomework(); $('rp').onclick = tReport; $('out').onclick = logout;
  $('wk').onclick = () => tWeekly(); $('wh').onclick = () => tWheel(); $('cl').onclick = tClasses; $('ms').onclick = tMessages; $('qr').onclick = () => tCards();
  $('pw').onclick = () => passwordScreen(teacherHome);
}

const students = async () => (await store.list('users')).filter(u => !u.deleted).sort((a,b) => b.points - a.points);
const safe = f => async (...a) => { try { await f(...a); } catch { toast('تعذر الاتصال، تأكدي من الإنترنت وقواعد الحماية'); } };

const tStudents = safe(async () => {
  const list = await students(), homework = await homeworkOf();
  tShell(`عدد الطالبات: ${ar(list.length)}`, `${list.map(s => `<div class="row">${face(s.char,'av')}<b>${esc(s.name)}</b><span>${ar(s.points)} نقطة، ${ar(Object.values(s.stars||{}).reduce((a,b)=>a+b,0))} نجمة${homework(s)?.key && s.hwDone === homework(s).key ? '، حلت الواجب' : ''}</span>
      ${classes.length ? `<select class="small" data-cls="${s.id}">${classOptions(s.cls, 'بدون فصل')}</select>` : ''}
      <button class="mini-b" data-cert="${s.id}">شهادة</button><button class="mini-b red" data-del="${s.id}">حذف</button></div>`).join('') || '<p>ما سجلت أي طالبة</p>'}
    ${list.length > 1 ? `<h2>طالبة نست الرقم السري؟</h2><p>خليها تسوي حساب جديد، وبعدين انقلي نقاطها له</p><select id="from">${list.map(s => `<option value="${s.id}">القديم: ${esc(s.name)}</option>`).join('')}</select><select id="to">${list.map(s => `<option value="${s.id}">الجديد: ${esc(s.name)}</option>`).join('')}</select><button class="go" id="move">انقلي</button>` : ''}`);
  const find = id => list.find(s => s.id === id);
  on('[data-cert]', b => certificate(find(b.dataset.cert)));
  app.querySelectorAll('[data-cls]').forEach(sel => sel.onchange = safe(async () => { const s = find(sel.dataset.cls); s.cls = sel.value;
    await store.patch(`users/${s.id}`, {cls:s.cls}); await store.set(`board/${s.id}`, {name:s.name, char:s.char, points:s.points, cls:s.cls}); toast('انحفظ'); }));
  on('[data-del]', safe(async b => { const s = find(b.dataset.del); if (!confirm(`تحذفين حساب ${s.name}؟ ما يمديك ترجعينه`)) return;
    await store.set(`users/${s.id}`, {name:s.name, points:0, deleted:true}); await store.del(`board/${s.id}`); tStudents(); }));
  if ($('move')) $('move').onclick = safe(async () => {
    const a = find($('from').value), b = find($('to').value);
    if (a.id === b.id) return toast('اختاري حسابين مختلفين');
    if (!confirm(`أنقل نقاط ${a.name} إلى ${b.name} وأقفل القديم؟`)) return;
    const points = a.points + b.points;
    await store.patch(`users/${b.id}`, {points, stars:{...b.stars, ...a.stars}, wrong:{...b.wrong, ...a.wrong}, spent:(a.spent||0)+(b.spent||0), items:[...new Set([...(a.items||[]), ...(b.items||[])])], cards:[...new Set([...(a.cards||[]), ...(b.cards||[])])], awards:[...new Set([...(a.awards||[]), ...(b.awards||[])])], cls:b.cls || a.cls || ''});
    await store.set(`board/${b.id}`, {name:b.name, char:b.char, points, cls:b.cls || a.cls || ''});
    await store.set(`users/${a.id}`, {name:a.name, points:0, deleted:true}); await store.del(`board/${a.id}`); tStudents();
  });
});

function certificate(s){
  view(`<div class="card cert">${img('1f3c5','big')}<h1>شهادة تقدير</h1><p>تمنح للطالبة المتميزة</p><h2>${esc(s.name)}</h2><p>لتفوقها في منصة الألعاب العلمية بمجموع ${ar(s.points)} نقطة</p><p><b>المعلمة نجوى الحريصي</b></p></div>
    <p style="text-align:center" class="noprint"><button class="go" id="pr">اطبعي</button><button class="link" id="back">رجوع</button></p>`);
  $('pr').onclick = () => print(); $('back').onclick = tStudents;
}

function tLive(){
  tShell('تحدي الفصل', `<select id="u">${unitOptions()}</select><select id="m"><option value="class">${MODES.class}</option><option value="teams">${MODES.teams}</option></select>
    <label><input type="checkbox" id="tm"> مؤقت ٢٠ ثانية ونقاط للأسرع</label><label><input type="checkbox" id="rc"> سباق على السبورة</label><button class="go" id="mk">افتحي الغرفة</button>`);
  $('mk').onclick = () => createRoom($('u').value, $('m').value, {timer:$('tm').checked, race:$('rc').checked});
}

// تصغير الصورة قبل الحفظ
async function shrink(file){
  const url = URL.createObjectURL(file), i = new Image();
  await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = url; });
  const k = Math.min(1, 520 / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.round(i.width*k); c.height = Math.round(i.height*k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(i,0,0,c.width,c.height);
  URL.revokeObjectURL(url); return c.toDataURL('image/jpeg', .72);
}

const tQuestions = safe(async () => {
  await loadShared();
  tShell(`أسئلتك: ${ar(custom.length)} — الأساسية: ${ar(base.length)}`, `<h2>أضيفي أسئلة</h2><select id="u">${UNITS.map(u => `<option>${u[0]}</option>`).join('')}</select>
    <p>كل سؤال في سطر، بهذا الترتيب:<br><b>السؤال | الإجابة الصحيحة | خطأ | خطأ | خطأ</b></p><textarea id="t" rows="6"></textarea><button class="go" id="add">أضيفي</button>
    <h2>سؤال بصورة</h2><p>اختاري صورة بدون وجوه أو أسماء طالبات</p><input id="f" type="file" accept="image/*"><input id="pq" placeholder="السؤال" maxlength="120"><input id="pc" placeholder="الإجابة الصحيحة" maxlength="60">${[1,2,3].map(k => `<input id="pw${k}" placeholder="إجابة خطأ${k > 1 ? ' (اختياري)' : ''}" maxlength="60">`).join('')}<button class="go" id="addp">أضيفي السؤال بالصورة</button>
    ${custom.map(q => `<div class="row"><b>${esc(q.q)}</b><span>${esc(q.options[q.answer])}</span><button class="mini-b red" data-del="${esc(q.id)}">حذف</button></div>`).join('')}`);
  $('add').onclick = safe(async () => {
    const lines = $('t').value.split('\n').map(l => l.trim()).filter(Boolean), unit = $('u').value;
    const rows = lines.map(l => l.split('|').map(x => x.trim()));
    const bad = rows.findIndex(r => r.length < 3 || r.length > 5 || r.some(x => !x) || new Set(r.slice(1)).size !== r.length-1);
    if (!rows.length || bad >= 0) return toast(rows.length ? `راجعي السطر ${ar(bad+1)}` : 'اكتبي سؤال أول');
    for (const [k,[q,c,...w]] of rows.entries()) { const options = shuffle([c,...w]);
      await store.set(`questions/c${Date.now()}_${k}`, {unit, q, options, answer:options.indexOf(c), explain:''}); }
    toast('انضافت'); tQuestions();
  });
  $('addp').onclick = safe(async () => {
    const file = $('f').files[0], q = $('pq').value.trim(), c = $('pc').value.trim(), w = [1,2,3].map(k => $('pw'+k).value.trim()).filter(Boolean);
    if (!file || !q || !c || !w.length) return toast('اختاري صورة واكتبي السؤال وإجابتين على الأقل');
    if (new Set([c,...w]).size !== w.length+1) return toast('فيه إجابتين متشابهة');
    let pic; try { pic = await shrink(file); } catch { return toast('ما قدرت أقرأ الصورة، جربي صورة ثانية'); }
    const options = shuffle([c,...w]);
    await store.set(`questions/c${Date.now()}`, {unit:$('u').value, q, options, answer:options.indexOf(c), explain:'', pic});
    toast('انضافت'); tQuestions();
  });
  on('[data-del]', safe(async b => { await store.del(`questions/${b.dataset.del}`); tQuestions(); }));
});

const tHomework = safe(async (cls = '') => {
  const path = cls ? `config/hw_${cls}` : 'config/class', cur = await store.get(path);
  tShell(cur?.unit ? `الواجب الحالي: ${esc(cur.unit)}` : 'ما فيه واجب حالياً', `${classes.length ? `<p>لمين الواجب؟</p><select id="c">${classOptions(cls, 'كل الطالبات')}</select>` : ''}<select id="u">${UNITS.map(u => `<option>${u[0]}</option>`).join('')}</select><p>آخر موعد</p><input id="d" type="date"><button class="go" id="ok">أرسلي الواجب</button>${cur?.unit ? '<br><button class="link" id="rm">إلغاء الواجب</button>' : ''}`);
  if ($('c')) $('c').onchange = () => tHomework($('c').value);
  const send = safe(async v => { await store.set(path, v); if (!cls) hw = v; if (v.unit) toast('وصل الواجب'); tHomework(cls); });
  $('ok').onclick = () => send({unit:$('u').value, due:$('d').value, key:String(Date.now())});
  if ($('rm')) $('rm').onclick = () => send({});
});

const tReport = safe(async () => {
  const total = {};
  (await students()).forEach(s => Object.entries(s.wrong || {}).forEach(([id,n]) => total[id] = (total[id]||0) + n));
  const top = Object.entries(total).map(([id,n]) => [bank().find(q => String(q.id) === id), n]).filter(([q]) => q).sort((a,b) => b[1]-a[1]).slice(0,10);
  tShell('أكثر الأسئلة اللي يغلطون فيها', top.map(([q,n]) => `<div class="row"><b>${esc(q.q)}</b><span>${esc(q.unit)} — ${ar(n)} أخطاء</span></div>`).join('') || '<p>ما فيه أخطاء للحين</p>');
});

// الفصول
const classOptions = (sel, none) => `<option value="">${none}</option>${classes.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}`;
const className = id => classes.find(c => c.id === id)?.name || '';
const inClass = (list, cls) => cls ? list.filter(s => s.cls === cls) : list;
async function homeworkOf(){
  const all = await store.get('config/class'), by = {};
  for (const c of classes) by[c.id] = await store.get(`config/hw_${c.id}`);
  return s => by[s.cls]?.unit ? by[s.cls] : all;
}
function tClasses(){
  tShell('الفصول', `<p>أضيفي فصل، وبعدين من صفحة الطالبات حددي فصل كل طالبة. كل فصل له واجبه ولوحة شرفه</p><input id="n" maxlength="20" placeholder="اسم الفصل"><button class="go" id="add">أضيفي</button>
    ${classes.map(c => `<div class="row"><b>${esc(c.name)}</b><button class="mini-b red" data-rm="${c.id}">حذف</button></div>`).join('')}`);
  const save = safe(async list => { await store.set('config/classes', {list}); classes = list; tClasses(); });
  $('add').onclick = () => { const name = $('n').value.trim(); if (name) save([...classes, {id:'c' + Date.now(), name}]); };
  on('[data-rm]', b => confirm('تحذفين الفصل؟ حسابات الطالبات تبقى') && save(classes.filter(c => c.id !== b.dataset.rm)));
}
const classPicker = cls => classes.length ? `<select id="c" class="noprint">${classOptions(cls, 'كل الفصول')}</select>` : '';

const tWeekly = safe(async (cls = '') => {
  const list = inClass(await students(), cls), homework = await homeworkOf();
  const now = Math.floor((Date.now() + 3*3600e3) / 864e5);
  const rows = list.map(s => { const w = Object.entries(s.log || {}).filter(([d]) => now - d < 7).reduce((t,[,v]) => ({n:t.n+v.n, c:t.c+v.c, p:t.p+v.p}), {n:0,c:0,p:0});
    return {s, ...w}; }).sort((a,b) => b.p - a.p);
  tShell('التقرير الأسبوعي', `${classPicker(cls)}<p>آخر ٧ أيام، حتى ${new Date().toLocaleDateString('ar-SA-u-ca-gregory')}${cls ? ` — ${esc(className(cls))}` : ''}</p>
    <div class="table"><table><tr><th>الطالبة</th><th>نقاط الأسبوع</th><th>الإجابات</th><th>الصح</th><th>الواجب</th></tr>${rows.map(r => `<tr><td>${esc(r.s.name)}</td><td>${ar(r.p)}</td><td>${ar(r.n)}</td><td>${r.n ? ar(Math.round(r.c / r.n * 100)) + '٪' : '—'}</td><td>${homework(r.s)?.unit ? (r.s.hwDone === homework(r.s).key ? 'حلته' : 'لا') : '—'}</td></tr>`).join('')}</table></div>
    <p>شارك هذا الأسبوع ${ar(rows.filter(r => r.n || r.p).length)} من ${ar(rows.length)}</p><button class="go noprint" id="pr">اطبعي</button>`);
  if ($('c')) $('c').onchange = () => tWeekly($('c').value);
  $('pr').onclick = () => print();
});

const tWheel = safe(async (cls = '') => {
  let names = inClass(await students(), cls).map(s => s.name), turn = 0, busy = false;
  tShell('عجلة الأسماء', `${classPicker(cls)}<div class="wheelbox"><i class="pin"></i><div id="wheel"></div></div><h2 id="who">&nbsp;</h2><button class="go" id="spin">لفي</button><label><input type="checkbox" id="once" checked> لا تكررين نفس الاسم</label>`);
  if ($('c')) $('c').onchange = () => tWheel($('c').value);
  const wheel = $('wheel');
  const draw = () => { const a = 360 / (names.length || 1);
    wheel.style.transition = 'none'; turn %= 360; wheel.style.transform = `rotate(${turn}deg)`;
    wheel.style.background = `conic-gradient(${names.map((n,i) => `${UNITS[(i === names.length-1 && i % 8 === 0) ? 3 : i % 8][2]} ${i*a}deg ${(i+1)*a}deg`).join(',') || '#eee 0 360deg'})`;
    wheel.innerHTML = names.map((n,i) => `<span style="transform:rotate(${(i+.5)*a - 90}deg)">${esc(n)}</span>`).join(''); };
  draw();
  $('spin').onclick = () => {
    if (busy) return; if (!names.length) return toast('ما فيه أسماء');
    busy = true; $('who').innerHTML = '&nbsp;';
    const i = Math.floor(Math.random() * names.length), a = 360 / names.length, name = names[i];
    void wheel.offsetWidth; wheel.style.transition = 'transform 3.5s cubic-bezier(.15,.8,.15,1)';
    turn += 1800 + ((90 - (i+.5)*a - turn % 360) % 360 + 360) % 360; wheel.style.transform = `rotate(${turn}deg)`;
    setTimeout(() => { if (!wheel.isConnected) return; $('who').textContent = name; celebrate(); busy = false;
      if ($('once').checked) { names.splice(i,1); setTimeout(() => { if (wheel.isConnected && !busy) draw(); }, 2500); } }, 3600);
  };
});

const tMessages = safe(async () => {
  const list = await students();
  if (!list.length) return toast('ما سجلت أي طالبة');
  tShell('رسائل تشجيع وأوسمة', `<select id="s">${list.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
    <div>${['أحسنتِ، استمري!','فخورة فيك','تقدمك واضح هذا الأسبوع','راجعي درسك وأنا متأكدة إنك تقدرين'].map(t => `<button class="mini-b" data-q="${t}">${t}</button>`).join(' ')}</div>
    <textarea id="t" rows="3" maxlength="150" placeholder="اكتبي رسالتك"></textarea><select id="b"><option value="">بدون وسام</option>${Object.entries(AWARDS).map(([k,n]) => `<option value="${k}">وسام ${n}</option>`).join('')}</select><button class="go" id="ok">أرسلي</button><p>تظهر للطالبة أول ما تفتح المنصة</p>`);
  on('[data-q]', b => $('t').value = b.dataset.q);
  $('ok').onclick = safe(async () => {
    const s = list.find(x => x.id === $('s').value), badge = $('b').value, text = $('t').value.trim() || (badge ? `حصلتي على وسام ${AWARDS[badge]}` : '');
    if (!text) return toast('اكتبي رسالة أو اختاري وسام');
    s.awards = badge ? [...new Set([...(s.awards||[]), badge])] : s.awards || [];
    await store.patch(`users/${s.id}`, {note:{text, badge, at:Date.now()}, awards:s.awards});
    $('t').value = ''; toast(`وصلت ${s.name}`);
  });
});

// بطاقات الدخول: الرمز يعبي اسم المستخدم فقط، والرقم السري تكتبه الطالبة
const tCards = safe(async (cls = '') => {
  const list = inClass(await students(), cls), url = location.href.split('#')[0];
  const code = name => { const q = qrcode(0, 'M'); q.addData(url + '#u=' + encodeURIComponent(name)); q.make(); return q.createSvgTag({cellSize:4, margin:8, scalable:true}); };
  tShell('بطاقات الدخول', `${classPicker(cls)}<p class="noprint">الطالبة تمسح الرمز بالكاميرا فينكتب اسمها، وتكتب رقمها السري بنفسها</p><div class="qrs">${list.map(s => `<div class="qr"><b>${esc(s.name)}</b>${code(s.name)}<small>منصة الألعاب — المعلمة نجوى الحريصي</small></div>`).join('') || '<p>ما فيه طالبات</p>'}</div><button class="go noprint" id="pr">اطبعي</button>`);
  if ($('c')) $('c').onchange = () => tCards($('c').value);
  $('pr').onclick = () => print();
});

(async () => {
  try {
    base = window.QUESTIONS || await (await fetch('data/questions.json')).json();
    store = window.FIREBASE_CONFIG ? await fireStore(window.FIREBASE_CONFIG) : localStore();
    voice = await fetch('audio/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    uid = await store.current();
    if (uid && cardName && !store.isTeacher() && (await store.get(`users/${uid}`))?.name !== cardName) { await store.logout(); uid = null; }
    if (uid) await enter(); else authScreen();
  } catch (e) { console.error(e); app.innerHTML = '<div class="card">تعذر تحميل المنصة، تأكدي من الإنترنت وحدثي الصفحة</div>'; }
})();
