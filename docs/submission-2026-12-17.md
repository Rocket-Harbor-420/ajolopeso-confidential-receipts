# Zama track — submission preparation

Project: Ajolopeso Confidential Receipts
Creator: José Roberto de la Vega Arvizu
Location: San José Iturbide, Guanajuato, Mexico
Track: Zama, BNB Privacy Hackathon

## Problem and approach

A merchant and payer may need to compare an invoice amount without publishing the amount to every observer of a blockchain. The merchant creates an encrypted invoice and identifies the payer. The payer submits an encrypted amount once. FHEVM compares both values and grants the participants access to the result.

A matching declaration does not prove payment or move assets. Addresses, timing and participation remain public. The parties can decrypt the amounts. This is a testnet prototype, not production payment settlement.

## Evidence and status

- Code: https://github.com/Rocket-Harbor-420/ajolopeso-confidential-receipts
- Web: https://rocket-harbor-420.github.io/ajolopeso-confidential-receipts/
- Local tests: encrypted match and mismatch, unauthorized submission and repeat submission rejected.
- BSC testnet contract: pending deployment and transaction evidence.
- Live encryption and decryption: pending a funded testnet deployment and two participating wallets.
- X post and video: pending.
- Submission: not sent.

## Three-minute recording script

0:00–0:25 — Explain the privacy problem using a synthetic invoice. State that this compares declarations and does not transfer funds.

0:25–0:55 — Show the published application, chain 97 and the verified contract address. Show the code and explain the participant permissions.

0:55–1:35 — Create an encrypted invoice with a test merchant account and record the transaction and invoice ID.

1:35–2:05 — Switch to the designated test payer and submit the encrypted matching amount.

2:05–2:35 — Reconnect a participant and authorize decryption. Show the match and explain that public metadata remains visible.

2:35–3:00 — Explain limitations and next steps, including independently verified settlement. Link the repository and demo.

Record only after the live flow succeeds. Never show recovery phrases, private keys or real customer information.

## X thread for publication after live verification

1. Ajolopeso is exploring confidential invoice reconciliation with Zama on BNB Testnet. A merchant and payer can compare encrypted amounts without publishing those amounts to the whole network.
2. The prototype compares a payer's declaration to an invoice. A match does not establish that money moved. Addresses and timing remain public. Code and demo: https://github.com/Rocket-Harbor-420/ajolopeso-confidential-receipts

## Submission checklist

- Verify contract deployment and source bytecode on chain 97.
- Record a successful encrypted create, report and participant decryption.
- Publish the real demo video and X thread. Capture their URLs.
- Review HackQuest terms and any rights or exclusivity before accepting.
- Submit code, website, X and video links to the Zama track by 2027-01-15 23:59 UTC.
- Record the confirmation and any prize separately from settled funds.

Official sources: https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain and https://www.hackquest.io/en/hackathons/BNB-Privacy-Hackathon .
