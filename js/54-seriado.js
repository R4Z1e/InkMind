/* ============ v52: leitura seriada, filtros finos e visão do autor ============
   Publicar por capítulo: p.pub.hold[capítulo]=1 segura o capítulo; o que já estava publicado e foi segurado sai da publicação.
   Sumário publicado (toc): h = marca do texto (capítulo igual não é regravado), t = quando o capítulo saiu.
   Resumo da publicação: lc {t, ti, q} = último lançamento de capítulo; cw = avisos de conteúdo. Obras antigas não têm esses campos e continuam valendo.
   Leitor: S.prefs.lib[chave].fw = quer aviso; capítulos novos = capítulos de agora − x.n (quantos havia na última leitura).
   Sem contagem de leituras nem publicação com hora marcada: as duas exigem um servidor (plano pago do Firebase). */
const CWARN=['Violência','Morte de personagem','Conteúdo sexual','Linguagem forte','Drogas e álcool','Abuso','Suicídio ou autolesão','Preconceito','Terror intenso'];
const pubHeld=(p,id)=>!!(p.pub&&p.pub.hold&&p.pub.hold[id]);
const pubHash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)|0;b=(b*31+c)|0}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const pubLc=p=>(p.lc&&p.lc.t)||p.updatedAt||0;
const serN=x=>{const p=pubFind(x.o,x.id);return p?p.chapters||0:x.n||0};
const serNew=x=>x&&x.n&&x.o!==S.uid?Math.max(0,serN(x)-x.n):0;
/* por onde continuar: terminou o que havia e saiu mais? vai para o primeiro novo */
const serAt=x=>!x?0:serNew(x)&&x.i===x.n-1&&(x.st==='lido'||x.e===x.i)?x.n:x.i||0;
/* x.e = capítulo que a pessoa leu até o fim (vale também para capítulo curto, que cabe na tela) */
{const _p=rxPos;rxPos=function(force){if($('#rx')&&RD.words){const x=libGet(RD.owner,RD.pid);if(x&&x.i===RD.idx&&x.e!==x.i&&rxSeen()>.95){x.e=x.i;if(force)savePrefs();else RD.dirty=1}}return _p.apply(this,arguments)}}
/* o que virou notícia numa obra de outra pessoa; pequenas correções não avisam ninguém */
function serNews(p,fo){const x=libGet(p.owner,p.id),tr=x&&x.fw;if(!fo&&!tr)return null;const lc=p.lc,t0=p.at0||p.updatedAt;
 if(lc?lc.q>0&&lc.t>t0:p.updatedAt-t0>36e5)return lc?{t:lc.t,x:lc.q===1?'publicou um capítulo novo':`publicou ${lc.q} capítulos novos`,s:lc.ti}:{t:p.updatedAt,x:'atualizou'};
 return fo?{t:t0,x:'publicou'}:null}

