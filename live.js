// اللعب الجماعي: غرفة برمز
const MODES = {class:'كل وحدة لحالها', teams:'فرق', duel:'وحدة ضد وحدة'};
const unitOptions = () => `<option value="">كل الدروس</option>${UNITS.map(u => `<option>${u[0]}</option>`).join('')}`;

async function createRoom(unit, mode){
  const code = String(Math.floor(1000 + Math.random()*9000));
  const qs = shuffle(bank().filter(q => !unit || q.unit === unit)).slice(0,8).map(mix).map(q => ({q:q.q, options:q.options, answer:q.answer, explain:q.explain || ''}));
  if (!qs.length) return toast('ما فيه أسئلة');
  try {
    for (const p of await store.list(`rooms/${code}/players`).catch(() => [])) if (p.id === uid) await store.del(`rooms/${code}/players/${uid}`);
    await store.set(`rooms/${code}`, {host:uid, mode, qs, idx:0, state:'lobby', made:Date.now()});
  } catch { return toast('ما انفتحت الغرفة، حاولي مرة ثانية'); }
  if (mode === 'duel') await joinRoom(code); else hostRoom(code);
}

function duelScreen(){
  view(`<div class="card">${img('1f3ae','big')}<h1>تحدي صديقة</h1><select id="u">${unitOptions()}</select><button class="go" id="mk">سوي غرفة</button><br><button class="link" id="h">رجوع</button></div>`);
  $('mk').onclick = () => createRoom($('u').value, 'duel'); $('h').onclick = home;
}

