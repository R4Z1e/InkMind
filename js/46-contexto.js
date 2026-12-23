const CX=()=>S.P?cxAll(S.P):S.W?S.W.codex:[];
/* ============ v49: painel da história (consulta do compêndio ao lado do texto) ============
   Nada é copiado: tudo é lido e gravado nas próprias fichas (p.codex). Anotações do projeto são fichas da categoria "Nota",
   acontecimentos são fichas de "Linha do tempo" ou qualquer ficha com data. */
{const add=(k,a)=>{const L=CAT_ATTRS[k];a.forEach(x=>{if(!L.includes(x))L.push(x)})};add('book:Personagem',['Personalidade','Habilidades','Relacionamentos']);add('book:Local',['Características']);add('book:Linha do tempo',['Local','Consequência'])}
const HX_SEC={p:[['Aparência',/apar[eê]n|idade|altura|olhos|cabelo|ra[çc]a|f[ií]sic|g[eê]nero/i],['Personalidade',/personal|motiva|medo|desej|defeito|virtude|segredo|tempera|objetivo|o que quer|por que acha|sonho/i],['História',/hist[oó]ri|origem|passado|papel/i],['Habilidades',/habil|poder|classe|n[ií]vel|magia|per[ií]cia|talento|ataque|desloca|o que ensina|^(pv|ca|for|des|con|int|sab|car)$/i],['Relacionamentos',/rela[çc]|alia|inimig|fam[ií]l|^m[ãa]e|^pai|irm[ãa]|mentor|rival|amig|amor|grupo|l[ií]der/i]],
 l:[['Características',/caracter|atmosf|clima|import|perigo|governa|quem manda|popula/i],['Localização',/regi[ãa]o|local|onde|fica|pa[ií]s|reino|dist[âa]ncia/i]],
 t:[['Data',/data|[ée]poca|^ano|quando|^dia|per[ií]odo/i],['Envolvidos',/envolvid|quem|participa/i],['Local',/local|onde|lugar/i],['Consequência',/conseq|efeito|resultad/i]],u:[],n:[]};
const hxKind=e=>/^(personage|criatura|npc|her[oó]i|vil[aã]|deus)/i.test(e.cat)?'p':/^(loca|lugar|cidade|reino|regi|mapa)/i.test(e.cat)?'l':/linha do tempo|cronolog|acontecim|evento|hist[oó]ria do mundo/i.test(e.cat)?'t':/^nota/i.test(e.cat)?'n':'u';
const hxDate=e=>{const a=(e.attrs||[]).find(([k,v])=>v&&HX_SEC.t[0][1].test(k));return a?a[1]:''};
const hxNum=v=>{const m=String(v).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](-?\d{1,5})/);return m?+m[3]+(+m[2]-1)/12+(+m[1]-1)/372:tnum(v)};
const hxLet=/[\p{L}\p{N}]/u;
function hxHas(txt,name){const n=nrm(name||'').trim();if(n.length<3)return false;let i=-1;while((i=txt.indexOf(n,i+1))>=0){const a=txt[i-1],b=txt[i+n.length];if(!(a&&hxLet.test(a))&&!(b&&hxLet.test(b)))return true}return false}
const HX_TIT=new Set('dom dona dona mestre mestra rei rainha conde condessa senhor senhora capitao capita doutor doutora padre irmao irma velho velha santo santa principe princesa lorde lady'.split(' '));
const hxFirst=e=>{const f=nrm(e.name||'').split(/\s+/)[0]||'';return hxKind(e)==='p'&&f.length>=4&&!HX_TIT.has(f)&&CX().filter(o=>nrm(o.name||'').split(/\s+/)[0]===f).length===1?f:''};
function hxHere(){const pg=$('#page');if(!pg)return new Set();const ids=new Set($$('.mention[data-ref^="cx:"]',pg).map(m=>m.dataset.ref.slice(3))),t=nrm(pg.innerText||'');CX().forEach(e=>{if(hxHas(t,e.name)||(hxFirst(e)&&hxHas(t,hxFirst(e))))ids.add(e.id)});return ids}
/* relações: um cita o outro em algum atributo ou na descrição */
function hxRel(e){const out=new Map(),put=(o,w)=>{if(!out.has(o.id)||(!out.get(o.id).w&&w))out.set(o.id,{e:o,w})};
 for(const r of e.rel||[]){const o=CX().find(x=>x.id===r.id);if(o)put(o,r.k||'')}
 for(const o of CX()){if(o.id===e.id)continue;for(const r of o.rel||[])if(r.id===e.id)put(o,r.k||'');for(const [k,v] of e.attrs||[])if(v&&hxHas(nrm(v),o.name))put(o,k);if(e.desc&&hxHas(nrm(e.desc),o.name))put(o,'');for(const [k,v] of o.attrs||[])if(v&&hxHas(nrm(v),e.name))put(o,k);if(o.desc&&hxHas(nrm(o.desc),e.name))put(o,'')}return [...out.values()]}
