// الدفعة 2: البطاقات والهدية، سمي الأجزاء، تجارب المختبر، خريطة المسار، الخلفيات، الاحتفال
const today = () => Math.floor((Date.now() + 3*3600e3) / 864e5);
// لكل درس ثلاث بطاقات
const CARDS = [
  [['1f98b','الفراشة','تمر بأربع مراحل: بيضة ويرقة وعذراء وفراشة'],['1f331','البادرة','النبات يصنع غذاءه بعملية البناء الضوئي'],['1f9a0','البكتيريا','مخلوق حي من خلية واحدة']],
  [['1fac0','القلب','عضلة تضخ الدم إلى كل الجسم'],['1f9e0','الدماغ','يتحكم في أعضاء الجسم'],['1f9b7','السن','مينا الأسنان أصلب مادة في جسمك']],
  [['1f42a','الجمل','سنامه يخزن الدهون'],['1f41d','النحلة','تساعد في تلقيح الأزهار'],['1f438','الضفدع','برمائي يبدأ حياته أبو ذنيبة']],
  [['1f30b','البركان','الصهارة إذا خرجت على السطح تسمى لابة'],['1faa8','الصخر','أنواعه: ناري ورسوبي ومتحول'],['1f48e','الألماس','أقسى المعادن الطبيعية']],
  [['1f308','قوس المطر','يظهر لما ينكسر ضوء الشمس داخل قطرات الماء وينعكس'],['2744-fe0f','ندفة الثلج','بلورة لها ستة أطراف غالباً'],['1f4a7','قطرة الماء','الماء النقي يتجمد عند صفر مئوية']],
  [['1fa90','زحل','كوكب مشهور بحلقاته'],['1f319','القمر','يعكس ضوء الشمس'],['2600-fe0f','الشمس','نجم، وهي أقرب نجم للأرض']],
  [['1f9ca','الجليد','يطفو لأن كثافته أقل من الماء'],['1f388','البالون','الغاز ينتشر ويملأ الوعاء'],['1f36f','العسل','سائل لزج ينساب ببطء']],
  [['1f9f2','المغناطيس','له قطبان: شمالي وجنوبي'],['26a1','البرق','تفريغ كهربائي'],['1fab6','الريشة','مقاومة الهواء تبطئ سقوطها']]
];
const allCards = () => CARDS.flat();
function giveCard(){
  const have = user.cards || [], left = allCards().filter(c => !have.includes(c[0]));
  if (!left.length) return null;
  const c = shuffle(left)[0]; user.cards = [...have, c[0]]; return c;
}
const cardHtml = c => `<div class="gcard">${img(c[0])}<b>${c[1]}</b><small>${c[2]}</small></div>`;

function fanfare(){ if (muted) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)();
  [523,659,784,1047,784,1047].forEach((f,i) => { const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+i*.13;
    o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.15,t); g.gain.exponentialRampToValueAtTime(.001,t+.25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.27); }); } catch {} }
function celebrate(){ fanfare(); [0,600,1200].forEach(t => setTimeout(confetti, t)); }

// النقاط تطير للعداد
function flyPoints(n){
  let p = document.getElementById('purse');
  if (!p) { p = document.createElement('div'); p.id = 'purse'; document.body.append(p); }
  const show = v => p.innerHTML = `${img('2b50','mini')}<b>${ar(v)}</b><em>+${ar(n)}</em>`;
  show(user.points - n); p.className = ''; void p.offsetWidth; p.className = 'on';
  for (let k=0;k<5;k++) { const s = document.createElement('img'); s.src = src('2b50'); s.alt = ''; s.className = 'fly';
    s.style.cssText = `--x:${(k-2)*46}px;animation-delay:${k*.07}s`; document.body.append(s); setTimeout(() => s.remove(), 1200); }
  setTimeout(() => show(user.points), 700);
  clearTimeout(p.t); p.t = setTimeout(() => p.className = '', 2200);
}

// خلفية خاصة لكل درس
function theme(unit){
  const i = UNITS.findIndex(u => u[0] === unit); if (i < 0) return;
  document.body.style.background = `linear-gradient(160deg, ${UNITS[i][2]}, #fff 55%, ${UNITS[i][2]})`;
  document.body.style.backgroundAttachment = 'fixed';
  app.querySelectorAll('.float img').forEach((e,k) => e.src = src(CARDS[i][k%3][0]));
}

