#!/usr/bin/env bash
# Publishes the orinex-console v0.1.0 release.
#
# Steps:
#   1. Load and validate the public build env (PUBLIC_* from the shell or
#      .env.production.local / .env.local / .env.production / .env).
#   2. Install locked dependencies and verify the production build.
#   3. Confirm the built bundle contains the configured contract ID.
#   4. Tag v0.1.0, push the tag, and create a GitHub release whose body records
#      the deployed Soroban contract IDs from orinex-core.
#
# Usage:
#   scripts/release-v0.1.0.sh              # full release (needs gh auth + TTY)
#   YES=1 scripts/release-v0.1.0.sh        # skip the confirmation prompt
#   DRY_RUN=1 scripts/release-v0.1.0.sh    # verify build + print release body
#   SKIP_INSTALL=1 scripts/release-v0.1.0.sh
#   REPO=owner/name scripts/release-v0.1.0.sh
#
# The contracts are unaudited. A mainnet build requires typing "mainnet" to
# continue, and only after an independent audit.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION="v0.1.0"
TAG="$VERSION"
REPO="${REPO:-Orinex-Soroban/orinex-console}"
CORE_REPO="${CORE_REPO:-Orinex-Soroban/orinex-core}"
CORE_MANIFEST_BRANCH="${CORE_MANIFEST_BRANCH:-main}"
DRY_RUN="${DRY_RUN:-0}"
SKIP_INSTALL="${SKIP_INSTALL:-0}"
YES="${YES:-0}"

say() { printf '%s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# Read a value from a .env-style file without sourcing it. Passphrases contain
# ';' and spaces, so `source .env` would break.
env_file_value() {
  local file="$1" key="$2" line value
  [ -f "$file" ] || return 0
  line="$(grep -E "^[[:space:]]*(export[[:space:]]+)?${key}=" "$file" | tail -n 1 || true)"
  [ -n "$line" ] || return 0
  value="${line#*=}"
  value="${value%$'\r'}"
  value="${value#"${value%%[![:space:]]*}"}"
  value="${value%"${value##*[![:space:]]}"}"
  if [ "${#value}" -ge 2 ]; then
    if { [ "${value:0:1}" = '"' ] && [ "${value: -1}" = '"' ]; } || \
       { [ "${value:0:1}" = "'" ] && [ "${value: -1}" = "'" ]; }; then
      value="${value:1:${#value}-2}"
    fi
  fi
  printf '%s' "$value"
}

env_lookup() {
  local key="$1" value file
  value="${!key:-}"
  if [ -n "$value" ]; then
    printf '%s' "$value"
    return 0
  fi
  for file in .env.production.local .env.local .env.production .env; do
    value="$(env_file_value "$file" "$key")"
    if [ -n "$value" ]; then
      printf '%s' "$value"
      return 0
    fi
  done
  return 0
}

# ------------------------------------------------------- validate build env ---

PUBLIC_STELLAR_NETWORK="$(env_lookup PUBLIC_STELLAR_NETWORK)"
PUBLIC_SOROBAN_RPC_URL="$(env_lookup PUBLIC_SOROBAN_RPC_URL)"
PUBLIC_NETWORK_PASSPHRASE="$(env_lookup PUBLIC_NETWORK_PASSPHRASE)"
PUBLIC_CONTRACT_ID="$(env_lookup PUBLIC_CONTRACT_ID)"

[ -n "$PUBLIC_STELLAR_NETWORK" ] || die "PUBLIC_STELLAR_NETWORK is missing (set it in the shell or .env.local)"
case "$PUBLIC_STELLAR_NETWORK" in
  testnet)
    EXPECTED_PASSPHRASE="Test SDF Network ; September 2015"
    EXPLORER_NETWORK="testnet"
    ;;
  mainnet)
    EXPECTED_PASSPHRASE="Public Global Stellar Network ; September 2015"
    EXPLORER_NETWORK="public"
    ;;
  *)
    die "PUBLIC_STELLAR_NETWORK must be \"testnet\" or \"mainnet\" (got \"${PUBLIC_STELLAR_NETWORK}\")"
    ;;
esac

[ -n "$PUBLIC_SOROBAN_RPC_URL" ] || die "PUBLIC_SOROBAN_RPC_URL is missing"
case "$PUBLIC_SOROBAN_RPC_URL" in
  https://*) ;;
  http://localhost*|http://127.0.0.1*)
    say "warning: building a release with a local RPC URL"
    ;;
  http://*)
    die "PUBLIC_SOROBAN_RPC_URL must use https for a release build"
    ;;
  *)
    die "PUBLIC_SOROBAN_RPC_URL must start with http:// or https://"
    ;;
esac

