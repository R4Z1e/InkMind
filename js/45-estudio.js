/* ============ v49: Estúdio — barra do projeto, painéis que recolhem, modo foco, estado de salvamento e estatísticas ============ */
/* ---------- barra superior (chamada por RENDER.write) ---------- */
function edBar(){const b=(a,i,l,x='')=>`<button class="eb-b" data-act="${a}" title="${l}" aria-label="${l}" ${x}>${I(i)}</button>`;
 return `<header class="edbar" id="edBar">${b('side','panL','Estrutura do livro','id="ebL"')}<div class="eb-h"><button class="eb-n" data-act="edName" title="Mudar o nome do projeto"><b>${esc(P().title)}</b></button><span class="eb-s" id="stSave" role="status"></span></div><span class="sp"></span>
  ${b('edHist','undo','Desfazer (Ctrl+Z)','data-c="undo"')}${b('edHist','redo','Refazer (Ctrl+Y)','data-c="redo"')}<i class="eb-i hide-m"></i>
  <button class="eb-b eb-t hide-m" data-act="view" data-v="print" title="Ver o livro em páginas">${I('eye')}<span>Visualizar</span></button><button class="eb-b eb-t" data-act="focusMode" title="Modo foco: só o texto na tela" aria-label="Modo foco">${I('focus')}<span>Foco</span></button><span class="hide-m">${b('edCfg','gear','Configurações do livro')}</span>
  <button class="btn sm primary hide-m" data-act="view" data-v="pub">Publicar</button><span class="show-m">${b('edCfg','more','Mais opções')}</span>${b('notes','panR','História, notas e comentários','id="ebR"')}</header>`}
document.addEventListener('mousedown',e=>{if(e.target.closest('#edBar [data-act=edHist],#focB [data-act=edHist]'))e.preventDefault()});
ACT.edHist=el=>{restoreSel();document.execCommand(el.dataset.c,false,null);markDirty();syncToolbar()};
ACT.edName=async()=>{const t=await ask('Nome do projeto','Nome',P().title);if(!t||!t.trim())return;P().title=t.trim();const i=$('#ptitle');if(i)i.value=P().title;$('.eb-n b').textContent=P().title;const r=$('.tproj .t');if(r)r.textContent=P().title;saveProject()};
ACT.edCfg=el=>ikMenu(el,[...(isPhone()?[{i:I('eye'),t:'Visualizar',d:'O livro em páginas',run:()=>showView('print')},{i:I('out'),t:'Publicar',d:'No Inkmind, PDF, Word e EPUB',run:()=>showView('pub')},'-']:[]),
 {i:I('brush'),t:'Estilo do livro',d:'Fontes, cores e parágrafos',run:()=>showView('style')},{i:I('layout'),t:'Layout da página',d:'Folha, margens e cabeçalhos',run:()=>showView('layout')},{i:I('target'),t:'Meta de palavras',d:P().settings.goal?fmtN(P().settings.goal)+' palavras':'Ainda sem meta',run:async()=>{const v=await ask('Meta de palavras','Ex.: 50000',String(P().settings.goal||''));if(v==null)return;P().settings.goal=Math.max(0,parseInt(String(v).replace(/\D/g,''),10)||0);saveProject();renderChList();updateCounts()}},{i:I('chart'),t:'Estatísticas',d:'Palavras, páginas e tempo de leitura',run:()=>ACT.wordCount()},'-',{i:I('gear'),t:'Configurações do app',d:'Tema e conta',run:()=>ACT.settings(el)}],{title:'Configurações'});

/* ---------- painéis ---------- */
function edPanels(){const w=$('#edWr');if(!w)return;const ph=isPhone(),l=ph?$('#side').classList.contains('open'):S.prefs.edL!==0,r=$('#notes').classList.contains('open');w.classList.toggle('noL',!ph&&!l);
 $('#ebL').classList.toggle('on',l);$('#ebL').setAttribute('aria-pressed',l);$('#ebR').classList.toggle('on',r);$('#ebR').setAttribute('aria-pressed',r);document.body.classList.toggle('ed-r',r&&!ph)}
