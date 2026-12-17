import {createPublicClient,createWalletClient,custom,isAddress,decodeEventLog} from "viem";
import {bscTestnet} from "viem/chains";
import {ZamaSDK} from "@zama-fhe/sdk";
import {createConfig} from "@zama-fhe/sdk/viem";
import {web} from "@zama-fhe/sdk/web";
import {bscTestnet as fheChain} from "@zama-fhe/sdk/chains";
import contract from "./contract.json";

const el=id=>document.getElementById(id);
let account, publicClient, walletClient, sdk;
const status=message=>{el("status").textContent=message};
const guard=async()=>{
  if(!window.ethereum) throw Error("Instala una cartera EVM compatible.");
  const chain=await window.ethereum.request({method:"eth_chainId"});
  if(Number(chain)!==97) throw Error("Selecciona BNB Smart Chain Testnet (97) en tu cartera.");
  const accounts=await window.ethereum.request({method:"eth_accounts"});
  if(!account || accounts[0]?.toLowerCase()!==account.toLowerCase()) throw Error("Conecta de nuevo la cuenta activa.");
};
const address=()=>{const a=el("contract").value.trim();if(!isAddress(a)) throw Error("Introduce una dirección de contrato válida.");return a};
const verifyTarget=async target=>{const code=await publicClient.getBytecode({address:target});if(!code || code.toLowerCase()!==contract.deployedBytecode.toLowerCase()) throw Error("El código del contrato no coincide con esta versión publicada.");return target};
const amount=v=>{if(!/^[0-9]+$/.test(v)) throw Error("Importe inválido.");const n=BigInt(v);if(n>18446744073709551615n) throw Error("Importe fuera del rango uint64.");return n};
const run=fn=>async e=>{e?.preventDefault();try{await fn(e)}catch(err){status(err.shortMessage||err.message||"Error de operación")}};
el("connect").onclick=run(async()=>{
  if(!window.ethereum) throw Error("No se detectó cartera EVM.");
  const accounts=await window.ethereum.request({method:"eth_requestAccounts"});
  const chain=await window.ethereum.request({method:"eth_chainId"});
  if(Number(chain)!==97) throw Error("Cambia a BNB Smart Chain Testnet (97) y vuelve a conectar.");
  account=accounts[0]; publicClient=createPublicClient({chain:bscTestnet,transport:custom(window.ethereum)});
  walletClient=createWalletClient({account,chain:bscTestnet,transport:custom(window.ethereum)});
  sdk=new ZamaSDK(createConfig({chains:[fheChain],publicClient,walletClient,relayers:{97:web()}}));
  el("account").textContent=account;el("deploy").disabled=false;status("Cartera conectada en testnet.");
});
el("deploy").onclick=run(async()=>{
  await guard();
  const hash=await walletClient.deployContract({abi:contract.abi,bytecode:contract.bytecode,account,chain:bscTestnet});
  status("Esperando despliegue "+hash);
  const receipt=await publicClient.waitForTransactionReceipt({hash});
  if(receipt.status!=="success" || !receipt.contractAddress) throw Error("Falló el despliegue.");
  el("contract").value=receipt.contractAddress;status("Contrato desplegado: "+receipt.contractAddress+" · "+hash);
});
async function write(target,name,args){
  await guard();
  await verifyTarget(target);
  const hash=await walletClient.writeContract({address:target,abi:contract.abi,functionName:name,args,account,chain:bscTestnet});
  status("Esperando confirmación "+hash);
  const receipt=await publicClient.waitForTransactionReceipt({hash});
  if(receipt.status!=="success") throw Error("Transacción revertida: "+hash);
  return receipt;
}
el("create").onsubmit=run(async e=>{
  const f=new FormData(e.currentTarget);await guard();const payer=f.get("payer").trim(), target=await verifyTarget(address());
  if(!isAddress(payer)) throw Error("Pagador inválido.");
  const {encryptedValues,inputProof}=await sdk.encrypt({values:[{value:amount(f.get("amount")),type:"euint64"}],contractAddress:target,userAddress:account});
  const receipt=await write(target,"createInvoice",[payer,encryptedValues[0],inputProof]);
  let id;
  for(const log of receipt.logs){if(log.address.toLowerCase()!==target.toLowerCase()) continue;try{const event=decodeEventLog({abi:contract.abi,...log});if(event.eventName==="InvoiceCreated") id=event.args.id.toString()}catch{}}
  status("Factura creada. ID "+(id??"consultar evento")+" · "+receipt.transactionHash);
});
el("report").onsubmit=run(async e=>{
  const f=new FormData(e.currentTarget);await guard();const target=await verifyTarget(address());
  const {encryptedValues,inputProof}=await sdk.encrypt({values:[{value:amount(f.get("amount")),type:"euint64"}],contractAddress:target,userAddress:account});
  const receipt=await write(target,"submitReport",[BigInt(f.get("id")),encryptedValues[0],inputProof]);
  status("Declaración registrada · "+receipt.transactionHash);
});
el("read").onsubmit=run(async e=>{
  const f=new FormData(e.currentTarget);await guard();const target=await verifyTarget(address());
  const invoice=await publicClient.readContract({address:target,abi:contract.abi,functionName:"readInvoice",args:[BigInt(f.get("id"))],account});
  if(!invoice[2]){status("Factura sin declaración.");return}
  const result=await sdk.decryption.decryptValues([{encryptedValue:invoice[5],contractAddress:target}]);
  const match=result[invoice[5]];if(typeof match!=="boolean" && typeof match!=="bigint") throw Error("Resultado de descifrado no reconocido.");
  status(match===true||match===1n?"Los importes coinciden.":"Los importes no coinciden.");
});
if(window.ethereum?.on){for(const event of ["accountsChanged","chainChanged"]) window.ethereum.on(event,()=>{account=undefined;sdk?.terminate();sdk=undefined;el("account").textContent="Reconecta tu cartera";el("deploy").disabled=true;status("La cuenta o red cambió.")})}
