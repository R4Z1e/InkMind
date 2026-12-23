/* ============ ESTANTE ============ */
function coverStyle(p){const h=[...(p.title||'x')].reduce((a,c)=>a+c.charCodeAt(0),0);const pal=[['#5b2a1e','#a8573b'],['#1f3a4a','#3f7a8c'],['#2e2a45','#6a5a9a'],['#263b2a','#5f8a5b'],['#4a2a3a','#9a4a6a'],['#3a3020','#8a6a3a'],['#1c1c28','#4a4a6a']][h%7];return `background:linear-gradient(150deg,${pal[1]},${pal[0]})`}
function coverHTML(p,cls=''){return `<div class="cover ${cls} ${p.cover?'hasimg':''}" style="${coverStyle(p)}">${p.cover?`<img src="${esc(p.cover)}" alt="">`:''}<div class="ct" style="font-family:${fontStack(p.settings&&p.settings.headFont||'Fraunces')}">${esc(p.title)}</div>${p.author?`<div class="ca">${esc(p.author)}</div>`:''}</div>`}
/* menu das telas gerais: links no topo (PC) e barra embaixo (celular) */
function homeNav(cur){const b=(k,act,ic,l,x='')=>`<button data-act="${act}" ${x} class="${cur===k?'on':''}" ${cur===k?'aria-current="page"':''}>${I(ic)}<span>${l}</span></button>`;
 return `<nav class="hnav" aria-label="Principal">${b('home','home','home','Estante')}${b('explore','explore','search','Explorar')}${VISITOR()?'':`<button class="hn-new show-m" data-act="newProject" data-type="book" aria-label="Novo projeto">${I('plus')}</button>`}${b('learn','learn','hat','Aprender')}<button class="show-m" data-act="account">${I('user')}<span>Conta</span></button></nav>`}
/* faixa "Continuar": último projeto mexido, no capítulo e trecho em que parou */
function homeCont(all){const p=all[0],art=S.prefs.banner!==false?'art':'';if(!p||VISITOR())return '';
 let m=null;try{m=modList(p).find(e=>!e.gone)||null}catch{}
 const c=p.chapters.find(c=>c.id===(m?m.cid:p.lastCh))||p.chapters[0],sn=m&&(m.snip||m.q)||'';
 return `<div class="homewrap"><section class="cont ${art} ${p.type==='rpg'?'':'bk'}" aria-label="Continuar de onde parou">${coverHTML(p,'cmini')}<div class="ct-tx"><h2>${esc(p.title)}</h2><p class="ct-ch">${c?esc(c.title||'Sem título'):''}${m?`<span> · ${esc(modWhen(m.at))}</span>`:''}</p>${sn?`<p class="ct-sn">${esc(String(sn).replace(/^["“”]+|["“”]+$/g,''))}</p>`:''}<button class="btn primary" data-act="contGo" data-id="${p.id}" data-cid="${c?c.id:''}" data-mid="${m?m.id:''}">${p.type==='rpg'?'Continuar campanha':'Continuar escrevendo'}</button></div></section></div>`}
