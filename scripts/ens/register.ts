// Registers teraan.eth on ENSv2 Sepolia with its own PermissionedResolver.
// Steps: deploy resolver proxy -> mint/approve MockUSDC -> commit -> wait -> register.
// Writes public results to deployments/sepolia-ens.json.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  createPublicClient, createWalletClient, encodeFunctionData, http, keccak256,
  parseAbi, parseEventLogs, toHex, zeroAddress, type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { ENS_ROLES, ENS_SEPOLIA } from "../../lib/networks";
import { hexKey, opt } from "../env";

const LABEL = "teraan";
const DURATION = 365n * 24n * 60n * 60n;
const OUT = "deployments/sepolia-ens.json";

const registrarAbi = parseAbi([
  "function isAvailable(string label) view returns (bool)",
  "function getRegisterPrice(string label, uint64 duration, address paymentToken) view returns (uint256 base, uint256 premium)",
  "function makeCommitment(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, bytes32 referrer) pure returns (bytes32)",
  "function commit(bytes32 commitment)",
  "function register(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, address paymentToken, bytes32 referrer) returns (uint256)",
]);
const erc20Abi = parseAbi([
  "function mint(address to, uint256 amount)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
]);
const factoryAbi = parseAbi([
  "function deployProxy(address implementation, uint256 salt, bytes data) returns (address)",
  "event ProxyDeployed(address indexed sender, address indexed proxyAddress, uint256 salt, address implementation)",
]);
const resolverInitAbi = parseAbi(["function initialize((address account, uint256 roleBitmap)[] grants, bytes[] calls)"]);

const account = privateKeyToAccount(hexKey("EVM_KEY"));
const transport = http(opt("SEPOLIA_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com"));
const pub = createPublicClient({ chain: sepolia, transport });
const wallet = createWalletClient({ chain: sepolia, transport, account });

function load(): Record<string, string> {
  return existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
}
function save(data: Record<string, string>) {
  mkdirSync("deployments", { recursive: true });
  writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n");
}
async function send(label: string, hash: Hex) {
  const receipt = await pub.waitForTransactionReceipt({ hash });
  console.log(`${label}: ${receipt.status} https://sepolia.etherscan.io/tx/${hash}`);
  if (receipt.status !== "success") throw new Error(`${label} failed`);
  return receipt;
}

async function main() {
  const out = load();
  console.log("operator", account.address);

  // 1. Resolver owned by the operator. The operator gets admin rights only: it can grant
  //    per-key setter roles but cannot write a text record until it grants itself that key.
  if (!out.resolver) {
    const grants = [{
      account: account.address,
      roleBitmap:
        ENS_ROLES.admin(ENS_ROLES.SET_TEXT) | ENS_ROLES.admin(ENS_ROLES.SET_ADDRESS) |
        ENS_ROLES.SET_ADDRESS | ENS_ROLES.UPGRADE | ENS_ROLES.admin(ENS_ROLES.UPGRADE),
    }];
    const data = encodeFunctionData({ abi: resolverInitAbi, functionName: "initialize", args: [grants, []] });
    const salt = BigInt(keccak256(toHex(`teraan-resolver-v1:${account.address}`)));
    const hash = await wallet.writeContract({
      address: ENS_SEPOLIA.verifiableFactory, abi: factoryAbi, functionName: "deployProxy",
      args: [ENS_SEPOLIA.permissionedResolverImpl, salt, data],
    });
    const receipt = await send("deploy resolver", hash);
    const [log] = parseEventLogs({ abi: factoryAbi, logs: receipt.logs, eventName: "ProxyDeployed" });
    out.resolver = log.args.proxyAddress;
    out.resolverTx = hash;
    save(out);
  }
  console.log("resolver", out.resolver);

  if (out.registerTx) {
    console.log("already registered", out.registerTx);
    return;
  }
  const available = await pub.readContract({ address: ENS_SEPOLIA.ethRegistrar, abi: registrarAbi, functionName: "isAvailable", args: [LABEL] });
  if (!available) throw new Error(`${LABEL}.eth is not available`);

  // 2. Payment in MockUSDC (free mint on Sepolia).
  const [base, premium] = await pub.readContract({ address: ENS_SEPOLIA.ethRegistrar, abi: registrarAbi, functionName: "getRegisterPrice", args: [LABEL, DURATION, ENS_SEPOLIA.mockUsdc] });
  const price = base + premium;
  console.log("price (MockUSDC base units)", price);
  const bal = await pub.readContract({ address: ENS_SEPOLIA.mockUsdc, abi: erc20Abi, functionName: "balanceOf", args: [account.address] });
  if (bal < price) await send("mint MockUSDC", await wallet.writeContract({ address: ENS_SEPOLIA.mockUsdc, abi: erc20Abi, functionName: "mint", args: [account.address, price * 2n] }));
  await send("approve MockUSDC", await wallet.writeContract({ address: ENS_SEPOLIA.mockUsdc, abi: erc20Abi, functionName: "approve", args: [ENS_SEPOLIA.ethRegistrar, price * 2n] }));

  // 3. Commit, wait for the minimum commitment age, then register.
  const secret = (out.secret as Hex) ?? keccak256(toHex(`${Date.now()}:${Math.random()}`));
  out.secret = secret; // testnet-only commitment secret, safe to publish after registration
  const args = [LABEL, account.address, secret, zeroAddress, out.resolver as Hex, DURATION, `0x${"0".repeat(64)}` as Hex] as const;
  const commitment = await pub.readContract({ address: ENS_SEPOLIA.ethRegistrar, abi: registrarAbi, functionName: "makeCommitment", args });
  if (!out.commitTx) {
    out.commitTx = await wallet.writeContract({ address: ENS_SEPOLIA.ethRegistrar, abi: registrarAbi, functionName: "commit", args: [commitment] });
    await send("commit", out.commitTx as Hex);
    save(out);
    console.log("waiting 70s for commitment age...");
    await new Promise((r) => setTimeout(r, 70_000));
  }
  const hash = await wallet.writeContract({
    address: ENS_SEPOLIA.ethRegistrar, abi: registrarAbi, functionName: "register",
    args: [LABEL, account.address, secret, zeroAddress, out.resolver as Hex, DURATION, ENS_SEPOLIA.mockUsdc, `0x${"0".repeat(64)}`],
  });
  await send("register", hash);
  out.name = `${LABEL}.eth`;
  out.owner = account.address;
  out.registerTx = hash;
  save(out);
}

main().catch((e) => { console.error(e); process.exit(1); });
