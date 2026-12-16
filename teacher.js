// لوحة المعلمة
function tShell(title, body){
  view(`<header>${img('1f451')}<div><b>لوحة المعلمة</b><p>${title}</p></div></header><div class="card">${body}<br><button class="link" id="back">رجوع</button></div>`);
  $('back').onclick = teacherHome;
}

function teacherHome(){
  user = null;
  view(`<header>${img('1f451')}<div><b>لوحة المعلمة</b><p>أهلاً أستاذة نجوى</p></div></header><div class="g" style="margin-top:22px">${[['st','1f467','الطالبات'],['lv','1f91d','تحدي الفصل'],['qs','1f4da','الأسئلة'],['hwk','1f4dd','الواجب'],['rp','1f4a1','تقرير الأخطاء']].map(([id,c,n],i) =>
    `<button class="c" id="${id}" style="--a:${UNITS[i][2]};--b:${UNITS[i][3]};--d:${i*.08}s"><span>${img(id === 'st' ? 'g1' : c)}</span><b>${n}</b></button>`).join('')}</div>
    <p style="text-align:center"><button class="link" id="out">خروج</button></p>`);
  $('st').onclick = tStudents; $('lv').onclick = tLive; $('qs').onclick = tQuestions; $('hwk').onclick = tHomework; $('rp').onclick = tReport; $('out').onclick = logout;
}

const students = async () => (await store.list('users')).filter(u => !u.deleted).sort((a,b) => b.points - a.points);
const safe = f => async (...a) => { try { await f(...a); } catch { toast('تعذر الاتصال، تأكدي من الإنترنت وقواعد الحماية'); } };

const tStudents = safe(async () => {
  const list = await students();
  tShell(`عدد الطالبات: ${ar(list.length)}`, `${list.map(s => `<div class="row">${face(s.char,'av')}<b>${esc(s.name)}</b><span>${ar(s.points)} نقطة، ${ar(Object.values(s.stars||{}).reduce((a,b)=>a+b,0))} نجمة${hw?.key && s.hwDone === hw.key ? '، حلت الواجب' : ''}</span>
      <button class="mini-b" data-cert="${s.id}">شهادة</button><button class="mini-b red" data-del="${s.id}">حذف</button></div>`).join('') || '<p>ما سجلت أي طالبة</p>'}
    ${list.length > 1 ? `<h2>طالبة نست الرقم السري؟</h2><p>خليها تسوي حساب جديد، وبعدين انقلي نقاطها له</p><select id="from">${list.map(s => `<option value="${s.id}">القديم: ${esc(s.name)}</option>`).join('')}</select><select id="to">${list.map(s => `<option value="${s.id}">الجديد: ${esc(s.name)}</option>`).join('')}</select><button class="go" id="move">انقلي</button>` : ''}`);
  const find = id => list.find(s => s.id === id);
  on('[data-cert]', b => certificate(find(b.dataset.cert)));
  on('[data-del]', safe(async b => { const s = find(b.dataset.del); if (!confirm(`تحذفين حساب ${s.name}؟ ما يمديك ترجعينه`)) return;
    await store.set(`users/${s.id}`, {name:s.name, points:0, deleted:true}); await store.del(`board/${s.id}`); tStudents(); }));
  if ($('move')) $('move').onclick = safe(async () => {
    const a = find($('from').value), b = find($('to').value);
    if (a.id === b.id) return toast('اختاري حسابين مختلفين');
    if (!confirm(`أنقل نقاط ${a.name} إلى ${b.name} وأقفل القديم؟`)) return;
    const points = a.points + b.points;
    await store.patch(`users/${b.id}`, {points, stars:{...b.stars, ...a.stars}, wrong:{...b.wrong, ...a.wrong}, spent:(a.spent||0)+(b.spent||0), items:[...new Set([...(a.items||[]), ...(b.items||[])])], cards:[...new Set([...(a.cards||[]), ...(b.cards||[])])]});
    await store.set(`board/${b.id}`, {name:b.name, char:b.char, points});
    await store.set(`users/${a.id}`, {name:a.name, points:0, deleted:true}); await store.del(`board/${a.id}`); tStudents();
  });
});