ACT.contGo=async el=>{const {id,cid,mid}={...el.dataset};const p=S.projects.find(x=>x.id===id);if(!p)return;if(cid&&p.chapters.some(c=>c.id===cid))p.lastCh=cid;await openProject(id);if(mid&&S.P)try{await ACT.modGo(fakeEl({cid,mid}))}catch{}};
ACT.hType=el=>{S.homeType=S.homeType===el.dataset.k?'':el.dataset.k;renderHome()};
function renderHome(){
 S.P=null;S.cid=null;document.body.classList.remove('focus');
 const folders=S.prefs.shelf||(S.prefs.shelf=[]);let hf=S.homeFolder||'*';if(hf!=='*'&&!folders.includes(hf))hf=S.homeFolder='*';
 const all=[...S.projects].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
 const ps=hf==='*'?all:all.filter(p=>(p.shelf||'')===hf);const cnt=f=>all.filter(p=>(p.shelf||'')===f).length;
 const nCh=p=>p.chapters.length-(p.drafts||[]).length;
 const ty=S.homeType||'',vis=ty?ps.filter(p=>(p.type==='rpg')===(ty==='rpg')):ps,nB=all.filter(p=>p.type!=='rpg').length,nR=all.length-nB,wd=all.reduce((x,p)=>x+p.chapters.reduce((a,c)=>a+(c.words||0),0),0);
 const pl=(n,a,b)=>n+' '+(n===1?a:b),both=nB&&nR;
 $('#app').innerHTML=`<div class="home shelfhome">
  <header class="home-h"><div class="brand"><img class="brand-wm" src="img/wordmark.webp" alt="Inkmind"></div>${homeNav('home')}<div class="sp"></div>
   <span class="hsync hide-m">${VISITOR()?'Visitante':S.backend==='cloud'?'<i></i>Sincronizado':(lsOK?'<i></i>Salvo neste navegador':'<i class="w"></i>Sem armazenamento')}</span>
   <button class="btn sm ghost" data-act="cmdk" title="Buscar (Ctrl+K)" aria-label="Buscar">${I('search')}</button>
   <button class="btn sm ghost" data-act="themeQuick" title="Aparência" aria-label="Aparência">${I('brush')}</button>${accountChip()}
  </header>
  ${homeCont(all)}
  <section class="hero"><div class="grow"><h1>Sua estante</h1><p>${all.length?[nB?pl(nB,'livro','livros'):'',nR?pl(nR,'campanha','campanhas'):'',fmtK(wd)+' palavras'].filter(Boolean).join(' · '):'Seus livros e campanhas ficam aqui.'}</p></div>${all.length?`<button class="btn primary" data-act="newProject" data-type="book">${I('plus')} Novo projeto</button>`:''}</section>
  ${all.length||folders.length?`<div class="homewrap"><div class="chips shelf-chips"><button class="chip ${hf==='*'&&!ty?'on':''}" data-act="hf" data-f="*">Todos</button>${both?`<button class="chip ${ty==='book'?'on':''}" data-act="hType" data-k="book">Livros</button><button class="chip ${ty==='rpg'?'on':''}" data-act="hType" data-k="rpg">RPG</button>`:''}${folders.map(f=>`<button class="chip ${hf===f?'on':''}" data-act="hf" data-f="${esc(f)}">${I('folder')} ${esc(f)} <span style="opacity:.7">${cnt(f)}</span></button>`).join('')}<button class="chip ghost" data-act="hfNew">+ Pasta</button>${hf!=='*'?`<button class="chip ghost" data-act="hfRen">Renomear</button><button class="chip ghost" data-act="hfDel" style="color:#d9584c">Excluir pasta</button>`:''}</div></div>`:''}
  ${all.length?`<div class="shelf">
   ${vis.map(p=>`<div class="book" data-act="open" data-id="${p.id}" role="button" tabindex="0" aria-label="Abrir ${esc(p.title)}"><button class="bk-menu" data-act="pMenu" data-id="${p.id}" title="Mover ou excluir" aria-label="Opções de ${esc(p.title)}">⋯</button>
     ${coverHTML(p)}
     <div class="book-meta"><b>${esc(p.title)}</b><small>${p.type==='rpg'?'Campanha':'Livro'} · ${pl(nCh(p),p.type==='rpg'?'seção':'capítulo',p.type==='rpg'?'seções':'capítulos')}</small><small>${fmtK(p.chapters.reduce((a,c)=>a+(c.words||0),0))} palavras${p.shelf&&hf==='*'?` · ${esc(p.shelf)}`:''}</small></div></div>`).join('')}
   ${vis.length?'':'<p class="muted" style="grid-column:1/-1">Nada nesta pasta ainda. Use ⋯ num projeto para mover, ou crie um novo.</p>'}
  </div>`:`<div class="homewrap"><div class="start2"><button class="stcard esc newbook" data-act="newProject" data-type="book"><b>Escrever um livro</b><span>Romance, conto, poesia ou manual. Comece por um capítulo em branco ou por um roteiro pronto.</span></button><button class="stcard jog newbook" data-act="newProject" data-type="rpg"><b>Criar uma campanha de RPG</b><span>Mundo, fichas, mapas e a mesa para jogar com seus amigos.</span></button></div></div>`}
  ${S.prefs.tutDone||all.length>2?'':`<div class="homewrap"><div class="learn-cta"><div class="grow"><b>Novo em RPG de mesa?</b><small>Em 10 minutos você cria um herói, rola os dados e vence o primeiro combate.</small></div><div class="row wrap"><button class="btn" data-act="learn" data-lt="tut">Começar tutorial</button><button class="btn ghost" data-act="learn" data-lt="gm">Quero ser mestre</button></div></div></div>`}
  <div id="mesas"></div></div>`;
 ps.forEach(p=>p.settings&&loadFont(p.settings.headFont));
 loadMesas();
}
async function ask(title,label,value=''){
 return modal({title,body:`<label class="f">${label}</label><input id="askIn" value="${esc(value)}" maxlength="80">`,
  onMount:ov=>{const i=$('#askIn',ov);i.onkeydown=e=>{if(e.key==='Enter')$('.dlg-f .primary',ov).click()};setTimeout(()=>{i.focus();i.select()},40)},
  actions:[{label:'Cancelar'},{label:'OK',cls:'primary',onClick:ov=>$('#askIn',ov).value.trim()||false}]});
}
function saveShelfProject(p){p.updatedAt=Date.now();queueWrite('p_'+p.id,p)}
ACT.hf=el=>{S.homeFolder=el.dataset.f;if(el.dataset.f==='*')S.homeType='';renderHome()};
ACT.hfNew=async()=>{const n=await ask('Nova pasta','Nome da pasta (ex.: Fantasia, Contos, Campanhas)');if(!n)return;if(!S.prefs.shelf.includes(n))S.prefs.shelf.push(n);savePrefs();S.homeFolder=n;renderHome()};
ACT.hfRen=async()=>{const old=S.homeFolder;const n=await ask('Renomear pasta','Nome',old);if(!n||n===old)return;S.prefs.shelf=S.prefs.shelf.map(f=>f===old?n:f);S.projects.filter(p=>p.shelf===old).forEach(p=>{p.shelf=n;saveShelfProject(p)});savePrefs();S.homeFolder=n;renderHome()};
ACT.hfDel=async()=>{const f=S.homeFolder;if(!await confirmDlg(`Excluir a pasta “${esc(f)}”? Os projetos dela continuam na estante, só saem da pasta.`,'Excluir pasta'))return;S.prefs.shelf=S.prefs.shelf.filter(x=>x!==f);S.projects.filter(p=>p.shelf===f).forEach(p=>{p.shelf='';saveShelfProject(p)});savePrefs();S.homeFolder='*';renderHome()};
ACT.pMenu=async el=>{const p=S.projects.find(x=>x.id===el.dataset.id);if(!p)return;const fs=S.prefs.shelf||[];
 const v=await modal({title:esc(p.title),body:`<div class="menu-list">${fs.map(f=>`<button class="btn ${p.shelf===f?'primary':''}" data-v="${esc(f)}">📁 ${esc(f)}</button>`).join('')}<button class="btn ${!p.shelf?'primary':''}" data-v="__none">Sem pasta</button><button class="btn" data-v="__new">+ Nova pasta…</button><button class="btn danger" data-v="__del" style="margin-top:8px">🗑 Excluir projeto</button></div>`,
  onMount:(ov,close)=>$$('[data-v]',ov).forEach(b=>b.onclick=()=>close(b.dataset.v)),actions:[{label:'Fechar'}]});
 if(!v)return;if(v==='__del'){if(await deleteProject(p.id))renderHome();return}let f=v;if(v==='__new'){f=await ask('Nova pasta','Nome da pasta');if(!f)return;if(!fs.includes(f)){S.prefs.shelf.push(f);savePrefs()}}if(v==='__none')f='';
 p.shelf=f;saveShelfProject(p);renderHome();toast(f?'Movido para “'+f+'”':'Removido da pasta')};
