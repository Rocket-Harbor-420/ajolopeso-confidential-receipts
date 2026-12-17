import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {encodeEventTopics} from 'viem';
import {inspect} from '../scripts/bsc-testnet-check.mjs';

const artifact=JSON.parse(await readFile(new URL('../web/contract.json',import.meta.url),'utf8'));
const contract='0x'+'1'.repeat(40),merchant='0x'+'2'.repeat(40),payer='0x'+'3'.repeat(40),blockHash='0x'+'a'.repeat(64);
const createTx='0x'+'b'.repeat(64),reportTx='0x'+'c'.repeat(64);
const log=(eventName,args)=>({address:contract,data:'0x',topics:encodeEventTopics({abi:artifact.abi,eventName,args})});
function client() {
  const receipts={
    [createTx]:{status:'success',to:contract,from:merchant,blockHash,blockNumber:10n,transactionIndex:0,transactionHash:createTx,logs:[log('InvoiceCreated',{id:1n,merchant,payer})]},
    [reportTx]:{status:'success',to:contract,from:payer,blockHash,blockNumber:11n,transactionIndex:0,transactionHash:reportTx,logs:[log('ReportSubmitted',{id:1n})]}
  };
  return {receipts,getChainId:async()=>97,getBytecode:async()=>artifact.deployedBytecode,
    getBlock:async()=>({hash:blockHash}),getTransactionReceipt:async({hash})=>receipts[hash]};
}
const options={contract,'create-tx':createTx,'report-tx':reportTx};
test('checks matching public events while making no settlement or decryption claim',async()=>{
  const result=await inspect(client(),options);
  assert.equal(result.invoice.id,'1');assert.equal(result.invoice.declarationRecorded,true);
  assert.equal(result.invoice.settlementVerified,false);assert.equal(result.invoice.decryptionVerified,false);
});
test('rejects wrong network, changed bytecode, and reorged receipts',async()=>{
  await assert.rejects(inspect({...client(),getChainId:async()=>56},options),/97/);
  await assert.rejects(inspect({...client(),getBytecode:async()=>'0x00'},options),/runtime/);
  await assert.rejects(inspect({...client(),getBlock:async()=>({hash:'0x'+'d'.repeat(64)})},options),/canonical/);
});
test('rejects wrong participants and missing event evidence',async()=>{
  const c=client();c.receipts[reportTx].from=merchant;
  await assert.rejects(inspect(c,options),/do not match/);
  const d=client();d.receipts[createTx].logs=[];
  await assert.rejects(inspect(d,options),/InvoiceCreated/);
});
