# Ajolopeso Confidential Receipts

Experimental merchant invoice comparison using Zama FHEVM. Created by José Roberto de la Vega Arvizu. The implementation builds on the Zama Hardhat template, whose license is included.

## What it does

A merchant encrypts an expected integer amount and designates a payer. The payer submits an encrypted claimed amount once. The contract compares encrypted values and grants decryption access to the two participants. Both can inspect the result using the web application.

This is an attestation workflow. It does not transfer tokens, verify an external payment, establish settlement, or support funds with value. Addresses, invoice IDs, transaction timing and participation are public. Use test accounts and test BNB only. The user must review and sign each transaction and any decryption permit in their own wallet.

## Run

Node.js 22.23.4 or newer and npm are required.

    npm ci
    npm run compile
    npm test
    npm run web:build
    npm run web:dev

Connect an injected EVM wallet on BNB Smart Chain Testnet, chain ID 97. Deploy the contract with the web interface using test BNB, or enter the address of a deployment of this exact contract. Create an invoice as merchant, record its ID, then connect the designated payer to submit the report. Reconnect either participant to decrypt the match result. No private keys are entered into the application.

## Deployment status

The local Hardhat tests exercise encrypted equality, participant authorization and one-time reporting. The web build bundles the Zama SDK. A public BSC testnet deployment and live encryption/decryption require a funded testnet wallet and user confirmation. These steps are not implied by passing local tests.

## Privacy and limitations

Encryption uses the Zama relayer and FHEVM access controls. Both designated parties are permitted to decrypt the amounts and comparison. A payer can report an arbitrary amount. A matching result is not evidence of a real transfer. Public RPCs and the relayer are external dependencies. No production deployment, independent audit or financial guarantees are claimed.

Official challenge requirements and deadline are documented at https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain and https://www.hackquest.io/en/hackathons/BNB-Privacy-Hackathon .

Read-only deployment checks and evidence collection are documented in [docs/bsc-evidence.md](docs/bsc-evidence.md).
