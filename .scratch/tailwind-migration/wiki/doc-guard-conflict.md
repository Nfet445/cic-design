# Конфликт двух стражей документации

## Что наблюдалось

2026-11-27, на `poc/tailwind-layout-primitives@f97c6413d`, команда

```
pnpm exec vitest run packages/cli/foundation/doc-compiler \
  packages/cli/test/core-doc-quality.test.mjs \
  packages/cli/foundation/agent-docs packages/cli/test/docs-graph.test.mjs
```

дала 1 падение из 634: `core-doc-quality.test.mjs > Core's guides > repeat no
passage word for word`. Три пассажа совпали дословно между
`tree/css-and-tailwind.doc.mjs` и `tree/styling-basics.doc.mjs`:

1. миграция с `*.stylex`-подпутей (два абзаца подряд),
2. форма списка `[compiled StyleX, inline object]`, неотличимая от
   динамического кортежа StyleX.

## Причина

Коммит `9ea5d16ae` («docs(cli,core): описать допустимые значения xstyle и
приоритет style», 2026-11-25) добавил один и тот же абзац в оба гайда, чтобы
удовлетворить `packages/cli/test/styling-xstyle-docs.test.mjs`: его
`it.each([basics, css])` требует от обоих документов фразы
`StyleXStyles`, `[compiled StyleX, inline object]`,
`uses legacy StyleX semantics`, `` `style` takes priority ``.

То есть два стража противоречат друг другу, пока текст дословно одинаков:

- `core-doc-quality` требует, чтобы факт жил в одном гайде, а другой ссылался;
- `styling-xstyle-docs` требует, чтобы контракт `xstyle` был в обоих.

## Варианты выхода

- Переписать пассаж в `css-and-tailwind` своими словами, сохранив обязательные
  подстроки: стражи сравнивают дословные последовательности слов, поэтому
  разная формулировка проходит оба.
- Либо сузить `styling-xstyle-docs` до одного владельца (`styling-basics`) и
  потребовать ссылку из второго гайда. Это меняет контракт тикета 62, поэтому
  решение принимать отдельно.

## Решение (2026-11-27)

Выбран второй путь: у каждого факта один владелец.

- миграция с `*.stylex` — `css-and-tailwind`;
- формы значений `xstyle` и приоритет `style` — `styling-basics`;
- `styling-xstyle-docs` разделён на два теста: полный контракт проверяется
  только у `styling-basics`, у `css-and-tailwind` — наличие `StyleXStyles` и
  ссылки на владельца.

Коммит `1061a11bf`. Прогон шести наборов документации: 638/638 зелёные.