async function loadMesas(){
 const box=$('#mesas');if(!box||S.backend!=='cloud')return;
 try{const snap=await withTimeout(myGamesSnap(),15000);let mine=[];try{const ms=await S.db.doc('seats/'+S.uid).get();if(ms.exists)mine=ms.data().gids||[]}catch{}
  const gs=snap.docs.map(d=>d.data()).filter(g=>g&&g.kind==='game'&&(g.masterId===S.uid||mine.includes(g.id)));if(!$('#mesas'))return;
  const ps=S.user&&S.user.profiles?await S.user.profiles(gs.map(g=>g.masterId).filter(Boolean)):{};
  $('#mesas').innerHTML=`<section class="mesas"><div class="vh"><div class="grow"><h2>Minhas mesas</h2><p>Campanhas que você mestra ou em que já entrou. Para achar outras, veja Explorar.</p></div></div>
   ${gs.length?`<div class="mesa-grid">${gs.map(g=>`<div class="mesa" data-act="openTable" data-id="${esc(g.id)}" role="button" tabindex="0">${g.masterId===S.uid?`<button class="mesa-del" data-act="mesaDel" data-id="${esc(g.id)}" title="Excluir mesa">🗑</button>`:''}<b>${esc(g.title||'Mesa')}</b><small>${g.masterId===S.uid?'Você é o mestre':'Mestre: '+esc(ps[g.masterId]&&ps[g.masterId].name||'—')}</small></div>`).join('')}</div>`:'<p class="muted">Nenhuma mesa ainda. Crie uma campanha de RPG e abra a “Mesa de jogo”, ou encontre uma em <a href="#" data-act="explore">Explorar</a>.</p>'}</section>`;
 }catch(e){console.warn('mesas',e)}
}
ACT.openTable=el=>openTable(el.dataset.id);
ACT.themeQuick=async()=>{
 await modal({title:'Aparência do Inkmind',body:themePickerHTML()+`<label class="toggle" style="margin-top:12px"><input type="checkbox" id="bnT" ${S.prefs.banner===false?'':'checked'}><span class="sw"></span>Mostrar a arte do Inkmind na Estante</label>`,onMount:ov=>{bindThemePicker(ov);$('#bnT',ov).onchange=e=>{S.prefs.banner=e.target.checked;savePrefs();if(!S.P&&!T.gid&&$('.shelf'))renderHome()}},actions:[{label:'Fechar',cls:'primary'}]});
};
function themePickerHTML(){return `<div class="themes">${Object.entries(THEMES).map(([k,v])=>`<button class="theme-sw ${S.prefs.theme===k?'on':''}" data-theme="${k}"><div class="tp" style="background:${v[1]}"><i style="background:${v[2]}"></i><i style="background:${v[3]};flex:.4"></i></div><span>${v[0]}</span></button>`).join('')}</div>
 <label class="f">Cor de destaque</label><div class="row"><input type="color" id="accentC" value="${S.prefs.accent||getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#8b3a2b'}"><button class="btn sm" id="accentReset">Padrão do tema</button></div>`}