function certificate(s){
  view(`<div class="card cert">${img('1f3c5','big')}<h1>شهادة تقدير</h1><p>تمنح للطالبة المتميزة</p><h2>${esc(s.name)}</h2><p>لتفوقها في منصة الألعاب العلمية بمجموع ${ar(s.points)} نقطة</p><p><b>المعلمة نجوى الحريصي</b></p></div>
    <p style="text-align:center" class="noprint"><button class="go" id="pr">اطبعي</button><button class="link" id="back">رجوع</button></p>`);
  $('pr').onclick = () => print(); $('back').onclick = tStudents;
}

function tLive(){
  tShell('تحدي الفصل', `<select id="u">${unitOptions()}</select><select id="m"><option value="class">${MODES.class}</option><option value="teams">${MODES.teams}</option></select><button class="go" id="mk">افتحي الغرفة</button>`);
  $('mk').onclick = () => createRoom($('u').value, $('m').value);
}

const tQuestions = safe(async () => {
  await loadShared();
  tShell(`أسئلتك: ${ar(custom.length)} — الأساسية: ${ar(base.length)}`, `<h2>أضيفي أسئلة</h2><select id="u">${UNITS.map(u => `<option>${u[0]}</option>`).join('')}</select>
    <p>كل سؤال في سطر، بهذا الترتيب:<br><b>السؤال | الإجابة الصحيحة | خطأ | خطأ | خطأ</b></p><textarea id="t" rows="6"></textarea><button class="go" id="add">أضيفي</button>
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
  on('[data-del]', safe(async b => { await store.del(`questions/${b.dataset.del}`); tQuestions(); }));
});

function tHomework(){
  tShell(hw?.unit ? `الواجب الحالي: ${esc(hw.unit)}` : 'ما فيه واجب حالياً', `<select id="u">${UNITS.map(u => `<option>${u[0]}</option>`).join('')}</select><p>آخر موعد</p><input id="d" type="date"><button class="go" id="ok">أرسلي الواجب</button>${hw?.unit ? '<br><button class="link" id="rm">إلغاء الواجب</button>' : ''}`);
  $('ok').onclick = safe(async () => { hw = {unit:$('u').value, due:$('d').value, key:String(Date.now())}; await store.set('config/class', hw); toast('وصل الواجب للطالبات'); tHomework(); });
  if ($('rm')) $('rm').onclick = safe(async () => { hw = {}; await store.set('config/class', hw); tHomework(); });
}

const tReport = safe(async () => {
  const total = {};
  (await students()).forEach(s => Object.entries(s.wrong || {}).forEach(([id,n]) => total[id] = (total[id]||0) + n));
  const top = Object.entries(total).map(([id,n]) => [bank().find(q => String(q.id) === id), n]).filter(([q]) => q).sort((a,b) => b[1]-a[1]).slice(0,10);
  tShell('أكثر الأسئلة اللي يغلطون فيها', top.map(([q,n]) => `<div class="row"><b>${esc(q.q)}</b><span>${esc(q.unit)} — ${ar(n)} أخطاء</span></div>`).join('') || '<p>ما فيه أخطاء للحين</p>');
});

(async () => {
  try {
    base = window.QUESTIONS || await (await fetch('data/questions.json')).json();
    store = window.FIREBASE_CONFIG ? await fireStore(window.FIREBASE_CONFIG) : localStore();
    voice = await fetch('audio/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    uid = await store.current();
    if (uid) await enter(); else authScreen();
  } catch (e) { console.error(e); app.innerHTML = '<div class="card">تعذر تحميل المنصة، تأكدي من الإنترنت وحدثي الصفحة</div>'; }
})();
