/* ============ v49: página de leitura ============
   Usa o mesmo livro publicado (pubs/{autor}/books/{livro}/ch) e o mesmo estado RD.
   Guardado na conta de quem lê (S.prefs): rd (aparência), lib[chave].p (posição no capítulo) e .fv (favorito),
   mk[chave] (marcadores) e hist (histórico). Comentário de capítulo = pubs/{pessoa}.cm[id] com c (capítulo) e,
   quando é sobre um trecho, q (texto citado) e n (qual ocorrência do texto). */
Object.assign(ICONS,{mark:'<path d="M7 4h10v16l-5-4-5 4z"/>',toc:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
 panL:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9.500 5v14"/>',panR:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M14.500 5v14"/>'});
const RX_BG=[['creme','Clássico'],['perg','Envelhecido'],['escuro','Noturno'],['claro','Moderno'],['tema','Do app']],RX_FT=[['','Do livro'],['Literata','Com serifa'],['Inter','Sem serifa']],RX_W=[[560,'Estreita'],[680,'Média'],[840,'Larga']];
const rxLoc=()=>{try{return JSON.parse(localStorage.getItem('ink.rd')||'null')}catch{return null}};
const rxCfg=()=>{const c=Object.assign({bg:'',fs:0,lh:0,w:680,ft:'',toc:1,md:'livro',ps:0,mg:'',al:'',sp:'',snd:0,vol:50},(VISITOR()?rxLoc():S.prefs.rd)||{});if(!c.bg)c.bg=c.md==='rolo'?'tema':'creme';return c};
let rxNear=(a,b)=>Math.abs(a-b)<.015;
const rxSaveT=debounce(()=>savePrefs(),1200);
function rxSet(x){const c=Object.assign(rxCfg(),x);if(VISITOR()){try{localStorage.setItem('ink.rd',JSON.stringify(c))}catch{}}else{S.prefs.rd=c;rxSaveT()}return c}
const rxKey=()=>RD.owner+'__'+RD.pid,rxCh=()=>((RD.book&&RD.book.toc)||[])[RD.idx]||{};
/* a página do livro e o leitor usam os mesmos botões de nota, curtida e comentário */
function socP(){return $('.reader')?RD.p:S.BK}

renderReader=async function(owner,pid,idx){
 const b=busy('Abrindo…');let book=null;try{const s=await S.db.doc(`pubs/${owner}/books/${pid}`).get();book=s.exists?s.data():null}catch{}finally{b.done()}
 if(!book){toast('Esta publicação não está mais disponível.','err');return}
 const x=libGet(owner,pid);Object.assign(RD,{owner,pid,book,idx:idx||0,q:null,words:0,cc:null,at:x&&x.p&&x.i===(idx||0)?{f:x.p}:null,p:pubFind(owner,pid)||{...book,owner,id:pid}});
 const s=book.settings||{};[s.bodyFont,s.headFont].forEach(f=>f&&loadFont(f));const cf=rxCfg(),wide=!isPhone()&&innerWidth>=1100;
 const ib=(a,i,l,x='')=>`<button class="rx-b" data-act="${a}" title="${l}" aria-label="${l}" ${x}>${I(i)}</button>`;
 $('#app').innerHTML=`<div class="reader rx ${cf.toc&&wide?'rx-toc':''}" id="rx"><header class="rx-h">${ib('envBack','back','Voltar')}<div class="rx-t"><b>${esc(book.title)}</b><small id="rxWh"></small></div>
   <nav class="rx-bt" aria-label="Leitura">${ib('rxToc','toc','Sumário','id="rxTb"')}${ib('rxMark','mark','Marcar esta página','id="rxMk"')}<button class="rx-b rx-aa" data-act="rxLook" id="rxAa" title="Aparência da leitura" aria-label="Aparência da leitura" aria-expanded="false">Aa</button>${ib('rxFull','expand','Tela cheia','id="rxFu" aria-pressed="false"')}${ib('rxCm','chat','Comentários do capítulo','id="rxCb"')}${ib('rxMore','more','Mais opções')}</nav></header>
  <i class="rx-pb" aria-hidden="true"><i id="rxPb"></i></i>
  <div class="rx-g"><aside class="rx-s" id="rxS" aria-label="Sumário"></aside>
   <div class="rd-scroll" id="rdScroll" tabindex="-1"><article class="paper rd-paper" id="rdPaper"><div class="ch-kicker" id="rdK"></div><h1 class="rd-title" id="rdT"></h1><div class="prose" id="rdBody"></div>
    <div class="rd-nav"><button class="btn" id="rdPrev">${I('back')} Anterior</button><button class="btn primary" id="rdNext">Próximo capítulo</button></div><div id="rxEnd"></div></article></div>
   <aside class="rx-s rx-c" id="rxC" aria-label="Comentários do capítulo"></aside><div class="rx-sc" data-act="rxClose"></div></div>
  <select id="rdCh" hidden>${(book.toc||[]).map((c,i)=>`<option value="${i}">${i+1}</option>`).join('')}</select><div class="rx-l" id="rxL" hidden></div></div>`;
 $('#rdBody').classList.toggle('web',s.paraStyle==='web');$('#rdBody').classList.toggle('dropcap',!!s.dropcap);rxLookApply();
 $('#rdPrev').onclick=()=>IB.on?ibTurn(-1,()=>showReaderCh(RD.idx-1)):showReaderCh(RD.idx-1);$('#rdNext').onclick=()=>IB.on?ibTurn(1,()=>showReaderCh(RD.idx+1)):showReaderCh(RD.idx+1);
 $('#rdScroll').addEventListener('scroll',rxScroll,{passive:true});
 await showReaderCh(RD.idx);
 await loadPubs();if(!$('#rx')||RD.pid!==pid)return;RD.p=pubFind(owner,pid)||RD.p;rxSide();rxSocial()
};
{const _s=showReaderCh;showReaderCh=async function(i,...a){const toc=RD.book.toc||[],k=clamp(i,0,Math.max(0,toc.length-1)),x=libGet(RD.owner,RD.pid);
 if(k!==RD.idx)rxPos(true);if(x&&x.i!==k)x.p=0;rxHist(k);RD.q=null;rxSelHide();
 const r=_s.call(this,i,...a);rxSide();rxHead();$('#rxEnd').innerHTML='';await r;if(RD.idx!==k||!$('#rx'))return;
 RD.words=countWords($('#rdBody').textContent);$('#rdNext').hidden=k>=toc.length-1;
 const at=RD.at;RD.at=null;rxSocial();if(at)rxGo(at);rxScroll();return r}}

/* ---------- posição, progresso, marcadores e histórico ---------- */
function rxFrac(){const s=$('#rdScroll'),b=$('#rdBody');if(!s||!b||!b.offsetHeight)return 0;const top=b.getBoundingClientRect().top-s.getBoundingClientRect().top;return clamp((90-top)/b.offsetHeight,0,1)}
function rxGo(at){const s=$('#rdScroll'),b=$('#rdBody');if(!s||!b)return;const go=()=>{const top=b.getBoundingClientRect().top-s.getBoundingClientRect().top+s.scrollTop;s.scrollTop=top+at.f*b.offsetHeight-90};go();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(s.isConnected&&Math.abs(rxFrac()-at.f)>.02&&!RD.moved)go()})}
function rxSeen(){const s=$('#rdScroll'),b=$('#rdBody');if(!s||!b)return 0;return clamp((s.getBoundingClientRect().bottom-b.getBoundingClientRect().top)/Math.max(1,b.offsetHeight),0,1)}
function rxHead(){const n=(RD.book.toc||[]).length,left=Math.ceil(RD.words*(1-rxSeen())/230),w=$('#rxWh');if(w)w.textContent=n?`${RD.idx+1} de ${n}${RD.words?left>0?` · ${left} min${isPhone()?'':' para o fim do capítulo'}`:' · fim do capítulo':''}`:'';
 const p=$('#rxPb');if(p)p.style.width=(RD.words?rxSeen()*100:0)+'%';const m=$('#rxMk');if(m){const on=!!rxMarkHere();m.classList.toggle('on',on);m.setAttribute('aria-pressed',on);m.title=on?'Tirar o marcador':'Marcar esta página'}}
