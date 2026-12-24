/* Firebase falso para testes: Firestore em localStorage (compartilhado entre abas), Auth por aba (sessionStorage). */
const LSK = 'mockfs:', clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const fsErr = (code, m) => Object.assign(new Error(m || code), { code });
function getAt(o, path) { for (const k of path) { if (!o || typeof o !== 'object') return undefined; o = o[k]; } return o; }
function validate(v, inArr) {
  if (Array.isArray(v)) { if (inArr) throw fsErr('invalid-argument', 'Nested arrays are not supported'); v.forEach(x => validate(x, true)); }
  else if (v && typeof v === 'object') { for (const k in v) { if (k === '') throw fsErr('invalid-argument', 'empty key'); validate(v[k], false); } }
}
function strip(v) { if (Array.isArray(v)) return v.map(strip); if (v && typeof v === 'object') { const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = strip(v[k]); return o; } return v; }
function deepMerge(a, b) { const o = { ...(a || {}) }; for (const k in b) { o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? deepMerge(o[k], b[k]) : b[k]; } return o; }
const listeners = new Set();
/* regras simplificadas (espelham firestore.rules) para os testes pegarem acessos indevidos */
const uidNow = () => { const u = JSON.parse(sessionStorage.getItem('mockauth') || 'null'); return u && u.uid; };
const anonNow = () => { const u = JSON.parse(sessionStorage.getItem('mockauth') || 'null'); return !!(u && u.isAnonymous); };
function canReadGame(g, me) { return !!g && (g.masterId === me || (g.access || 'legacy') !== 'private' || !!(g.players || {})[me]); }
function isAdm() { const u = JSON.parse(sessionStorage.getItem('mockauth') || 'null'); return !!(u && u.email && u.emailVerified && !u.isAnonymous && (window.MOCK_ADMINS || []).includes(u.email.toLowerCase())); }
function mockRule(op, path, next, prev) {
  const me = uidNow(), seg = path.split('/'), anon = anonNow();
  const deny = () => { throw fsErr('permission-denied', 'Missing or insufficient permissions. (' + op + ' ' + path + ')'); };
  if (anon && op !== 'get' && (seg[0] === 'data' || seg[0] === 'pubs' || seg[0] === 'blobs' || seg[0] === 'invites' || (seg[0] === 'games' && (op === 'create' && seg.length === 2 || seg[2] === 'requests' && op === 'create')))) deny();
  if (anon && op === 'get' && seg[0] === 'data') deny();
  if (seg[0] === 'data' && seg[1] === 'users' && seg[2] !== me) deny();
  if (seg[0] === 'games') {
    const g = read('games/' + seg[1]);
    if (seg.length === 2) {
      if (op === 'get') { if (g && !canReadGame(g, me)) deny(); return; }
      if (op === 'create') { if (next.masterId !== me) deny(); return; }
      if (op === 'update') {
        if (prev.masterId === me) return;
        { const ks = [...new Set([...Object.keys(next), ...Object.keys(prev)])].filter(k => JSON.stringify(next[k]) !== JSON.stringify(prev[k])); if (isAdm() && ks.length === 1 && ks[0] === 'access' && next.access === 'private') return; }
        const keys = new Set([...Object.keys(next), ...Object.keys(prev)].filter(k => JSON.stringify(next[k]) !== JSON.stringify(prev[k])));
        if ([...keys].some(k => k !== 'players')) deny();
        const a = next.players || {}, b = prev.players || {};
        const changed = new Set([...Object.keys(a), ...Object.keys(b)].filter(k => a[k] !== b[k]));
        if ([...changed].some(k => k !== me)) deny();
        if (a[me]) { if (Object.keys(a).length > (prev.maxPlayers || 99)) deny(); if ((prev.access || 'legacy') === 'private') deny(); if ((prev.banned || {})[me]) deny(); if (anon && prev.access !== 'public') deny(); }
        return;
      }
    }
    if ((seg[2] === 'secret' || seg[2] === 'gmmaps') && (!g || g.masterId !== me)) deny();
    if (seg[2] === 'maps' && op === 'get' && g && !canReadGame(g, me)) deny();
    if (seg[2] === 'requests') { if (op === 'get' && seg[3] !== me && g.masterId !== me) deny(); if (op === 'create' && seg[3] !== me) deny(); if (op === 'update' && g.masterId !== me) deny(); }
  }
  if (seg[0] === 'collab') {
    const c = read('collab/' + seg[1]), role = c && (c.members || {})[me];
    const chg = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k]));
    if (anon) deny();
    if (seg.length === 2) {
      if (op === 'get') { if (c && !role) deny(); return; }
      if (op === 'create') { const ks = Object.keys(next.members || {}); if (next.owner !== me || ks.length !== 1 || ks[0] !== me || next.members[me] !== 'owner') deny(); return; }
      if (op === 'delete') { if (!prev || prev.owner !== me) deny(); return; }
      if (op === 'update') {
        if (prev.owner === me && next.owner === me && (next.members || {})[me] === 'owner') return;
        const ks = chg(next, prev), mk = chg(next.members, prev.members);
        if ((prev.members || {})[me] === 'edit' && ks.every(k => ['locks', 'names', 't', 'title'].includes(k))) return;
        const inv = next.jc && read('cinv/' + next.jc);
        if (inv && inv.pid === seg[1] && ks.every(k => ['members', 'names', 'jc'].includes(k)) && mk.every(k => k === me) && (next.members || {})[me] === inv.role && !(prev.banned || {})[me]) return;
        if (['edit', 'beta'].includes((prev.members || {})[me]) && ks.every(k => ['members', 'names', 'locks'].includes(k)) && mk.every(k => k === me) && !(next.members || {})[me]) return;
        deny();
      }
      return;
    }
    if (!role) deny();
    if (seg[2] === 'k' && op !== 'get' && !['owner', 'edit'].includes(role)) deny();
    if (seg[2] === 'notes') { if (op === 'create' && next.by !== me) deny(); if ((op === 'update' || op === 'delete') && !['owner', 'edit'].includes(role) && (prev || {}).by !== me) deny(); }
    return;
  }
  if (seg[0] === 'cinv' && op !== 'get') { const pid = op === 'delete' ? (prev || {}).pid : next.pid; const c = read('collab/' + pid); if (anon || !c || c.owner !== me) deny(); return; }
  if (seg[0] === 'feedback') { if (op === 'create') { if (!me || next.by !== me || next.status !== 'open') deny(); return; } if (!isAdm()) deny(); return; }
  if (seg[0] === 'reports') { if (op === 'create') { if (!me || next.by !== me || next.status !== 'open') deny(); return; } if (!isAdm()) deny(); return; }
  if (seg[0] === 'groups') {
    if (anon || !me) deny(); if (op === 'get') return;
    const ok = d => d.owner === me && typeof d.name === 'string' && d.name.length >= 3 && d.name.length <= 60 && ['lit', 'clube', 'rpg'].includes(d.kind) && typeof d.open === 'boolean' && (d.members || {})[me] === 'owner' && Object.keys(d).every(k => ['kind', 'name', 'desc', 'open', 'owner', 'members', 'names', 'banned', 'now', 'meet', 't'].includes(k));
    if (op === 'create') { if (!ok(next) || Object.keys(next.members).length !== 1) deny(); return; }
    if (op === 'delete') { if (prev.owner !== me && !isAdm()) deny(); return; }
    if (prev.owner === me) { if (!ok(next)) deny(); return; }
    const df = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k]));
    if (!df(next, prev).every(k => ['members', 'names'].includes(k)) || !df(next.members, prev.members).every(k => k === me) || !df(next.names, prev.names).every(k => k === me)) deny();
    const join = !prev.members[me] && next.members[me] === 'm' && prev.open === true && !(prev.banned || {})[me], leave = prev.members[me] === 'm' && !next.members[me];
    if (!join && !leave) deny(); return;
  }
  if (seg[0] === 'pubs' && op !== 'get' && seg[1] !== me) deny();
  if ((seg[0] === 'hidden' || seg[0] === 'vitrine') && op !== 'get' && !isAdm()) deny();
  if (seg[0] === 'reads' && (op !== 'get' || (seg[2] === 'u' && seg[3] !== me))) deny();   // só pelo MOCK_COMMIT, abaixo
  if (seg[0] === 'invites' && (op === 'create' || op === 'update')) { const g = read('games/' + next.gid); if (!g || g.masterId !== me) deny(); }
}
function emit(path) { for (const l of [...listeners]) if (l.match(path)) l.fire(); }
addEventListener('storage', e => { if (e.key && e.key.startsWith(LSK)) emit(e.key.slice(LSK.length)); });
const read = p => { const v = localStorage.getItem(LSK + p); return v ? JSON.parse(v) : null; };
const write = (p, v) => { if (v === null) localStorage.removeItem(LSK + p); else { const s = JSON.stringify(v); if (s.length > 1048000) throw fsErr('invalid-argument', 'Document exceeds 1 MiB'); localStorage.setItem(LSK + p, s); } window.__mockWrites = (window.__mockWrites || 0) + 1; setTimeout(() => emit(p), 0); };
const parent = p => p.split('/').slice(0, -1).join('/');
export class FieldPath { constructor(...s) { this.s = s; } }
const snapOf = p => { const d = read(p); return { id: p.split('/').pop(), exists: () => !!d, data: () => clone(d) }; };
function colDocs(q) {
  const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith(LSK)) continue; const p = k.slice(LSK.length); if (parent(p) !== q.path) continue; out.push(p); }
  out.sort();
  return out.map(snapOf).filter(s => (q.wheres || []).every(w => { const v = getAt(s.data(), w.f.split('.')); switch (w.op) { case '==': return v === w.v; case 'array-contains': return Array.isArray(v) && v.includes(w.v); case '>': return v > w.v; case '<': return v < w.v; case '>=': return v >= w.v; case '<=': return v <= w.v; case 'in': return Array.isArray(w.v) && w.v.includes(v); default: throw fsErr('invalid-argument', 'op ' + w.op); } }));
}
// gravação conjunta (marca + número), com as mesmas condições de firestore.rules
window.MOCK_COMMIT = async body => {
  const me = uidNow(), [a, b] = body.writes, pa = a.update.name.slice(1), pb = b.update.name.slice(1), k = pb.split('/')[1], iv = (w, f) => +(w.update.fields[f] || {}).integerValue;
  const [ow, id] = k.split('__'), prev = read(pb), wk = Math.floor(Date.now() / 6048e5), n = iv(b, 'n'), wn = iv(b, 'wn');
  if (!me || anonNow() || ow === me || pa !== `reads/${k}/u/${me}` || iv(b, 'wk') !== wk) return 403;
  if (read(pa) || !!prev !== b.currentDocument.exists) return 409;
  if (prev ? n !== prev.n + 1 || wn !== (prev.wk === wk ? prev.wn + 1 : 1) : n !== 1 || wn !== 1 || !read(`pubs/${ow}/books/${id}`)) return 403;
  write(pa, { t: iv(a, 't') }); write(pb, { n, wk, wn }); return 200;
};
export const F = {
  FieldPath,
  deleteField: () => ({ __del: true }),
  initializeApp: cfg => ({ cfg }),
  getAuth: () => ({ currentUser: JSON.parse(sessionStorage.getItem('mockauth') || 'null') }),
  getFirestore: () => ({}),
  onAuthStateChanged(auth, cb) { let on = true; setTimeout(() => on && cb(auth.currentUser), 10); F._authCbs.add(cb); return () => { on = false; F._authCbs.delete(cb); }; },
  _authCbs: new Set(),
  _setUser(auth, u) { auth.currentUser = u; sessionStorage.setItem('mockauth', JSON.stringify(u)); F._authCbs.forEach(cb => cb(u)); },
  async signInWithEmailAndPassword(auth, e, p) { const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); if (!/@/.test(e)) throw fsErr('auth/invalid-email'); const u = us[e]; if (!u || u.pw !== p) throw fsErr('auth/invalid-credential'); const user = { uid: u.uid, email: e, displayName: u.displayName || null, photoURL: null, isAnonymous: false, emailVerified: false, providerData: [{ providerId: 'password' }] }; F._setUser(auth, user); return { user }; },
  async createUserWithEmailAndPassword(auth, e, p) { const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); if (!/@/.test(e)) throw fsErr('auth/invalid-email'); if ((p || '').length < 6) throw fsErr('auth/weak-password'); if (us[e]) throw fsErr('auth/email-already-in-use'); us[e] = { pw: p, uid: 'u_' + e.split('@')[0] }; localStorage.setItem('mockusers', JSON.stringify(us)); const user = { uid: us[e].uid, email: e, displayName: null, photoURL: null, isAnonymous: false, emailVerified: false, providerData: [{ providerId: 'password' }] }; F._setUser(auth, user); return { user }; },
  async signInWithPopup(auth) { const user = { uid: 'u_google', email: 'google@gmail.com', displayName: 'Usuária Google', photoURL: null, isAnonymous: false, emailVerified: true, providerData: [{ providerId: 'google.com' }] }; F._setUser(auth, user); return { user }; },
  GoogleAuthProvider: class {},
  async signInAnonymously(auth) { const n = Math.random().toString(36).slice(2, 8); const user = { uid: 'anon_' + n, email: null, displayName: null, photoURL: null, isAnonymous: true }; F._setUser(auth, user); return { user }; },
  EmailAuthProvider: { credential: (e, p) => ({ e, p }) },
  async linkWithCredential(u, cred) { const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); if (us[cred.e]) throw fsErr('auth/email-already-in-use'); if ((cred.p || '').length < 6) throw fsErr('auth/weak-password'); us[cred.e] = { pw: cred.p, uid: u.uid, displayName: u.displayName }; localStorage.setItem('mockusers', JSON.stringify(us)); const user = { ...u, email: cred.e, isAnonymous: false }; const a = { currentUser: null }; F._setUser(a, user); return { user }; },
  async deleteUser(u) { const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); for (const k in us) if (us[k].uid === u.uid) delete us[k]; localStorage.setItem('mockusers', JSON.stringify(us)); F._setUser({}, null); },
  async reauthenticateWithCredential(u, cred) { const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); if (!us[cred.e] || us[cred.e].pw !== cred.p) throw fsErr('auth/invalid-credential'); return { user: u }; },
  async reauthenticateWithPopup(u) { return { user: u }; },
  async linkWithPopup(u) { const user = { ...u, email: 'g_' + u.uid + '@gmail.com', isAnonymous: false }; F._setUser({}, user); return { user }; },
  async signOut(auth) { F._setUser(auth, null); },
  async sendPasswordResetEmail() {},
  async updateProfile(u, o) { Object.assign(u, o); const us = JSON.parse(localStorage.getItem('mockusers') || '{}'); if (us[u.email]) { us[u.email].displayName = o.displayName; localStorage.setItem('mockusers', JSON.stringify(us)); } sessionStorage.setItem('mockauth', JSON.stringify(u)); },
  doc: (fs, path) => { if (path.split('/').length % 2) throw fsErr('invalid-argument', 'doc path must be even: ' + path); return { type: 'doc', path, id: path.split('/').pop() }; },
  collection: (fs, path) => { if (path.split('/').length % 2 === 0) throw fsErr('invalid-argument', 'collection path must be odd: ' + path); return { type: 'q', path, wheres: [] }; },
  query: (q, ...ws) => ({ ...q, wheres: [...q.wheres, ...ws] }),
  where: (f, op, v) => ({ f, op, v }),
  async getDoc(ref) { await 0; mockRule('get', ref.path); return snapOf(ref.path); },
  async getDocFromCache(ref) { return F.getDoc(ref); },
  async getDocsFromCache(q) { return F.getDocs(q); },
  async waitForPendingWrites() { await 0; },
  async setDoc(ref, data, opts) { if (window.MOCK_SLOW) await new Promise(r => setTimeout(r, window.MOCK_SLOW)); if (window.MOCK_FAIL && ref.path.includes(window.MOCK_FAIL)) throw Object.assign(new Error('falha de teste'), { code: 'unavailable' }); data = strip(data); validate(data); mockRule(read(ref.path) ? 'update' : 'create', ref.path, opts && opts.merge ? deepMerge(read(ref.path), data) : data, read(ref.path)); write(ref.path, opts && opts.merge ? deepMerge(read(ref.path), data) : clone(data)); },
  async updateDoc(ref, ...args) {
    const cur = read(ref.path); const before = clone(cur); if (!cur) throw fsErr('not-found', 'No document to update: ' + ref.path);
    for (let i = 0; i < args.length; i += 2) {
      const fp = args[i], v = args[i + 1]; if (!(fp instanceof FieldPath)) throw fsErr('invalid-argument', 'expected FieldPath');
      if (v !== undefined) validate(v, false);
      let o = cur; const s = fp.s; for (let j = 0; j < s.length - 1; j++) { if (!o[s[j]] || typeof o[s[j]] !== 'object' || Array.isArray(o[s[j]])) o[s[j]] = {}; o = o[s[j]]; }
      if (v === undefined) continue; if (v && v.__del) { delete o[s[s.length - 1]]; continue; } o[s[s.length - 1]] = clone(v);
    }
    mockRule('update', ref.path, cur, before); write(ref.path, cur);
  },
  async deleteDoc(ref) { if (/^(collab|cinv|groups|pubs)\//.test(ref.path)) mockRule('delete', ref.path, null, read(ref.path)); write(ref.path, null); },
  async getDocs(q) { await 0; if (/^(invites|cinv)$/.test(q.path) || (q.path === 'blobs' && !(q.wheres || []).some(w => w.f === 'owner' && w.v === uidNow()))) throw fsErr('permission-denied', 'sem lista: ' + q.path); const docs = colDocs(q).filter(d => { if (q.path === 'games') return canReadGame(d.data(), uidNow()); return true; }); { const sg = q.path.split('/'); if (sg[0] === 'collab' && sg.length === 3) { const c = read('collab/' + sg[1]); if (!c || !(c.members || {})[uidNow()]) throw fsErr('permission-denied', 'Missing or insufficient permissions. (list ' + q.path + ')'); } if (q.path === 'collab' && !(q.wheres || []).some(w => w.f === 'members.' + uidNow())) throw fsErr('permission-denied', 'list collab sem filtro'); } if (q.path === 'feedback' && !isAdm()) throw fsErr('permission-denied', 'Missing or insufficient permissions. (list feedback)'); if (q.path === 'reports' && !isAdm()) throw fsErr('permission-denied', 'Missing or insufficient permissions. (list reports)'); { const sg = q.path.split('/'); if (sg[0] === 'games' && (sg[2] === 'gmmaps' || sg[2] === 'secret')) { const g = read('games/' + sg[1]); if (!g || g.masterId !== uidNow()) throw fsErr('permission-denied', 'Missing or insufficient permissions. (list ' + q.path + ')'); } } if (q.path === 'games' && !(q.wheres||[]).length) {}  return { docs, size: docs.length, empty: !docs.length }; },
  onSnapshot(t, cb, err) {
    try { if (t.type === 'doc') mockRule('get', t.path); else { { const cm = /^collab\/([^/]+)\/(k|notes)$/.exec(t.path); if (cm) { const c = read('collab/' + cm[1]); if (!c || !(c.members || {})[uidNow()]) throw fsErr('permission-denied', 'no read ' + t.path); } } const m = /^games\/([^/]+)\/(maps|requests|secret|gmmaps)$/.exec(t.path); if (m) { const g = read('games/' + m[1]); if (g && (m[2] === 'maps' ? !canReadGame(g, uidNow()) : g.masterId !== uidNow())) throw fsErr('permission-denied', 'no read ' + t.path); } } } catch (e) { setTimeout(() => err && err(e), 0); return () => {}; }
    const l = t.type === 'doc'
      ? { match: p => p === t.path, fire: () => { try { cb(snapOf(t.path)); } catch (e) { console.error(e); } } }
      : { match: p => parent(p) === t.path, fire: () => { try { const docs = colDocs(t); cb({ docs, size: docs.length, empty: !docs.length }); } catch (e) { err ? err(e) : console.error(e); } } };
    listeners.add(l); setTimeout(() => l.fire(), 0);
    return () => listeners.delete(l);
  }
};