function bindThemePicker(root){
 $$('.theme-sw',root).forEach(b=>b.onclick=()=>{S.prefs.theme=b.dataset.theme;S.prefs.accent='';applyTheme();savePrefs();$$('.theme-sw',root).forEach(x=>x.classList.toggle('on',x===b));const c=$('#accentC',root);if(c)c.value=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()});
 const c=$('#accentC',root);if(c)c.oninput=debounce(()=>{S.prefs.accent=c.value;applyTheme();savePrefs()},150);
 const r=$('#accentReset',root);if(r)r.onclick=()=>{S.prefs.accent='';applyTheme();savePrefs();c.value=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()};
}
ACT.newProject=async el=>{
 const t=el.dataset.type||'book';
 const v=await modal({title:'Novo projeto',body:`
  <div class="typepick"><label><input type="radio" name="tp" value="book" ${t==='book'?'checked':''}><span class="tt">📖 Livro</span><span class="small muted">Romance, conto, novela — com capítulos, wiki do mundo e dicionário do escritor.</span></label>
  <label><input type="radio" name="tp" value="rpg" ${t==='rpg'?'checked':''}><span class="tt">🎲 RPG</span><span class="small muted">Campanha, aventura ou sistema — com compêndio, fichas e dados.</span></label></div>
  <label class="f">Título</label><input id="np-t" placeholder="Ex.: As Crônicas de Vel'Thar" maxlength="120">
  <div class="row"><div class="grow"><label class="f">Autor(a)</label><input id="np-a" placeholder="Seu nome ou pseudônimo"></div>
  <div class="grow"><label class="f">Gênero</label><select id="np-g">${GENRES.map(g=>`<option>${g}</option>`).join('')}</select></div></div>
  <label class="f">Começar com</label><select id="np-m"></select><p class="small muted" id="np-md" style="margin:4px 0 0"></p>`,
  onMount:ov=>{const desc=()=>{const tp=$('input[name=tp]:checked',ov).value,t=PTPL[tp].find(x=>x.id===$('#np-m',ov).value);$('#np-md',ov).textContent=t?t.d:''};const fill=()=>{const tp=$('input[name=tp]:checked',ov).value;$('#np-m',ov).innerHTML=PTPL[tp].map(t=>`<option value="${t.id}">${esc(t.n)}</option>`).join('');desc()};fill();$$('input[name=tp]',ov).forEach(r=>r.addEventListener('change',fill));$('#np-m',ov).onchange=desc},
  actions:[{label:'Cancelar'},{label:'Criar projeto',cls:'primary',onClick:ov=>({title:$('#np-t',ov).value.trim()||'Sem título',author:$('#np-a',ov).value.trim(),genre:$('#np-g',ov).value,type:$('input[name=tp]:checked',ov).value,tpl:$('#np-m',ov).value})}]});
 if(!v)return;
 const p={kind:'project',id:uid(),shelf:(S.homeFolder&&S.homeFolder!=='*')?S.homeFolder:'',outline:null,drafts:[],title:v.title,author:v.author,genre:v.genre,type:v.type,synopsis:'',cover:null,createdAt:Date.now(),updatedAt:Date.now(),chapters:[],codex:[],gallery:[],settings:defaultSettings(v.type,v.title),lastCh:null};
 if(!applyTemplate(p,v.tpl)){const first=v.type==='rpg'?['Introdução','Regras do Mundo','Aventura Inicial']:['Capítulo 1'];
 first.forEach(t=>{const id=uid();p.chapters.push({id,title:t,status:'rascunho',words:0});queueWrite('c_'+id,{kind:'chapter',pid:p.id,id,html:'',notes:''})})}
 S.projects.push(clone(p));queueWrite('p_'+p.id,p);
 openProject(p.id);
};
ACT.open=el=>openProject(el.dataset.id);
ACT.importBackup=async()=>{
 const [f]=await pickFile('.json,application/json');if(!f)return;
 try{
  const data=JSON.parse(await f.text());if(!['escritas','inkmind'].includes(data.app)||!data.project)throw 0;
  const p=data.project;const oldChs=data.chapters||{};
  p.id=uid();p.kind='project';p.title=p.title+(S.projects.some(x=>x.title===p.title)?' (cópia)':'');
  const idmap={};p.chapters=p.chapters.map(c=>{const nid=uid();idmap[c.id]=nid;const d=oldChs[c.id]||{};queueWrite('c_'+nid,{kind:'chapter',pid:p.id,id:nid,html:d.html||'',notes:d.notes||''});return{...c,id:nid}});
  if(Array.isArray(p.outline))p.outline=p.outline.map(n=>n.t==='f'?{...n,id:uid(),items:(n.items||[]).map(i=>idmap[i]).filter(Boolean)}:{t:'c',id:idmap[n.id]}).filter(n=>n.t==='f'||n.id);
  p.drafts=Array.isArray(p.drafts)?p.drafts.map(i=>idmap[i]).filter(Boolean):[];
  p.settings=Object.assign(defaultSettings(p.type,p.title),p.settings||{});p.lastCh=null;
  S.projects.push(clone(p));queueWrite('p_'+p.id,p);renderHome();toast('Backup restaurado: '+p.title);
 }catch{toast('Arquivo de backup inválido.','err')}
};