let rxRaf=0,rxPosAt=0;const rxPosT=debounce(()=>rxPos(),4000);
function rxScroll(){if(rxRaf)return;rxRaf=requestAnimationFrame(()=>{rxRaf=0;if(!$('#rx'))return;rxHead();rxSelHide();rxPosT()})}
/* a posição vai para a conta no máximo 1× por minuto, ou ao sair */
function rxPos(force){if(!$('#rx')||!RD.words)return;const x=libGet(RD.owner,RD.pid);if(!x||x.i!==RD.idx)return;const f=Math.round(rxFrac()*1000)/1000;if(Math.abs((x.p||0)-f)<.005)return;x.p=f;if(force||Date.now()-rxPosAt>6e4){rxPosAt=Date.now();savePrefs()}else RD.dirty=1}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#rx')){rxPos(true);if(RD.dirty){RD.dirty=0;savePrefs()}}});
{const _b=ACT.envBack;ACT.envBack=function(...a){if($('#rx')){rxPos(true);if(RD.dirty){RD.dirty=0;savePrefs()}}return _b.apply(this,a)}}
function rxHist(i){if(VISITOR()||RD.owner===S.uid||S.backend!=='cloud')return;const c=(RD.book.toc||[])[i];if(!c)return;const H=S.prefs.hist=S.prefs.hist||[],j=H.findIndex(h=>h.o===RD.owner&&h.id===RD.pid&&h.i===i);if(j>=0)H.splice(j,1);H.unshift({o:RD.owner,id:RD.pid,i,t:String(RD.book.title||'').slice(0,120),n:String(c.title||'').slice(0,80),at:Date.now()});if(H.length>60)H.length=60}
const rxMarks=()=>((S.prefs.mk||{})[rxKey()]||[]);
const rxMarkHere=()=>{const f=rxFrac(),c=rxCh().id;return rxMarks().find(m=>m.c===c&&rxNear(m.f,f))};
function rxSnip(){const s=$('#rdScroll').getBoundingClientRect().top+70,el=[...$('#rdBody').children].find(e=>e.getBoundingClientRect().bottom>s&&e.textContent.trim());return el?el.textContent.trim().slice(0,90):''}
function rxMarkAdd(f,q){if(VISITOR())return visitorBlock('usar marcadores');const M=S.prefs.mk=S.prefs.mk||{},k=rxKey(),L=M[k]=M[k]||[];if(L.length>=40)return toast('São até 40 marcadores por livro. Apague algum antigo.');L.push({id:uid(),c:rxCh().id,f:Math.round(f*1000)/1000,q:q.slice(0,90),t:Date.now()});savePrefs();rxHead();rxSide();toast('Página marcada')}
function rxMarkDel(id){const M=S.prefs.mk||{},k=rxKey();M[k]=(M[k]||[]).filter(m=>m.id!==id);if(!M[k].length)delete M[k];savePrefs();rxHead();rxSide()}
ACT.rxMark=()=>{const m=rxMarkHere();if(m){rxMarkDel(m.id);toast('Marcador tirado')}else rxMarkAdd(rxFrac(),rxSnip())};
ACT.rxMarkDel=el=>rxMarkDel(el.dataset.id);
ACT.rxMarkGo=el=>{const m=rxMarks().find(x=>x.id===el.dataset.id),i=(RD.book.toc||[]).findIndex(c=>m&&c.id===m.c);if(!m)return;if(i<0)return toast('Este capítulo saiu do livro.');rxDrawer('');if(IB.on){const go=()=>{if(i===RD.idx)return rxGo(m);RD.at=m;return showReaderCh(i)},d=i-RD.idx||Math.floor(ibColOf(m.f)/IB.n)-IB.s;d?ibTurn(d>0?1:-1,go):go()}else if(i===RD.idx)rxGo(m);else{RD.at=m;showReaderCh(i)}};

