/* ============ v48: vitrine (Descobrir e Livros), página do livro, curtidas, notas e comentários ============
   Dados, todos reais e sem coleção nova no banco:
     pubs/{autor}.items[id]   resumo da publicação (+ st situação, age classificação, tags, at0 primeira publicação)
     pubs/{pessoa}.re[chave]  { l:1 curtida, s:1..5 nota, t }        chave = autor__livro
     pubs/{pessoa}.cm[id]     { k:chave, x:texto, t }                 comentários que a pessoa escreveu
     pubs/{autor}.hc[id]      comentário que o autor escondeu no livro dele
   Cada um só grava no próprio registro (as regras já garantem), então ninguém altera a nota ou a curtida de outra pessoa. */
Object.assign(ICONS,{like:ICONS.heart,filter:'<path d="M4 6h16M7 12h10M10 18h4"/>'});
const AGES=[['L','Livre'],['10','10 anos'],['12','12 anos'],['14','14 anos'],['16','16 anos'],['18','18 anos']];
const PUB_ST={andamento:'Em andamento',completa:'Completa',pausada:'Em pausa'};
const GEN_MAIN=['Fantasia','Romance','Terror','Ficção científica','Aventura','Mistério','Drama'];
const pubK=p=>p.owner+'__'+p.id;
const nInt=(v,a,b)=>{v=Math.round(+v);return v>=a&&v<=b?v:0};
/* junta as reações de todos os registros lidos em loadPubs */
function socBuild(docs){const R={},C={},hid={},mine={re:{},cm:{}},fo={},fg={},ls={},wd={};
 for(const {id:u,D} of docs){if(D.hc)for(const c in D.hc)if(D.hc[c])hid[u+'|'+c]=1;
  if(u===S.uid)mine.has=1;if(D.ls)ls[u]=D.ls;if(D.wd)wd[u]=D.wd;for(const x in D.fo||{})if(D.fo[x]&&x!==u){(fo[x]=fo[x]||[]).push({u,t:+D.fo[x]||0});(fg[u]=fg[u]||[]).push(x)}
  for(const k in D.re||{}){const e=D.re[k];if(!e||k.startsWith(u+'__'))continue;const r=R[k]=R[k]||{l:0,n:0,sum:0,by:[]};if(e.l)r.l++;const s=nInt(e.s,1,5);if(s){r.n++;r.sum+=s}if(e.l||s)r.by.push({u,l:e.l?1:0,s,t:+e.t||0});if(u===S.uid)mine.re[k]=e}
  for(const c in D.cm||{}){const e=D.cm[c];if(!e||!e.k||!e.x)continue;(C[e.k]=C[e.k]||[]).push({id:c,u,x:String(e.x).slice(0,800),t:+e.t||0,...(typeof e.c==='string'?{c:e.c}:{}),...(typeof e.q==='string'&&e.q?{q:e.q.slice(0,240),n:+e.n||0}:{})})}}
 for(const k in C)C[k].sort((a,b)=>b.t-a.t);S.soc={R,C,hid,mine,fo,fg,ls,wd}}
const socOf=p=>{const k=pubK(p),r=(S.soc&&S.soc.R[k])||{l:0,n:0,sum:0},c=cmtsOf(p).length;return{l:r.l,n:r.n,avg:r.n?r.sum/r.n:0,c,pop:r.l+r.n+c}};
const cmtsOf=p=>((S.soc&&S.soc.C[pubK(p)])||[]).filter(c=>!isBlocked(c.u)&&!S.soc.hid[p.owner+'|'+c.id]&&!S.hidden.has('cm__'+c.u+'__'+c.id));
const socMe=p=>(S.soc&&S.soc.mine.re[pubK(p)])||{};
async function socWrite(patch){const ref=S.db.doc('pubs/'+S.uid),s=await ref.get(),about=aboutMe();
 if(!s.exists)await ref.set({uid:S.uid,items:{},...patch,about});else await ref.update({...patch,about});S.authors=S.authors||{};S.authors[S.uid]=about}
function socCan(what){if(VISITOR()){visitorBlock(what);return false}if(S.backend!=='cloud'||!S.uid){toast('Entre na sua conta para '+what+'.');return false}return true}
async function reactSet(p,ch){const k=pubK(p),old=socMe(p),now={l:old.l?1:0,s:nInt(old.s,1,5),...ch,t:Date.now()},empty=!now.l&&!now.s;
 const R=S.soc.R[k]=S.soc.R[k]||{l:0,n:0,sum:0,by:[]};R.l+=(now.l?1:0)-(old.l?1:0);if(nInt(old.s,1,5)){R.n--;R.sum-=old.s}if(now.s){R.n++;R.sum+=now.s}
 if(empty)delete S.soc.mine.re[k];else S.soc.mine.re[k]=now;
 try{await socWrite({re:{[k]:empty?null:now}})}catch(e){console.warn(e);toast('Não consegui salvar agora.','err');S._pubsAt=0}}

