# Como o código do Inkmind está organizado

O app não tem servidor próprio: é uma página (`index.html`) que carrega o estilo e os scripts, e guarda os dados
no Claude (versão artefato) ou no Firebase (versão do site, pelo `inkmind-fb.js`).

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | Só a estrutura: carrega `css/inkmind.css` e os scripts de `js/` em ordem |
| `css/inkmind.css` | Todo o visual (temas claro/escuro, estante, editor, mesa, celular) |
| `js/00-pena.js` | A pena que escreve "Inkmind": abertura, carregamentos (troca todo `.spin`) e apresentação |
| `js/01-base.js` | Utilidades, estado (`S`), armazenamento (`Store`), imagens, fontes, diálogos, cliques (`ACT`) |
| `js/02-estante.js` | Estúdio (antiga Estante), pastas, abrir/criar projetos |
| `js/03-editor.js` | Área de trabalho: capítulos, editor, compêndio, galeria, estilo do livro, exportações |
| `js/04-mesa.js` | Mesa de jogo: abrir mesa, abas do mestre e do jogador, fichas, mapas e o desenho dos mapas |
| `js/05-mesa-extras.js` | Ficha pré-definida, presença, conta e senha do app, gerador de imagens, publicar e Explorar |
| `js/06-aparencia.js` | Retrato pintado do personagem e tokens |
| `js/07-mestre.js` | Personalização total do mestre |
| `js/08-tela-de-jogo.js` | Tela de jogo, dados animados, portas |
| `js/09-combate.js` | Regras jogáveis: combate, turnos, ações, XP |
| `js/10-aprender.js` | Aprender RPG: tutorial, regras básicas, guia do mestre |
| `js/11-mecanicas.js` | Os 13 módulos de mecânicas (perícias, loja, saque, condições…) e a aventura pronta |
| `js/12-backup.js` | Backup completo e restauração |
| `js/13-escrita-organizar.js` | Menções, compêndio flexível, comentários, versões, quadro |
| `js/14-paginacao.js` | Páginas reais (A4…), sumário, réguas, visualizar e PDF |
| `js/15-menus.js` | Menus agrupados, busca de ferramentas (Ctrl+K), celular |
| `js/16-ferramentas-word.js` | Localizar e substituir, link, cores, tabela, notas de rodapé, quebra de página |
| `js/17-online.js` | Site: entrar/sair, convites, mesas públicas e particulares, visitante |
| `js/18-site-publico.js` | Termos, excluir conta, denúncias, moderação, app instalável |
| `js/19-mapa-secreto.js` | O mestre publica para os jogadores só o que eles podem ver do mapa |
| `js/20-painel-mover.js` | Painel de status retrátil e ferramenta Mover do editor de mapa |
| `js/21-coautoria.js` | Escrita a várias mãos e leitores beta; levar projetos do Claude para o site |
| `js/22-economia.js` | Economia de leituras e gravações (plano grátis do Firebase) |
| `js/23-celular-dados.js` | Rolador de dados do editor com dados animados; escolhas deslizantes no celular |
| `js/24-livro-rpg.js` | Menus por tipo: livro com Wiki e dicionário; RPG com Publicar e Estilo em "Mais" |
| `js/25-dicionario.js` | Dicionário do escritor (palavras inventadas) dentro da Wiki/Compêndio; @ insere palavras |
| `js/26-revisor.js` | Revisor do escritor: dicionários baixáveis, ortografia, gramática, diálogos e estilo |
| `js/27-relatos.js` | Relatar problema/sugestão e registro automático de erros (coleção `feedback`, lida no painel 🛡 Moderação) |
| `js/28-zoom.js` | Zoom do mapa (editor e sessão): botões flutuantes, pinça no celular, Ctrl+roda no PC |
| `js/29-telao.js` | Modo telão: janela/aparelho espectador (`?telao=<mesa>`) que mostra só o que os jogadores veem |
| `js/30-rotulo.js` | Rótulo do capítulo editável (Prólogo, Epílogo, Interlúdio, texto livre ou sem rótulo); numeração automática pula esses capítulos |
| `js/31-previa-celular.js` | Prévia de impressão no celular: ajustes recolhíveis, alça para mudar a altura, pinça com dois dedos na folha |
| `js/32-modificacoes.js` | Últimas modificações (embaixo de Rascunhos): capítulo, trecho, data/hora e autor de cada mudança; selo e aviso para mudanças de coautores; clicar leva ao trecho |
| `js/33-lojas.js` | Lojas da mesa de RPG: aba Mestre → Lojas (várias lojas, itens, preço, estoque, vendedor, quanto pagam aos jogadores, moedas dos personagens) e aba Loja do jogador |
| `js/34-cyberpunk.js` | Tema cyberpunk: estilo de mapa Cyberpunk neon (drawCyber), início Ruas da cidade, ferramentas e objetos cyberpunk; espécies Ciborgue/Androide, roupas, marcas, acessórios e cores neon; ficha pronta Cyberpunk; conteúdo, loja Mercado negro e mapa de exemplo (Mestre → Campanha) |
| `js/35-offline.js` | Sem internet: aviso, capítulos escritos offline guardados no aparelho e enviados para Rascunhos quando a internet volta (com "Substituir o capítulo original"), mesa sincronizada sozinha, capítulos baixados 1×/dia para ler offline |
| `js/36-layout.js` | Layout da página: modelo de dados (`settings.layout`, em mm), desenho dos elementos, vinhetas e paginação com caixas de texto, colunas e texto que contorna (`lyPaginate`) |
| `js/37-layout-modelos.js` | Modelos prontos de layout, páginas extras e miniaturas |
| `js/38-layout-editor.js` | Editor visual da aba Layout da página (livro inteiro ou por capítulo; arrastar, redimensionar, guias, ajustes, desfazer) |
| `js/39-apresentacao.js` | Página de apresentação do site (antes de entrar), convite por código e menu da conta → Ver apresentação |
| `js/40-ambientes.js` | Os seis ambientes (Descobrir, Livros, RPG, Comunidade, Biblioteca, Estúdio): topo, navegação do celular, página do autor, leituras, coleções e quem a pessoa segue (tudo em `S.prefs`) |
| `js/41-icones.js` | Ícones padronizados: troca os emojis da interface pelos ícones de traço (nunca os do conteúdo) |
| `js/42-descobrir.js` | Vitrine (Descobrir e Livros): pesquisa, filtros, ordem, recomendações; página do livro; curtidas, notas e comentários (cada pessoa grava só em `pubs/{uid}.re` e `.cm`); situação, classificação e tags da publicação (`p.pub`) |
| `js/43-painel.js` | Painel principal do Estúdio (continue criando, seus espaços, atividade recente), Meus mundos, notificações e configurações |
| `js/44-leitor.js` | Página de leitura: sumário, aparência, marcadores, histórico, posição, comentários de capítulo e de trecho |
| `js/45-estudio.js` | Editor: barra do projeto, painéis que recolhem, modo foco, estado de salvamento (`saveState`) e estatísticas |
| `js/46-contexto.js` | Painel da história ao lado do texto: personagens, lugares, cronologia, universo, anotações e referências (lê e grava em `p.codex`) |
| `js/47-mundos.js` | Universos: página, fichas, mapas com marcadores, ligação com projetos (`cxAll`, `worldOf`), compartilhar, tornar público |
| `js/48-comunidade.js` | Perfil público, seguidores, conquistas, listas de leitura, links de compartilhar e grupos |
| `js/49-rpg.js` | Área de RPG: explorar, minhas campanhas, criar e configurar campanha, personagens por mesa |
| `js/50-carregar.js` | Carregamento sob demanda: grupos `rpg` e `livro` (`need`, `onLazy`). **Arquivo novo só de mesa entra em `LAZY.rpg`, não no index.html** |
| `js/51-sincronia.js` | Dois aparelhos (junção em 3 vias, rascunho em conflito) e recuperação de texto não salvo |
| `js/52-do-livro-a-mesa.js` | Campanha a partir do livro/universo: raças, NPCs, criaturas, magia e mapas para a mesa |
| `js/53-celular.js` | Teclado, botão +, gestos; o CSS de celular e tablet está no fim de `css/inkmind.css` |
| `js/54-seriado.js` | Publicação por capítulo, acompanhar histórias, filtros por tag/aviso e Suas publicações |
| `js/55-publicar.js` | Aba "No Inkmind" em Publicar (publicação para leitores) |
| `js/56-inkbook.js` | InkBook Experience: livro aberto em páginas, virada, abertura da capa e apresentação da obra |
| `js/57-leitura.js` | InkBook: arrastar a folha, fechar o livro, páginas e progresso no sumário, modos, ajustes e sons |
| `js/58-livraria.js` | Página Livros: destaque, gêneros, mais lidos, em ascensão, catálogo e contador de leitores |
| `js/59-vinhetas.js` | Vinhetas e símbolos do layout (carrega com o grupo "livro"), busca por tipo e palavra |
| `css/fontes.css` + `fonts/` | Fontes de leitura e de ornamentos guardadas no app; licenças em `fonts/LICENCAS.txt` |
| `js/lib/spell-worker.js` | Leitor dos dicionários (Web Worker), gerado de `tools/spell-worker-src.js` |
| `dict/` | Dicionários baixáveis (`*.trie.gz`) e suas licenças (`dict/LEIA-ME.md`) |
| `js/99-inicio.js` | Inicialização (sempre por último) |
| `fb/src/` | Conexão com o Firebase (`shim.js`), Firebase falso para testes (`mockfb.js`) |
| `firestore.rules` | Regras de segurança do banco |
| `tests/run.py` | Testes automáticos |

