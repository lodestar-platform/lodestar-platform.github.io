# Brand icons

These files are byte-for-byte copies of the icons in the `.github` repository's `brand/icons/`
(<https://github.com/lodestar-platform/.github/tree/main/brand/icons>). They are never edited here. To refresh them,
copy them again from there. `src/assets/brand/lodestar-platform.svg`, the `logo` in
`astro.config.mjs`, is a copy of the same kind (the header draws the star from `src/look/star.mjs`).

Each part's logo is `<id>.svg`, with the ids of `src/data/parts.mjs`; `lodestar-platform.svg` is the platform's mark.
`tests/unit/parts.test.mjs` holds their checksums, so a changed copy fails until the new one is written there.
