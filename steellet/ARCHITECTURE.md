# Steellet — logical and software architecture

## Scope and source discrepancies
- Current web concept: 16 layers × 16 positions (256 bits).
- Earlier [user manual v0.1](https://docs.google.com/document/d/1nMqOGPXG2cK8EcgoqR5kiZJ3SSYbI8teT7tgogwDNu4/edit): four groups of 64 positions.
- [Whitepaper v0.1, September 2026](https://docs.google.com/document/d/1z6MeGY52BuKbM_GHWH7RJHxVzuugDqiBmFKCwNOdeZ4/edit): card-format product and proposed product-backed presale. Draft; not an active offer.
- [Historical DWG](https://drive.google.com/file/d/1g18WJREk9OukHjYTFTa2AQnpEAv_SVkz/view): not reviewed or approved for manufacture.

## Logical mapping (not mechanical CAD)
For index i ∈ [0,255] in MSB-first 256-bit payload: layer = floor(i/16)+1; position = (i mod 16)+1. Alternate grouping: group = floor(i/64)+1, position = (i mod 64)+1. Shorter entropy is not padded. Raw 256-bit payload is distinct from BIP39 entropy.

```mermaid
flowchart TD
 M[Mnemonic: 12/15/18/21/24] --> V[Wordlist and checksum validation]
 H[Hex or binary entropy] --> V
 G[Manual 16x16 input] --> V
 V --> E[Entropy / checksum / words / indices]
 E --> S[PBKDF2: 512-bit BIP39 seed]
 E --> Q{256 bits?}
 R[Raw 256-bit hex] --> P[Logical map only]
 Q -->|Yes| P
 P --> L[16x16 matrix / radial layer / 4x64 grouping]
```

## Software implementation
- Static multilingual pages (EN, FA, AR), MoneyLab palette and fonts on informational pages.
- Self-contained tool/index.html, inline existing BIP39 core, browser Web Crypto for PBKDF2 and secure random generation. CSP prohibits connections and remote scripts. No account, analytics, localStorage, remote fonts or upload in the lab.
- Public site is for synthetic data. Download standalone HTML, verify integrity independently and run on an isolated device before considering real recovery material. Independent security review not performed.
- Built-in self-tests for all five entropy lengths, zero vectors, invalid checksum, wordlist, SHA-256, BIP39 PBKDF2 and map roundtrip. Core checksum tests independently executed in connector JS; PBKDF2 depends on browser Web Crypto and requires browser verification.

## Mechanical release gates
Controlled drawing revision, verified dimensions/tolerances and material grade, BOM, prototype-specific bit convention, zero mark, face, rotation, layer ordering, lock and assembly procedure, readback validation, documented durability tests. No dimension or manufacturing tolerance inferred from photographs.

## Design system
MoneyLab Brandbook Design Study v0.1: #020260, #48B7FF, #FFB600, #CC0000 (Bitcoin orange #F7931A is supplementary). Outfit for English, Vazirmatn for Persian, Noto Sans Arabic for Arabic. Offline lab uses installed fonts/fallbacks and no remote fonts.

## Reproducible test command
`node steellet/tests/bip39.test.cjs` (Node 18+). The separate `tool/offline.html` is byte-identical to `tool/index.html` at publication. Download it without entering any recovery data. Browser security review is still required.

## Optical reader — revision distinction (owner clarification)
- Legacy redundant cylinder: four visible columns × 64 bits can contain all 256 bits in one correctly aligned view. Column-major software convention remains subject to physical zero and polarity confirmation.
- New unique circumference: multiple views; four 16×4 patches are a provisional software model, not a validated three-disc grouping.
- `tool/scanner.html` is a standalone local optical reader with live camera, local image picker, four-corner calibration, luminance classification, axis reversal, manual correction, explicit per-view confirmation, synthetic test image and recovery to raw hex or BIP39 words. It uses no external scripts, fonts or network connections. Camera permission and local file support depend on the browser. No automatic metal geometry or reflection decoder has been validated; use only synthetic specimens on the public website. Independently verify a known public wallet address.
