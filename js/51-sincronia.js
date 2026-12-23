/* ============ v51: dois aparelhos, duas abas e texto não salvo ============
   1. Antes de gravar (no máximo a cada 45 s por documento), confere se outro aparelho mudou o mesmo documento.
      Capítulo: o seu texto fica no capítulo e a outra versão vai para Rascunhos. Projeto, universo e preferências: junta as mudanças.
   2. Ao voltar para a aba, traz o que foi escrito em outro aparelho, se aqui não há nada por salvar.
   3. Enquanto você digita, uma cópia do capítulo fica neste aparelho até o servidor confirmar. Se o app fechar antes, ele oferece recuperar.
   Carimbo novo nos documentos: wv = quem gravou por último (aparelho:hora). Projetos compartilhados seguem js/21-coautoria.js. */
const DEV=(()=>{try{return sessionStorage.inkDev||(sessionStorage.inkDev=uid())}catch{return uid()}})();
const SY={base:{},at:{}},SY_GAP=45e3;
const syKey=k=>/^(c_|p_)/.test(k)||k==='prefs';
const syOn=k=>S.privCloud&&!OFF()&&syKey(k)&&!(colOn()&&colPidOf(k));
const sySig=d=>d?String(d.wv||d.updatedAt||''):'';
const jEq=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v),hasIds=a=>a.length&&a.every(x=>isObj(x)&&x.id);
/* junção em 3 vias: base = última versão em comum; mudou só um lado, vale esse lado; mudaram os dois, vale o daqui */
function merge3(b,l,r){if(jEq(l,r)||jEq(b,r))return l;if(jEq(b,l))return r;
 if(Array.isArray(l)&&Array.isArray(r)){const B=Array.isArray(b)?b:[];if(hasIds([...l,...r].length?[...l,...r]:[{}])){const m=x=>new Map(x.map(e=>[e.id,e])),bm=m(B),rm=m(r),lm=m(l),out=[];for(const x of l){const y=rm.get(x.id),z=bm.get(x.id);if(y)out.push(merge3(z,x,y));else if(!z||!jEq(z,x))out.push(x)}for(const y of r)if(!lm.has(y.id)&&(!bm.has(y.id)))out.push(y);return out}
  if([...l,...r].every(x=>!x||typeof x!=='object')){const bs=new Set(B),rs=new Set(r),ls=new Set(l);return[...l.filter(x=>rs.has(x)||!bs.has(x)),...r.filter(x=>!ls.has(x)&&!bs.has(x))]}return l}
 if(isObj(l)&&isObj(r)){const B=isObj(b)?b:{},o={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=k in l&&k in r?merge3(B[k],l[k],r[k]):k in l?(k in B&&jEq(B[k],l[k])?undefined:l[k]):(k in B?undefined:r[k]);if(v!==undefined)o[k]=v}return o}
 return l}
{const _g=Store.get.bind(Store),_p=Store.put.bind(Store),_l=Store.list.bind(Store);
 Store.get=async k=>{const v=await _g(k);if(syOn(k)){SY.base[k]=clone(v);SY.at[k]=Date.now()}return v};
 Store.list=async()=>{const L=await _l();for(const p of [...L,...S.worlds])if(syOn('p_'+p.id)){SY.base['p_'+p.id]=clone(p);SY.at['p_'+p.id]=Date.now()}return L};
 Store.put=async(k,v)=>{if(!syOn(k))return _p(k,v);if(v===null){delete SY.base[k];return _p(k,v)}
  if(!document.hidden&&SY.base[k]&&Date.now()-(SY.at[k]||0)>SY_GAP){SY.at[k]=Date.now();let r=null;try{const s=await withTimeout(S.db.doc(S.base+'/'+k).get(),6000);r=s.exists?s.data():null}catch(e){console.warn('conferir',k,e)}
   if(r&&sySig(r)!==sySig(SY.base[k])){const n=await syClash(k,v,clone(r));if(n===null)return;v=n}}
  v=clone(v);v.wv=DEV+':'+Date.now();await _p(k,v);SY.base[k]=v}}
async function syClash(k,v,r){const b=SY.base[k]||{};
 if(k[0]==='c'){const same=x=>(x.html||'')===(r.html||'');if(same(v)||same(b)){const o={...v,notes:merge3(b.notes||'',v.notes||'',r.notes||'')};return o}
  if((v.html||'')===(b.html||'')){SY.base[k]=r;syChapter(k.slice(2),r);return null}
  await syDraft(k.slice(2),v.pid,r);return v}
 const m=merge3(b,v,r);SY.base[k]=r;syAdopt(k,m);return m}