function joinScreen(){
  view(`<div class="card form">${img('1f91d','big')}<h1>اكتبي رمز التحدي</h1><input id="c" inputmode="numeric" maxlength="4"><button class="go" id="ok">ادخلي</button><br><button class="link" id="h">رجوع</button></div>`);
  $('h').onclick = home;
  $('ok').onclick = () => joinRoom($('c').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

const scoreRows = (ps, mode) => {
  if (mode === 'teams') { const t = [0,1].map(k => ps.filter(p => p.team === k).reduce((s,p) => s + p.score, 0));
    return ['الفريق البنفسجي','الفريق الأخضر'].map((n,k) => `<div class="row"><b>${n}</b><span>${ar(t[k])}</span></div>`).join(''); }
  return [...ps].sort((a,b) => b.score - a.score).map((p,i) => `<div class="row">${ar(i+1)} ${face(p.char,'av')}<b>${esc(p.name)}</b><span>${ar(p.score)}</span></div>`).join('');
};

function hostRoom(code){
  let room = null, ps = [], heard = -1;
  const path = `rooms/${code}`, set = v => store.patch(path, v).catch(() => toast('تعذر الإرسال'));
  view('<div class="card">لحظة...</div>');
  const draw = () => {
    if (!room) return;
    const q = room.qs[room.idx], answered = ps.filter(p => p.last === room.idx).length;
    redraw(`<div class="card">${room.state === 'lobby' ? `<h1>رمز التحدي</h1><div class="code">${code}</div><p>دخلوا: ${ar(ps.length)}</p><div>${ps.map(p => `<span class="chip">${face(p.char,'av')}${esc(p.name)}</span>`).join('')}</div><button class="go" id="start">ابدئي</button>`
      : room.state === 'end' ? `${img('1f3c6','big')}<h1>النتيجة</h1>${scoreRows(ps, room.mode)}`
      : `<p>سؤال ${ar(room.idx+1)} من ${ar(room.qs.length)} — الرمز ${code}</p><h1>${esc(q.q)}</h1>${q.options.map((o,k) => `<div class="opt ${room.state === 'reveal' && k === q.answer ? 'ok' : ''}">${esc(o)}</div>`).join('')}
        <p>${room.state === 'reveal' ? esc(q.explain) : `جاوبوا ${ar(answered)} من ${ar(ps.length)}`}</p>
        ${room.state === 'reveal' ? scoreRows(ps, room.mode) + '<button class="go" id="next">التالي</button>' : '<button class="go" id="reveal">اكشفي الإجابة</button>'}`}
      <br><button class="link" id="h">خروج</button></div>`);
    if (room.state === 'q' && heard !== room.idx) { heard = room.idx; say(q.q, ...q.options); }
    if ($('start')) $('start').onclick = () => ps.length ? set({state:'q'}) : toast('ما دخل أحد للحين');
    if ($('reveal')) $('reveal').onclick = () => set({state:'reveal'});
    if ($('next')) $('next').onclick = () => set(room.idx+1 < room.qs.length ? {idx:room.idx+1, state:'q'} : {state:'end'});
    $('h').onclick = () => store.isTeacher() ? teacherHome() : home();
  };
  unsubs.push(store.watch(path, r => { room = r; draw(); }), store.watch(`${path}/players`, p => { ps = p.filter(x => x.made === room?.made); draw(); }));
}

async function joinRoom(code){
  if (!/^\d{4}$/.test(code)) return toast('الرمز أربعة أرقام');
  const path = `rooms/${code}`, mine = `${path}/players/${uid}`;
  let room, ps, me;
  try {
    room = await store.get(path);
    if (!room || room.state === 'end') return toast('ما فيه تحدي بهذا الرمز');
    ps = (await store.list(`${path}/players`)).filter(p => p.made === room.made);
    me = ps.find(p => p.id === uid);
    if (!me) {
      if (room.mode === 'duel' && ps.length >= 2) return toast('الغرفة مليانة');
      me = {name:user.name, char:user.char, score:0, last:-1, team:ps.length % 2, made:room.made};
      await store.set(mine, me);
    }
  } catch { return toast('تعذر الدخول، حاولي مرة ثانية'); }
  const host = room.host === uid; let shown = '', paid = false;
  view('<div class="card">لحظة...</div>');
  const set = v => store.patch(path, v).catch(() => toast('تعذر الإرسال'));
  const draw = () => {
    if (!room) return;
    const key = `${room.state}-${room.idx}-${me.last}-${room.state === 'q' ? '' : ps.map(p => p.name + p.score).join()}-${host ? ps.length + '.' + ps.filter(p => p.last === room.idx).length : ''}`;
    if (key === shown) return; shown = key;
    const q = room.qs[room.idx], done = me.last === room.idx;
    let body;
    if (room.state === 'lobby') body = `${face(me.char,'big')}<h1>دخلتي التحدي!</h1><p>الرمز</p><div class="code">${code}</div>${room.mode === 'teams' ? `<p>أنتِ في ${me.team ? 'الفريق الأخضر' : 'الفريق البنفسجي'}</p>` : ''}
      ${host ? `<p>${ps.length < 2 ? 'عطي صديقتك الرمز' : 'صديقتك دخلت'}</p>${ps.length === 2 ? '<button class="go" id="start">ابدئي</button>' : ''}` : '<p>انتظري البداية</p>'}`;
    else if (room.state === 'end') { body = `${img('1f3c6','big')}<h1>النتيجة</h1>${scoreRows(ps, room.mode)}`;
      if (!paid) { paid = true; award(Math.round(me.score/10)); persist(); confetti(); } }
    else body = `${room.state === 'reveal' ? `<div class="buddy ${done && me.choice === q.answer ? 'happy' : 'sad'}">${face(me.char,'girl')}</div>` : ''}<p>سؤال ${ar(room.idx+1)} من ${ar(room.qs.length)}</p><h1>${esc(q.q)}</h1>${q.options.map((o,k) => `<button class="opt ${room.state === 'reveal' ? (k === q.answer ? 'ok' : done && me.choice === k ? 'no' : '') : done && me.choice === k ? 'sel' : ''}" data-k="${k}" ${done || room.state === 'reveal' ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
      <p>${room.state === 'reveal' ? esc(q.explain) : done ? 'وصلت إجابتك' : ''}</p>
      ${host && room.state === 'q' && done && ps.every(p => p.last === room.idx) ? '<button class="go" id="reveal">اكشفي الإجابة</button>' : ''}
      ${host && room.state === 'reveal' ? '<button class="go" id="next">التالي</button>' : ''}`;
    redraw(`<div class="card">${body}<br><button class="link" id="h">خروج</button></div>`);
    $('h').onclick = home;
    if ($('start')) $('start').onclick = () => set({state:'q'});
    if ($('reveal')) $('reveal').onclick = () => set({state:'reveal'});
    if ($('next')) $('next').onclick = () => set(room.idx+1 < room.qs.length ? {idx:room.idx+1, state:'q'} : {state:'end'});
    on('.opt', b => {
      if (me.last === room.idx) return;
      const choice = +b.dataset.k;
      me = {...me, choice, last:room.idx, score: me.score + (choice === q.answer ? 100 : 0)};
      const {id, ...data} = me; store.set(mine, data).catch(() => toast('ما وصلت إجابتك')); draw();
    });
  };
  unsubs.push(store.watch(path, r => { room = r; draw(); }), store.watch(`${path}/players`, p => { ps = p.filter(x => x.made === room.made); me = ps.find(x => x.id === uid) || me; draw(); }));
}
