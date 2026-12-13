---
'@astryxdesign/cli': patch
---

[fix] The styling-libraries topic now documents Tailwind instead of StyleX, so its docs route is `styling-libraries/css-and-tailwind` and the old golden fields are gone.

Compatibility: the route `styling-libraries/css-and-stylex` became `styling-libraries/css-and-tailwind`, so the golden response no longer carries `docs-tree.json.styling-libraries/css-and-stylex`, `docs-tree.json.styling-libraries/css-and-stylex.mentions`, `docs-tree.json.styling-libraries/css-and-stylex.sections` or `docs-tree.json.styling-libraries/css-and-stylex.type`; a script that read the v0.7.16 id finds the same topic under the new id, and every other response field keeps its shape.

Compatibility: `SwizzleCopyResponse.data.usesStyleX` is removed because every component now ships Tailwind classes, so a copied file never contains StyleX and the flag would always be false; a caller that read it keeps working once it stops reading that field, and the rest of `SwizzleCopyResponse` is unchanged.

@vc-cherkas
