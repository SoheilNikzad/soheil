# BIP39 tests

Run `node steellet/tests/bip39.test.cjs` from the repository root using Node 18+. The runner reads the exact deployed core and uses Node Web Crypto for the PBKDF2 vector and random generation. It also checks source parity, CSP and logical mapping. Browser UI interaction and security review are separate.

Verified in connector JS on 2026-12-11: 10 core assertions (all five entropy lengths, two zero vectors, invalid checksum rejection, unique 2048-word list, SHA-256 empty). Both inline scripts compiled successfully. Node/browser Web Crypto tests are provided but not executed in the connector runtime.
