/* ============ v47: os seis ambientes ============
   Descobrir · Livros · RPG · Comunidade · Biblioteca · Estúdio
   Só reorganiza o que já existe: publicações (pubs), mesas (games), coautoria (collab) e projetos.
   O que é novo aqui fica nas preferências da pessoa (S.prefs, salvas na conta dela):
     S.prefs.lib     = { 'autor__livro': {o,id,k,t,a,g,c,n,i,st,col,at} }   leituras guardadas
     S.prefs.libCols = ['Fantasia', …]                                     coleções
     S.prefs.follow  = { uid: nome }                                       autores que ela segue
   Descobrir e Livros são desenhados por renderExplore (js/05); Estúdio por renderHome (js/02). */
Object.assign(ICONS,{compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',books:'<path d="M5 4h4v16H5zM9 6h4v14H9z"/><path d="m14 7.5 3.8-1 3.2 12.3-3.8 1z"/>',people:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.4-3.6 2.8-5.4 6-5.4s5.600 1.800 6 5.400"/><path d="M15.500 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.600c2 .7 3.200 2.300 3.500 4.900"/>',shelf:'<path d="M6 3.500h12v17l-6-4-6 4z"/>',studio:'<path d="M20 4C12 4.500 7 9 5.500 18.500L4 21"/><path d="M20 4c.5 6-3.500 11-11.500 11.500M10 12h5"/>'});
const ENVS=[['discover','Descobrir','compass','Histórias, autores e campanhas publicados'],['books','Livros','book','Ler, publicar e explorar'],['rpg','RPG','dice','Campanhas, mesas e aprender a jogar'],['community','Comunidade','people','Autores, coautoria e grupos'],['library','Biblioteca','shelf','Suas leituras e coleções'],['studio','Estúdio','studio','Criar e gerenciar seus livros e universos']];
const ENVN=Object.fromEntries(ENVS.map(e=>[e[0],e[1]]));

/* ---------- topo e navegação ---------- */
const ENV_BAR=()=>VISITOR()?['studio','discover','rpg','books']:['studio','discover','books','rpg'];
function envHead(cur){const bar=ENV_BAR(),nm=k=>k==='studio'&&VISITOR()?'Início':ENVN[k],more=!bar.includes(cur);
 return `<header class="home-h"><button class="brand" data-act="env" data-k="${VISITOR()?'studio':'discover'}" aria-label="Inkmind"><img class="brand-wm" src="img/wordmark.webp" alt=""></button>
  <nav class="hnav" aria-label="Ambientes">${ENVS.map(([k,,ic])=>`<button data-act="env" data-k="${k}" class="${cur===k?'on':''} ${bar.includes(k)?'':'hide-m'}" style="--o:${bar.indexOf(k)}" ${cur===k?'aria-current="page"':''}>${I(ic)}<span>${nm(k)}</span></button>`).join('')}<button class="show-m ${more?'on':''}" data-act="envMore" style="--o:9" aria-label="Mais ambientes">${I('more')}<span>${more?ENVN[cur]:'Mais'}</span></button></nav><div class="sp"></div>
  ${cur==='studio'?`<span class="hsync hide-m">${VISITOR()?'Visitante':S.backend==='cloud'?'<i></i>Sincronizado':(lsOK?'<i></i>Salvo neste navegador':'<i class="w"></i>Sem armazenamento')}</span>`:''}
  <button class="btn sm ghost" data-act="cmdk" title="Buscar (Ctrl+K)" aria-label="Buscar">${I('search')}</button>
  <button class="btn sm ghost hide-m" data-act="themeQuick" title="Aparência" aria-label="Aparência">${I('brush')}</button>${accountChip()}</header>`}
async function envLeave(){if(S.P){await ACT.home()}closeTable();T.gid=null;S.P=null;S.cid=null;document.body.classList.remove('focus')}
async function envGo(k){await envLeave();S.env=k;
 if(k==='studio')return renderHome();
 if(k==='discover'||k==='books'){S.exQ='';return renderExplore()}
 return ({rpg:renderRpg,community:renderCommunity,library:renderLibrary}[k])()}
