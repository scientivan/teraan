import { config } from "dotenv";

config({ path: ".env.local" });

export function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env.local`);
  return value;
}

export function hexKey(name: string): `0x${string}` {
  const value = need(name);
  return (value.startsWith("0x") ? value : `0x${value}`) as `0x${string}`;
}

export function opt(name: string, fallback: string): string {
  return process.env[name] || fallback;
}