[ -n "$PUBLIC_NETWORK_PASSPHRASE" ] || die "PUBLIC_NETWORK_PASSPHRASE is missing"
[ "$PUBLIC_NETWORK_PASSPHRASE" = "$EXPECTED_PASSPHRASE" ] || \
  die "PUBLIC_NETWORK_PASSPHRASE does not match PUBLIC_STELLAR_NETWORK \"${PUBLIC_STELLAR_NETWORK}\""

[ -n "$PUBLIC_CONTRACT_ID" ] || die "PUBLIC_CONTRACT_ID is missing"
if ! [[ "$PUBLIC_CONTRACT_ID" =~ ^C[A-Z2-7]{55}$ ]]; then
  die "PUBLIC_CONTRACT_ID is not a valid contract id (C...)"
fi

# Vite exposes PUBLIC_* values from the process environment at build time.
export PUBLIC_STELLAR_NETWORK PUBLIC_SOROBAN_RPC_URL PUBLIC_NETWORK_PASSPHRASE PUBLIC_CONTRACT_ID

say "→ Target: ${PUBLIC_STELLAR_NETWORK} / ${PUBLIC_CONTRACT_ID}"

# ---------------------------------------------------- confirm and git state ---

if [ "$PUBLIC_STELLAR_NETWORK" = "mainnet" ] && [ "$DRY_RUN" != "1" ]; then
  say "warning: mainnet build. The Orinex contracts are unaudited."
  read -r -p "Type 'mainnet' to continue: " confirm_mainnet
  [ "$confirm_mainnet" = "mainnet" ] || die "aborted"
fi

if [ "$DRY_RUN" != "1" ]; then
  if ! command -v gh >/dev/null 2>&1; then
    die "gh CLI not found"
  fi
  if ! gh auth status >/dev/null 2>&1; then
    die "gh is not authenticated (run: gh auth login)"
  fi
  if [ -n "$(git status --porcelain)" ]; then
    die "working tree is not clean; commit or stash changes before releasing"
  fi
  CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
  if [ "$CURRENT_BRANCH" != "main" ]; then
    die "release tags must be created from main (current branch: ${CURRENT_BRANCH})"
  fi
  if git rev-parse -q --verify "refs/tags/${TAG}" >/dev/null; then
    die "tag ${TAG} already exists locally"
  fi
  if [ -n "$(git ls-remote --tags origin "refs/tags/${TAG}")" ]; then
    die "tag ${TAG} already exists on origin"
  fi
  git fetch --quiet origin main
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    die "local main is not at origin/main; push or pull first"
  fi
fi

# ---------------------------------------------------------- verify the build ---

if [ "$SKIP_INSTALL" != "1" ]; then
  say "→ Installing locked dependencies (npm ci)"
  npm ci
fi

say "→ Verifying the production build (npm run build)"
npm run build

[ -f dist/index.html ] || die "production build did not produce dist/index.html"
if ! grep -R -q -- "$PUBLIC_CONTRACT_ID" dist/assets; then
  die "production bundle does not contain PUBLIC_CONTRACT_ID; check that the build loaded the PUBLIC_* env values"
fi
say "→ Production bundle verified with contract ${PUBLIC_CONTRACT_ID}"

# ------------------------------------------- deployed contract IDs (core) ---

MANIFEST_URL="https://raw.githubusercontent.com/${CORE_REPO}/${CORE_MANIFEST_BRANCH}/deployments/${PUBLIC_STELLAR_NETWORK}.json"
MANIFEST_FILE="$(mktemp)"
trap 'rm -f "$MANIFEST_FILE"' EXIT
MANIFEST_AVAILABLE=0
if curl -fsSL "$MANIFEST_URL" -o "$MANIFEST_FILE" 2>/dev/null; then
  MANIFEST_AVAILABLE=1
else
  say "warning: could not fetch ${MANIFEST_URL}; release notes will list only PUBLIC_CONTRACT_ID"
fi

manifest_string() {
  local file="$1" key="$2"
  sed -nE "s/.*\"${key}\"[[:space:]]*:[[:space:]]*\"([^\"]+)\".*/\1/p" "$file" | head -n 1
}

manifest_number() {
  local file="$1" key="$2"
  sed -nE "s/.*\"${key}\"[[:space:]]*:[[:space:]]*([0-9]+).*/\1/p" "$file" | head -n 1
}

