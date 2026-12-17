import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

void describe("ConfidentialReceipts", async () => {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [merchant, payer, outsider] = await viem.getWalletClients();

  for (const [claimed, expectedMatch] of [[1000, true], [999, false]] as const) {
    void it("compares private amounts for report " + claimed, async () => {
      const book = await viem.deployContract("ConfidentialReceipts");
      const input = await fhevm.helpers.encryptUint64({value: 1000, contractAddress: book.address, userAddress: merchant.account.address});
      await book.write.createInvoice([payer.account.address, input.externalEuint64, input.inputProof]);
      const payerBook = await viem.getContractAt("ConfidentialReceipts", book.address, {client: {wallet: payer}});
      const outsiderBook = await viem.getContractAt("ConfidentialReceipts", book.address, {client: {wallet: outsider}});
      const report = await fhevm.helpers.encryptUint64({value: claimed, contractAddress: book.address, userAddress: payer.account.address});
      await assert.rejects(outsiderBook.write.submitReport([1n, report.externalEuint64, report.inputProof]));
      await payerBook.write.submitReport([1n, report.externalEuint64, report.inputProof]);
      await assert.rejects(payerBook.write.submitReport([1n, report.externalEuint64, report.inputProof]));
      const invoice = await book.read.readInvoice([1n], {account: merchant.account.address});
      assert.equal(invoice[2], true);
      const result = await fhevm.helpers.decryptBool({ebool: invoice[5], contractAddress: book.address, userAddress: merchant.account.address});
      assert.equal(result, expectedMatch);
      await assert.rejects(book.read.readInvoice([1n], {account: outsider.account.address}));
    });
  }
});