ACT.env=el=>envGo(el.dataset.k);
ACT.envBack=()=>envGo(S.env||'discover');
ACT.envMore=el=>{ikMenu(el,[...ENVS.filter(e=>!ENV_BAR().includes(e[0])).map(([k,l,ic,d])=>({i:I(ic),t:l,d,on:S.env===k,run:()=>envGo(k)})),'-',{i:I('hat'),t:'Aprender a jogar',d:'Tutorial, regras e guia do mestre',run:()=>ACT.learn(fakeEl())},{i:I('brush'),t:'Aparência',d:'Tema e cor de destaque',run:()=>ACT.themeQuick(fakeEl())}],{title:'Ambientes',sheet:true})};
const envPage=(k,sub,act,body)=>{$('#app').innerHTML=`<div class="home env-${k}">${envHead(k)}<section class="hero env-h"><div class="grow"><h1>${ENVN[k]}</h1><p>${sub}</p></div>${act?`<div class="env-act">${act}</div>`:''}</section>${body}</div>`};
const secH=(t,p='',act='')=>`<div class="sec-h"><div class="grow"><h2>${t}</h2>${p?`<p>${p}</p>`:''}</div>${act}</div>`;
const envSec=(id,h,inner)=>`<section class="homewrap env-sec" id="${id}">${h}${inner}</section>`;
const envEmpty=(ic,t,p,act='')=>`<div class="env-empty"><span class="ee-i">${I(ic)}</span><div class="grow"><b>${t}</b><p>${p}</p></div>${act}</div>`;
const visPubs=()=>(S.pubs||[]).filter(p=>!((ACL()||VISITOR())&&(isBlocked(p.owner)||S.hidden.has(hidPub(p.owner,p.id)))));
const envCloud=()=>S.backend==='cloud'&&!!S.uid;
const needCloud=()=>envEmpty('user','Entre na sua conta',`Esta parte funciona ${CLOUD_NEED()}.`,FBAVAIL()?'<button class="btn primary" data-act="inkLogin">Entrar</button>':'');

/* ---------- Descobrir e Livros: destaque, autores, gêneros e continuar lendo ---------- */
function authorsOf(L){const m={};for(const p of L){const a=m[p.owner]=m[p.owner]||{uid:p.owner,name:(S.authors&&S.authors[p.owner]&&S.authors[p.owner].name)||p.author||'Autor',n:0,b:0,r:0,at:0};a.n++;p.kind==='rpg'?a.r++:a.b++;a.at=Math.max(a.at,p.updatedAt||0)}return Object.values(m).sort((a,b)=>b.n-a.n||b.at-a.at)}
function authorCard(a){const ab=(S.authors||{})[a.uid]||{},f=(S.prefs.follow||{})[a.uid]!=null,me=a.uid===S.uid;
 return `<div class="au"><button class="au-m" data-act="authorOpen" data-o="${esc(a.uid)}"><span class="au-i" style="${/^#[0-9a-f]{3,8}$/i.test(ab.color||'')?'background:'+ab.color:''}">${esc(ab.emoji||(a.name||'?').trim()[0].toUpperCase())}</span><span class="grow"><b>${esc(a.name)}</b><small>${[a.b?a.b+(a.b===1?' livro':' livros'):'',a.r?a.r+(a.r===1?' campanha':' campanhas'):''].filter(Boolean).join(' · ')||'Sem publicações agora'}</small></span></button>${me||VISITOR()?'':`<button class="btn sm ${f?'ghost':''}" data-act="follow" data-o="${esc(a.uid)}" data-n="${esc(a.name)}" aria-pressed="${f}">${f?'Seguindo':'Seguir'}</button>`}</div>`}