/* ---------- sumário, obra e autor ---------- */
function rxSide(){const s=$('#rxS');if(!s)return;const p=RD.p,b=RD.book,toc=b.toc||[],mk=rxMarks(),st=socOf(p),au=(S.authors||{})[RD.owner]||{},fw=(S.prefs.follow||{})[RD.owner]!=null,mine=RD.owner===S.uid,y=s.scrollTop;
 s.innerHTML=`<div class="rx-w">${coverHTML(p,'cmini')}<div><b>${esc(b.title)}</b><small>${[p.genre,PUB_ST[p.st]].filter(Boolean).map(esc).join(' · ')} ${ageTag(p)}</small>${st.n?`<small class="rx-rt">${I('star')} ${nf1(st.avg)} · ${st.n} ${st.n===1?'avaliação':'avaliações'}</small>`:''}</div></div>
  <div class="rx-au"><button class="lnk" data-act="authorOpen" data-o="${esc(RD.owner)}">${esc(b.author||au.name||'Autor')}</button>${mine||VISITOR()?'':`<button class="btn sm ${fw?'ghost':''}" data-act="follow" data-o="${esc(RD.owner)}" data-n="${esc(b.author||au.name||'Autor')}" aria-pressed="${fw}">${fw?'Seguindo':'Seguir'}</button>`}</div>
  ${mk.length?`<h2>Marcadores</h2><ul class="rx-mk">${mk.map(m=>{const i=toc.findIndex(c=>c.id===m.c);return `<li><button data-act="rxMarkGo" data-id="${m.id}"><small>${i<0?'Capítulo removido':esc((i+1)+'. '+toc[i].title)}</small><span>${esc(m.q||'Início da página')}</span></button><button class="rx-x" data-act="rxMarkDel" data-id="${m.id}" aria-label="Apagar marcador">${I('close')}</button></li>`}).join('')}</ul>`:''}
  ${sumNav()}<h2>${b.kind==='rpg'?'Seções':'Capítulos'}</h2><ol class="rx-ol">${toc.map((c,i)=>`${c.part&&(i===0||toc[i-1].part!==c.part)?`<li class="rx-pt">${esc(c.part)}</li>`:''}<li><button data-act="rxCh" data-i="${i}" ${i===RD.idx?'aria-current="true"':''}><span>${i+1}</span><em>${esc(c.title)}</em>${sumPg(i)}</button></li>`).join('')}</ol>`;s.scrollTop=y}