MANIFEST_CONTRACT_ID=""
MANIFEST_TOKEN_ID=""
MANIFEST_FEE_BPS=""
MANIFEST_DEPLOYED_AT=""
if [ "$MANIFEST_AVAILABLE" = "1" ]; then
  MANIFEST_CONTRACT_ID="$(manifest_string "$MANIFEST_FILE" contract_id)"
  MANIFEST_TOKEN_ID="$(manifest_string "$MANIFEST_FILE" token)"
  MANIFEST_FEE_BPS="$(manifest_number "$MANIFEST_FILE" fee_bps)"
  MANIFEST_DEPLOYED_AT="$(manifest_string "$MANIFEST_FILE" deployed_at)"
  if [ -n "$MANIFEST_CONTRACT_ID" ] && [ "$MANIFEST_CONTRACT_ID" != "$PUBLIC_CONTRACT_ID" ]; then
    die "PUBLIC_CONTRACT_ID (${PUBLIC_CONTRACT_ID}) does not match ${CORE_REPO} deployments/${PUBLIC_STELLAR_NETWORK}.json (${MANIFEST_CONTRACT_ID})"
  fi
fi

# ------------------------------------------------------------ release notes ---

HEAD_SHA="$(git rev-parse --short HEAD)"
CLIENT_COMMIT="$(sed -nE 's/.*orinex-client\/archive\/([0-9a-f]{40})\.tar\.gz.*/\1/p' package.json | head -n 1)"
if [ -z "$CLIENT_COMMIT" ]; then
  CLIENT_COMMIT="pinned archive (see package.json)"
fi
EXPLORER_URL="https://stellar.expert/explorer/${EXPLORER_NETWORK}/contract/${PUBLIC_CONTRACT_ID}"

FEE_LINE=""
if [ -n "$MANIFEST_FEE_BPS" ]; then
  FEE_LINE="
- Protocol fee: ${MANIFEST_FEE_BPS} bps"
fi
DEPLOYED_LINE=""
if [ -n "$MANIFEST_DEPLOYED_AT" ]; then
  DEPLOYED_LINE="
- Manifest deployed at: ${MANIFEST_DEPLOYED_AT}"
fi

NOTES="## orinex-console ${VERSION}

Web console for the Orinex Soroban escrow: connect Freighter, inspect contract
state, and sign simulated contract actions.

### Deployed Soroban contracts (${PUBLIC_STELLAR_NETWORK})

| Contract | ID |
| :--- | :--- |
| Orinex \`primary\` escrow | [\`${PUBLIC_CONTRACT_ID}\`](${EXPLORER_URL}) |"

if [ -n "$MANIFEST_TOKEN_ID" ]; then
  NOTES="${NOTES}
| Escrowed asset (SAC) | \`${MANIFEST_TOKEN_ID}\` |"
fi

NOTES="${NOTES}

### Deployment
- Network: \`${PUBLIC_STELLAR_NETWORK}\`
- Soroban RPC: \`${PUBLIC_SOROBAN_RPC_URL}\`
- Core manifest: https://github.com/${CORE_REPO}/blob/${CORE_MANIFEST_BRANCH}/deployments/${PUBLIC_STELLAR_NETWORK}.json
- Commit: \`${HEAD_SHA}\`
- Typed client: \`@orinex-soroban/client\` pinned at \`${CLIENT_COMMIT}\`${FEE_LINE}${DEPLOYED_LINE}

### Build verification
- Production build: \`npm run build\` (TypeScript typecheck + Vite production bundle)
- Contract ID \`${PUBLIC_CONTRACT_ID}\` verified inside \`dist/assets\`

### Links
- Console: https://github.com/${REPO}
- Contracts: https://github.com/${CORE_REPO}
- Typed client: https://github.com/Orinex-Soroban/orinex-client
- Indexer: https://github.com/Orinex-Soroban/orinex-relay

> The Orinex contracts and this console are unaudited. Do not use real funds on
> mainnet before an independent audit."

if [ "$DRY_RUN" = "1" ]; then
  say
  say "=== release notes (dry run) ==="
  printf '%s\n' "$NOTES"
  say
  say "Dry run complete. No tag pushed and no GitHub release created."
  exit 0
fi

# ------------------------------------------------------------- tag + release ---

if [ "$YES" != "1" ]; then
  say
  if [ -t 0 ]; then
    read -r -p "Create tag ${TAG} and publish the GitHub release for ${REPO}? [y/N] " answer
    case "$answer" in
      y|Y|yes|YES) ;;
      *) die "aborted" ;;
    esac
  else
    die "not a terminal; run with YES=1 to confirm the release without a prompt"
  fi
fi

say "→ Creating annotated tag ${TAG}"
git tag -a "$TAG" -m "orinex-console ${VERSION}"

say "→ Pushing ${TAG} to origin"
git push origin "refs/tags/${TAG}"

say "→ Creating GitHub release"
gh release create "$TAG" --repo "$REPO" --title "orinex-console ${VERSION}" --notes "$NOTES"

say "Release published: https://github.com/${REPO}/releases/tag/${TAG}"