function openBox(){
  if (user.gift === today()) return toast('هدية اليوم أخذتيها، ارجعي بكرة');
  user.gift = today();
  const c = giveCard(), pts = award([10,15,20][Math.floor(Math.random()*3)]);
  persist(); celebrate();
  view(`<div class="card">${img('1f381','big gift')}<h1>هديتك اليوم</h1><p>${ar(pts)} نقطة${c ? ' وبطاقة جديدة' : ''}</p>${c ? cardHtml(c) : ''}
    ${c ? '<button class="link" id="al">ألبومي</button>' : ''}<br><button class="go" id="h">الرئيسية</button></div>`);
  $('h').onclick = home; if ($('al')) $('al').onclick = albumScreen;
}

function albumScreen(){
  const have = user.cards || [];
  page('1f4d4', 'ألبوم البطاقات', `<p>جمعتي ${ar(have.length)} من ${ar(allCards().length)}. تجيك من هدية اليوم وتحدي اليوم</p>
    ${CARDS.map((set,i) => `<h2>${UNITS[i][0]}</h2><div class="album">${set.map(c => have.includes(c[0]) ? cardHtml(c) : `<div class="gcard off">${img('1f512')}<b>؟</b></div>`).join('')}</div>`).join('')}`);
}

// سمي الأجزاء: [الاسم، مكانه أفقياً %، رأسياً %]
const SVG = body => `<svg viewBox="0 0 300 300" class="diagram">${body}</svg>`;
const DIAGRAMS = [
  {unit:0, title:'أجزاء النبات', spots:[['الزهرة',50,15],['الورقة',30,47],['الساق',50,60],['الجذر',50,86]],
    art:SVG(`<rect y="225" width="300" height="75" fill="#c98f5a"/><path d="M150 228V70" stroke="#3d9b47" stroke-width="12"/><path d="M148 155Q90 95 55 140q35 45 93 15zM152 190q50-55 92-22-30 42-92 22z" fill="#62c655"/>
      <g fill="#ff6fae"><circle cx="150" cy="22" r="22"/><circle cx="125" cy="45" r="22"/><circle cx="175" cy="45" r="22"/><circle cx="135" cy="72" r="22"/><circle cx="165" cy="72" r="22"/></g><circle cx="150" cy="48" r="18" fill="#ffd93d"/>
      <path d="M150 228v65M150 240l-40 40M150 240l40 40M150 260l-20 30M150 260l22 30" stroke="#fff3d6" stroke-width="6" fill="none"/>`)},
  {unit:0, title:'أجزاء الخلية النباتية', spots:[['الجدار الخلوي',11,50],['النواة',33,33],['الفجوة العصارية',63,58],['البلاستيدة الخضراء',36,75]],
    art:SVG(`<rect x="24" y="35" width="252" height="230" rx="28" fill="#d9f7c4" stroke="#3d9b47" stroke-width="16"/><circle cx="99" cy="100" r="34" fill="#b79cff"/><circle cx="99" cy="100" r="13" fill="#6b4fd0"/>
      <ellipse cx="190" cy="173" rx="60" ry="66" fill="#bfe6ff" stroke="#3fa9f5" stroke-width="4"/><g fill="#41b04d"><ellipse cx="108" cy="225" rx="30" ry="17"/><ellipse cx="222" cy="72" rx="28" ry="15"/><ellipse cx="62" cy="172" rx="15" ry="26"/></g>`)},
  {unit:1, title:'أعضاء الجسم', spots:[['الدماغ',50,14],['الرئة',37,47],['القلب',55,51],['المعدة',56,68]],
    art:SVG(`<circle cx="150" cy="55" r="48" fill="#ffd9b8"/><path d="M75 300V150q0-45 75-45t75 45v150z" fill="#ffd9b8"/><path d="M118 42q10-24 34-14 30-8 34 20 4 22-24 20h-30q-24-2-14-26z" fill="#ff9ab5"/>
      <path d="M140 118q-48 4-52 68 26 8 52-10zM160 118q48 4 52 68-26 8-52-10z" fill="#ff8a9a"/><path d="M165 176q-26-18-18-32 9-11 18 2 9-13 18-2 8 14-18 32z" fill="#e0264f"/><path d="M160 190q38-4 34 22-5 26-48 18 18-10 14-40z" fill="#ffb347"/>`)},
  {unit:3, title:'طبقات الأرض', spots:[['القشرة',50,7],['الستار',50,21],['اللب الخارجي',50,36],['اللب الداخلي',50,52]],
    art:SVG(`<circle cx="150" cy="150" r="140" fill="#8a5a3b"/><circle cx="150" cy="150" r="118" fill="#e8663c"/><circle cx="150" cy="150" r="75" fill="#ffa53d"/><circle cx="150" cy="150" r="34" fill="#ffe066"/>`)},
  {unit:4, title:'دورة الماء', spots:[['التبخر',27,61],['التكاثف',42,20],['الهطول',75,45],['التجمع',50,88]],
    art:SVG(`<rect width="300" height="300" rx="24" fill="#dff3ff"/><circle cx="42" cy="45" r="28" fill="#ffd93d"/><path d="M0 250q40-18 75 0t75 0 75 0 75 0v50H0z" fill="#3fa9f5"/>
      <g fill="#fff"><circle cx="125" cy="68" r="30"/><circle cx="165" cy="55" r="38"/><circle cx="212" cy="70" r="30"/><rect x="123" y="65" width="92" height="35" rx="16"/></g>
      <path d="M80 235q-18-28 0-52t0-52M55 235q-18-28 0-52t0-52" stroke="#7fc8f8" stroke-width="6" fill="none"/><path d="M205 112l-8 24M230 112l-8 24M215 148l-8 24M242 148l-8 24" stroke="#2b7fd4" stroke-width="7" stroke-linecap="round"/>`)}
];
const diagramsOf = unit => DIAGRAMS.filter(d => d.unit === UNITS.findIndex(u => u[0] === unit));