ACT.side=()=>{if(!$('#side'))return;if(isPhone()){$('#side').classList.toggle('open');$('#scrim').classList.toggle('open');$('#notes').classList.remove('open')}else{S.prefs.edL=S.prefs.edL===0?1:0;edPrefT()}edPanels()};
{const _c=closeSide;closeSide=function(...a){const r=_c.apply(this,a);edPanels();return r}}
const edPrefT=debounce(()=>{if(!VISITOR())savePrefs()},1500);
ACT.notes=()=>{const n=$('#notes');if(!n)return;if(n.classList.contains('open')){n.classList.remove('open');edPanels()}else openNotesTab(S.nt||'ctx');if(!isPhone()){S.prefs.edR=n.classList.contains('open')?1:0;edPrefT()}};
{const _w=RENDER.write;RENDER.write=async function(...a){const r=_w.apply(this,a);if($('#edWr')){const n=S.prefs.edR;if(!isPhone()&&(n===1||(n==null&&innerWidth>=1500)))openNotesTab(S.nt||'ctx');edPanels();stDraw()}return r}}

/* ---------- modo foco ---------- */
ACT.focusMode=()=>{const on=document.body.classList.toggle('focus');$('#focB')&&$('#focB').remove();const n=$('#notes');if(!on){edPanels();return}
 if($('#side'))$('#side').classList.remove('open');if($('#scrim'))$('#scrim').classList.remove('open');if(n)n.classList.remove('open');edPanels();
 document.body.insertAdjacentHTML('beforeend',`<div id="focB"><span class="eb-s" id="stFoc"></span><span id="focN"></span><button class="eb-b" data-act="edHist" data-c="undo" aria-label="Desfazer">${I('undo')}</button><button id="focX" data-act="focusMode">Sair do foco</button></div>`);
 updateCounts();stDraw();const pg=$('#page');if(pg&&!isPhone())pg.focus({preventScroll:true})};
{const _s=showView;showView=function(...a){$('#focB')&&$('#focB').remove();document.body.classList.remove('ed-r');return _s.apply(this,a)}}

