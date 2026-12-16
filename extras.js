// المتجر، النبتة، المختبر، خريطة التقدم
const SHOP = [['1f380','فيونكة',50],['1f33a','وردة',80],['1f98b','فراشة',120],['1f431','قطوة',200],['1f393','قبعة العالمة',300],['1f451','تاج',500],['1f48e','جوهرة',800]];
const coins = () => user.points - (user.spent || 0);
const avatar = () => `<span class="ava">${face(user.char)}${SHOP.some(s => s[0] === user.acc) ? img(user.acc,'acc') : ''}</span>`;
function page(icon, title, body){
  view(`<div class="card">${img(icon,'big')}<h1>${title}</h1>${body}<br><button class="link" id="home">الرئيسية</button></div>`);
  $('home').onclick = home;
}

function shopScreen(){
  const have = user.items || [];
  page('1f6cd-fe0f', 'المتجر', `${avatar()}<p>رصيدك: <b>${ar(coins())}</b> ${img('2b50','mini')}</p><div class="chars">${SHOP.map(([c,n,p],i) =>
    `<button class="c" data-i="${c}" style="--a:${UNITS[i][2]};--b:${UNITS[i][3]};--d:${i*.05}s"><span>${img(c)}</span><b>${n}</b><small>${user.acc === c ? 'لابستها' : have.includes(c) ? 'البسيها' : ar(p) + ' نقطة'}</small></button>`).join('')}</div>`);
  on('[data-i]', b => {
    const [c,,price] = SHOP.find(s => s[0] === b.dataset.i);
    if (!have.includes(c)) {
      if (coins() < price) return toast(`باقي لك ${ar(price - coins())} نقطة`);
      user.spent = (user.spent || 0) + price; user.items = [...have, c]; confetti(); beep(true);
    }
    user.acc = user.acc === c ? '' : c; persist(); shopScreen();
  });
}

const STAGES = [[0,'1f331','بذرة صغيرة'],[50,'1f33f','بدأت تطلع أوراقها'],[150,'1fab4','صارت نبتة'],[350,'1f333','صارت شجرة'],[700,'1f338','أزهرت شجرتك']];
function plantScreen(){
  const i = STAGES.filter(s => user.points >= s[0]).length - 1, next = STAGES[i+1];
  page(STAGES[i][1], 'نبتتي', `<p><b>${STAGES[i][2]}</b></p>${next ? `<div class="bar"><s style="width:${(user.points-STAGES[i][0])/(next[0]-STAGES[i][0])*100}%"></s></div><p>باقي ${ar(next[0]-user.points)} نقطة وتكبر</p>` : '<p>وصلت أعلى مرحلة، ما شاء الله</p>'}
    <p>النبات يحتاج ماء وضوء وثاني أكسيد الكربون عشان يصنع غذاءه</p>`);
}

function mapScreen(){
  let open = true;
  page('1f5fa-fe0f', 'خريطة المغامرة', `<p>خذي نجمة في كل جزيرة عشان تنفتح اللي بعدها</p><div class="map">${UNITS.map(([n,c,a,b],i) => {
    const locked = !open, stars = user.stars?.[n] || 0; open = stars > 0;
    return `<button class="node ${locked ? 'lock' : ''}" data-m="${i}" style="background:${a};box-shadow:0 6px 0 ${b}">${img(locked ? '1f512' : c)}<span><b>${n}</b><small>${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</small></span></button>`; }).join('')}</div>`);
  on('[data-m]', b => b.classList.contains('lock') ? toast('خلصي الجزيرة اللي قبلها أول') : pick(UNITS[b.dataset.m][0]));
}

function labScreen(){
  page('1f52c', 'المختبر الافتراضي', `<button class="alt sun" id="l1">الدائرة الكهربائية</button><button class="alt guest" id="l2">دورة الماء</button><button class="alt pink" id="l3">خلط المواد وفصلها</button>`);
  $('l1').onclick = circuitLab; $('l2').onclick = waterLab; $('l3').onclick = mixLab;
}

function labPage(title, body){
  view(`<div class="card"><h1>${title}</h1>${body}<br><button class="link" id="lb">رجوع للمختبر</button></div>`);
  $('lb').onclick = labScreen;
}

function circuitLab(){
  const M = [['مسمار حديد',true],['سلك نحاس',true],['مسطرة بلاستيك',false],['عود خشب',false],['ورق ألمنيوم',true],['ممحاة مطاط',false]];
  let closed = false, m = 0;
  labPage('الدائرة الكهربائية', `<svg viewBox="0 0 300 200" class="lab"><path id="w" d="M60 60H130M170 60H240V160H60V60" fill="none" stroke="#3a2a5e" stroke-width="5"/>
    <circle id="bulb" cx="150" cy="160" r="24" fill="#ddd" stroke="#3a2a5e" stroke-width="4"/><rect x="42" y="88" width="36" height="52" rx="6" fill="#3fa9f5"/><text x="60" y="120" text-anchor="middle" fill="#fff">+ −</text>
    <line id="sw" x1="130" y1="60" x2="165" y2="32" stroke="#ff6f91" stroke-width="7" stroke-linecap="round"/><circle cx="130" cy="60" r="6"/><circle cx="170" cy="60" r="6"/></svg>
    <button class="go" id="t">أغلقي المفتاح</button><p>المادة اللي في المفتاح:</p><div>${M.map((x,i) => `<button class="mini-b" data-m="${i}">${x[0]}</button>`).join(' ')}</div><p id="r"></p>`);
  const draw = () => {
    const lit = closed && M[m][1];
    $('sw').setAttribute('x2', closed ? 170 : 165); $('sw').setAttribute('y2', closed ? 60 : 32);
    $('bulb').setAttribute('fill', lit ? '#ffd93d' : '#ddd'); $('bulb').style.filter = lit ? 'drop-shadow(0 0 14px #ffb800)' : '';
    $('t').textContent = closed ? 'افتحي المفتاح' : 'أغلقي المفتاح';
    $('r').textContent = `${M[m][0]}: ${!closed ? 'الدائرة مفتوحة، ما يمر تيار' : lit ? 'موصل للكهرباء، المصباح أضاء' : 'عازل، ما يمر تيار'}`;
    app.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('sel', +b.dataset.m === m));
    if (closed) say(lit ? 'موصل للكهرباء، المصباح أضاء' : 'عازل، ما يمر تيار');
  };
  $('t').onclick = () => { closed = !closed; beep(closed && M[m][1]); draw(); };
  on('[data-m]', b => { m = +b.dataset.m; draw(); }); draw();
}