function partsGame(unit){
  const d = shuffle(diagramsOf(unit))[0]; let left = d.spots.length, miss = 0, earned = 0, sel = null;
  view(`<div class="card">${buddy()}<h1>${d.title}</h1><p>اسحبي كل اسم لمكانه، أو اضغطي الاسم ثم الدائرة</p>
    <div class="board">${d.art}${d.spots.map(([,x,y],i) => `<button class="spot" data-s="${i}" style="left:${x}%;top:${y}%">؟</button>`).join('')}</div>
    <div class="tags">${shuffle(d.spots.map((s,i) => i)).map(i => `<button class="tag" data-t="${i}">${d.spots[i][0]}</button>`).join('')}</div><button class="link" id="back">رجوع</button></div>`);
  theme(unit); $('back').onclick = home; say('اسحبي كل اسم لمكانه');
  const place = (tag, spot) => {
    const ok = tag.dataset.t === spot.dataset.s; beep(ok); react(ok); track(ok);
    if (!ok) { miss++; tag.classList.add('no'); return setTimeout(() => tag.classList.remove('no'), 600); }
    spot.textContent = d.spots[spot.dataset.s][0]; spot.classList.add('ok'); spot.disabled = true; tag.remove(); sel = null; earned += award(5); persist();
    if (!--left) { celebrate(); setTimeout(() => finish('سميتي كل الأجزاء!', miss ? `بعدد ${ar(miss)} أخطاء` : 'بدون أي خطأ', earned), 1200); }
  };
  on('.spot', s => sel ? place(sel, s) : toast('اختاري الاسم أول'));
  app.querySelectorAll('.tag').forEach(t => {
    let x0, y0, moved;
    t.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; moved = false; t.setPointerCapture(e.pointerId); };
    t.onpointermove = e => { if (!t.hasPointerCapture(e.pointerId)) return; const x = e.clientX-x0, y = e.clientY-y0;
      if (Math.hypot(x,y) > 8) moved = true; if (moved) t.style.transform = `translate(${x}px,${y}px) scale(1.08)`; };
    t.onpointerup = e => { t.style.transform = '';
      if (!moved) { app.querySelectorAll('.tag').forEach(o => o.classList.remove('sel')); t.classList.add('sel'); sel = t; return; }
      t.style.pointerEvents = 'none'; const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.spot:not([disabled])'); t.style.pointerEvents = '';
      if (hit) place(t, hit); };
    t.onpointercancel = () => t.style.transform = '';
  });
}