const rxOver=()=>IB.on||innerWidth<1100;   // sumário e comentários por cima da leitura
const rxDrawer=w=>{const r=$('#rx');if(!r)return;if(rxOver())r.classList.remove('rx-toc');r.classList.remove('rx-cm');if(w)r.classList.add(w)};
ACT.rxClose=()=>{const r=$('#rx');r.classList.remove('rx-toc','rx-cm')};
ACT.rxToc=()=>{const r=$('#rx'),on=r.classList.toggle('rx-toc');if(rxOver())r.classList.remove('rx-cm');else rxSet({toc:on?1:0});if(on){const c=$('#rxS [aria-current]');if(c)c.scrollIntoView({block:'nearest'})}};
ACT.rxCh=el=>{if(rxOver())rxDrawer('');const i=+el.dataset.i;if(i!==RD.idx)IB.on?ibTurn(i>RD.idx?1:-1,()=>showReaderCh(i)):showReaderCh(i)};

/* ---------- aparência ---------- */
function rxLookApply(){const c=rxCfg(),s=(RD.book&&RD.book.settings)||{},r=$('#rx'),p=$('#rdPaper');if(!r)return;r.dataset.bg=c.bg;if(c.ft)loadFont(c.ft);
 p.style.setProperty('--bf',fontStack(c.ft||s.bodyFont||'Literata'));p.style.setProperty('--hf',fontStack(s.headFont||'Fraunces'));p.classList.toggle('rx-of',!!c.ft);p.style.setProperty('--fs',(c.fs||Math.max(17,+s.fontSize||18))+'px');p.style.setProperty('--lh',c.lh||s.lineHeight||1.7);p.style.setProperty('--align',c.al||(isPhone()?'left':(s.align||'justify')));p.style.setProperty('--ps',(+c.ps||0)+'em');p.classList.toggle('rx-ps',+c.ps>0);p.style.setProperty('--pw',c.w+'px')}
