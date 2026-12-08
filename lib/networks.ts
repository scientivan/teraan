// Public network constants used by Teraan. Every address below was checked on-chain
// (contract code present) before use. Sources are noted next to each group.

// ENSv2 on Sepolia. Source: https://docs.ens.domains/learn/deployments (Sepolia ENSv2 table).
export const ENS_SEPOLIA = {
  chainId: 11155111,
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  ethRegistry: "0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4",
  verifiableFactory: "0xda70306c98e97ece36f997a21368e53298572991",
  permissionedResolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c",
  // UniversalResolverV2 of the ENSv2 Sepolia set teraan.eth lives in (contracts-v2 deployments/sepolia, 2026-10-01).
  // The shared proxy 0xeEeE…EeEe now points at a later set, so it no longer finds this registry.
  universalResolver: "0x24e1d8e068620b647ca097f961a61055f4f42d72",
  mockUsdc: "0x240b0316df57887dbbe58b586508b19e633a14aa",
} as const;

// PermissionedResolver role bits (ENS contracts-v2, PermissionedResolverLib).
export const ENS_ROLES = {
  SET_ADDRESS: 1n << 0n,
  SET_TEXT: 1n << 4n,
  UPGRADE: 1n << 124n,
  admin: (role: bigint) => role << 128n,
} as const;

// Hedera testnet. Source: mirror node /tokens and /contracts.
export const HEDERA_TESTNET = {
  mirrorNode: "https://testnet.mirrornode.hedera.com/api/v1",
  jsonRpc: "https://testnet.hashio.io/api",
  tokens: {
    WHBAR: { id: "0.0.15058", evm: "0x0000000000000000000000000000000000003ad2", decimals: 8 },
    USDC: { id: "0.0.5449", evm: "0x0000000000000000000000000000000000001549", decimals: 6 },
    SAUCE: { id: "0.0.1183558", evm: "0x0000000000000000000000000000000000120f46", decimals: 6 },
  },
  saucerswapV2: {
    swapRouter: { id: "0.0.1414040", evm: "0x0000000000000000000000000000000000159398" },
    quoterV2: { id: "0.0.1390002", evm: "0x00000000000000000000000000000000001535b2" },
  },
} as const;

// Uniswap v3 on Unichain Sepolia (chain 1301).
export const UNICHAIN_SEPOLIA = {
  chainId: 1301,
  v3Factory: "0x1F98431c8aD98523631AE4a59f267346ea31F984",
  quoterV2: "0x6Dd37329A1A225a6Fca658265D460423DCafBF89",
  positionManager: "0xB7F724d6dDDFd008eFf5cc2834edDE5F9eF0d075",
  weth: "0x4200000000000000000000000000000000000006",
  usdc: "0x31d0220469e10c4E71834a79b1f276d740d3768F",
} as const;
