#!/usr/bin/env bash
# Copies the runtime variables the deployed app needs from .env.local to Vercel (production).
# Run it yourself: values go straight from your disk to Vercel and are never printed.
# Seller and ENS verifier private keys are deliberately left out: the app never signs as them.
set -euo pipefail
cd "$(dirname "$0")/.."
NAMES="GEMINI_API_KEY GEMINI_MODELS BUYER_WALLET BUYER_KEY EVM_WALLET EVM_KEY TERAAN_WALLET TERAAN_KEY ENS_VERIFIER_WALLET MOCK_ATTEST_ROOT_KEY MOCK_SEAL_KEY HCS_TOPIC_ID X402_FACILITATOR_URL"
for n in $NAMES; do
  v=$(grep -E "^${n}=" .env.local | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//')
  if [ -z "$v" ]; then echo "skip $n (not in .env.local)"; continue; fi
  vercel env rm "$n" production --yes >/dev/null 2>&1 || true
  printf '%s' "$v" | vercel env add "$n" production >/dev/null && echo "set $n"
done