/* ---------- acompanhar a história ---------- */
function serFwDraw(p){const b=$('#serFw');if(!b)return;const x=libGet(p.owner,p.id),on=!!(x&&x.fw);b.innerHTML=I('bell2')+(on?' Acompanhando':' Acompanhar');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.title='Aviso quando sair capítulo novo'}
function serTog(p){if(VISITOR()){visitorBlock('acompanhar histórias');return false}if(S.backend!=='cloud'||!S.uid){toast('Entre na sua conta para acompanhar.');return false}const x=libGet(p.owner,p.id);if(x){x.fw=x.fw?0:1;savePrefs()}else libPut(p,{fw:1});const on=!!libGet(p.owner,p.id).fw;toast(on?'Você recebe um aviso quando sair capítulo novo':'Você não recebe mais avisos desta história');return true}
ACT.serFw=()=>{if(serTog(S.BK))bkDraw()};
ACT.serEnd=()=>{if(serTog({...RD.p,owner:RD.owner,id:RD.pid}))rxSocial()};
function serEnd(){const p=RD.p;if(!p||RD.owner===S.uid||VISITOR()||S.backend!=='cloud'||p.st==='completa'||p.kind==='rpg')return'';const x=libGet(RD.owner,RD.pid),on=!!(x&&x.fw);return `<div class="ser-e"><b>${p.st==='pausada'?'A história está em pausa':'Você chegou ao último capítulo publicado'}</b><button class="btn ${on?'':'primary'}" data-act="serEnd" aria-pressed="${on}">${I('bell2')} ${on?'Acompanhando':'Avisar quando sair o próximo'}</button></div>`}
/* a Biblioteca precisa das publicações para saber o que é novo */
{const _r=renderLibrary;renderLibrary=function(...a){const r=_r.apply(this,a);if(S.backend==='cloud'&&libList().length&&!(S.pubs&&S._pubsAt&&Date.now()-S._pubsAt<18e4))loadPubs().then(()=>{if(S.env==='library'&&$('#lbRead')&&!$('.ov,.ik-pop')&&libList().some(serNew))_r.apply(this,a)}).catch(()=>{});return r}}

/* ---------- filtros por tag e aviso ---------- */
const pubTagSet=p=>new Set([...(Array.isArray(p.tags)?p.tags:[]),...(Array.isArray(p.cw)?p.cw:[])].map(norm));
const TGF=[['inc','Com todas estas tags','Ex.: magia'],['exc','Sem estas tags ou avisos','Ex.: violência']];
const tagFil=()=>TGF.map(([k,l,h])=>`<div class="tgf"><label for="tg_${k}">${l}</label><div class="tgf-b"><span id="tl_${k}"></span><input id="tg_${k}" data-tg="${k}" list="tgAll" maxlength="24" placeholder="${h}" enterkeyhint="done"></div></div>`).join('')+'<datalist id="tgAll"></datalist><p class="small muted tgf-n">Avisos dependem do que cada autor informou.</p>';
function tagDraw(){for(const [k] of TGF){const s=$('#tl_'+k);if(s)s.innerHTML=exF()[k].map(t=>`<button type="button" class="chip on" data-act="tgX" data-k="${k}" data-t="${esc(t)}" aria-label="Tirar ${esc(t)}">${esc(t)} ×</button>`).join('')}
 const d=$('#tgAll');if(d&&S.pubs){const n={};for(const p of visPubs())for(const t of p.tags||[])n[t]=(n[t]||0)+1;d.innerHTML=[...new Set([...Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,60),...CWARN])].map(t=>`<option value="${esc(t)}">`).join('')}}
function tagAdd(k,v){const L=exF()[k];for(const t of pubTags(v)){if(L.length<8&&!L.some(x=>norm(x)===norm(t)))L.push(t);const o=exF()[k==='inc'?'exc':'inc'],i=o.findIndex(x=>norm(x)===norm(t));if(i>=0)o.splice(i,1)}S.exN=0;tagDraw();drawExplore()}
function tagBind(){$$('[data-tg]').forEach(i=>{const go=()=>{if(i.value.trim()){const v=i.value;i.value='';tagAdd(i.dataset.tg,v)}};i.onkeydown=e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();go()}};i.onchange=go});tagDraw()}
ACT.tgX=el=>{const L=exF()[el.dataset.k],i=L.indexOf(el.dataset.t);if(i>=0)L.splice(i,1);S.exN=0;tagDraw();drawExplore()};
{const _d=exDraw;exDraw=function(...a){const r=_d.apply(this,a);const l=$('#tgAll');if(l&&!l.children.length)tagDraw();return r}}

