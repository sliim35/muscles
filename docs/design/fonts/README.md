# Fonts

Three files, 99 KB together. They are served from our own origin, so no page asks a font service for anything.

| File | Family | Used for | Version | Size |
| --- | --- | --- | --- | ---: |
| `source-sans-3-latin-wght-normal.woff2` | Source Sans 3, weights 200 to 900 in one file | English text and Latin letters in the interface | 3.052 | 28,872 bytes |
| `source-sans-3-cyrillic-wght-normal.woff2` | Source Sans 3, weights 200 to 900 in one file | Russian text | 3.052 | 18,496 bytes |
| `source-serif-4-latin-wght-italic.woff2` | Source Serif 4 Italic, weights 200 to 900 in one file | Latin anatomical terms only | 4.004 | 51,576 bytes |

- **Licence:** SIL Open Font License 1.1, which allows self-hosting. The full text and both copyright lines are in [`OFL.txt`](OFL.txt). The name "Source" is reserved, so a changed font file may not keep that name. We ship the files unchanged.
- **Source:** the npm packages `@fontsource-variable/source-sans-3` 5.3.2 and `@fontsource-variable/source-serif-4` 5.3.2, downloaded from the npm registry on 2026-12-20. They repackage the Google Fonts builds `v20` and `v15`. The version numbers in the table were read from each file's own name table.
- **Upstream:** <https://github.com/adobe-fonts/source-sans> and <https://github.com/adobe-fonts/source-serif>.

SHA-256:

```
19143dca075972bc84e3fd9eab7416dd40cc565dccb2435a044bdfabe060c7d5  source-sans-3-latin-wght-normal.woff2
b6b721e08d0324b9e743858e8260463085d4c5e1e684f036f9d4a8ca6c62996f  source-sans-3-cyrillic-wght-normal.woff2
b4f56ddc9873487f1c9a3ad5bbce31982fe89b951f57e4604f62b4c8a540fb19  source-serif-4-latin-wght-italic.woff2
```

The subsets cover basic Latin, Latin-1, general punctuation and basic Cyrillic. A character outside them falls back to the system font, so add the `latin-ext` or `cyrillic-ext` file from the same package if content ever needs one.
