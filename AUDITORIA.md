# Auditoria da Inkmind — v52 (23/12/2026)

Feita sobre o código, não sobre as telas. 56 arquivos em `js/`, 263 ações de botão, **nenhuma sem função**.
Detalhe de cada arquivo: `CODIGO.md`.

## Fases do plano

| Fase | O que existe | Onde |
|---|---|---|
| 1. Auditoria | Este documento | |
| 2. Identidade e navegação | Identidade, ícones, seis ambientes, painel, apresentação | `js/39` a `js/43`, `css/` |
| 3. Experiência literária | Editor, leitor, biblioteca, wiki, painel contextual, publicação por capítulo | `js/03`, `js/36` a `js/38`, `js/44` a `js/46`, `js/54` |
| 4. Comunidade | Perfis, seguidores, comentários, notas, listas, grupos, descoberta, Suas publicações | `js/42`, `js/48`, `js/54` |
| 5. RPG | Mesa, campanhas, universos, livro para a mesa | `js/04` a `js/11`, `js/19`, `js/29`, `js/33`, `js/34`, `js/47`, `js/49`, `js/52` |
| 6. Revisão | 39 cenários automáticos; varredura de largura em 360 px | `tests/` |

## Dependências e riscos

- **Ordem dos arquivos.** Partes novas embrulham funções das antigas. Mudar a ordem quebra. Os arquivos da mesa carregam depois; use `onLazy`.
- **Descobrir lê um registro por autor.** Com centenas de pessoas ativas, pesa na cota grátis (50 mil leituras por dia).
- **`inkmind-fb.js`** é corrigido direto no pacote; não gerar de novo sem comparar.
- **Dados antigos.** Campos novos são sempre opcionais (`lc`, `cw`, `hold`, `world`). Nada foi migrado nem apagado.

## O que não dá para fazer sem infraestrutura adicional

| Recurso | Motivo |
|---|---|
| Publicar com hora marcada | Precisa de um servidor rodando (Cloud Functions, plano pago) |
| Aviso no celular com o app fechado | Idem |
| Contar visualizações de forma confiável | Sem servidor, o número poderia ser falsificado |
| Fichas da mesa visíveis só ao grupo | Hoje qualquer conta logada consegue ler `seats`; exige mudar a busca das fichas e migrar dados |

## O que os testes não cobrem

O Firebase dos testes é simulado. Falta conferir com contas reais: dois aparelhos, universo compartilhado, grupos e iPhone.