function waterLab(){
  const S = [['التبخر','الشمس تسخن الماء ويصعد بخار','2600-fe0f'],['التكاثف','البخار يبرد ويتحول قطرات ويكون الغيوم','26c5'],['الهطول','القطرات تثقل وتنزل مطر',''],['التجمع','الماء يرجع للبحار والأنهار، وتعيد الدورة','']];
  let k = 0;
  labPage('دورة الماء', `<div id="sc"></div><button class="go" id="n">الخطوة التالية</button>`);
  const draw = () => {
    const drops = (cls) => Array.from({length:7}, (_,i) => `<circle class="${cls}" cx="${70+i*27}" cy="${cls === 'rise' ? 170 : 75}" r="6" fill="#3fa9f5" style="animation-delay:${i*.2}s"/>`).join('');
    $('sc').innerHTML = `<svg viewBox="0 0 300 220" class="lab"><rect width="300" height="220" rx="20" fill="#dff3ff"/><circle cx="45" cy="40" r="${k === 0 ? 30 : 22}" fill="#ffd93d"/>
      <path d="M0 180q40-14 75 0t75 0 75 0 75 0v40H0z" fill="#3fa9f5"/>${k ? `<g fill="${k === 2 ? '#9aa8c4' : '#fff'}"><circle cx="140" cy="60" r="25"/><circle cx="175" cy="48" r="32"/><circle cx="212" cy="62" r="24"/><rect x="138" y="58" width="76" height="28" rx="14"/></g>` : ''}
      ${k === 0 ? drops('rise') : k === 2 ? drops('rain') : ''}</svg><h2>${S[k][0]}</h2><p>${S[k][1]}</p>`;
    say(S[k][0], S[k][1]);
  };
  $('n').onclick = () => { k = (k+1) % 4; draw(); }; draw();
}

function mixLab(){
  const M = [['رمل وماء','#c9a15a','#bfe6ff','بالترشيح','الرمل ما يذوب، والورقة تحجزه'],['ملح وماء','#fff','#bfe6ff','بالتبخير','الملح ذاب، وإذا تبخر الماء بقي'],['حديد ورمل','#777','#e8c98a','بالمغناطيس','الحديد ينجذب والرمل لا'],['زيت وماء','#ffd93d','#bfe6ff','بالسكب بهدوء','الزيت أخف ويطفو فوق الماء']];
  const W = ['بالترشيح','بالتبخير','بالمغناطيس','بالسكب بهدوء']; let m = 0;
  labPage('خلط المواد وفصلها', `<div>${M.map((x,i) => `<button class="mini-b" data-x="${i}">${x[0]}</button>`).join(' ')}</div><div id="sc"></div><p>كيف نفصلها؟</p>${W.map(w => `<button class="opt" data-w="${w}">${w}</button>`).join('')}<p id="r"></p>`);
  const draw = () => {
    const [n,a,b] = M[m];
    $('sc').innerHTML = `<svg viewBox="0 0 200 170" class="lab"><path d="M45 20h110v120q0 20-20 20H65q-20 0-20-20z" fill="#fff" stroke="#3a2a5e" stroke-width="5"/><rect x="49" y="60" width="102" height="94" rx="12" fill="${b}"/>${Array.from({length:18},(_,i) => `<circle cx="${62+(i*37)%78}" cy="${m === 3 ? 66+i%3*7 : 146-i%4*(m === 1 ? 22 : 6)}" r="6" fill="${a}" stroke="#3a2a5e" stroke-opacity=".3"/>`).join('')}</svg><h2>${n}</h2>`;
    $('r').textContent = ''; app.querySelectorAll('.opt').forEach(o => o.classList.remove('ok','no'));
    app.querySelectorAll('[data-x]').forEach(x => x.classList.toggle('sel', +x.dataset.x === m));
  };
  on('[data-x]', b => { m = +b.dataset.x; draw(); });
  on('[data-w]', b => { const ok = b.dataset.w === M[m][3]; beep(ok); b.classList.add(ok ? 'ok' : 'no'); $('r').textContent = ok ? `صح! ${M[m][4]}` : 'جربي طريقة ثانية'; if (ok) { confetti(); say(M[m][4]); } else say('جربي طريقة ثانية'); });
  draw();
}
