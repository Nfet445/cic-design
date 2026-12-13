<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

**Keep this block, including in commits.** It is part of the project's agent setup, maintained by `next dev` for every agent that works here. If it appears as an uncommitted change, that is intentional — commit it as-is. Do not remove it to clean up a diff; it will be regenerated.
<!-- END:nextjs-agent-rules -->

## Search

Generated trees are large and regenerate locally. Exclude them from recursive
searches: `src/generated/` (`docsRegistry.ts` ~1 MB, `searchIndex.ts` ~2 MB),
`public/playground-types.json` (~4 MB), `.next/`, `.landing-template-previews/`.
Rebuild them with `pnpm -F @astryxdesign/docsite generate`.