/* ---------- cartões ---------- */
const nf1=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const ageTag=p=>p.age?`<span class="age a${esc(p.age)}" title="Classificação indicativa: ${esc((AGES.find(a=>a[0]===p.age)||[,p.age])[1])}">${esc(p.age)}</span>`:'';
function pubStats(p){const s=socOf(p);return s.pop?`<span class="pst">${s.n?`<span title="${s.n} ${s.n===1?'avaliação':'avaliações'}">${I('star')}${nf1(s.avg)}</span>`:''}${s.l?`<span title="${s.l} ${s.l===1?'curtida':'curtidas'}">${I('like')}${fmtK(s.l)}</span>`:''}${s.c?`<span title="${s.c} ${s.c===1?'comentário':'comentários'}">${I('chat')}${fmtK(s.c)}</span>`:''}</span>`:''}
pubCard=function(p){return `<div class="book pubc" data-act="pubOpen" data-o="${esc(p.owner)}" data-id="${esc(p.id)}" role="button" tabindex="0" aria-label="${esc(p.title)}">
   ${coverHTML(p)}
   <div class="book-meta"><b>${esc(p.title)}</b><small>${esc(p.author||'Autor desconhecido')}${p.owner===S.uid?' · seu':''}</small><small class="pc-g">${ageTag(p)}<span>${p.kind==='rpg'?'RPG':esc(p.genre||'Sem gênero')}${p.kind==='rpg'&&p.genre?' · '+esc(p.genre):''}${p.st==='completa'?' · completa':''}</span></small>${p.synopsis?`<p class="pc-s">${esc(p.synopsis)}</p>`:''}${pubStats(p)}${p.kind==='rpg'?`<span class="pill mo" data-mo="${esc(p.id)}" data-mid="${esc(p.owner)}"></span>`:''}</div></div>`};

