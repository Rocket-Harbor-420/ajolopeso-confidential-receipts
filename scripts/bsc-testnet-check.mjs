import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createPublicClient, http, isAddress, decodeEventLog, formatEther } from 'viem';
import { bscTestnet } from 'viem/chains';

const artifact=JSON.parse(await readFile(new URL('../web/contract.json',import.meta.url),'utf8'));
const address=value=>typeof value==='string' && isAddress(value);
const hash=value=>typeof value==='string' && /^0x[0-9a-f]{64}$/i.test(value);
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();

export function invoiceEvent(receipt,contract,eventName) {
  const events=[];
  for (const log of receipt.logs || []) {
    if (!same(log.address,contract)) continue;
    try {
      const decoded=decodeEventLog({abi:artifact.abi,data:log.data,topics:log.topics,strict:true});
      if (decoded.eventName===eventName) events.push(decoded.args);
    } catch { /* unrelated log */ }
  }
  if (events.length!==1) throw new Error(`Expected exactly one ${eventName} event`);
  return events[0];
}

export async function inspect(client,options) {
  if (await client.getChainId()!==97) throw new Error('RPC must be BSC Testnet (97)');
  const out={chainId:97,mode:'read-only',checkedAt:new Date().toISOString()};
  const canonical=async receipt=>{
    const block=await client.getBlock({blockNumber:receipt.blockNumber});
    if (!same(block.hash,receipt.blockHash)) throw new Error('Receipt block is no longer canonical');
  };
  if (options.account) {
    if (!address(options.account)) throw new Error('Invalid account');
    const [balance,gasPrice]=await Promise.all([client.getBalance({address:options.account}),client.getGasPrice()]);
    const gas=await client.estimateGas({account:options.account,data:artifact.bytecode});
    out.preflight={account:options.account,balanceWei:balance.toString(),balanceTBNB:formatEther(balance),
      estimatedGas:gas.toString(),gasPriceWei:gasPrice.toString(),estimatedFeeWei:(gas*gasPrice).toString(),
      estimatedFeeCovered:balance>=gas*gasPrice};
  }
  if (options.contract || options['deploy-tx'] || options['create-tx'] || options['report-tx']) {
    if (!address(options.contract)) throw new Error('A valid --contract is required');
    const code=await client.getBytecode({address:options.contract});
    if (!same(code,artifact.deployedBytecode)) throw new Error('Contract runtime does not match this build');
    out.contract={address:options.contract,runtimeMatches:true};
    if (options['deploy-tx']) {
      if (!hash(options['deploy-tx'])) throw new Error('Invalid deployment hash');
      const receipt=await client.getTransactionReceipt({hash:options['deploy-tx']});
      if (receipt.status!=='success' || !same(receipt.contractAddress,options.contract)) throw new Error('Deployment receipt mismatch');
      await canonical(receipt);
      out.contract.deployment={transactionHash:receipt.transactionHash,blockNumber:receipt.blockNumber.toString(),deployer:receipt.from};
    }
    if (!!options['create-tx']!==!!options['report-tx']) throw new Error('Provide both --create-tx and --report-tx');
    if (options['create-tx']) {
      if (!hash(options['create-tx']) || !hash(options['report-tx']) || same(options['create-tx'],options['report-tx'])) throw new Error('Invalid invoice transaction hashes');
      const [created,reported]=await Promise.all(['create-tx','report-tx'].map(k=>client.getTransactionReceipt({hash:options[k]})));
      if ([created,reported].some(r=>r.status!=='success' || !same(r.to,options.contract))) throw new Error('Invoice receipt mismatch');
      await Promise.all([canonical(created),canonical(reported)]);
      const invoice=invoiceEvent(created,options.contract,'InvoiceCreated');
      const report=invoiceEvent(reported,options.contract,'ReportSubmitted');
      if (invoice.id!==report.id || !same(created.from,invoice.merchant) || !same(reported.from,invoice.payer) ||
          reported.blockNumber<created.blockNumber || (reported.blockNumber===created.blockNumber && reported.transactionIndex<=created.transactionIndex)) throw new Error('Invoice events do not match');
      out.invoice={id:invoice.id.toString(),merchant:invoice.merchant,payer:invoice.payer,createTx:created.transactionHash,
        reportTx:reported.transactionHash,createBlock:created.blockNumber.toString(),reportBlock:reported.blockNumber.toString(),
        declarationRecorded:true,settlementVerified:false,decryptionVerified:false};
    }
  }
  if (!out.preflight && !out.contract) throw new Error('Use --account or --contract');
  return out;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const args=process.argv.slice(2), options={};
    for (let i=0;i<args.length;i+=2) {
      if (!['--account','--contract','--deploy-tx','--create-tx','--report-tx'].includes(args[i]) || !args[i+1] || args[i+1].startsWith('--')) throw new Error('Invalid arguments');
      options[args[i].slice(2)]=args[i+1];
    }
    const client=createPublicClient({chain:bscTestnet,transport:http(process.env.BSC_TESTNET_RPC_URL || 'https://bsc-testnet-dataseed.bnbchain.org',{timeout:15000,retryCount:1})});
    console.log(JSON.stringify(await inspect(client,options),null,2));
  } catch (error) {
    // RPC error objects may include a credential-bearing endpoint.
    console.error(error.shortMessage || (error.name==='Error' ? error.message : 'Read-only check failed'));
    process.exitCode=1;
  }
}
