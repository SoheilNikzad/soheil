# FFN — Fleet Forwarding Network
An interoperability platform for independent logistics networks, maintained by RaakhNet.

- Product: https://soheil.info/ffn/
- GitHub Pages mirror: https://raakhnet.github.io/ffn/
- Product workspace: https://soheil.info/ffn/workspace.html
- Legacy browser research demo: demo.html (retained for reproducibility; not the main product entry).

## Four operating modes
Cargo handover, cross-network direct delivery, fleet roaming, and multi-network forwarding. Geography, network membership, and authorization are independent. Customs boundaries are optional, not assumed.

## Architecture
FFN (matching, routing, exchange, documents, trust, settlement attestations) → OmegaShell (node/RPC, wallets/signing, transaction analytics) → RAAKH blockchain network. OmegaShell integration is planned in this prototype, not a verified live connection. Payments can occur outside the chain, with bilateral attestations. Tokenization and credit are optional.

## Demo
Synthetic fleet and coordinates; actual capacity-based matching, Euclidean distance, cost/ETA estimates, ECDSA P-256 document and credential signing, scoped trust-anchor verification, revocation, bilateral payment attestations and local SHA-256 linked evidence export. No real payment, customs clearance, or blockchain transaction. The document is eCMR-inspired, not certified compliant. The browser demo uses a single local execution context, not independently deployed networks.

## Standards
eCMR is the target road consignment document standard; eTIR and WCO Data Model are relevant to customs integration. Official customs authority and legal recognition must be verified separately. W3C Verifiable Credentials and GS1 EPCIS are candidate complementary standards.

## Research
Original Fourier, Riemann and TSP experiments are preserved. Open source under MIT for new FFN material; third-party materials retain their own licenses.