/* ---------- pesquisa, filtros e ordem ---------- */
const F0=()=>({g:'',st:'',ch:'',size:'',age:'',date:'',upd:'',pop:'',rate:'',inc:[],exc:[]});
const FDEF=[['st','Situação',[['','Todas'],['completa','Completas'],['andamento','Em andamento'],['pausada','Em pausa']]],['ch','Capítulos',[['','Qualquer'],['1-5','1 a 5'],['6-20','6 a 20'],['21-9999','21 ou mais']]],['size','Tamanho',[['','Qualquer'],['0-10000','Até 10 mil palavras'],['10001-40000','10 a 40 mil'],['40001-100000','40 a 100 mil'],['100001-99999999','Mais de 100 mil']]],['age','Classificação',[['','Todas'],...AGES.map(([k,l])=>[k,k==='L'?'Só livre':'Até '+l])]],['date','Publicação',[['','Qualquer data'],['7','Últimos 7 dias'],['30','Últimos 30 dias'],['365','Último ano']]],['upd','Capítulo novo',[['','Qualquer data'],['7','Últimos 7 dias'],['30','Últimos 30 dias']]],['pop','Popularidade',[['','Qualquer'],['1','Com alguma reação'],['10','10 reações ou mais'],['50','50 reações ou mais']]],['rate','Avaliação',[['','Qualquer'],['4','4 ou mais'],['3','3 ou mais']]]];
const SORTS=[['new','Mais recentes'],['upd','Capítulo novo'],['pop','Mais populares'],['com','Mais comentadas'],['rate','Melhor avaliadas'],['az','Título A–Z']];
const pub0=p=>p.at0||p.updatedAt||0;
const exF=()=>S.exF=S.exF||F0();
const exOn=()=>FDEF.filter(([k])=>exF()[k]).length+exF().inc.length+exF().exc.length;
/* v58: categorias = gênero + tags das obras publicadas. A lista sai do que está publicado: quando alguém publica com uma categoria nova, ela entra sozinha. */
const catClean=t=>String(t||'').trim().replace(/^#+/,'').replace(/[\s.,;:!?…]+$/,'').trim(),catKey=t=>{const k=norm(catClean(t)).replace(/[-_\s]+/g,' ');return k==='ficcao historica'?'historico':k==='sci fi'||k==='ficcao cientifica'?'ficcao cientifica':k};
const pubCats=p=>new Set([p.genre,...(Array.isArray(p.tags)?p.tags:[])].map(catKey).filter(Boolean));
function catList(all,base){const b=new Map(base.map(g=>[catKey(g),{g,n:0,base:1}])),m=new Map(b);for(const p of all)for(const t of [p.genre,...(Array.isArray(p.tags)?p.tags:[])]){const k=catKey(t);if(!k)continue;if(!m.has(k)){const c=catClean(t);m.set(k,{g:c.charAt(0).toUpperCase()+c.slice(1),n:0})}}
 for(const p of all)for(const k of pubCats(p))m.get(k).n++;const L=[...m.values()];return{base:L.filter(x=>x.base),more:L.filter(x=>!x.base).sort((a,b)=>(catKey(a.g)==='outro')-(catKey(b.g)==='outro')||b.n-a.n||a.g.localeCompare(b.g,'pt'))}}
function pubMatch(p,q,f){if(f.g&&!pubCats(p).has(catKey(f.g)))return false;if(f.st&&p.st!==f.st)return false;
 if(f.ch){const [a,b]=f.ch.split('-').map(Number),n=p.chapters||0;if(n<a||n>b)return false}
 if(f.age){const o=AGES.map(a=>a[0]);if(!p.age||o.indexOf(p.age)>o.indexOf(f.age))return false}
 if(f.size){const [a,b]=f.size.split('-').map(Number),n=p.words||0;if(n<a||n>b)return false}
 if(f.upd&&Date.now()-pubLc(p)>+f.upd*864e5)return false;
 if(f.inc.length||f.exc.length){const T=pubTagSet(p);if(!f.inc.every(t=>T.has(norm(t)))||f.exc.some(t=>T.has(norm(t))))return false}
 if(f.date&&Date.now()-pub0(p)>+f.date*864e5)return false;const s=(f.pop||f.rate)&&socOf(p);if(f.pop&&s.pop<+f.pop)return false;if(f.rate&&!(s.n&&s.avg>=+f.rate))return false;
 if(q){const hay=norm([p.title,p.author,p.genre,p.synopsis,...(Array.isArray(p.tags)?p.tags:[])].join(' '));if(!q.split(/\s+/).every(w=>hay.includes(w.replace(/^#/,''))))return false}return true}
const wAvg=s=>s.n?(s.avg*s.n+3.5*3)/(s.n+3):0;
function pubSort(L,k){const c={new:(a,b)=>pub0(b)-pub0(a),upd:(a,b)=>pubLc(b)-pubLc(a),pop:(a,b)=>socOf(b).pop-socOf(a).pop||pub0(b)-pub0(a),com:(a,b)=>socOf(b).c-socOf(a).c||pub0(b)-pub0(a),rate:(a,b)=>wAvg(socOf(b))-wAvg(socOf(a))||pub0(b)-pub0(a),az:(a,b)=>String(a.title).localeCompare(b.title,'pt')}[k];return [...L].sort(c||((a,b)=>pub0(b)-pub0(a)))}
function exShell(bk){const f=exF();return `${bk?`<section class="hero env-h"><div class="grow"><h1>Livros</h1><p>Leia o que a comunidade publicou e publique o seu.</p></div>${VISITOR()?'':`<button class="btn primary" data-act="newProject" data-type="book">${I('plus')} Escrever um livro</button>`}</section>`:'<div id="exBan"></div>'}
  <div class="homewrap env-tools"><label class="env-q">${I('search')}<input id="exq" type="search" aria-label="Buscar por título, autor, gênero, tag ou palavra-chave" placeholder="Título, autor, gênero, tag ou palavra" value="${esc(S.exQ||'')}"></label>${bk?'':`<div class="seg" id="exK">${[['all','Tudo'],['book','Livros'],['rpg','RPG']].map(([k,l])=>`<button data-k="${k}" class="${S.exK===k?'on':''}">${l}</button>`).join('')}</div>`}<button class="btn" data-act="exFil" aria-expanded="${!!S.exFO}">${I('filter')} Filtros <span id="exFn"></span></button><select id="exS" aria-label="Ordenar">${SORTS.map(([k,l])=>`<option value="${k}" ${S.exS===k?'selected':''}>${l}</option>`).join('')}</select></div>
  <div class="homewrap"><div class="chips shelf-chips" id="exG"></div><div class="fil" id="exFil" ${S.exFO?'':'hidden'}>${FDEF.map(([k,l,o])=>`<label>${l}<select data-f="${k}">${o.map(([v,t])=>`<option value="${v}" ${f[k]===v?'selected':''}>${t}</option>`).join('')}</select></label>`).join('')}${tagFil()}<button class="btn ghost" data-act="exClr">Limpar filtros</button></div></div>
  <div id="exTop"></div><div class="homewrap" id="exHd"></div>
  <div class="shelf" id="exList"><div class="empty" style="grid-column:1/-1"><div class="spin"></div>Carregando publicações…</div></div><div class="homewrap ex-more-w" id="exMo"></div><div id="exEnd"></div>`}
function exBind(){$('#exq').oninput=debounce(()=>{S.exQ=$('#exq').value;S.exN=0;drawExplore()},200);$('#exS').onchange=e=>{S.exS=e.target.value;S.exN=0;drawExplore()};
 $$('#exFil select').forEach(s=>s.onchange=()=>{exF()[s.dataset.f]=s.value;S.exN=0;drawExplore()});
 tagBind();
 $$('#exK button').forEach(b=>b.onclick=()=>{S.exK=S.exD=b.dataset.k;S.exN=0;$$('#exK button').forEach(x=>x.classList.toggle('on',x===b));drawExplore()})}
ACT.exFil=el=>{S.exFO=!S.exFO;$('#exFil').hidden=!S.exFO;el.setAttribute('aria-expanded',S.exFO)};
ACT.exClr=()=>{S.exF=F0();S.exQ='';S.exN=0;if($('#exq'))$('#exq').value='';$$('#exFil select').forEach(s=>s.value='');tagDraw();drawExplore()};
ACT.exGen=el=>{exF().g=el.dataset.g&&catKey(exF().g)===catKey(el.dataset.g)?'':el.dataset.g;S.exN=0;drawExplore()};
ACT.exAll=()=>{S.exAll=1;drawExplore()};
ACT.exMoreB=()=>{S.exN=(S.exN||24)+24;drawExplore()};
const crow=(id,t,p,L,min=2)=>L.length>=min?envSec(id,secH(t,p),`<div class="crow">${L.map(pubCard).join('')}</div>`):'';
function exDraw(){const box=$('#exList');if(!box||!S.pubs)return;const q=norm(S.exQ).trim(),f=exF(),bk=S.env==='books',all=visPubs().filter(p=>S.exK==='all'||p.kind===S.exK),nf=exOn();
 const cl=catList(all,GEN_MAIN),on=catKey(f.g),mr=S.exAll?cl.more:cl.more.filter((x,i)=>i<12||catKey(x.g)===on),gs=[...cl.base,...mr];
 $('#exG').innerHTML=`<button class="chip ${f.g?'':'on'}" data-act="exGen" data-g="">Todos</button>`+gs.map(({g,n})=>{return `<button class="chip ${on===catKey(g)?'on':''} ${n?'':'zero'}" data-act="exGen" data-g="${esc(g)}">${esc(g)}${n?` <span>${n}</span>`:''}</button>`}).join('')+(cl.more.length>mr.length?`<button class="chip" data-act="exAll">Mais ${cl.more.length-mr.length}</button>`:'');
 $('#exFn').textContent=nf?'('+nf+')':'';
 const L=pubSort(all.filter(p=>pubMatch(p,q,f)),S.exS),browse=!q&&!nf&&!f.g,N=S.exN||24;
 const top=$('#exTop'),end=$('#exEnd');top.innerHTML='';end.innerHTML='';if(!bk)exBanner(all);
 if(browse&&bk){const rd=libList().filter(x=>x.k!=='rpg'&&x.st==='lendo').slice(0,4);if(rd.length)top.innerHTML=envSec('exRead',secH('Continuar lendo'),`<div class="rdlist">${rd.map(libRow).join('')}</div>`)}
 if(browse&&!bk&&all.length){const books=all.filter(p=>p.kind!=='rpg'),rp=all.filter(p=>p.kind==='rpg'),safe=books.filter(p=>p.age!=='18'),big=all.length>4,fe=big?pubSort(safe.filter(p=>p.cover||p.synopsis),'pop').slice(0,3):[];
  const rec=recFor(books),day=3600e3;
  top.innerHTML=(fe.length?envSec('dsFeat',secH('Livros em destaque'),`<div class="feat3">${fe.map(p=>`<div class="ff" data-act="pubOpen" data-o="${esc(p.owner)}" data-id="${esc(p.id)}" role="button" tabindex="0">${coverHTML(p,'cfeat')}<div><h3>${esc(p.title)}</h3><small>${esc(p.author||'')}</small><small class="pc-g">${ageTag(p)}<span>${esc(p.genre||'')}</span></small><p>${esc(p.synopsis||'')}</p>${pubStats(p)}</div></div>`).join('')}</div>`):'')+
   crow('dsPop','Histórias populares','As que mais receberam curtidas, notas e comentários.',pubSort(books.filter(p=>socOf(p).pop>0),'pop').slice(0,12))+
   (rec.L.length?crow('dsRec','Para você',`Porque você lê ${esc(rec.g)}.`,rec.L.slice(0,12)):'')+
   (big?crow('dsNew','Novas publicações','',pubSort(books,'new').slice(0,12)):'')+
   crow('dsUpd','Atualizadas recentemente','',books.filter(p=>p.at0&&pubLc(p)-p.at0>day).sort((a,b)=>pubLc(b)-pubLc(a)).slice(0,12))+
   (S.exK!=='book'?crow('dsRpg','Campanhas de RPG','',pubSort(rp,'new').slice(0,12),1):'');
  const au=authorsOf(all).sort((a,b)=>authorPop(b,all)-authorPop(a,all)||b.n-a.n).slice(0,6);end.innerHTML=au.length?envSec('exAut',secH('Autores em destaque','',`<button class="btn ghost" data-act="env" data-k="community">Ver todos</button>`),`<div class="au-grid">${au.map(authorCard).join('')}</div>`):''}
 $('#exHd').innerHTML=S.pubs.length?secH(browse?(bk?'Todos os livros':'Todas as publicações'):`${L.length} ${L.length===1?'resultado':'resultados'}`,'',browse?'':'<button class="btn ghost" data-act="exClr">Limpar</button>'):'';
 box.innerHTML=L.length?L.slice(0,N).map(pubCard).join(''):`<div class="env-empty" style="grid-column:1/-1"><span class="ee-i">${I(S.pubs.length?'search':'book')}</span><div class="grow"><b>${S.pubs.length?'Nada encontrado':'Nada publicado ainda'}</b><p>${S.pubs.length?'Tente outra palavra ou menos filtros.':'Seja o primeiro: abra um projeto no Estúdio e toque em Publicar.'}</p></div></div>`;
 $('#exMo').innerHTML=L.length>N?`<button class="btn" data-act="exMoreB">Mostrar mais</button>`:'';
 onPeersChange()}
const authorPop=(a,all)=>all.filter(p=>p.owner===a.uid).reduce((s,p)=>s+socOf(p).pop,0);
/* recomendações: gêneros do que a pessoa leu, guardou ou curtiu */
function recFor(books){const w={},seen=new Set();for(const x of libList()){seen.add(x.o+'__'+x.id);if(x.g)w[x.g]=(w[x.g]||0)+(x.st==='lido'?3:x.st==='lendo'?2:1)}for(const k in (S.soc?S.soc.mine.re:{})){seen.add(k);const p=books.find(b=>pubK(b)===k);if(p&&p.genre)w[p.genre]=(w[p.genre]||0)+2}
 const g=Object.keys(w).sort((a,b)=>w[b]-w[a])[0];return{g,L:g?pubSort(books.filter(p=>p.genre===g&&p.owner!==S.uid&&!seen.has(pubK(p))),'pop'):[]}}
function exBanner(all){const b=$('#exBan');if(!b||b.dataset.ok)return;b.dataset.ok=1;const nb=all.filter(p=>p.kind!=='rpg').length;b.innerHTML=`<div class="homewrap"><section class="ban"><h1>Descobrir</h1><p>Histórias para ler e mundos para jogar, criados por quem usa o Inkmind.</p><div class="row wrap"><button class="btn primary" data-act="env" data-k="books">Ver livros</button><button class="btn" data-act="env" data-k="rpg">Jogar RPG</button></div></section></div>`}

/* ---------- página do livro ---------- */
const pubFind=(o,id)=>(S.pubs||[]).find(x=>x.owner===o&&x.id===id);
ACT.pubOpen=async el=>{const {o,id}={...el.dataset};await loadPubs();const p=pubFind(o,id);if(!p)return toast('Esta publicação não está mais disponível.','err');renderBook(p)};
function starsHTML(v,edit){return `<span class="stars ${edit?'edt':''}" ${edit?'role="group" aria-label="Sua nota"':`role="img" aria-label="${nf1(v)} de 5"`}>${[1,2,3,4,5].map(i=>edit?`<button data-act="rate" data-s="${i}" class="${i<=v?'on':''}" aria-label="${i} de 5" aria-pressed="${i===v}">${I('star')}</button>`:`<i class="${i<=Math.round(v)?'on':''}">${I('star')}</i>`).join('')}</span>`}
async function renderBook(p){S.BK=p;S.BKT=null;S.P=null;const k=S.env==='studio'||!ENVN[S.env]?(S.env='discover'):S.env,mine=p.owner===S.uid,rpg=p.kind==='rpg',lb=libGet(p.owner,p.id),s=socOf(p);
 $('#app').innerHTML=`<div class="home env-book ${rpg?'env-rpg':''}">${envHead(k)}<div class="homewrap"><div class="bk-amb" aria-hidden="true" style="${coverStyle(p)}">${p.cover?`<img src="${esc(p.cover)}" alt="">`:''}</div><button class="btn ghost sm au-back" data-act="envBack">${I('back')} ${k==='library'?'Voltar à biblioteca':ENVN[k]}</button>
  <section class="bk"><div class="bk-cv">${coverHTML(p,'bkcov')}</div><div class="bk-t"><h1>${esc(p.title)}</h1><p class="bk-by">por <button class="lnk" data-act="authorOpen" data-o="${esc(p.owner)}">${esc(p.author||'Autor desconhecido')}</button></p>
   <div id="bkSt" class="bk-st"></div>
   ${p.synopsis?`<p class="bk-s">${esc(p.synopsis)}</p>`:'<p class="bk-s muted">O autor ainda não escreveu a sinopse.</p>'}
   ${(p.cw||[]).length?`<p class="bk-cw"><b>Avisos de conteúdo</b> ${p.cw.map(esc).join(', ')}</p>`:''}
   ${(p.tags||[]).length?`<div class="chips">${p.tags.map(t=>`<button class="chip" data-act="tagGo" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>`:''}
   <dl class="bk-m">${[[rpg?'Tipo':'Gênero',rpg?'Campanha de RPG':p.genre],[rpg?'Seções':'Capítulos',String(p.chapters||0)],['Situação',PUB_ST[p.st]],['Leitura',p.words?(p.words<13800?`${Math.max(1,Math.round(p.words/230))} min`:`${Math.round(p.words/13800)} h`):'']].filter(x=>x[1]).map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}${ageTag(p)?`<div><dt>Classificação</dt><dd>${ageTag(p)}</dd></div>`:''}</dl>
   ${bkProg(p,lb)}
   <div class="row wrap bk-act bk-main"><button class="btn primary" data-act="bkRead">${bkGoL(lb)}</button>${rpg?'<button class="btn primary" data-act="bkPlay">Ir para a mesa</button>':''}<button class="btn" data-act="bkTocGo">${I('toc')} Ver sumário</button>${mine?'':'<button class="btn" data-act="bkFav" id="bkFav"></button>'}</div>
   <div class="row wrap bk-act bk-sec">${mine||rpg?'':'<button class="btn ghost" data-act="serFw" id="serFw"></button>'}<button class="btn ghost" data-act="bkLib" id="bkLib"></button>${mine?'':'<button class="btn ghost" data-act="bkLike" id="bkLike"></button>'}<button class="btn ghost" data-act="lsAdd">${I('plus')} Lista</button><button class="btn ghost" data-act="shareGo" data-k="obra" data-a="${esc(p.owner)}.${esc(p.id)}" data-t="${esc(p.title)}" aria-label="Compartilhar">${I('share')}</button><button class="btn ghost" data-act="bkMore" aria-label="Mais opções">${I('more')}</button></div>
   ${rpg?`<p class="small"><span class="pill mo" data-mo="${esc(p.id)}" data-mid="${esc(p.owner)}"></span></p>`:''}</div></section>
  <div class="bk-2"><section id="bkCm"></section><section id="bkToc">${secH(rpg?'Seções':'Capítulos')}<p class="muted small">Carregando…</p></section></div></div></div>`;
 $('.home').scrollTop=0;bkDraw();onPeersChange();
 let book=null;try{const d=await S.db.doc(`pubs/${p.owner}/books/${p.id}`).get();book=d.exists?d.data():null}catch{}
 const t=$('#bkToc');if(!t||S.BK!==p)return;const toc=(book&&book.toc)||[];S.BKT=toc;if(cmtsOf(p).some(c=>c.c)&&!($('#cmX')&&$('#cmX').value))bkDraw();
 t.innerHTML=secH(rpg?'Seções':'Capítulos',`Publicado em ${new Date(pub0(p)).toLocaleDateString('pt-BR')}${p.at0&&p.updatedAt-p.at0>36e5?' · atualizado em '+new Date(p.updatedAt).toLocaleDateString('pt-BR'):''}`)+(toc.length?`<ol class="toc">${toc.map((c,i)=>`${c.part?`<li class="tp">${esc(c.part)}</li>`:''}<li><button data-act="bkCh" data-i="${i}"><span>${i+1}</span><em>${esc(c.title)}</em>${lb&&serNew(lb)&&i>=lb.n?'<i class="nw">novo</i>':''}${c.t?`<time>${new Date(c.t).toLocaleDateString('pt-BR',{day:'numeric',month:'short'})}</time>`:''}</button></li>`).join('')}</ol>`:'<p class="muted">Sem capítulos.</p>')}
function bkDraw(){const p=S.BK;if(!p||!$('#bkSt'))return;const s=socOf(p),me=socMe(p),mine=p.owner===S.uid,can=!mine&&!VISITOR()&&S.backend==='cloud';
 $('#bkSt').innerHTML=(s.n?`${starsHTML(s.avg)}<b>${nf1(s.avg)}</b><span>${s.n} ${s.n===1?'avaliação':'avaliações'}</span>`:'<span>Ainda sem avaliações</span>')+(s.l?`<span>· ${s.l} ${s.l===1?'curtida':'curtidas'}</span>`:'');
 const lk=$('#bkLike');if(lk){lk.innerHTML=I('like')+(me.l?' Curtido':' Curtir');lk.classList.toggle('on',!!me.l);lk.setAttribute('aria-pressed',!!me.l)}
 serFwDraw(p);const lb=$('#bkLib');lb.innerHTML=I('shelf')+(libGet(p.owner,p.id)?' Na biblioteca':' Guardar');
 const cs=cmtsOf(p);
 $('#bkCm').innerHTML=(can?`<div class="myrate"><b>${me.s?'Sua nota':'O que você achou?'}</b>${starsHTML(nInt(me.s,1,5),true)}${me.s?'<button class="btn sm ghost" data-act="rate" data-s="0">Tirar nota</button>':''}</div>`:'')+secH(cs.length?`${cs.length} ${cs.length===1?'comentário':'comentários'}`:'Comentários')+
  (VISITOR()?'<p class="muted small">Crie uma conta grátis para comentar.</p>':S.backend==='cloud'?`<form id="cmF"><textarea id="cmX" rows="2" maxlength="800" placeholder="${mine?'Responda aos leitores':'Conte o que achou, sem spoiler do final'}" aria-label="Seu comentário"></textarea><button class="btn primary" type="submit">Comentar</button></form>`:'')+
  (cs.length?`<ul class="cms">${cs.slice(0,S.cmAll?999:20).map(c=>{const i=c.c&&S.BKT?S.BKT.findIndex(t=>t.id===c.c):-1;return cmLi(c,p,i>=0?`<button class="lnk cm-at" data-act="bkCh" data-i="${i}">no capítulo ${i+1}</button>`:'')}).join('')}</ul>${cs.length>20&&!S.cmAll?'<button class="btn" data-act="cmAllB">Ver todos</button>':''}`:'<p class="muted">Nenhum comentário ainda.</p>');
 const f=$('#cmF');if(f)f.onsubmit=async e=>{e.preventDefault();const bt=f.querySelector('button');bt.disabled=true;if(await cmPost(p,$('#cmX').value))bkDraw();else bt.disabled=false}}
/* grava um comentário; ex = {c: capítulo, q: trecho, n: ocorrência} quando vem do leitor */
async function cmPost(p,x,ex={}){x=String(x||'').trim();if(!x||!socCan('comentar'))return false;if(!S.soc)await loadPubs();const n=Object.values(S.soc.C).flat().filter(c=>c.u===S.uid);if(n.filter(c=>Date.now()-c.t<6e4).length>=4){toast('Espere um minuto antes de comentar de novo.');return false}if(n.length>=400){toast('Você chegou ao limite de comentários. Apague algum antigo.','err');return false}
 const id=uid(),c={k:pubK(p),x:x.slice(0,800),t:Date.now(),...(ex.c?{c:ex.c}:{}),...(ex.q?{q:String(ex.q).slice(0,240),n:ex.n||0}:{})};try{await socWrite({cm:{[id]:c}});const {k,...r}=c;(S.soc.C[k]=S.soc.C[k]||[]).unshift({id,u:S.uid,...r});toast('Comentário publicado');return true}catch(er){console.warn(er);toast('Não consegui publicar agora.','err');return false}}
ACT.cmAllB=()=>{S.cmAll=1;bkDraw()};
ACT.rate=async el=>{const p=socP();if(!p||!socCan('avaliar'))return;const w=reactSet(p,{s:+el.dataset.s});bkDraw();await w};
ACT.bkLike=async()=>{const p=socP();if(!p||!socCan('curtir'))return;const w=reactSet(p,{l:socMe(p).l?0:1});bkDraw();await w};
ACT.bkLib=async()=>{await libToggle(S.BK);bkDraw()};
async function ageOK(p){if(p.age!=='18'||p.owner===S.uid||S.prefs.age18)return true;const v=await modal({title:'Conteúdo para maiores de 18 anos',body:'<p style="margin-top:0">O autor classificou esta obra como imprópria para menores de 18 anos.</p>',actions:[{label:'Voltar'},{label:'Tenho 18 anos ou mais',cls:'primary',value:'ok'}]});if(v!=='ok')return false;S.prefs.age18=1;savePrefs();return true}
ACT.bkRead=async()=>{const p=S.BK,l=libGet(p.owner,p.id);if(await ageOK(p))renderReader(p.owner,p.id,serAt(l))};
ACT.bkCh=async el=>{const p=S.BK,i=+el.dataset.i;if(await ageOK(p))renderReader(p.owner,p.id,i)};
ACT.bkPlay=async()=>{if(await ageOK(S.BK))openTable(S.BK.id,{fromExplore:true})};
ACT.bkMore=el=>{const p=S.BK;if(p.owner===S.uid)return ikMenu(el,[{i:I('pen'),t:'Abrir no Estúdio',run:()=>S.projects.some(x=>x.id===p.id)?openProject(p.id):toast('Este projeto não está nesta conta.')}],{title:p.title});moreMenu(el,{type:'pub',id:p.id,owner:p.owner,ownerName:p.author,title:p.title})};
ACT.tagGo=async el=>{const t=el.dataset.t;S.env='discover';S.exF=F0();S.exQ='#'+t;S.exN=0;await renderExplore()};
ACT.cmMenu=el=>{const p=socP(),{u,c:id}={...el.dataset},c=cmtsOf(p).find(x=>x.id===id&&x.u===u);if(!c)return;const its=[],nm=((S.authors||{})[u]||{}).name||'Leitor';
 if(u===S.uid)its.push({i:I('trash'),t:'Apagar meu comentário',run:async()=>{try{await socWrite({cm:{[id]:null}});S.soc.C[pubK(p)]=S.soc.C[pubK(p)].filter(x=>x!==c);bkDraw()}catch{toast('Não consegui apagar agora.','err')}}});
 else{if(p.owner===S.uid)its.push({i:I('eye'),t:'Esconder no meu livro',d:'Ninguém mais vê',run:async()=>{try{await socWrite({hc:{[id]:1}});S.soc.hid[S.uid+'|'+id]=1;bkDraw()}catch{toast('Não consegui esconder agora.','err')}}});
  its.push({i:I('flag'),t:'Denunciar',run:()=>reportDlg({type:'cm',id,owner:u,ownerName:nm,title:'Comentário: '+c.x.slice(0,90)})},{i:I('ban'),t:'Bloquear '+nm,run:()=>{blockUser(u,nm);bkDraw()}})}
 ikMenu(el,its,{title:'Comentário'})};

/* ---------- dados da publicação: situação, classificação e tags ---------- */
const pubTags=s=>[...new Set(String(s||'').split(/[,;\n]+/).map(t=>catClean(t).slice(0,24)).filter(Boolean))].slice(0,8);
const pubFields=p=>{const m=p.pub||{};return `<div class="row pf"><div class="grow"><label class="f">Situação</label><select data-pf="st">${Object.entries(PUB_ST).map(([k,l])=>`<option value="${k}" ${(m.st||'andamento')===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="grow"><label class="f">Classificação</label><select data-pf="age"><option value="">Escolha…</option>${AGES.map(([k,l])=>`<option value="${k}" ${m.age===k?'selected':''}>${l}</option>`).join('')}</select></div></div><label class="f">Tags, separadas por vírgula</label><input data-pf="tags" maxlength="200" placeholder="Ex.: magia, dragões, vingança" value="${esc((m.tags||[]).join(', '))}"><p class="small muted" style="margin:5px 0 0">Ao publicar, cada tag vira uma categoria em Livros e Descobrir.</p><details class="cwd" ${(m.cw||[]).length?'open':''}><summary>Avisos de conteúdo</summary><div class="cwl">${CWARN.map(w=>`<label><input type="checkbox" data-cw="${esc(w)}" ${(m.cw||[]).includes(w)?'checked':''}> ${esc(w)}</label>`).join('')}</div></details>`};
function pubBind(root,p){$$('[data-pf]',root).forEach(i=>i.onchange=()=>{p.pub={st:'andamento',...(p.pub||{}),[i.dataset.pf]:i.dataset.pf==='tags'?pubTags(i.value):i.value};saveProject()});$$('[data-cw]',root).forEach(i=>i.onchange=()=>{p.pub={st:'andamento',...(p.pub||{}),cw:$$('[data-cw]:checked',root).map(x=>x.dataset.cw)};saveProject()})}
{const _re=RENDER.export;RENDER.export=function(...a){const r=_re.apply(this,a);const c=$('.pubcard');if(c&&S.backend==='cloud'&&!c.querySelector('[data-pf]')){const b=c.querySelector('.row.wrap');if(b){b.insertAdjacentHTML('beforebegin','<div class="pfs">'+pubFields(P())+'</div>');pubBind(c,P())}}return r}}
{const _pd=ACT.pubDo;ACT.pubDo=async function(...a){const p=P();if(S.backend==='cloud'&&!(p.pub&&p.pub.age)){const v=await modal({title:'Antes de publicar',body:`<p style="margin-top:0">A classificação indicativa ajuda cada leitor a escolher. Você pode mudar depois.</p>${pubFields(p)}`,onMount:ov=>pubBind(ov,p),actions:[{label:'Cancelar'},{label:'Publicar',cls:'primary',onClick:ov=>{if(!$('[data-pf=age]',ov).value){toast('Escolha a classificação.');return false}$$('[data-pf]',ov).forEach(i=>i.onchange());return 'ok'}}]});if(v!=='ok')return}return _pd.apply(this,a)}}
/* moderação também esconde comentários */
{const _mh=modHide;modHide=async function(t,hide){if(!['cm','world','prof','grp','list'].includes(t.type))return _mh.apply(this,arguments);const id=t.type+'__'+t.owner+'__'+t.id;try{if(hide){await S.db.doc('hidden/'+id).set({type:t.type,id:t.id,owner:t.owner||null,title:String(t.title||'').slice(0,120),by:S.uid,t:Date.now()});S.hidden.add(id)}else{await S.db.doc('hidden/'+id).delete();S.hidden.delete(id)}toast(hide?'Conteúdo ocultado.':'Conteúdo visível de novo.');if($('#modBox'))drawMod()}catch(e){console.warn(e);toast('Sem permissão de moderação.','err')}}}