/* a outra versão do capítulo vira rascunho, ligada ao original */
async function syDraft(cid,pid,r){const open=S.P&&S.P.id===pid,p=open?S.P:S.projects.find(x=>x.id===pid);if(!p)return;const c=(p.chapters||[]).find(x=>x.id===cid),id=uid(),t=r.updatedAt||Date.now(),title=`${c?c.title||'Capítulo':'Capítulo'} (outro aparelho ${offWhen(t)})`;
 await Store.put('c_'+id,{kind:'chapter',pid,id,html:r.html||'',notes:r.notes||'',updatedAt:Date.now()});p.chapters.push({id,title,status:'rascunho',words:countWords(htmlText(r.html||'')),off:{from:cid,t,k:'sync'}});p.drafts=[...(p.drafts||[]),id];if(open){saveProject();try{renderChList()}catch{}}else saveShelfProject(p);
 toast(`“${c?c.title:'Capítulo'}” também foi editado em outro aparelho. A outra versão está em Rascunhos.`,'err')}
function syChapter(cid,r){S.cache[cid]={html:r.html||'',notes:r.notes||''};if(S.cid===cid&&$('#page')&&!S.chDirty){const y=$('#scroller').scrollTop;S.chDirty=false;openChapter(cid,true).then(()=>{$('#scroller').scrollTop=y;toast('Capítulo atualizado com o que foi escrito em outro aparelho')})}}
function syAdopt(k,m){if(k==='prefs'){for(const x in S.prefs)if(!(x in m))delete S.prefs[x];Object.assign(S.prefs,m);return}
 const id=k.slice(2);if(m.type==='world'){const w=S.worlds.find(x=>x.id===id);if(w){for(const x in w)if(!(x in m)&&x!=='col')delete w[x];Object.assign(w,clone(m))}if(S.W&&S.W.id===id&&$('.wv')&&!$('.ov'))wDraw();return}
 const i=S.projects.findIndex(x=>x.id===id);if(i>=0)S.projects[i]=clone(m);if(S.P&&S.P.id===id){colAdopt(m);for(const x of ['synopsis','cover','genre','author','settings','codexCats','catAttrs'])if(x in m)S.P[x]=clone(m[x])}}
/* voltar para a aba */
let syLast=0;async function syBack(){if(document.hidden||!S.privCloud||OFF()||Date.now()-syLast<6e4||S.chDirty)return;syLast=Date.now();const ks=[S.P&&'p_'+S.P.id,S.P&&S.cid&&$('#page')&&'c_'+S.cid,S.W&&!S.W.ro&&'p_'+S.W.id].filter(k=>k&&syOn(k)&&SY.base[k]&&!(WQ[k]&&(WQ[k].running||WQ[k].fail))&&!(WDEF[k]&&WDEF[k].timer));
 for(const k of ks)try{const s=await S.db.doc(S.base+'/'+k).get(),r=s.exists?s.data():null;if(!r||sySig(r)===sySig(SY.base[k])||S.chDirty)continue;const b=SY.base[k];SY.at[k]=Date.now();if(k[0]==='c'){SY.base[k]=clone(r);if((r.html||'')!==((S.cache[S.cid]||{}).html||''))syChapter(k.slice(2),r)}else{const cur=k==='p_'+(S.P||{}).id?S.P:S.W;const m=merge3(b,clone(cur),clone(r));SY.base[k]=clone(r);syAdopt(k,m);if(!jEq(m,r))k==='p_'+(S.P||{}).id?saveProject():wSave(S.W)}}catch(e){console.warn('voltar',k,e)}}
document.addEventListener('visibilitychange',syBack);addEventListener('focus',syBack);

