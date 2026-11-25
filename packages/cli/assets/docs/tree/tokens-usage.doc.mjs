// Copyright (c) Meta Platforms, Inc. and affiliates.

// AUTO-GENERATED — do not edit manually.
// Run: node scripts/generate-token-docs.mjs

/** @type {import('@astryxdesign/cli/authoring').ReferenceDoc} */

export const docs = {
  "type": "generic",
  "name": "tokens-usage",
  "title": "Using Token References",
  "placement": {
    "parent": "namespace:tokens",
    "slot": "guides",
    "order": 160
  },
  "category": "foundations",
  "description": "How to use token references in CSS and SVG.",
  "sections": [
    {
      "title": "CSS and SVG",
      "content": [
        {
          "type": "code",
          "lang": "tsx",
          "label": "Passing a data token to SVG",
          "code": "import {dataVars} from '@astryxdesign/core/theme/dataTokens';\n\nconst fill = dataVars['--color-data-categorical-blue'];\nconst marker = <circle cx={8} cy={8} r={6} fill={fill} />;"
        },
        {
          "type": "prose",
          "text": "Use `dataVars` for DOM styles and SVG presentation attributes, or use the same custom-property names directly in CSS. Load `@astryxdesign/core/astryx.css` for default values. Canvas and other APIs that require resolved colors use `resolveThemeToken()` or `useTheme().token()` instead. See {@link namespace:styling} for styling components and {@link generic:author-a-theme} for overriding tokens."
        }
      ]
    }
  ]
};