/* ---------- estatísticas ---------- */
const edMin=w=>{const m=Math.max(1,Math.round(w/230));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
function edWpp(){const pc=prCfg(P());return Math.round(330*(12/pc.pt)**2*(pc.page==='a5'?.5:pc.page==='6x9'?.6:1))}
const edTotal=()=>bookOrder().reduce((a,o)=>a+((cm(o.id)||{}).words||0),0);
function edStats(w,t){const g=P().settings.goal||0,tot=edTotal(),f=$('#focN');if(f)f.textContent=fmtN(w)+(w===1?' palavra':' palavras');
 return `<b>${fmtN(w)}</b> ${w===1?'palavra':'palavras'}<span class="hide-m"> · ${fmtN(t.replace(/\s/g,'').length)} caracteres</span> · ~${Math.max(1,Math.ceil(w/edWpp()))} pág. · ${edMin(w)}<span class="hide-m"> de leitura</span>${g?`<span class="hide-m"> · livro em ${Math.round(tot/g*100)}% da meta</span>`:''}`}
function edProg(total){const p=P(),g=p.settings.goal||0,L=bookOrder().map(o=>cm(o.id)).filter(Boolean),by={};L.forEach(c=>{const k=c.status||'rascunho';by[k]=(by[k]||0)+1});
 return `<div class="ed-prog"><h4>Progresso do projeto</h4>${g?`<div class="bar" role="img" aria-label="${Math.round(total/g*100)}% da meta"><i style="width:${clamp(total/g*100,0,100)}%"></i></div><p>${fmtN(total)} de ${fmtN(g)} palavras (${Math.round(total/g*100)}%)</p>`:'<p>Defina uma meta de palavras em Configurações para acompanhar o progresso.</p>'}<p>${Object.entries(STATUS).filter(([k])=>by[k]).map(([k,l])=>`${esc(l)}: ${by[k]}`).join(' · ')}</p></div>`}

/* ---------- estado de salvamento ----------
   Só diz "Salvo" quando: nada digitado está esperando, nenhuma gravação está na fila e o servidor confirmou todas. */
let stSyncUntil=0;
function saveState(){const cloud=S.backend==='cloud'&&!VISITOR(),sy=(window.INK&&INK.sync)||{n:0,err:null},Q=Object.values(WQ);
 if(VISITOR())return 'visit';
 if(Q.some(q=>q.fail)||sy.err)return 'err';
 if(cloud&&OFF())return 'off';
 const wait=S.chDirty||Object.values(WDEF).some(d=>d.timer),run=Q.some(q=>q.running)||Object.values(SQ).some(q=>q.run);
 if(cloud&&(S.offSyncing||sy.n>0||(Date.now()<stSyncUntil&&(offJ.count()||wait||run))))return 'sync';
 if(wait||run||stProj)return 'saving';
 return 'ok'}
/* o projeto espera 0,7 s antes de entrar na fila: também conta como não salvo */
let stProj=false;{const _sp=saveProject,_f=_sp.flush,_c=_sp.cancel;saveProject=function(...a){stProj=true;const r=_sp.apply(this,a);clearTimeout(saveProject.t);saveProject.t=setTimeout(()=>{stProj=false;stDraw()},760);stDraw();return r};saveProject.flush=()=>{stProj=false;clearTimeout(saveProject.t);return _f()};saveProject.cancel=()=>{stProj=false;return _c()}}
const ST_TX={visit:['Visitante','Crie uma conta para salvar'],ok:['Salvo',''],saving:['Salvando…','As últimas mudanças ainda não foram confirmadas'],sync:['Sincronizando…','Enviando para a nuvem. Não feche o app ainda.'],off:['Sem conexão','Guardado neste aparelho. Vai para a nuvem quando a internet voltar.'],err:['Erro ao salvar','']};
let stLast='',stOkAt=0;
function stDraw(){const s=saveState();if(s==='ok'&&stLast!=='ok')stOkAt=Date.now();stLast=s;const local=S.backend!=='cloud',bad=Object.values(WQ).find(q=>q.fail);
 let [t,d]=ST_TX[s];if(s==='ok'){d=(local?(lsOK?'Salvo neste navegador':'Este navegador não guarda dados'):'Salvo na nuvem')+' às '+new Date(stOkAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});if(local&&!lsOK)t='Sem armazenamento'}if(s==='err')d=(bad&&bad.msg)||'A nuvem recusou a última gravação. O texto continua nesta tela.';
 for(const id of ['stSave','stFoc','status']){const el=$('#'+id);if(!el)continue;const long=id==='status'&&s==='ok'?(local?(lsOK?'Salvo neste navegador':t):'Salvo na nuvem'):t,sig=s+'|'+long+'|'+d;if(el.dataset.sig===sig)continue;el.dataset.sig=sig;el.dataset.s=s;el.title=d;
  if(id==='status'){el.classList.toggle('saving',s==='saving'||s==='sync');el.classList.toggle('err',s==='err');el.classList.toggle('off',s==='off')}
  el.innerHTML=`<span class="d"></span><span class="eb-x">${esc(long)}</span>${s==='err'&&id!=='status'?'<button class="lnk" data-act="saveRetry">Tentar de novo</button>':''}`}}
setStatus=()=>stDraw();
/* quem para de digitar não espera os 15 s do agrupamento: depois de 5 s parado, o que falta é enviado */
let stTyped=0;{const _m=markDirty;markDirty=function(...a){stTyped=Date.now();const r=_m.apply(this,a);stDraw();return r}}
setInterval(()=>{if(!$('#stSave')&&!$('#status'))return;const n=Date.now();if(!OFF()&&n-stTyped>5e3)for(const k in WDEF){const d=WDEF[k];if(d.timer&&n-d.last>5e3)wFire(k)}stDraw()},1000);
addEventListener('online',()=>{stSyncUntil=Date.now()+15e3;for(const k in WQ)if(WQ[k].fail&&!WQ[k].hard)stRun(k)});
function stRun(k){const q=WQ[k];if(!q||q.running)return;q.has=true;runQ(k)}
ACT.saveRetry=()=>{const bad=Object.keys(WQ).filter(k=>WQ[k].fail);if(window.INK&&INK.syncClear)INK.syncClear();if($('#page')&&S.cid){S.chDirty=true}
 bad.forEach(stRun);flushWrites();stDraw()};
/* Ctrl+S: só confirma quando a gravação terminou de verdade */
async function saveAsk(){flushWrites();stDraw();for(let i=0;i<40;i++){const s=saveState();if(s==='ok')return toast('Salvo');if(s==='off')return toast('Sem conexão. Guardado neste aparelho.');if(s==='err'||s==='visit')return;await sleep(250)}toast('Ainda enviando. O estado no topo avisa quando terminar.')}
addEventListener('beforeunload',e=>{if($('#page')&&saveState()==='err'){e.preventDefault();e.returnValue=''}});
