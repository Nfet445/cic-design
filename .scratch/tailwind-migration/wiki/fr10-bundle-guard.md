# FR10: страховка бандла

Источник: `spec:AST-057` FR10, `scripts/touch-support-bundle.test.mjs`,
тикет 36 `## Frontier`.

## Что считается eager (2026-11-27)

Страховка собирает каждый вход с тем же code splitting, что и отчёт о размере,
и считает модуль загружаемым сразу, если он кладёт байты в output самого входа
или в chunk, до которого output дотягивается через `import-statement`. Chunk,
общий с целью динамического `import()`, всё равно считается: splitting решает,
где лежат байты, а не загружаются ли они.

## Открытое падение (2026-11-27)

`Item` и `ListItem` по отдельности несут `motion/animator.ts` (35 555 B).
Цепочка, которую страховка печатает с коммита `147ae9b`:

```text
Item/Item.tsx -> hooks/useClickableContainer.ts -> utils/pressFeedback.ts
  -> motion/reducedMotion.ts -> motion/animator.ts
```

`utils/pressFeedback.ts` читает `REDUCED_MOTION_QUERY` из
`motion/reducedMotion`, а тот импортирует `./animator`; это ребро появилось при
переводе press-слоя с `motion/reducedMotion.stylex`. Страховка красная на ветке,
хотя сами swipe-модули чисты. Владелец — press-слой; чинить там, не в swipe.

До `147ae9b` упавшее утверждение называло только модуль, и цепочку приходилось
восстанавливать пробами esbuild. Теперь цепочка — часть вывода страховки; руками
её не выводить.
