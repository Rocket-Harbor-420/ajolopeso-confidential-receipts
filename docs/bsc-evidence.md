# BSC Testnet read-only evidence

After `npm run web:build`, check an operator-controlled public address without signing or spending.

    node scripts/bsc-testnet-check.mjs --account 0xPUBLIC_ADDRESS

The estimate is a point-in-time RPC quote and may change. To verify a deployed contract and its public events after participants have signed, use the actual addresses and transaction hashes.

    node scripts/bsc-testnet-check.mjs --contract 0xCONTRACT --deploy-tx 0xDEPLOY_HASH --create-tx 0xCREATE_HASH --report-tx 0xREPORT_HASH

`BSC_TESTNET_RPC_URL` may select an RPC. The script checks chain ID, runtime bytecode, canonical blocks, event IDs and participant addresses. It cannot establish that encrypted values matched or that funds moved. Capture the participant's decrypted result separately during the live demonstration. The script never signs or sends transactions.

Run the offline evidence tests with `node --test test/bsc-evidence.test.mjs`. These use synthetic receipts and provide no proof of deployment.