/* ---------- recuperar texto ---------- */
const rcK=id=>'ink.rec.'+(S.uid||'local')+'.'+id;
const rcAll=()=>{const p=rcK(''),o=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(p))o.push({k,...JSON.parse(localStorage.getItem(k))})}}catch{}return o.sort((a,b)=>b.t-a.t)};
const rcPut=debounce(()=>{const pg=$('#page');if(S.rcBar||!pg||!S.cid||!S.P||S.backend!=='cloud'||pg.contentEditable!=='true')return;const c=cm(S.cid);try{localStorage.setItem(rcK(S.cid),JSON.stringify({id:S.cid,pid:S.P.id,title:c&&c.title||'',html:pg.innerHTML,notes:($('#notesTa')||{}).value||'',t:Date.now()}))}catch{}},450);
{const _m=markDirty;markDirty=function(...a){const r=_m.apply(this,a);S.rcOn=1;rcPut();return r}}
/* tudo confirmado pelo servidor: a cópia deste aparelho não é mais necessária */
setInterval(()=>{if(!S.rcOn||S.chDirty||S.rcBar||saveState()!=='ok')return;S.rcOn=0;rcPut.cancel();for(const r of rcAll())if(S.cache[r.id]&&S.cache[r.id].html===r.html)try{localStorage.removeItem(r.k)}catch{}},1500);
{const _o=openChapter;openChapter=async function(id,...a){$('#rcBar')&&$('#rcBar').remove();S.rcBar=0;const r=await _o.call(this,id,...a);if(S.cid===id)rcCheck(id);return r}}
function rcCheck(id){if(S.backend!=='cloud'||!$('#page')||$('#page').contentEditable!=='true')return;let r=null;try{r=JSON.parse(localStorage.getItem(rcK(id))||'null')}catch{}if(!r)return;const cur=S.cache[id]||{},b=SY.base['c_'+id]||{};const plain=h=>htmlText(h||'').trim();
 if(r.html===cur.html||plain(r.html)===plain(cur.html)||r.t<(b.updatedAt||0)){if(!S.chDirty)try{localStorage.removeItem(rcK(id))}catch{}return}
 S.rcBar=1;const w=countWords(plain(r.html))-countWords(plain(cur.html)),k=$('#kicker');if(!k)return;k.insertAdjacentHTML('beforebegin',`<div class="off-bar" id="rcBar" role="status"><span>Há um texto deste capítulo que não chegou a ser salvo, de <b>${offWhen(r.t)}</b>${w?` (${w>0?'+':''}${w} ${Math.abs(w)===1?'palavra':'palavras'})`:''}.</span><button class="btn sm primary" id="rcY">Recuperar</button><button class="btn sm" id="rcV">Ver</button><button class="btn sm ghost" id="rcN">Descartar</button></div>`);
 const end=()=>{$('#rcBar')&&$('#rcBar').remove();S.rcBar=0;try{localStorage.removeItem(rcK(id))}catch{}};
 $('#rcY').onclick=async()=>{await loadSide(id);if(cur.html)snapshot(id,cur.html,'Antes de recuperar');$('#page').innerHTML=clean(r.html)||'<p><br></p>';if(r.notes&&$('#notesTa'))$('#notesTa').value=r.notes;end();markDirty();await flushChapter();toast('Texto recuperado. O anterior está em Versões do capítulo.')};
 $('#rcV').onclick=()=>modal({title:'Texto não salvo',wide:true,body:`<div class="prose rc-v">${clean(r.html)}</div>`,actions:[{label:'Fechar',cls:'primary'}]});$('#rcN').onclick=async()=>{if(await confirmDlg('Descartar este texto? Não dá para trazer de volta.','Descartar'))end()}}
{const _h=renderHome;renderHome=function(...a){const r=_h.apply(this,a);if(S.backend==='cloud'&&!VISITOR()&&!S.rcSeen){S.rcSeen=1;const L=rcAll().filter(x=>S.projects.some(p=>p.id===x.pid&&(p.chapters||[]).some(c=>c.id===x.id)));const d=$('.dash');if(L.length&&d)(async()=>{for(const x of L){let c=null;try{c=await Store.get('c_'+x.id)}catch{continue}if(c&&(htmlText(c.html).trim()===htmlText(x.html).trim()||x.t<(c.updatedAt||0))){localStorage.removeItem(x.k);continue}if(!d.isConnected||$('#rcHome'))return;const p=S.projects.find(p=>p.id===x.pid);d.closest('.homewrap').insertAdjacentHTML('afterbegin',`<div class="off-bar" id="rcHome" role="status"><span>Um texto de <b>“${esc(x.title||'Capítulo')}”</b> (${esc(p.title)}) não chegou a ser salvo em ${offWhen(x.t)}.</span><button class="btn sm primary" data-act="rcGo" data-id="${esc(x.pid)}" data-cid="${esc(x.id)}">Abrir e recuperar</button></div>`);return}})()}return r}}
ACT.rcGo=async el=>{const {id,cid}={...el.dataset};await openProject(id);if(S.cid!==cid)await openChapter(cid);else rcCheck(cid)};
/* ao sair da conta neste aparelho, cópias já confirmadas não ficam para trás */
{const _l=ACT.inkLogout;ACT.inkLogout=async function(...a){try{flushWrites();for(const r of rcAll())if(S.cache[r.id]&&S.cache[r.id].html===r.html&&saveState()==='ok')localStorage.removeItem(r.k)}catch{}return _l.apply(this,a)}}