function envExtras(L,q){const top=$('#exTop'),end=$('#exEnd');if(!top)return;const all=visPubs();
 if(S.env==='books'){const gs=[...new Set(all.filter(p=>p.kind!=='rpg').map(p=>p.genre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));if(S.exG&&!gs.includes(S.exG))S.exG='';
  const rd=q||S.exG?[]:libList().filter(x=>x.k!=='rpg'&&x.st==='lendo').slice(0,4);
  top.innerHTML=(gs.length>1?`<div class="homewrap"><div class="chips shelf-chips"><button class="chip ${S.exG?'':'on'}" data-act="exGen" data-g="">Todos os gêneros</button>${gs.map(g=>`<button class="chip ${S.exG===g?'on':''}" data-act="exGen" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div></div>`:'')+(rd.length?envSec('exRead',secH('Continuar lendo'),`<div class="rdlist">${rd.map(libRow).join('')}</div>`)+`<div class="homewrap">${secH('Todos os livros')}</div>`:'');return}
 const p=L.find(x=>x.cover&&x.synopsis)||L[0];
 top.innerHTML=!q&&S.exK==='all'&&p&&L.length>1?`<div class="homewrap"><section class="feat ${p.kind==='rpg'?'rpg':''}" aria-label="Em destaque">${coverHTML(p,'cfeat')}<div class="ft-tx"><h2>${esc(p.title)}</h2><p class="ft-by">${esc(p.author||'')}${p.genre?' · '+esc(p.genre):''}</p>${p.synopsis?`<p class="ft-sy">${esc(p.synopsis)}</p>`:''}<button class="btn primary" data-act="pubOpen" data-o="${esc(p.owner)}" data-id="${esc(p.id)}">${p.kind==='rpg'?'Ver campanha':'Ver livro'}</button></div></section></div>`:'';if(L.length&&!q)top.insertAdjacentHTML('beforeend',`<div class="homewrap">${secH(S.exK==='rpg'?'Campanhas publicadas':S.exK==='book'?'Livros publicados':'Publicados recentemente')}</div>`);
 const au=q?[]:authorsOf(all).slice(0,6);end.innerHTML=au.length?envSec('exAut',secH('Autores e mestres','',`<button class="btn ghost" data-act="env" data-k="community">Ver todos</button>`),`<div class="au-grid">${au.map(authorCard).join('')}</div>`):''}
ACT.exGen=el=>{S.exG=el.dataset.g;drawExplore()};

/* ---------- RPG ---------- */
function projCard(p){const n=p.chapters.length-(p.drafts||[]).length,r=p.type==='rpg';return `<div class="book" data-act="open" data-id="${p.id}" role="button" tabindex="0" aria-label="Abrir ${esc(p.title)}">${coverHTML(p)}<div class="book-meta"><b>${esc(p.title)}</b><small>${n} ${r?(n===1?'seção':'seções'):(n===1?'capítulo':'capítulos')}${p.published?' · publicado':''}</small></div></div>`}
async function renderRpg(){const mine=[...S.projects].filter(p=>p.type==='rpg').sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
 envPage('rpg','Crie campanhas, conduza a mesa e jogue com seus amigos.',`${VISITOR()?'':`<button class="btn primary" data-act="newProject" data-type="rpg">${I('plus')} Nova campanha</button>`}`,
  (VISITOR()?'':envSec('rpMine',secH('Suas campanhas','Mundo, fichas, mapas e textos.'),mine.length?'':envEmpty('map','Nenhuma campanha ainda','Crie a primeira e use a aventura pronta “O Porão do Moinho” para testar.','<button class="btn" data-act="newProject" data-type="rpg">Criar campanha</button>'))+(mine.length?`<div class="shelf">${mine.map(projCard).join('')}</div>`:''))+
  (envCloud()?'<div id="mesas"></div>'+(ACL()?openMesasHTML(12):''):`<div class="homewrap env-sec">${needCloud()}</div>`)+
  envSec('rpLearn',secH('Aprender','Para quem vai jogar ou mestrar pela primeira vez.'),`<div class="lr-grid">${[['tut','hat','Tutorial de 10 minutos','Crie um herói e vença o primeiro combate.'],['rules','book','Regras básicas','Dados, testes, combate e níveis.'],['gm','map','Ser mestre','Do primeiro jogo a campanhas inteiras.'],['kit','bag','Kit do mestre','Sorteia nomes, tavernas, rumores e tesouros.'],['gloss','search','Glossário','O que cada termo quer dizer.']].map(([t,ic,a,b])=>`<button class="lr" data-act="learn" data-lt="${t}">${I(ic)}<b>${a}</b><small>${b}</small></button>`).join('')}</div>`));
 if(envCloud()){loadMesas();if(ACL()){await loadHidden();openMesas()}}}

/* ---------- Comunidade ---------- */
async function renderCommunity(){const fw=S.prefs.follow||{};
 envPage('community','Encontre autores, escreva com outras pessoas e ache um grupo para jogar.','','<div id="cmBody"><div class="empty"><div class="spin"></div>Carregando a comunidade…</div></div>');
 if(!envCloud()){$('#cmBody').innerHTML=`<div class="homewrap env-sec">${needCloud()}</div>`;return}
 if(ACL()||VISITOR())await loadHidden();await loadPubs();const box=$('#cmBody');if(!box)return;
 const L=visPubs(),au=authorsOf(L),news=L.filter(p=>fw[p.owner]!=null).slice(0,6),col=Object.keys(S.colP||{}).map(id=>S.projects.find(p=>p.id===id)).filter(Boolean);
 box.innerHTML=(VISITOR()?'':envSec('cmNews',secH('De quem você segue'),news.length?'':envEmpty('people',Object.keys(fw).length?'Nada novo por enquanto':'Você ainda não segue ninguém','Siga autores e mestres abaixo. O que eles publicarem aparece aqui.'))+(news.length?`<div class="shelf">${news.map(pubCard).join('')}</div>`:''))+
  envSec('cmAut',secH('Autores e mestres','Quem já publicou no Inkmind.'),au.length?`<div class="au-grid">${au.slice(0,60).map(authorCard).join('')}</div>`:envEmpty('pen','Ninguém publicou ainda','Publique um livro ou campanha e seja a primeira pessoa daqui.'))+
  (VISITOR()?'':envSec('cmCol',secH('Escrevendo juntos','Projetos com coautores e leitores beta.'),col.length?`<div class="rdlist">${col.map(p=>{const c=S.colP[p.id],n=Object.keys(c.members||{}).length,r=colRoleOf(p.id);return `<div class="rdrow" data-act="open" data-id="${p.id}" role="button" tabindex="0">${coverHTML(p,'cmini')}<div class="grow"><b>${esc(p.title)}</b><small>${r==='owner'?'Seu projeto':r==='beta'?'Você é leitor beta':'Você é coautor'} · ${n} ${n===1?'pessoa':'pessoas'}</small></div></div>`}).join('')}</div>`:envEmpty('users','Nenhum projeto compartilhado',FBM()?'Abra um projeto no Estúdio e toque em <b>Compartilhar</b> para convidar coautores ou leitores beta.':'A escrita a várias mãos funciona no site do Inkmind.','<button class="btn" data-act="env" data-k="studio">Ir ao Estúdio</button>')))+
  (ACL()?openMesasHTML(6):'');
 onPeersChange();if(ACL())openMesas()}
ACT.follow=el=>{const u=el.dataset.o,f=S.prefs.follow=S.prefs.follow||{};if(f[u]!=null){delete f[u];toast('Você deixou de seguir '+el.dataset.n)}else{f[u]=el.dataset.n;toast('Seguindo '+el.dataset.n)}savePrefs();
 const on=f[u]!=null;$$(`[data-act=follow][data-o="${CSS.escape(u)}"]`).forEach(b=>{b.textContent=on?'Seguindo':'Seguir';b.classList.toggle('ghost',on);b.setAttribute('aria-pressed',on)})};
ACT.authorOpen=async el=>{const u=el.dataset.o;$$('.ov').forEach(o=>o.remove());await envLeave();if(!['discover','books','community'].includes(S.env))S.env='community';const back=S.env;
 await loadPubs();if(ACL()||VISITOR())await loadHidden();const L=visPubs().filter(p=>p.owner===u),a=authorsOf(L)[0]||{uid:u,name:(S.prefs.follow||{})[u]||'Autor',n:0,b:0,r:0},ab=(S.authors||{})[u]||{};
 $('#app').innerHTML=`<div class="home env-author">${envHead(back)}<div class="homewrap"><button class="btn ghost sm au-back" data-act="env" data-k="${back}">${I('back')} ${ENVN[back]}</button><div class="au-top">${authorCard(a)}${ab.bio?`<p>${esc(ab.bio)}</p>`:''}</div></div>${L.length?`<div class="shelf">${L.map(pubCard).join('')}</div>`:`<div class="homewrap">${envEmpty('book','Sem publicações agora','Quando esta pessoa publicar, aparece aqui.')}</div>`}</div>`;onPeersChange()};

/* ---------- Biblioteca: leituras e coleções ---------- */
const libK=(o,id)=>o+'__'+id;
const libGet=(o,id)=>(S.prefs.lib||{})[libK(o,id)]||null;
const libList=()=>Object.values(S.prefs.lib||{}).sort((a,b)=>(b.at||0)-(a.at||0));
const LIB_ST={lendo:'Lendo',quero:'Quero ler',lido:'Lidos'};
function libPut(p,x={}){if(VISITOR())return null;const L=S.prefs.lib=S.prefs.lib||{},k=libK(p.owner,p.id),c=typeof p.cover==='string'&&p.cover.length<400?p.cover:null;
 L[k]=Object.assign({o:p.owner,id:p.id,st:'quero',i:0,col:''},L[k]||{},{k:p.kind||'book',t:String(p.title||'').slice(0,140),a:String(p.author||'').slice(0,80),g:p.genre||'',c,n:p.chapters||(p.toc||[]).length||0,at:Date.now()},x);
 const ks=Object.keys(L);if(ks.length>300){ks.sort((a,b)=>(L[a].at||0)-(L[b].at||0));delete L[ks[0]]}savePrefs();return L[k]}
async function libToggle(p){if(VISITOR())return visitorBlock('guardar leituras');if(libGet(p.owner,p.id)){delete S.prefs.lib[libK(p.owner,p.id)];savePrefs();toast('Saiu da sua biblioteca')}else{libPut(p);toast('Guardado na sua biblioteca')}if(S.env==='books'&&$('#exList'))drawExplore()}
const libAsProj=x=>({title:x.t,author:x.a,cover:x.c});
function libRow(x){const pc=x.n?Math.min(100,Math.round((x.i+(x.st==='lido'?1:0))/x.n*100)):0;
 return `<div class="rdrow" data-act="libRead" data-o="${esc(x.o)}" data-id="${esc(x.id)}" role="button" tabindex="0" aria-label="Ler ${esc(x.t)}">${coverHTML(libAsProj(x),'cmini')}<div class="grow"><b>${esc(x.t)}</b><small>${esc(x.a||'')}</small>${x.st==='lido'?'<small>Lido</small>':x.st==='lendo'?`<small>Capítulo ${x.i+1} de ${x.n||'?'}</small><i class="pbar"><i style="width:${pc}%"></i></i>`:'<small>Quero ler</small>'}</div><button class="bk-m2" data-act="libMenu" data-o="${esc(x.o)}" data-id="${esc(x.id)}" aria-label="Opções de ${esc(x.t)}">${I('more')}</button></div>`}
function renderLibrary(){const all=libList(),cols=S.prefs.libCols||[],f=S.libF||'*',L=all.filter(x=>f==='*'||(f.startsWith('c:')?x.col===f.slice(2):x.st===f)),own=S.projects.filter(p=>p.type!=='rpg').sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)),pub=S.projects.filter(p=>p.published);
 const n=k=>all.filter(x=>x.st===k).length;
 envPage('library','Seus livros, leituras e coleções num só lugar.','<button class="btn" data-act="env" data-k="books">Procurar livros</button>',
  (VISITOR()?`<div class="homewrap env-sec">${envEmpty('shelf','A biblioteca é de quem tem conta','Crie uma conta grátis para guardar leituras e continuar de onde parou.','<button class="btn primary" data-act="inkLogin">Criar conta</button>')}</div>`:
  envSec('lbRead',secH('Leituras')+`<div class="chips shelf-chips"><button class="chip ${f==='*'?'on':''}" data-act="libF" data-f="*">Todas ${all.length||''}</button>${Object.entries(LIB_ST).map(([k,l])=>`<button class="chip ${f===k?'on':''}" data-act="libF" data-f="${k}">${l} ${n(k)||''}</button>`).join('')}${cols.map(c=>`<button class="chip ${f==='c:'+c?'on':''}" data-act="libF" data-f="c:${esc(c)}">${I('folder')} ${esc(c)}</button>`).join('')}<button class="chip ghost" data-act="libColNew">+ Coleção</button>${f.startsWith('c:')?'<button class="chip ghost" data-act="libColDel">Excluir coleção</button>':''}</div>`,
   L.length?`<div class="rdlist">${L.map(libRow).join('')}</div>`:envEmpty('shelf',all.length?'Nada aqui ainda':'Sua biblioteca está vazia',all.length?'Use ⋯ numa leitura para mudar a situação ou a coleção.':'Abra um livro em Livros ou Descobrir. Ele entra aqui sozinho, no capítulo em que você parou.','<button class="btn" data-act="env" data-k="books">Ver livros</button>'))+
  envSec('lbOwn',secH('Escritos por você',pub.length?pub.length+(pub.length===1?' publicado':' publicados'):'','<button class="btn ghost" data-act="env" data-k="studio">Abrir o Estúdio</button>'),own.length?'':envEmpty('pen','Você ainda não escreveu um livro','Comece por um capítulo em branco ou por um roteiro pronto.','<button class="btn" data-act="newProject" data-type="book">Escrever um livro</button>'))+(own.length?`<div class="shelf">${own.map(projCard).join('')}</div>`:'')))}
ACT.libF=el=>{S.libF=el.dataset.f;renderLibrary()};
ACT.libRead=el=>{const x=libGet(el.dataset.o,el.dataset.id);renderReader(el.dataset.o,el.dataset.id,x?x.i||0:0)};
ACT.libColNew=async()=>{const n=await ask('Nova coleção','Nome (ex.: Favoritos, Para reler)');if(!n)return null;const c=S.prefs.libCols=S.prefs.libCols||[];if(!c.includes(n))c.push(n);savePrefs();S.libF='c:'+n;if(S.env==='library')renderLibrary();return n};
ACT.libColDel=async()=>{const c=S.libF.slice(2);if(!await confirmDlg(`Excluir a coleção “${esc(c)}”? As leituras continuam na biblioteca.`,'Excluir coleção'))return;S.prefs.libCols=(S.prefs.libCols||[]).filter(x=>x!==c);libList().forEach(x=>{if(x.col===c)x.col=''});savePrefs();S.libF='*';renderLibrary()};
ACT.libMenu=el=>{const x=libGet(el.dataset.o,el.dataset.id);if(!x)return;const re=()=>{savePrefs();S.env==='library'?renderLibrary():drawExplore()};
 ikMenu(el,[...Object.entries({lendo:'Lendo',quero:'Quero ler',lido:'Já li'}).map(([k,l])=>({i:I(k==='lido'?'check':k==='lendo'?'book':'shelf'),t:l,on:x.st===k,run:()=>{x.st=k;re()}})),'-',...(S.prefs.libCols||[]).map(c=>({i:I('folder'),t:c,on:x.col===c,run:()=>{x.col=x.col===c?'':c;re()}})),{i:I('plus'),t:'Nova coleção',run:async()=>{const n=await ACT.libColNew();if(n){x.col=n;re()}}},'-',{i:I('trash'),t:'Tirar da biblioteca',run:()=>{delete S.prefs.lib[libK(x.o,x.id)];re()}}],{title:x.t})};
/* o leitor marca sozinho o capítulo em que a pessoa parou */
{const _sc=showReaderCh;showReaderCh=function(i,...a){const r=_sc.call(this,i,...a);try{const b=RD.book;if(b&&RD.owner!==S.uid&&!VISITOR()&&S.backend==='cloud'){const n=(b.toc||[]).length,cur=libGet(RD.owner,RD.pid),k=RD.idx||0;if(!cur||cur.i!==k||cur.st==='quero')libPut({...b,owner:RD.owner,id:RD.pid,chapters:n},{i:k,st:cur&&cur.st==='lido'?'lido':'lendo'})}libEnd()}catch(e){console.warn('biblioteca',e)}return r}}
function libEnd(){const nav=$('#rdPaper .rd-nav');if(!nav)return;const o=$('#rdDone');if(o)o.remove();const n=(RD.book.toc||[]).length;if(RD.idx!==n-1||VISITOR()||RD.owner===S.uid)return;const x=libGet(RD.owner,RD.pid);if(!x)return;
 nav.insertAdjacentHTML('afterend',`<p id="rdDone"><button class="btn" data-act="libDone">${x.st==='lido'?'Lido ✓':'Marcar como lido'}</button></p>`)}
ACT.libDone=()=>{const x=libGet(RD.owner,RD.pid);if(!x)return;x.st=x.st==='lido'?'lendo':'lido';savePrefs();libEnd()};
/* links antigos continuam valendo */
{const _lm=loadMesas;loadMesas=async function(...a){const r=await _lm.apply(this,a);$$('#mesas .mesa-del').forEach(b=>{b.innerHTML=I('trash')});return r}}
