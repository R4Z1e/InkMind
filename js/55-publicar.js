/* ============ v53: aba "No Inkmind" em Publicar ============
   O cartão de publicação saiu de Exportar e ganhou aba própria, a primeira do grupo Publicar.
   Usa o mesmo RENDER.export (cartões "Publicar" e "Dados do livro"); aqui só se escolhe o que aparece em cada aba.
   Só o dono publica: a publicação fica no registro de quem publica, e um coautor criaria uma segunda cópia. */
const pubOwner=()=>{const r=P()?colRoleOf(P().id):null;return !r||r==='owner'};
const noTitle=p=>/^(sem t[íi]tulo)?$/i.test(String(p.title||'').trim());
SUBG.find(g=>g.g==='publish').v.unshift('pub');Object.assign(SUBL,{pub:'🌍 No Inkmind',print:'👁 PDF e impressão'});
{const _x=RENDER.export;
 RENDER.export=function(...a){if(S.view==='pub')return RENDER.pub();const r=_x.apply(this,a),c=$('.pubcard');if(c)c.outerHTML=`<div class="card pub-to"><h3>${I('globe')} Publicar para leitores</h3><p class="small muted">Para as pessoas lerem dentro do Inkmind.</p><button class="btn" data-act="view" data-v="pub">Abrir No Inkmind</button></div>`;return r};
 RENDER.pub=()=>{_x();const p=P(),rpg=p.type==='rpg',v=$('#view .scrollview'),c=$('.pubcard');if(!v||!c)return;v.classList.add('pubv');
  $('.vh h2',v).textContent=rpg?'Publicar campanha':'Publicar livro';$('.vh p',v).textContent=rpg?'Coloque a campanha na busca de RPG do Inkmind.':'Coloque seu livro em Livros e Descobrir, para outras pessoas lerem aqui mesmo.';
  const col=c.parentElement,g=col.parentElement,data=c.nextElementSibling;[...g.children].forEach(x=>x!==col&&x.remove());[...col.children].forEach(x=>x!==c&&x!==data&&x.remove());col.prepend(data);
  $('h3',c).textContent='Publicação';const inf=c.querySelector(':scope>p');if(inf)inf.remove();
  $('h3',data).insertAdjacentHTML('afterend',`<label class="f" for="pvTi">Título</label><input id="pvTi" maxlength="160" value="${esc(noTitle(p)?'':p.title)}" placeholder="O nome que o leitor vai ver">`);
  $('#pvTi').oninput=e=>{p.title=e.target.value.trim()||'Sem título';const t=$('#ptitle');if(t)t.value=p.title;saveProject()};
  const on=!!(p.published&&p.published.at),row=c.querySelector(':scope>.row.wrap');
  c.insertAdjacentHTML('afterbegin',`<p class="pub-st ${on?'on':''}"><b>${on?'No ar':'Ainda não publicado'}</b>${on?' desde '+esc(new Date(p.published.at).toLocaleDateString('pt-BR',{day:'numeric',month:'long'})):''}</p>`);
  if(!pubOwner()){$$('.pfs,.serp,:scope>.row.wrap,:scope>p.small',c).forEach(x=>x.remove());c.insertAdjacentHTML('beforeend','<div class="notice">Só o dono do projeto publica. Você continua escrevendo normalmente, e o que mudar entra na próxima atualização dele.</div>');data.remove()}
  else if(row){row.classList.add('pub-go');const see=row.querySelector('[data-act=explore]');if(see){see.dataset.act='pubSee';see.textContent='Ver página'}}
  else{const n=c.querySelector('.notice');if(n&&FBAVAIL())n.innerHTML='Para publicar, entre na sua conta. É grátis.<br><button class="btn primary" data-act="inkLogin">Entrar ou criar conta</button>'}
  const ex=c.querySelector('#serP');if(ex)ex.open=true;subWrap('pub')};
}
/* o botão Publicar abre sempre a publicação; PDF, exportar e importar ficam nas outras abas */
{const _s=showView;showView=function(v,...a){const r=_s.call(this,v==='publish'?'pub':v,...a);colFab();return r}}
ACT.pubSee=async()=>{const id=P().id;await envLeave();S.env='books';await loadPubs();const p=pubFind(S.uid,id);p?renderBook(p):toast('A publicação ainda não apareceu. Tente de novo em instantes.')};
{const _d=ACT.pubDo;ACT.pubDo=async function(...a){const p=P();if(!pubOwner())return toast('Só o dono do projeto publica.');if(noTitle(p)){if(S.view!=='pub')await showView('pub');const i=$('#pvTi');if(i){i.scrollIntoView({block:'center'});i.focus()}return toast('Dê um título antes de publicar.','err')}return _d.apply(this,a)}}
/* comentários da coautoria: ícone sempre visível e só na tela de escrita */
{const _c=colFab;colFab=function(...a){const f=$('#colFab');if(f&&S.view!=='write')return f.remove();if(S.view!=='write')return;const r=_c.apply(this,a),b=$('#colFab');if(b&&!b.querySelector(':scope>svg')){const s=b.querySelector('span');b.textContent='';b.innerHTML=I('chat');b.setAttribute('aria-label','Comentários dos leitores e coautores');b.appendChild(s||document.createElement('span'))}return r}}
