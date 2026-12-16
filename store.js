// طبقة الحفظ: فايربيس إذا فيه إعدادات، وإلا وضع تجربة على نفس الجهاز
const TEACHER = 'sola';
const mailOf = n => 'u' + [...new TextEncoder().encode(n)].map(b => b.toString(16).padStart(2,'0')).join('') + '@najwa-games.app';

function localStore(){
  let mem = {}, uid = null; const subs = new Set();
  const load = () => { try { return JSON.parse(localStorage.getItem('njw2') || '{}'); } catch { return mem; } };
  const save = d => { mem = d; try { localStorage.setItem('njw2', JSON.stringify(d)); } catch {} subs.forEach(f => f()); };
  addEventListener('storage', () => subs.forEach(f => f()));
  const isDoc = p => p.split('/').length % 2 === 0;
  const get = p => (load().docs || {})[p] || null;
  const list = c => Object.entries(load().docs || {}).filter(([k]) => k.startsWith(c+'/') && k.split('/').length === c.split('/').length+1).map(([k,v]) => ({id:k.split('/').pop(), ...v}));
  const put = (p,v) => { const d = load(); d.docs ||= {}; if (v === null) delete d.docs[p]; else d.docs[p] = v; save(d); };
  const me = id => { uid = id; const d = load(); d.me = id; save(d); };
  return {
    async signup(name, pass){ const d = load(); d.auth ||= {}; if (d.auth[name]) throw 'الاسم مستخدم، اختاري غيره'; d.auth[name] = pass; save(d); me(name); return name; },
    async login(name, pass){ const d = load(); if (name === TEACHER && !d.auth?.[name]) return this.signup(name, pass); if (d.auth?.[name] !== pass) throw 'الاسم أو الرقم السري غير صحيح'; me(name); return name; },
    async current(){ uid = load().me || null; return uid; },
    async logout(){ me(null); },
    isTeacher: () => uid === TEACHER,
    async changePassword(old, pass){ const d = load(); if (d.auth?.[uid] !== old) throw 'الرقم السري الحالي غير صحيح'; d.auth[uid] = pass; save(d); },
    async get(p){ return get(p); }, async list(c){ return list(c); },
    async set(p,v){ put(p,v); }, async patch(p,v){ put(p, {...get(p), ...v}); }, async del(p){ put(p,null); },
    watch(p, cb){ let last; const f = () => { const v = isDoc(p) ? get(p) : list(p), s = JSON.stringify(v); if (s !== last){ last = s; cb(v); } }; subs.add(f); f(); return () => subs.delete(f); }
  };
}

async function fireStore(cfg){
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [A, Au, F] = await Promise.all(['app','auth','firestore'].map(m => import(`${base}firebase-${m}.js`)));
  const fb = A.initializeApp(cfg), auth = Au.getAuth(fb), db = F.getFirestore(fb);
  const msg = e => ({'auth/email-already-in-use':'الاسم مستخدم، اختاري غيره','auth/invalid-credential':'الاسم أو الرقم السري غير صحيح','auth/too-many-requests':'محاولات كثيرة، انتظري شوي'}[e.code] || 'تعذر الاتصال، حاولي مرة ثانية');
  const isDoc = p => p.split('/').length % 2 === 0;
  const rows = s => s.docs.map(d => ({id:d.id, ...d.data()}));
  return {
    async signup(name, pass){ try { return (await Au.createUserWithEmailAndPassword(auth, mailOf(name), pass)).user.uid; } catch(e){ throw msg(e); } },
    async login(name, pass){ try { return (await Au.signInWithEmailAndPassword(auth, mailOf(name), pass)).user.uid; } catch(e){ throw msg(e); } },
    async current(){ await auth.authStateReady(); return auth.currentUser?.uid || null; },
    async logout(){ await Au.signOut(auth); },
    isTeacher: () => auth.currentUser?.email === mailOf(TEACHER),
    async changePassword(old, pass){ try { await Au.reauthenticateWithCredential(auth.currentUser, Au.EmailAuthProvider.credential(auth.currentUser.email, old)); await Au.updatePassword(auth.currentUser, pass); }
      catch(e){ throw e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' ? 'الرقم السري الحالي غير صحيح' : msg(e); } },
    async get(p){ return (await F.getDoc(F.doc(db,p))).data() || null; },
    async list(c){ return rows(await F.getDocs(F.collection(db,c))); },
    async set(p,v){ await F.setDoc(F.doc(db,p), v); },
    async patch(p,v){ await F.updateDoc(F.doc(db,p), v); },
    async del(p){ await F.deleteDoc(F.doc(db,p)); },
    watch(p, cb){ const err = () => toast('انقطع الاتصال، حدثي الصفحة');
      return isDoc(p) ? F.onSnapshot(F.doc(db,p), s => cb(s.data() || null), err) : F.onSnapshot(F.collection(db,p), s => cb(rows(s)), err); }
  };
}