function rxLookDraw(){const c=rxCfg(),s=RD.book.settings||{},fs=c.fs||Math.max(17,+s.fontSize||18),lh=+(c.lh||s.lineHeight||1.7),seg=(k,L,v)=>`<div class="rx-sg" role="group">${L.map(([a,l])=>`<button data-act="rxOpt" data-k="${k}" data-v="${a}" class="${String(v)===String(a)?'on':''}" aria-pressed="${String(v)===String(a)}">${l}</button>`).join('')}</div>`;
 $('#rxL').innerHTML=`<div class="rx-bg" role="group" aria-label="Fundo">${RX_BG.map(([k,l])=>`<button data-act="rxOpt" data-k="bg" data-v="${k}" data-bg="${k}" class="${c.bg===k?'on':''}" aria-pressed="${c.bg===k}"><i>Aa</i>${l}</button>`).join('')}</div>
  <div class="rx-st"><span>Tamanho</span><button data-act="rxStep" data-k="fs" data-d="-1" aria-label="Diminuir a letra">A−</button><b>${fs}</b><button data-act="rxStep" data-k="fs" data-d="1" aria-label="Aumentar a letra">A+</button></div>
  <div class="rx-st"><span>Espaço entre linhas</span><button data-act="rxStep" data-k="lh" data-d="-1" aria-label="Diminuir o espaço">−</button><b>${lh.toFixed(1).replace('.',',')}</b><button data-act="rxStep" data-k="lh" data-d="1" aria-label="Aumentar o espaço">+</button></div>
  ${seg('ft',RX_FT,c.ft)}${isPhone()?'':seg('w',RX_W,c.w)}<button class="btn sm ghost" data-act="rxReset">Voltar ao padrão do livro</button>`}