// تجارب جديدة
function magnetLab(){
  const M = [['1f4ce','مشبك حديد',true],['1f529','برغي حديد',true],['1f4cc','دبوس حديد',true],['1fab5','قطعة خشب',false],['1f964','كوب بلاستيك',false],['1f9e6','جورب قماش',false]];
  labPage('المغناطيس', `<p>اختاري شي وقربي منه المغناطيس</p><div class="mag">${img('1f9f2','big')}<div id="obj"></div></div><p id="r"></p>
    <div class="picks">${M.map((x,i) => `<button class="pick" data-m="${i}">${img(x[0])}<small>${x[1]}</small></button>`).join('')}</div>`);
  on('[data-m]', b => { const [c,n,yes] = M[b.dataset.m]; $('obj').innerHTML = img(c, yes ? 'pulled' : 'stays'); beep(yes); $('r').textContent = yes ? `${n}: انجذب للمغناطيس` : `${n}: ما ينجذب`; });
}

function shadowLab(){
  labPage('الظل', `<p>حركي الدمية: قريبة من المصباح أو بعيدة عنه</p><svg viewBox="0 0 300 230" class="lab" style="direction:ltr"><rect width="300" height="230" rx="20" fill="#2b2160"/><rect x="276" y="5" width="14" height="220" fill="#fff6d0"/>
    <path id="beam" fill="#ffe96b" opacity=".25"/><rect id="shade" x="276" width="14" fill="#171035"/><circle cx="20" cy="115" r="13" fill="#ffd93d"/><image id="toy" href="${src('1f9f8')}" width="44" height="44" y="93"/></svg>
    <input type="range" id="dist" min="60" max="220" value="140" style="direction:ltr"><p id="r"></p>`);
  const draw = () => {
    const d = +$('dist').value, h = 40*256/(d-20), top = 115-h/2;
    $('toy').setAttribute('x', d-22); $('shade').setAttribute('y', top); $('shade').setAttribute('height', h);
    $('beam').setAttribute('d', `M20 115L276 ${top}V${top+h}z`);
    $('r').textContent = d < 110 ? 'قريبة من المصباح: الظل كبير' : d > 170 ? 'بعيدة عن المصباح: الظل صغير' : 'في النص: الظل متوسط';
  };
  $('dist').oninput = draw; draw();
}

function floatLab(){
  const M = [['1f34e','تفاحة',true],['1fab5','خشب',true],['26bd','كرة',true],['1faa8','حجر',false],['1f511','مفتاح حديد',false],['1fa99','عملة معدنية',false]];
  labPage('يطفو أو يغوص', `<p>توقعي: يطفو أو يغوص؟ وبعدين ارميه في الماء</p><div class="tank"><div id="obj"></div></div><p id="r"></p>
    <div class="picks">${M.map((x,i) => `<button class="pick" data-m="${i}">${img(x[0])}<small>${x[1]}</small></button>`).join('')}</div>`);
  on('[data-m]', b => { const [c,n,up] = M[b.dataset.m]; $('obj').innerHTML = img(c, up ? 'floats' : 'sinks'); beep(true); $('r').textContent = up ? `${n}: يطفو، لأن كثافته أقل من الماء` : `${n}: يغوص، لأن كثافته أكبر من الماء`; });
}