/* ---------- escolher os capítulos da publicação ---------- */
async function serPick(p){const pf=$('.pubcard .pfs');if(S.view!=='pub'||!pf||$('#serP'))return;const L=bookOrder(p);if(!L.length)return;
 const at=p.published&&p.published.at||0,ch=new Set(at?modList(p).filter(e=>e.at>at).map(e=>e.cid):[]);
 pf.insertAdjacentHTML('afterend',`<details class="serp" id="serP" ${L.length<13||(p.pub&&Object.keys(p.pub.hold||{}).length)?'open':''}><summary>${p.type==='rpg'?'Seções':'Capítulos'} na publicação <span id="serC"></span></summary><p class="small muted">Desmarque o que ainda não quer mostrar. Vale a partir da próxima atualização.</p><ul>${L.map((o,i)=>{const c=cm(o.id);return `<li><label><input type="checkbox" data-sp="${o.id}" ${pubHeld(p,o.id)?'':'checked'}><span class="grow">${i+1}. ${esc(c.title||'Sem título')}</span><small data-ss="${o.id}"></small></label></li>`}).join('')}</ul></details>`);
 const cnt=()=>{const n=L.filter(o=>!pubHeld(p,o.id)).length;$('#serC').textContent=`${n} de ${L.length}`};cnt();
 $$('[data-sp]').forEach(i=>i.onchange=()=>{const h={...((p.pub||{}).hold||{})};if(i.checked)delete h[i.dataset.sp];else h[i.dataset.sp]=1;p.pub={st:'andamento',...(p.pub||{}),hold:h};saveProject();cnt();lbl()});
 let toc=null;const lbl=()=>L.forEach(o=>{const e=$(`[data-ss="${o.id}"]`);if(!e)return;const t=toc&&toc.find(x=>x.id===o.id),h=pubHeld(p,o.id);e.className='';if(!at)e.textContent='';else if(!toc)e.textContent='';else if(t&&h){e.textContent='Sai na próxima atualização';e.className='wn'}else if(t&&ch.has(o.id)){e.textContent='Mudou depois de publicar';e.className='wn'}else if(t)e.textContent='Publicado'+(t.t?' em '+new Date(t.t).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}):'');else{e.textContent=h?'Guardado':'Entra na próxima atualização';if(!h)e.className='wn'}});
 if(at&&S.uid){try{const d=await S.db.doc(`pubs/${S.uid}/books/${p.id}`).get();toc=d.exists?d.data().toc||[]:[]}catch{}if($('#serP'))lbl()}}
{const _r=RENDER.export;RENDER.export=function(...a){const r=_r.apply(this,a);if(S.backend==='cloud'&&P())serPick(P());return r}}
/* capítulo segurado aparece assim na árvore do editor */
{const _t=renderChList;renderChList=function(...a){const r=_t.apply(this,a),p=P();if(p&&p.published&&p.pub&&p.pub.hold)for(const id in p.pub.hold){const e=$(`#tree .ch[data-id="${CSS.escape(id)}"] .t`);if(e&&!(p.drafts||[]).includes(id))e.insertAdjacentHTML('afterend','<span class="held" title="Fora da publicação">guardado</span>')}return r}}