ACT.rxLook=()=>{const l=$('#rxL');l.hidden=!l.hidden;$('#rxAa').setAttribute('aria-expanded',!l.hidden);if(!l.hidden)rxLookDraw()};
const rxKeep=x=>{const f=rxFrac();rxSet(x);rxLookApply();rxLookDraw();if(f>0)rxGo({f});rxHead()};
ACT.rxOpt=el=>{const {k,v}={...el.dataset};rxKeep({[k]:k==='w'?+v:v})};
ACT.rxStep=el=>{const c=rxCfg(),s=RD.book.settings||{},d=+el.dataset.d;rxKeep(el.dataset.k==='fs'?{fs:clamp((c.fs||Math.max(17,+s.fontSize||18))+d,9,40)}:{lh:clamp(Math.round((+(c.lh||s.lineHeight||1.7)+d*.1)*10)/10,1.2,2.4)})};
ACT.rxReset=()=>rxKeep({bg:'',fs:0,lh:0,w:680,ft:'',af:0,ps:0,mg:'',al:'',sp:'',an:''});
document.addEventListener('mousedown',e=>{const l=$('#rxL');if(l&&!l.hidden&&!l.contains(e.target)&&!e.target.closest('#rxAa')){l.hidden=true;$('#rxAa').setAttribute('aria-expanded',false)}});
document.addEventListener('keydown',e=>{if(!$('#rx')||$('.ov')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(/^f$/i.test(e.key))ACT.rxFull();else if(e.key==='Escape'){if(!$('#rxL').hidden)ACT.rxLook();else if(RD.full&&!$('#rx').matches('.rx-toc,.rx-cm'))rxFull(0);else $('#rx').classList.remove('rx-cm')}else if(IB.on&&/^Arrow(Left|Right)$/.test(e.key)){if(!$('.ib-op,.ik-pop'))(e.shiftKey?ibChap:ibStep)(e.key==='ArrowRight'?1:-1)}else if(e.key==='ArrowRight'&&!$('#rdNext').disabled)$('#rdNext').click();else if(e.key==='ArrowLeft'&&!$('#rdPrev').disabled)$('#rdPrev').click()});

/* ---------- mais opções ---------- */
ACT.rxMore=el=>{const p=RD.p,mine=RD.owner===S.uid,x=libGet(RD.owner,RD.pid),me=socMe(p);
 ikMenu(el,[...(mine||VISITOR()?[]:[{i:I('star'),t:x&&x.fv?'Tirar dos favoritos':'Pôr nos favoritos',d:'Só você vê',on:!!(x&&x.fv),run:()=>{const y=libGet(RD.owner,RD.pid)||libPut({...RD.book,owner:RD.owner,id:RD.pid});y.fv=y.fv?0:1;savePrefs();toast(y.fv?'Está nos seus favoritos':'Saiu dos favoritos')}},
  {i:I('shelf'),t:x?'Tirar da biblioteca':'Guardar na biblioteca',run:()=>libToggle({...RD.book,owner:RD.owner,id:RD.pid})},{i:I('like'),t:me.l?'Descurtir':'Curtir',d:'Conta para o autor',on:!!me.l,run:()=>ACT.bkLike()},'-']),
  {i:I('toc'),t:'Pôr numa lista de leitura',run:()=>ACT.lsAdd()},{i:I('share'),t:'Compartilhar',run:()=>shareIt('obra',RD.owner+'.'+RD.pid,RD.book.title)},{i:I('book'),t:'Página do livro',run:async()=>{rxPos(true);await loadPubs();const q=pubFind(RD.owner,RD.pid);q?renderBook(q):toast('Esta publicação não está na lista agora.')}},...(mine?[]:[{i:I('flag'),t:'Denunciar esta publicação',run:()=>ACT.reportBook()}])],{title:RD.book.title})};

/* ---------- comentários do capítulo e de trechos ---------- */
const rxCmts=()=>cmtsOf(RD.p).filter(c=>c.c&&c.c===rxCh().id);
function rxSocial(){if(!$('#rx'))return;const L=rxCmts(),n=L.length,last=RD.idx===(RD.book.toc||[]).length-1,mine=RD.owner===S.uid,can=!mine&&!VISITOR()&&S.backend==='cloud',me=socMe(RD.p);
 $('#rxCb').innerHTML=I('chat')+(n?`<i>${n}</i>`:'');rxMarkQ(L);
 $('#rxEnd').innerHTML=`${last&&can?`<div class="myrate"><b>${me.s?'Sua nota para o livro':'O que você achou do livro?'}</b>${starsHTML(nInt(me.s,1,5),true)}</div>`:''}${last?serEnd():''}<button class="btn" data-act="rxCm">${I('chat')} ${n?`${n} ${n===1?'comentário':'comentários'} neste capítulo`:'Comentar este capítulo'}</button>`;rxCmDraw()}
function cmLi(c,p,q){const a=(S.authors||{})[c.u]||{};return `<li data-cid="${esc(c.id)}"><button class="au-p" data-act="authorOpen" data-o="${esc(c.u)}" aria-label="Ver perfil">${avOf(c.u,a.name)}</button><div class="grow"><p class="cm-h"><b>${esc(a.name||'Leitor')}</b>${c.u===p.owner?'<span class="pill">autor</span>':''}<small>${esc(modWhen(c.t))}</small></p>${q||''}<p>${esc(c.x)}</p></div>${S.uid?`<button class="bk-m2" data-act="cmMenu" data-u="${esc(c.u)}" data-c="${esc(c.id)}" aria-label="Opções do comentário">${I('more')}</button>`:''}</li>`}
function rxCmDraw(){const box=$('#rxC');if(!box)return;const L=rxCmts(),old=$('#rxX')?$('#rxX').value:'',foc=document.activeElement===$('#rxX');
 box.innerHTML=`<div class="rx-ch"><h2>${L.length?`${L.length} ${L.length===1?'comentário':'comentários'}`:'Comentários'}</h2><button class="rx-x" data-act="rxCm" aria-label="Fechar comentários">${I('close')}</button></div>
  ${VISITOR()?'<p class="muted small">Crie uma conta grátis para comentar.</p>':S.backend==='cloud'?`<form id="rxF">${RD.q?`<blockquote class="rx-q">${esc(RD.q.q)}<button type="button" class="rx-x" data-act="rxQx" aria-label="Comentar o capítulo, sem trecho">${I('close')}</button></blockquote>`:''}<textarea id="rxX" rows="3" maxlength="800" aria-label="Seu comentário" placeholder="${RD.q?'Fale deste trecho':'Fale deste capítulo'}"></textarea><button class="btn primary" type="submit">Comentar</button></form>${RD.q?'':'<p class="muted small">Para comentar um trecho, selecione o texto.</p>'}`:''}
  ${L.length?`<ul class="cms">${L.map(c=>cmLi(c,RD.p,c.q?`<button class="rx-q" data-act="rxQgo" data-c="${esc(c.id)}">${esc(c.q)}</button>`:'')).join('')}</ul>`:'<p class="muted">Ninguém comentou este capítulo ainda.</p>'}`;
 const f=$('#rxF');if(!f)return;$('#rxX').value=old;if(foc)$('#rxX').focus();f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;const ok=await cmPost(RD.p,$('#rxX').value,{c:rxCh().id,...(RD.q||{})});if(ok){RD.q=null;$('#rxX').value='';rxSocial()}else b.disabled=false}}
