import {readFile,writeFile} from "node:fs/promises";
const artifact=JSON.parse(await readFile(new URL("../artifacts/contracts/ConfidentialReceipts.sol/ConfidentialReceipts.json",import.meta.url),"utf8"));
await writeFile(new URL("../web/contract.json",import.meta.url),JSON.stringify({abi:artifact.abi,bytecode:artifact.bytecode},null,2)+"\n");
