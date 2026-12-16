// اللعب الجماعي: غرفة برمز
const MODES = {class:'كل وحدة لحالها', teams:'فرق', duel:'وحدة ضد وحدة'};
const unitOptions = () => `<option value="">كل الدروس</option>${UNITS.map(u => `<option>${u[0]}</option>`).join('')}`;

const SECONDS = 20;
async function createRoom(unit, mode, opts = {}){
  const code = String(Math.floor(1000 + Math.random()*9000));
  const qs = shuffle(bank().filter(q => !unit || q.unit === unit)).slice(0,8).map(mix).map(q => ({q:q.q, options:q.options, answer:q.answer, explain:q.explain || '', ...(q.img && {img:q.img}), ...(q.dia && {dia:{0:q.dia[0],1:q.dia[1]}}), ...(q.pic && {pic:q.pic})}));
  if (!qs.length) return toast('ما فيه أسئلة');
  try {
    for (const p of await store.list(`rooms/${code}/players`).catch(() => [])) if (p.id === uid) await store.del(`rooms/${code}/players/${uid}`);
    await store.set(`rooms/${code}`, {host:uid, mode, qs, idx:0, state:'lobby', made:Date.now(), timer:!!opts.timer, race:!!opts.race});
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

// سباق الصف على السبورة
function raceTrack(ps, room, last){
  const max = room.qs.length * (room.timer ? 150 : 100);
  const lanes = room.mode === 'teams'
    ? [0,1].map(k => { const t = ps.filter(p => p.team === k); return {id:'t'+k, name:['البنفسجي','الأخضر'][k], icon:img(k ? '1f438' : '1f98b','av'), score:t.reduce((s,p) => s+p.score,0) / Math.max(1,t.length)}; })
    : ps.map(p => ({id:p.id, name:p.name, icon:face(p.char,'av'), score:p.score}));
  return `<div class="race">${lanes.map(l => { const to = Math.min(100, l.score / max * 100), from = last[l.id] ?? 0; last[l.id] = to;
    return `<div class="lane"><small>${esc(l.name)}</small><div><span style="--from:${from};--to:${to}">${l.icon}</span>${img('1f3c1','flag')}</div></div>`; }).join('')}</div>`;
}
// عد تنازلي: يشتغل بدون إعادة رسم الشاشة
function countdown(start, done){
  const t = setInterval(() => { const left = Math.max(0, SECONDS - (Date.now() - start) / 1000), e = $('clock');
    if (e) { e.firstElementChild.style.width = `${left / SECONDS * 100}%`; e.lastElementChild.textContent = ar(Math.ceil(left)); }
    if (!left) { clearInterval(t); done(); } }, 250);
  unsubs.push(() => clearInterval(t)); return () => clearInterval(t);
}
const clockHtml = start => { const left = Math.max(0, SECONDS - (Date.now() - start) / 1000); return `<div class="clock" id="clock"><s style="width:${left / SECONDS * 100}%"></s><b>${ar(Math.ceil(left))}</b></div>`; };

function hostRoom(code){
  let room = null, ps = [], heard = -1, timed = -1, start = 0, stop = null; const last = {};
  const path = `rooms/${code}`, set = v => store.patch(path, v).catch(() => toast('تعذر الإرسال'));
  view('<div class="card">لحظة...</div>');
  const draw = () => {
    if (!room) return;
    const q = room.qs[room.idx], answered = ps.filter(p => p.last === room.idx).length;
    if (room.timer && room.state === 'q' && timed !== room.idx) { timed = room.idx; start = Date.now(); stop?.(); stop = countdown(start + 1500, () => { if (room.state === 'q') set({state:'reveal'}); }); }
    const board = () => room.race ? raceTrack(ps, room, last) : scoreRows(ps, room.mode);
    redraw(`<div class="card">${room.state === 'lobby' ? `<h1>رمز التحدي</h1><div class="code">${code}</div><p>دخلوا: ${ar(ps.length)}</p><div>${ps.map(p => `<span class="chip">${face(p.char,'av')}${esc(p.name)}</span>`).join('')}</div><button class="go" id="start">ابدئي</button>`
      : room.state === 'end' ? `${img('1f3c6','big')}<h1>النتيجة</h1>${room.race ? raceTrack(ps, room, last) : ''}${scoreRows(ps, room.mode)}`
      : `${room.timer && room.state === 'q' ? clockHtml(start + 1500) : ''}<p>سؤال ${ar(room.idx+1)} من ${ar(room.qs.length)} — الرمز ${code}</p>${qArt(q)}<h1>${esc(q.q)}</h1>${q.options.map((o,k) => `<div class="opt ${room.state === 'reveal' && k === q.answer ? 'ok' : ''}">${esc(o)}</div>`).join('')}
        <p>${room.state === 'reveal' ? esc(q.explain) : `جاوبوا ${ar(answered)} من ${ar(ps.length)}`}</p>
        ${room.state === 'reveal' ? board() + '<button class="go" id="next">التالي</button>' : (room.race ? board() : '') + '<button class="go" id="reveal">اكشفي الإجابة</button>'}`}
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
  const host = room.host === uid; let shown = '', paid = false, timed = -1, start = 0, stop = null;
  view('<div class="card">لحظة...</div>');
  const set = v => store.patch(path, v).catch(() => toast('تعذر الإرسال'));
  const draw = () => {
    if (!room) return;
    const key = `${room.state}-${room.idx}-${me.last}-${room.state === 'q' ? '' : ps.map(p => p.name + p.score).join()}-${host ? ps.length + '.' + ps.filter(p => p.last === room.idx).length : ''}`;
    if (key === shown) return; shown = key;
    if (room.timer && room.state === 'q' && timed !== room.idx) { timed = room.idx; start = Date.now(); stop?.(); stop = countdown(start, () => app.querySelectorAll('.opt').forEach(o => o.disabled = true)); }
    const q = room.qs[room.idx], done = me.last === room.idx, late = room.timer && Date.now() - start > SECONDS * 1000;
    let body;
    if (room.state === 'lobby') body = `${face(me.char,'big')}<h1>دخلتي التحدي!</h1><p>الرمز</p><div class="code">${code}</div>${room.mode === 'teams' ? `<p>أنتِ في ${me.team ? 'الفريق الأخضر' : 'الفريق البنفسجي'}</p>` : ''}
      ${host ? `<p>${ps.length < 2 ? 'عطي صديقتك الرمز' : 'صديقتك دخلت'}</p>${ps.length === 2 ? '<button class="go" id="start">ابدئي</button>' : ''}` : '<p>انتظري البداية</p>'}`;
    else if (room.state === 'end') { body = `${img('1f3c6','big')}<h1>النتيجة</h1>${scoreRows(ps, room.mode)}`;
      if (!paid) { paid = true; award(Math.round(me.score/10)); persist(); confetti(); } }
    else body = `${room.timer && room.state === 'q' && !done ? clockHtml(start) : ''}${room.state === 'reveal' ? `<div class="buddy ${done && me.choice === q.answer ? 'happy' : 'sad'}">${face(me.char,'girl')}</div>` : ''}<p>سؤال ${ar(room.idx+1)} من ${ar(room.qs.length)}</p>${qArt(q)}<h1>${esc(q.q)}</h1>${q.options.map((o,k) => `<button class="opt ${room.state === 'reveal' ? (k === q.answer ? 'ok' : done && me.choice === k ? 'no' : '') : done && me.choice === k ? 'sel' : ''}" data-k="${k}" ${done || late || room.state === 'reveal' ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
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
      const choice = +b.dataset.k, left = room.timer ? Math.max(0, 1 - (Date.now() - start) / (SECONDS * 1000)) : 0;
      if (room.timer && !left) return toast('خلص الوقت');
      me = {...me, choice, last:room.idx, score: me.score + (choice === q.answer ? 100 + Math.round(50 * left) : 0)};
      const {id, ...data} = me; store.set(mine, data).catch(() => toast('ما وصلت إجابتك')); draw();
    });
  };
  unsubs.push(store.watch(path, r => { room = r; draw(); }), store.watch(`${path}/players`, p => { ps = p.filter(x => x.made === room.made); me = ps.find(x => x.id === uid) || me; draw(); }));
}
