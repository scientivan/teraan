export const TITLE_KEY = "teraan.title";
export const DESCRIPTION_KEY = "description";
export const TITLE_LIMIT = 80;
export const DESCRIPTION_LIMIT = 280;
export const LABEL_PATTERN = /^[a-z0-9][a-z0-9-]{1,30}$/;

export const REQUEST_TYPES = {
  ListingRequest: [
    { name: "ensName", type: "string" },
    { name: "name", type: "string" },
    { name: "description", type: "string" },
    { name: "service", type: "string" },
    { name: "version", type: "string" },
    { name: "methodHash", type: "string" },
    { name: "model", type: "string" },
    { name: "price", type: "string" },
    { name: "payTo", type: "string" },
    { name: "coverage", type: "string" },
    { name: "etaSec", type: "uint256" },
    { name: "sealedSha256", type: "string" },
  ],
} as const;

export const requestDomain = { name: "Teraan listing request", version: "2", chainId: 11155111 } as const;

export type ListingRequest = {
  ensName: string;
  name: string;
  description: string;
  service: string;
  version: string;
  methodHash: string;
  model: string;
  price: string;
  payTo: string;
  coverage: string;
  etaSec: number;
  sealedSha256: string;
};