// خريطة المسار
function mapScreen(){
  let open = true, here = -1;
  const nodes = UNITS.map(([n], i) => { const locked = !open, stars = user.stars?.[n] || 0; if (!locked && !stars && here < 0) here = i; open = stars > 0; return {locked, stars}; });
  const H = 140, x = i => i % 2 ? 28 : 72;
  const path = UNITS.map((u,i) => i ? `C${x(i-1)} ${i*H-H/2+60} ${x(i)} ${i*H-H/2+60} ${x(i)} ${i*H+55}` : `M${x(0)} 55`).join('');
  page('1f5fa-fe0f', 'خريطة المغامرة', `<p>خذي نجمة في كل محطة عشان تنفتح اللي بعدها</p><div class="trail" style="height:${UNITS.length*H+10}px">
    <svg viewBox="0 0 100 ${UNITS.length*H}" preserveAspectRatio="none" style="height:${UNITS.length*H}px"><path d="${path}" vector-effect="non-scaling-stroke"/></svg>
    ${UNITS.map(([n,c,a,b],i) => `<button class="stop ${nodes[i].locked ? 'lock' : ''} ${i === here ? 'here' : ''}" data-m="${i}" style="left:${x(i)}%;top:${i*H+10}px">
      <span style="background:${a};box-shadow:0 7px 0 ${b}">${img(nodes[i].locked ? '1f512' : c)}</span>${i === here ? avatar() : ''}<b>${n}</b><small>${'★'.repeat(nodes[i].stars)}${'☆'.repeat(3-nodes[i].stars)}</small></button>`).join('')}</div>`);
  on('[data-m]', b => b.classList.contains('lock') ? toast('خلصي المحطة اللي قبلها أول') : pick(UNITS[b.dataset.m][0]));
  app.querySelector('.stop.here')?.scrollIntoView({block:'center'});
}

// صورة السؤال: أيقونة، أو رسمة عليها علامة، أو صورة من المعلمة
function qArt(q){
  if (q.pic && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.pic)) return `<img class="qpic" alt="" src="${q.pic}">`;
  if (q.img) return img(q.img, 'qicon');
  const d = q.dia && DIAGRAMS[q.dia[0]], s = d?.spots[q.dia[1]];
  return s ? `<div class="board qboard">${d.art}<span class="spot" style="left:${s[1]}%;top:${s[2]}%">؟</span></div>` : '';
}
const hasArt = q => !!(q.pic || q.img || q.dia);

// بطاقة شرح قصيرة قبل اللعب (بترتيب الدروس)
const LESSONS = [
  'كل المخلوقات الحية تتكون من خلايا. في الخلية نواة تتحكم في أنشطتها. النبات يصنع غذاءه في البلاستيدات الخضراء بالبناء الضوئي، أما الحيوان فيأكل غذاءه.',
  'جسمك فيه أجهزة تعمل مع بعض. القلب يضخ الدم، والرئتان تأخذان الأكسجين، والمعدة والأمعاء تهضم الطعام. الغذاء الصحي والنوم والنظافة تحمي صحتك.',
  'النظام البيئي مخلوقات حية وأشياء غير حية تعيش مع بعض. النبات منتج، والحيوان مستهلك، والمحللات تعيد المواد للتربة. والسلسلة الغذائية تبدأ غالباً من الشمس.',
  'الأرض لها قشرة وستار ولب. الصخور ثلاثة أنواع: نارية ورسوبية ومتحولة. بعض مواردنا متجدد مثل الشمس والرياح، وبعضها غير متجدد مثل النفط، فنحافظ عليها.',
  'الطقس حالة الجو في وقت قصير، والمناخ حالته على مدى سنوات. في دورة الماء يتبخر الماء، ثم يتكاثف غيوماً، ثم يهطل، ثم يتجمع من جديد.',
  'الشمس نجم تدور حوله ثمانية كواكب. دوران الأرض حول محورها يسبب الليل والنهار، ودورانها حول الشمس مع ميل محورها يسبب الفصول. والقمر يعكس ضوء الشمس.',
  'المادة كل شيء له كتلة ويشغل حيزاً. حالاتها صلبة وسائلة وغازية. التغير الفيزيائي لا يصنع مادة جديدة، أما التغير الكيميائي فيصنع مادة جديدة.',
  'القوة دفع أو سحب. الجاذبية تسحبنا للأرض، والاحتكاك يقاوم الحركة. والطاقة لها صور كثيرة، مثل الضوء والصوت والحرارة والكهرباء، وتتحول من صورة لأخرى.'
];
const lessonOf = unit => LESSONS[UNITS.findIndex(u => u[0] === unit)];
