# TASKS — toolbar do richtext com tabs e ícones SVG

- Date: 2026-06-16
- Requested by: user
- Status: done

## Goal

Deixar o editor `richtext` parecido com a imagem `barra_editor.png`: tabs
**Write / Preview** à esquerda, botões de formatação à direita, usando ícones SVG
24×24 com 4 px de padding. Sem adicionar nenhum botão além dos 8 existentes.

## Scope

- In scope:
  - Toolbar única: tabs à esquerda, ações de formatação à direita.
  - Preview deixa de ficar abaixo e vira a tab `Preview`.
  - Botões continuam sendo apenas: bold, header, italic, quote, link,
    unordered-list, ordered-list e task-list.
  - Ícones SVG inline 24×24 (área útil 16×16, 4 px de padding) para cada botão.
  - Labels acessíveis (`aria-label`/`title`) com i18n EN/PT.
  - Ajustes de CSS do admin.
  - Atualizar docs/CHANGELOG.
- Out of scope:
  - Novos comandos de Markdown.
  - Alterar o schema ou o starter.
  - Mudanças no pacote `@github/markdown-toolbar-element`.

## Plan

1. [ ] `packages/serenojs/src/ui/admin/rich-text-icons.tsx` — ícones SVG
   inline 24×24 com paths dentro da área 4–20.
2. [ ] `packages/serenojs/src/ui/admin/rich-text-control.tsx` — layout com
   tabs `Write`/`Preview`, toolbar à direita, ícones nos custom elements e
   preview condicional.
3. [ ] `packages/serenojs/src/ui/admin/i18n.tsx` — `richtext.write` EN/PT.
4. [ ] `packages/serenojs/src/admin/styles.css` — estado ativo das tabs e
   ajuste dos botões/ícones da toolbar.
5. [ ] `CHANGELOG.md` — nota visual/UX.
6. [ ] Verificação: `pnpm build:admin`, `pnpm test`, `pnpm build`.

## Affected files

- `packages/serenojs/src/ui/admin/rich-text-icons.tsx` — novo.
- `packages/serenojs/src/ui/admin/rich-text-control.tsx` — layout/tabs.
- `packages/serenojs/src/ui/admin/i18n.tsx` — copy da tab.
- `packages/serenojs/src/admin/styles.css` — estilos.
- `CHANGELOG.md` — entrada.

## Verification

- `pnpm build:admin`
- `pnpm test`
- `pnpm build`

## Risks / open questions

- Ícones são desenhos SVG próprios; não há screenshot pixel-perfect, só a
  referência visual.
- A toolbar permanece visível em `Preview`, mas os botões ficam desabilitados
  (não há textarea visível).