/* ---------- suas publicações: reação real a cada obra ---------- */
ACT.pubPanel=async()=>{await envLeave();S.env='studio';S.P=null;await renderPubPanel()};
async function renderPubPanel(){$('#app').innerHTML=`<div class="home env-pubs">${envHead('studio')}<div class="homewrap"><button class="btn ghost sm au-back" data-act="env" data-k="studio">${I('back')} Estúdio</button>${secH('Suas publicações','O que os leitores fizeram nas suas obras.')}<div id="ppB"><p class="muted">Carregando…</p></div></div></div>`;
 if(S.backend!=='cloud'||!S.uid||VISITOR()){$('#ppB').innerHTML=envEmpty('globe','Entre na sua conta','As publicações ficam na nuvem.');return}
 await loadPubs();const b=$('#ppB');if(!b)return;const L=S.pubs.filter(p=>p.owner===S.uid).sort((a,c)=>pubLc(c)-pubLc(a));if(!L.length){b.innerHTML=envEmpty('globe','Nada publicado ainda','Abra um projeto e vá em Publicar.');return}
 const st=L.map(p=>({p,s:socOf(p)})),sum=k=>st.reduce((a,x)=>a+x.s[k],0),N=sum('n'),av=N?st.reduce((a,x)=>a+x.s.avg*x.s.n,0)/N:0,fol=folOf(S.uid).length;
 const cm=L.flatMap(p=>cmtsOf(p).filter(c=>c.u!==S.uid).map(c=>({...c,p}))).sort((a,c)=>c.t-a.t).slice(0,12);
 b.innerHTML=`<dl class="pp-t">${[[fol,fol===1?'seguidor':'seguidores'],[sum('l'),sum('l')===1?'curtida':'curtidas'],[N?nf1(av):'–',N?`nota média, ${N} ${N===1?'avaliação':'avaliações'}`:'sem avaliações'],[sum('c'),sum('c')===1?'comentário':'comentários']].map(([n,l])=>`<div><dd>${n}</dd><dt>${l}</dt></div>`).join('')}</dl>
  <ul class="pp-l">${st.map(({p,s})=>{const pr=S.projects.find(x=>x.id===p.id),wait=pr?bookOrder(pr).filter(o=>!pubHeld(pr,o.id)).length-(p.chapters||0):0;return `<li>${coverHTML(p,'cmini')}<div class="grow"><h3>${esc(p.title)}</h3><p class="small muted">${[p.kind==='rpg'?'Campanha':p.genre,PUB_ST[p.st],(p.chapters||0)+(p.chapters===1?' capítulo':' capítulos'),'último lançamento '+modWhen(pubLc(p))].filter(Boolean).map(esc).join(' · ')}</p><p class="pp-s">${[[ 'like',s.l,'curtidas'],['star',s.n?nf1(s.avg)+' ('+s.n+')':'–','nota'],['chat',s.c,'comentários']].map(([i,n,l])=>`<span title="${l}" aria-label="${l}: ${n}">${I(i)}${n}</span>`).join('')}</p>${wait>0?`<p class="wn small">${wait} ${wait===1?'capítulo pronto para lançar':'capítulos prontos para lançar'}</p>`:''}</div><div class="pp-a"><button class="btn sm" data-act="pubOpen" data-o="${esc(p.owner)}" data-id="${esc(p.id)}">Ver página</button>${pr?`<button class="btn sm ${wait>0?'primary':''}" data-act="ppGo" data-id="${esc(p.id)}">Publicação</button>`:''}</div></li>`}).join('')}</ul>
  ${secH('Últimos comentários')}${cm.length?`<ul class="acts">${cm.map(c=>actLi({t:c.t,ic:'chat',x:`<b>${esc(nameOf(c.u))}</b> ${esc(c.x.slice(0,140))}${c.x.length>140?'…':''}`,s:c.p.title+(c.q?': “'+c.q.slice(0,60)+'”':''),a:`data-act="pubOpen" data-o="${esc(c.p.owner)}" data-id="${esc(c.p.id)}"`})).join('')}</ul>`:'<p class="muted">Nenhum comentário ainda.</p>'}
  <p class="small muted pp-n">Os números vêm de curtidas, notas e comentários de verdade. O Inkmind não conta visualizações.</p>`}
ACT.ppGo=async el=>{const id=el.dataset.id;await openProject(id);if(P()&&P().id===id)showView('pub')};
{const _d=dashSpaces;dashSpaces=function(all){const h=_d(all),n=all.filter(p=>p.published).length;return n&&S.backend==='cloud'?h.replace(/<\/div><\/section>\s*$/,`<button class="spc s-pubs" data-act="pubPanel">${I('globe')}<span><b>Suas publicações</b><small>${n} ${n===1?'obra publicada':'obras publicadas'}</small></span></button></div></section>`):h}}