ACT.rxCm=()=>{const r=$('#rx'),on=!r.classList.contains('rx-cm');rxDrawer(on?'rx-cm':'')};
ACT.rxQx=()=>{RD.q=null;rxCmDraw()};
ACT.rxQgo=el=>{const m=$(`#rdBody mark.rxq[data-q="${CSS.escape(el.dataset.c)}"]`);if(!m)return toast('O autor mudou este trecho depois do comentário.');if(rxOver())rxDrawer('');m.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});$$(`#rdBody mark.rxq[data-q="${CSS.escape(el.dataset.c)}"]`).forEach(x=>{x.classList.add('hit');setTimeout(()=>x.classList.remove('hit'),1600)})};
/* o trecho é achado pelo próprio texto: continua certo se o autor mexer em outras partes do capítulo */
function rxFind(flat,q,n){let i=-1,k=-1;while((i=flat.indexOf(q,i+1))>=0){k++;if(k===n)return i}return flat.indexOf(q)}
function rxMarkQ(L){const b=$('#rdBody');$$('mark.rxq',b).forEach(m=>m.replaceWith(...m.childNodes));b.normalize();const flat=b.textContent;
 for(const c of L){if(!c.q)continue;const a=rxFind(flat,c.q,c.n||0);if(a<0)continue;const z=a+c.q.length,w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),hit=[];let o=0,t;while((t=w.nextNode())&&o<z){const e=o+t.length;if(e>a&&t.nodeValue.trim())hit.push([t,Math.max(0,a-o),Math.min(t.length,z-o)]);o=e}
  for(const [t2,s,e] of hit){if(e<=s)continue;let n=t2;if(e<n.length)n.splitText(e);if(s>0)n=n.splitText(s);const m=document.createElement('mark');m.className='rxq';m.dataset.q=c.id;n.replaceWith(m);m.appendChild(n)}}}
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('#rdBody mark.rxq');if(!m||!getSelection().isCollapsed)return;rxDrawer('rx-cm');const li=$(`#rxC li[data-cid="${CSS.escape(m.dataset.q)}"]`);if(li){li.scrollIntoView({block:'center'});li.classList.add('hit');setTimeout(()=>li.classList.remove('hit'),1600)}});
function rxSelHide(){const s=$('#rxSel');if(s)s.remove();RD.sel=null}
function rxSelRead(){const s=getSelection(),b=$('#rdBody');if(!b||!s.rangeCount||s.isCollapsed)return null;const r=s.getRangeAt(0);if(!b.contains(r.startContainer)||!b.contains(r.endContainer))return null;
 const pre=document.createRange();pre.setStart(b,0);pre.setEnd(r.startContainer,r.startOffset);let a=pre.toString().length,q=r.toString();const lead=q.length-q.trimStart().length;a+=lead;q=q.trim().slice(0,240).trim();if(q.length<3)return null;
 const flat=b.textContent;let n=0,i=-1;while((i=flat.indexOf(q,i+1))>=0&&i<a)n++;return{q,n,f:clamp(a/Math.max(1,flat.length),0,1),box:r.getBoundingClientRect()}}
