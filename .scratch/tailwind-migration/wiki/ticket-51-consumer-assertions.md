# Тикет 51: потребительские проверки, читавшие StyleX

Источник: `.scratch/tailwind-migration/issues/51-consumer-assertions.md`,
проверка 2026-11-27.

## Состояние на 2026-11-27

Восемь файлов из тикета зелёные на Node 24.22.1: 46 файлов, 1568 тестов.
`extensibleAxes.test.ts` не потребовал правок; `--astryx-table-row-height`
задокументирован как приватная переменная с причиной.

## Последний кейс и решение

`derivedVarRegistry.test.ts` падал на `--table-test`. Это не переменная
компонента, а плейсхолдер compile-only фикстуры
`Table/TableProps.compatibility.ts` (пришла с сужением `xstyle` в `afab31596`).
`discoverComponents()` теперь пропускает `*.compatibility.ts`: файл проверяет
типы и не является источником компонентных переменных. В allowlist имя не
добавлено — это имя фикстуры, а не переменная темы.

## Проверено

- `node packages/core/scripts/build-css-tailwind.mjs` — код 0, 374.7 kB.
- `pnpm exec vitest run` по восьми путям тикета — 46 файлов, 1568 тестов, код 0.
- `pnpm -F @astryxdesign/core typecheck` — код 0; прежние ошибки TS2741 в
  `Markdown.doc.mjs` больше не воспроизводятся.