## Regras para mexer

- **A ordem dos scripts importa.** Os arquivos compartilham o mesmo escopo global, e várias partes
  "embrulham" funções de partes anteriores (ex.: `{const _rh=renderHome;renderHome=function(){…}}`).
  Uma parte nova vai num arquivo novo antes de `99-inicio.js`.
- Ao publicar uma versão nova, troque o `?v=NN` dos scripts em `index.html` e em `sw.js` (e o `ink-app-vNN`),
  para o navegador não usar arquivos velhos.
- Se mudar `fb/src`, gere de novo o `inkmind-fb.js`:
  `npx esbuild fb/src/entry-fb.js --bundle --format=esm --minify --target=es2020 --outfile=inkmind-fb.js`

## Identidade visual (v47 — Dark Editorial Fantasy)

- Fundo `#0D0912` · painel `#150F1D` · roxo `#8044E6` (`--accent`) · roxo claro `#A879F5` (`--accent-t`, para texto) · laranja `#FF9640` (`--accent2`, RPG) · texto `#F1EADF` · texto secundário `#A597B6` · bordas `#30253A`
- Fraunces (`--disp`) em títulos; Inter (`--ui`) no resto. Raios: `--r1` 6, `--r2` 8, `--r` 12, `--r4` 16
- Roxo = criação e leitura; laranja = RPG e aventura. Ícones sempre por `I('nome')`

## Testes automáticos

Rodam sozinhos no GitHub (aba **Actions → Testes do app**) a cada envio. Cada cenário abre o app num navegador
de verdade e confere o resultado: modo local, conta na nuvem, economia de gravações, mesa com visitante, combate,
segredos do mapa, coautoria, moderação e exclusão de conta, levar projetos do Claude para o site, celular (janela cabe na tela, dados animados), menus por tipo, revisor e relatos. `tools/varredura-celular.py` percorre ~60 telas em 320 px procurando coisas que saem da tela.

No computador: veja as instruções no topo de `tests/run.py`.

## Plano grátis do Firebase

Cota diária do projeto inteiro: 50 mil leituras, 20 mil gravações, 20 mil exclusões, 1 GiB guardado.
O painel 🛡 Moderação mostra o consumo do aparelho; o total fica no console do Firebase → Firestore → Uso.

**Imagens da apresentação:** `python3 tests/telas.py` refaz as `img/f-*.webp` a partir do próprio app (opcional: `ESCALA=1.5`, `LOCAL_FONTS`).
