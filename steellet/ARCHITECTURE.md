# Steellet — Software architecture / معماری نرم‌افزار

This map is based on the restored repository files. It is not a mechanical manufacturing blueprint.

```mermaid
flowchart TD
 A[Product site EN / FA] --> G[Gallery / 12 prototype photos]
 A --> B[About / project information]
 A --> O[Local order brief]
 A --> T[BIP39 conversion tool]
 T --> M[English mnemonic or hex / binary entropy]
 T --> I[Local image and manual capture grid]
 M --> V[Validation and checksum]
 I --> V
 V --> R[Entropy and mnemonic result]
 R --> S[512-bit BIP39 seed derivation]
 R --> P[256-bit entropy / 16 x 16 conceptual map]
```

- `index.html` and `fa.html`: product information and local order brief.
- `gallery/`: 12 prototype photos; filters and image views.
- `about/`: project information.
- `tool/index.html`: language selection and utility loader.
- `assets/tool-review.js`, `assets/tool-review-fa.js`: conversion and presentation, with a bundled English word list; the pre-conversion library code is unchanged.
- `assets/framework-CXnKph_e.js` and `rolldown-runtime-S-ySWqyJ.js`: bundled runtime.
- The public shared-domain build is for artificial test data. No service worker is registered by this restored tool, and a production-grade offline security audit has not been completed.
- Original standalone source: https://github.com/SoheilNikzad/steellet/tree/main/public
- The physical production drawing, tolerances, zero mark, viewing face, rotation convention, and rail orientation have not been independently verified. The website matrix is a capacity illustration, not a machining drawing.