/* nomes de outras fichas viram atalhos; links só http(s) */
function hxTx(s,self){const L=CX().filter(o=>o.id!==self&&(o.name||'').trim().length>=3).sort((a,b)=>b.name.length-a.name.length).slice(0,300),rx=L.length?L.map(o=>o.name.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'):null;
 const re=new RegExp('(https?:\\/\\/[^\\s<>"]+)'+(rx?`|(?<![\\p{L}\\p{N}])(${rx})(?![\\p{L}\\p{N}])`:''),'giu');let o='',i=0;for(const m of String(s||'').matchAll(re)){o+=esc(s.slice(i,m.index));if(m[1])o+=`<a href="${esc(m[1])}" target="_blank" rel="noopener noreferrer">${esc(m[1].replace(/^https?:\/\//,'').slice(0,48))}</a>`;else{const t=L.find(x=>nrm(x.name.trim())===nrm(m[2]));o+=t?`<button class="lnk" data-act="hxOpen" data-id="${t.id}">${esc(m[2])}</button>`:esc(m[2])}i=m.index+m[0].length}return(o+esc(String(s||'').slice(i))).replace(/\n/g,'<br>')}
const hxCan=()=>!(S.col&&typeof colCanEdit==='function'&&!colCanEdit());
const hxAv=e=>e.img?`<img src="${esc(e.img)}" alt="">`:`<i>${esc((e.name||'?')[0].toUpperCase())}</i>`;
const hxRow=(e,sub)=>`<button class="hx-r" data-act="hxOpen" data-id="${e.id}">${hxAv(e)}<span><b>${esc(e.name)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
const HX_TABS=[['p','Personagens','Personagem'],['l','Lugares','Local'],['t','Cronologia','Linha do tempo'],['u','Universo',null]];
const hxSub=e=>{const a=(e.attrs||[]).find(([k,v])=>v&&/papel|classe|regi|l[ií]der|tipo|origem/i.test(k))||(e.attrs||[]).find(([,v])=>v);return (hxKind(e)==='u'?e.cat+(a?' · ':''):'')+(a?String(a[1]).slice(0,60):'')};

function hxDraw(){if(!$('#ntCtx'))return;const n=$('#notes');if(!n.classList.contains('open'))return;const t=S.nt||'ctx';if(t==='ctx')hxCtx();else if(t==='notes')hxNotes();else if(t==='refs')hxRefs()}
function hxCtx(){const box=$('#ntCtx'),p=P(),e=S.hxId&&CX().find(x=>x.id===S.hxId);if(e)return hxCard(box,e);S.hxId=null;const k=S.hxK||'p';
 box.innerHTML=`<label class="hx-q">${I('search')}<input id="hxQ" type="search" placeholder="Buscar no universo" aria-label="Buscar no universo" value="${esc(S.hxQ||'')}"></label><div class="hx-k" role="group" aria-label="O que mostrar">${HX_TABS.map(([v,l])=>`<button data-act="hxK" data-k="${v}" class="${k===v?'on':''}" aria-pressed="${k===v}">${l}</button>`).join('')}</div><div id="hxL"></div>`;
 $('#hxQ').oninput=()=>{S.hxQ=$('#hxQ').value;hxList()};hxList()}
function hxList(){const box=$('#hxL');if(!box)return;const p=P(),q=nrm(S.hxQ||'').trim(),k=S.hxK||'p',tab=HX_TABS.find(t=>t[0]===k),here=hxHere(),az=(a,b)=>a.name.localeCompare(b.name,'pt');
 const can=hxCan(),nw=can&&!q?`<button class="btn sm" data-act="hxNew" data-k="${k}">${I('plus')} ${k==='p'?'Novo personagem':k==='l'?'Novo lugar':k==='t'?'Novo acontecimento':'Nova ficha'}</button>`:'';let h='';
 if(q){const L=CX().filter(e=>nrm([e.name,e.cat,e.tags,e.desc,...(e.attrs||[]).map(a=>a.join(' '))].join(' ')).includes(q)).sort((a,b)=>(nrm(b.name).includes(q)-nrm(a.name).includes(q))||az(a,b)).slice(0,60);h=L.length?L.map(e=>hxRow(e,e.cat)).join(''):'<p class="muted small">Nada encontrado.</p>'}
 else if(k==='t'){const ev=CX().filter(e=>hxKind(e)==='t'||(hxKind(e)==='u'&&hxDate(e))).map(e=>({e,d:hxDate(e),n:hxNum(hxDate(e))})),on=ev.filter(x=>x.n!=null).sort((a,b)=>a.n-b.n),un=ev.filter(x=>x.n==null);
  h=(on.length?`<ol class="hx-tl">${on.map(x=>`<li class="${here.has(x.e.id)?'on':''}"><button data-act="hxOpen" data-id="${x.e.id}"><small>${esc(x.d)}</small><b>${esc(x.e.name)}</b>${x.e.desc?`<span>${esc(x.e.desc.slice(0,110))}${x.e.desc.length>110?'…':''}</span>`:''}</button></li>`).join('')}</ol>`:'')+(un.length?`<h4>Sem data</h4>${un.map(x=>hxRow(x.e,x.d)).join('')}`:'')||'<p class="muted small">Registre batalhas, nascimentos e viradas com a data. Eles aparecem aqui em ordem.</p>'}
 else{const L=CX().filter(e=>hxKind(e)===k).sort(az),a=L.filter(e=>here.has(e.id)),b=L.filter(e=>!here.has(e.id));h=(a.length?`<h4>Neste capítulo</h4>${a.map(e=>hxRow(e,hxSub(e))).join('')}`:'')+(b.length?`${a.length?'<h4>Outros</h4>':''}${b.map(e=>hxRow(e,hxSub(e))).join('')}`:'')||`<p class="muted small">${k==='p'?'Crie os personagens da história. Quem aparece no capítulo aberto fica no topo desta lista.':k==='l'?'Crie os lugares da história e consulte aqui enquanto escreve.':'Objetos, grupos, povos e regras do seu mundo aparecem aqui.'}</p>`}
 box.innerHTML=h+`<div class="hx-f">${nw}<button class="btn sm ghost" data-act="view" data-v="codex">Abrir ${p.type==='rpg'?'o Compêndio':'a Wiki'}</button>${worldOf(p)?`<button class="btn sm ghost" data-act="world" data-id="${p.world}">Abrir o universo</button>`:''}</div>`}
/* ficha aberta no painel */
function hxCard(box,e){const k=hxKind(e),wo=cxWorld(e.id),can=wo?wCan(wo):hxCan(),used=new Set(),val=(a,i)=>`<dt>${esc(a[0])}</dt><dd>${hxTx(a[1],e.id)}${can?`<button class="hx-e" data-act="hxEd" data-i="${i}" aria-label="Editar ${esc(a[0])}">${I('pen')}</button>`:''}</dd>`;
 const secs=(HX_SEC[k]||[]).map(([t,re])=>{const L=(e.attrs||[]).map((a,i)=>[a,i]).filter(([a,i])=>!used.has(i)&&a[1]&&re.test(a[0]));L.forEach(([,i])=>used.add(i));return{t,L}}),rest=(e.attrs||[]).map((a,i)=>[a,i]).filter(([a,i])=>a[1]&&!used.has(i));
 const rel=hxRel(e),pick=f=>rel.filter(r=>f(hxKind(r.e))),rh=(t,L)=>L.length?`<h4>${t}</h4>${L.map(r=>hxRow(r.e,r.w||r.e.cat)).join('')}`:'';
 const evs=pick(x=>x==='t').sort((a,b)=>(hxNum(hxDate(a.e))??1e9)-(hxNum(hxDate(b.e))??1e9)).map(r=>({e:r.e,w:hxDate(r.e)||'Sem data'}));
 const dl=(t,L)=>L.length?`<h4>${t}</h4><dl>${L.map(([a,i])=>val(a,i)).join('')}</dl>`:'',miss=secs.filter(s=>!s.L.length&&s.t!=='História');
 const desc=e.desc?`<h4>${k==='p'?'História':'Descrição'}</h4><p class="hx-d">${hxTx(e.desc,e.id)}</p>`:'';
 const all=bookOrder().every(o=>S.cache[o.id]);
 box.innerHTML=`<button class="hx-b" data-act="hxBack">${I('back')} Voltar</button><div class="hx-h">${hxAv(e)}<div><h3>${esc(e.name)}</h3><small>${esc(e.cat)}${e.tags?' · '+esc(e.tags):''}</small>${wo?`<small class="hx-w">${I('globe')} ${esc(wo.title)}</small>`:''}</div></div>
  ${can?`<div class="hx-a"><button class="btn sm" data-act="hxMen" data-id="${e.id}">Mencionar no texto</button><button class="btn sm ghost" data-act="hxEdit" data-id="${e.id}">Editar ficha</button>${!wo&&worldOf(P())&&wCan(worldOf(P()))&&k!=='n'?`<button class="btn sm ghost" data-act="wMove" data-id="${e.id}">Levar para o universo</button>`:''}</div>`:''}
  ${k==='l'?desc:''}${secs.map(s=>k==='p'&&s.t==='História'?dl(desc?'Origem e papel':'História',s.L)+desc:dl(s.t,s.L)).join('')}${dl(k==='p'||k==='l'||k==='t'?'Outras informações':'Informações',rest)}${k==='l'||k==='p'?'':desc}
  ${can&&miss.length?`<div class="hx-m">${miss.map(s=>`<button data-act="hxEd" data-n="${s.t}">${I('plus')} ${s.t}</button>`).join('')}</div>`:''}
  ${rh(k==='p'?'Ligado a':'Personagens relacionados',pick(x=>x==='p'))}${rh('Acontecimentos',evs)}${rh('Lugares',pick(x=>x==='l'))}${rh('Também ligado a',pick(x=>x==='u'||x==='n'))}
  <h4>Aparece em</h4><div id="hxRf" class="refs small">${all?'':'<button class="btn sm ghost" data-act="hxRf">Procurar nos capítulos</button>'}</div>`;if(all)fillRefs($('#hxRf'),e)}
ACT.hxK=el=>{S.hxK=el.dataset.k;S.hxQ='';hxCtx()};
ACT.hxOpen=el=>{if(S.hxId)(S.hxPast=S.hxPast||[]).push(S.hxId);S.hxId=el.dataset.id;openNotesTab('ctx');$('#ntCtx').scrollTop=0};
ACT.hxBack=()=>{S.hxId=(S.hxPast||[]).pop()||null;hxCtx()};
ACT.hxRf=()=>{const e=CX().find(x=>x.id===S.hxId);$('#hxRf').textContent='Procurando…';if(e)fillRefs($('#hxRf'),e)};
ACT.hxEdit=el=>editEntry(el.dataset.id);
ACT.hxNew=async el=>{const k=el.dataset.k,c=(HX_TABS.find(t=>t[0]===k)||[])[2],old=S.codexCat;if(c)hxCat(c);S.codexCat=c||(CATS[P().type]||CATS.book).find(x=>hxKind({cat:x})==='u')||'Todos';try{await editEntry(null)}finally{S.codexCat=old}};
const hxCat=c=>{const p=P();if(!catsOf(p).includes(c))p.codexCats=[...(p.codexCats||[]),c]};
/* completar ou corrigir um campo sem sair do texto */
ACT.hxEd=el=>{const e=CX().find(x=>x.id===S.hxId);if(!e)return;const i=el.dataset.i!=null?+el.dataset.i:-1,name=i>=0?e.attrs[i][0]:el.dataset.n,host=i>=0?el.closest('dd'):el.closest('.hx-m');
 host.innerHTML=`<form class="hx-ed"><label>${esc(name)}<textarea rows="4" maxlength="4000">${esc(i>=0?e.attrs[i][1]:'')}</textarea></label><div><button class="btn sm primary" type="submit">Guardar</button><button class="btn sm ghost" type="button" data-act="hxCx">Cancelar</button></div></form>`;const f=host.querySelector('form'),t=f.querySelector('textarea');t.focus();
 f.onsubmit=ev=>{ev.preventDefault();const v=t.value.trim(),x=CX().find(y=>y.id===e.id);if(!x)return;x.attrs=x.attrs||[];const a=x.attrs.find(y=>y[0]===name);if(a)a[1]=v;else x.attrs.push([name,v]);cxSave(x.id);hxCtx()}};
ACT.hxCx=()=>hxCtx();
ACT.hxMen=el=>{const e=CX().find(x=>x.id===el.dataset.id),pg=$('#page');if(!e||!pg||pg.contentEditable!=='true')return toast('Abra um capítulo para mencionar.');if(isPhone())$('#notes').classList.remove('open');edPanels();insertHTML(`<span class="mention" data-ref="cx:${e.id}" contenteditable="false">${esc(e.name)}</span>&nbsp;`);toast(e.name+' entrou no texto')};
/* depois de salvar ou apagar uma ficha: volta para onde a pessoa estava */
function cxDone(e){if(S.view==='codex')return RENDER.codex();if(S.view==='write'&&$('#ntCtx')){if(e){S.hxId=e.id;openNotesTab(hxKind(e)==='n'?'notes':'ctx')}else{S.hxId=null;hxDraw()}return}if(RENDER[S.view])RENDER.codex()}

/* ---------- anotações do projeto e referências ---------- */
const HX_NT=['Ideia','Referência','Importante','Privada'];
const hxNote=e=>`<li><p>${hxTx(e.desc||e.name,e.id)}</p><small>${esc(e.tags||'Nota')}</small>${hxCan()?`<button class="hx-e" data-act="hxEdit" data-id="${e.id}" aria-label="Editar anotação">${I('pen')}</button><button class="hx-e" data-act="hxNdel" data-id="${e.id}" aria-label="Apagar anotação">${I('trash')}</button>`:''}</li>`;
const hxNotesOf=()=>CX().filter(e=>hxKind(e)==='n');
const hxForm=(id,t)=>hxCan()?`<form class="hx-nf" id="${id}"><textarea rows="2" maxlength="4000" aria-label="Nova anotação" placeholder="${t?'Livro, link ou fonte':'Escreva uma anotação'}"></textarea><div>${t?'':`<select aria-label="Tipo">${HX_NT.map(x=>`<option>${x}</option>`).join('')}</select>`}<button class="btn sm" type="submit">Anotar</button></div></form>`:'';
function hxFormBind(id,t){const f=$('#'+id);if(f)f.onsubmit=ev=>{ev.preventDefault();const x=f.querySelector('textarea').value.trim();if(!x)return;hxCat('Nota');P().codex.unshift({id:uid(),cat:'Nota',name:x.split('\n')[0].slice(0,60),img:null,tags:t||f.querySelector('select').value,attrs:[],desc:x});saveProject();hxDraw()}}
function hxNotes(){const b=$('#hxN'),f=S.hxNf||'',L=hxNotesOf().filter(e=>!f||(e.tags||'').includes(f)),keep=$('#hxNF textarea')?$('#hxNF textarea').value:'';
 b.innerHTML=`<span class="hx-l">Do projeto</span>${hxForm('hxNF')}<div class="hx-k">${['',...HX_NT].map(x=>`<button data-act="hxNf" data-f="${x}" class="${f===x?'on':''}" aria-pressed="${f===x}">${x||'Todas'}</button>`).join('')}</div>${L.length?`<ul class="hx-nl">${L.map(hxNote).join('')}</ul>`:'<p class="muted small">Nenhuma anotação aqui.</p>'}<p class="muted small">Anotações não saem no livro publicado.${S.col?' Coautores também veem.':''}</p>`;hxFormBind('hxNF');if(keep&&$('#hxNF textarea'))$('#hxNF textarea').value=''}
ACT.hxNf=el=>{S.hxNf=el.dataset.f;hxNotes()};
ACT.hxNdel=async el=>{if(!await confirmDlg('Apagar esta anotação?','Apagar'))return;P().codex=P().codex.filter(e=>e.id!==el.dataset.id);saveProject();hxDraw()};
function hxRefs(){const here=hxHere(),L=CX().filter(e=>here.has(e.id)&&hxKind(e)!=='n'),pg=$('#page'),ch=pg?[...new Set($$('.mention[data-ref^="ch:"]',pg).map(m=>m.dataset.ref.slice(3)))].map(cm).filter(Boolean):[],N=hxNotesOf().filter(e=>/refer/i.test(e.tags||''));
 $('#ntRefs').innerHTML=`<h4>Citados neste capítulo</h4>${L.length||ch.length?L.map(e=>hxRow(e,e.cat)).join('')+ch.map(c=>`<button class="hx-r" data-act="openCh" data-id="${c.id}"><i>§</i><span><b>${esc(c.title||'Sem título')}</b><small>Capítulo ${chNum(c.id)||''}</small></span></button>`).join(''):'<p class="muted small">Digite @ no texto para citar uma ficha ou um capítulo.</p>'}<h4>Fontes e pesquisa</h4>${hxForm('hxRF',1)}${N.length?`<ul class="hx-nl">${N.map(hxNote).join('')}</ul>`:'<p class="muted small">Guarde aqui livros, links e fontes de pesquisa.</p>'}`;hxFormBind('hxRF','Referência')}
/* acompanha o texto sem atrapalhar quem digita no painel */
const hxLive=debounce(()=>{const n=$('#notes');if(!n||!n.classList.contains('open')||n.contains(document.activeElement))return;const s=[...hxHere()].sort().join()+'|'+S.cid;if(s===S.hxSig)return;S.hxSig=s;if((S.nt||'ctx')==='ctx'){if(!S.hxId)hxList()}else if(S.nt==='refs')hxRefs()},1500);
{const _m=markDirty;markDirty=function(...a){const r=_m.apply(this,a);hxLive();return r}}
{const _o=openChapter;openChapter=async function(...a){const r=await _o.apply(this,a);S.hxSig='';if(!S.hxId)hxDraw();return r}}
{const _o=openProject;openProject=async function(...a){S.hxId=null;S.hxPast=[];S.hxQ='';S.hxSig='';return _o.apply(this,a)}}