document.addEventListener('selectionchange',debounce(()=>{if(!$('#rx'))return;const x=rxSelRead();if(!x){if(!$('#rxSel:hover'))rxSelHide();return}rxSelHide();RD.sel=x;
 $('#rx').insertAdjacentHTML('beforeend',`<div class="rx-sel" id="rxSel"><button data-act="rxSelC">${I('chat')} Comentar trecho</button><button data-act="rxSelM">${I('mark')} Marcar</button></div>`);
 const el=$('#rxSel'),below=x.box.bottom+12+el.offsetHeight<innerHeight-8;el.style.top=(below?x.box.bottom+12:Math.max(70,x.box.top-el.offsetHeight-12))+'px';el.style.left=clamp(x.box.left+x.box.width/2-el.offsetWidth/2,8,innerWidth-el.offsetWidth-8)+'px';el.addEventListener('pointerdown',e=>e.preventDefault())},220));
ACT.rxSelC=()=>{const x=RD.sel;rxSelHide();if(!x||!socCan('comentar'))return;RD.q={q:x.q,n:x.n};getSelection().removeAllRanges();rxDrawer('rx-cm');rxCmDraw();setTimeout(()=>$('#rxX')&&$('#rxX').focus(),60)};
ACT.rxSelM=()=>{const x=RD.sel;rxSelHide();if(!x)return;getSelection().removeAllRanges();const b=$('#rdBody'),s=$('#rdScroll');rxMarkAdd(clamp((x.box.top-b.getBoundingClientRect().top)/Math.max(1,b.offsetHeight),0,1),x.q)};
{const _b=bkDraw;bkDraw=function(...a){if($('#rx'))return rxSocial();return _b.apply(this,a)}}

/* ---------- biblioteca: favoritos e histórico ---------- */
function histHTML(){const H=S.prefs.hist||[],day=t=>new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'long'});let d='';return H.length?`<ul class="rx-hi">${H.map((h,i)=>{const n=day(h.at),t=n!==d?`<li class="rx-pt">${n}</li>`:'';d=n;return t+`<li><button data-act="histGo" data-i="${i}"><b>${esc(h.t)}</b><small>${h.i+1}. ${esc(h.n)}</small></button><small>${new Date(h.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small></li>`}).join('')}</ul><p><button class="btn sm ghost" data-act="histClr">Limpar histórico</button></p>`:envEmpty('clock','Nenhuma leitura ainda','Os capítulos que você abrir aparecem aqui, do mais novo para o mais antigo.')}
ACT.histGo=el=>{const h=(S.prefs.hist||[])[+el.dataset.i];if(h){S.BK=null;renderReader(h.o,h.id,h.i)}};
ACT.histClr=async()=>{if(!await confirmDlg('Apagar o histórico de leitura? Biblioteca e marcadores continuam.','Apagar'))return;S.prefs.hist=[];savePrefs();renderLibrary()};
