#!/usr/bin/env bash
# Sets the GitHub repository description and topics for orinex-console, and
# applies (or documents) branch protection on main.
#
# Usage:
#   scripts/set-metadata.sh                    # set metadata, apply protection
#   DRY_RUN=1 scripts/set-metadata.sh          # preview only
#   APPLY_PROTECTION=0 scripts/set-metadata.sh # metadata only
#   REPO=owner/name BRANCH=main scripts/set-metadata.sh
#
# Requires an admin-authenticated gh session (gh auth login as an org owner or
# repo admin). A token without administration rights cannot update branch
# protection. Safe to re-run: every GitHub call is an idempotent PATCH/PUT.
#
# Required status checks
# ----------------------
# The check name is taken from the real CI workflow, not guessed. In
# .github/workflows/ci.yml the job key is `verify` and its display name is
# `Typecheck and build`. GitHub reports the display name as the check-run name
# and branch protection requires that context. If the job name changes, update
# REQUIRED_CHECK here (and CONTRIBUTING.md) in the same PR.
#
# Branch protection applied on main:
#   - required status check: "Typecheck and build" (strict: branch must be
#     up to date before merging)
#   - pull request required, 1 approving review, stale reviews dismissed
#   - conversations must be resolved
#   - force pushes and deletions blocked
#   - admins are not enforced (enforce_admins: false)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO="${REPO:-Orinex-Soroban/orinex-console}"
BRANCH="${BRANCH:-main}"
DRY_RUN="${DRY_RUN:-0}"
APPLY_PROTECTION="${APPLY_PROTECTION:-1}"
CI_WORKFLOW="${CI_WORKFLOW:-${ROOT}/.github/workflows/ci.yml}"
REQUIRED_CHECK="${REQUIRED_CHECK:-Typecheck and build}"

DESCRIPTION="Web console for the Orinex Soroban escrow: connect Freighter, inspect contract state, and sign simulated contract actions. React / TypeScript, MIT."

# Exactly the topics requested for orinex-console.
TOPICS=("stellar" "soroban" "react" "typescript" "dapp" "orinex")

die() {
  printf 'error: %s\n' "$*" >&2
  exit 1
}

# Confirm the required check comes from a real job in the CI workflow.
if [ ! -f "$CI_WORKFLOW" ]; then
  die "CI workflow not found at ${CI_WORKFLOW}"
fi
if ! grep -qE "^[[:space:]]*name:[[:space:]]*${REQUIRED_CHECK}[[:space:]]*$" "$CI_WORKFLOW"; then
  die "'${REQUIRED_CHECK}' is not a job name in ${CI_WORKFLOW}. Read the real job names from .github/workflows/*.yml and update REQUIRED_CHECK."
fi

protection_json() {
  local checks_json
  checks_json="$(printf '"%s",' "${REQUIRED_CHECK}")"
  checks_json="[${checks_json%,}]"
  cat <<JSON
{
  "required_status_checks": {
    "strict": true,
    "contexts": ${checks_json}
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": false,
    "required_approving_review_count": 1
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true
}
JSON
}

echo "repo: ${REPO}"
echo "branch: ${BRANCH}"
echo "required status check: \"${REQUIRED_CHECK}\" (from $(basename "$CI_WORKFLOW"))"
echo "topics: ${TOPICS[*]}"

if [ "$DRY_RUN" = "1" ]; then
  echo "→ would set description: ${DESCRIPTION}"
  echo "→ would set topics: ${TOPICS[*]}"
  if [ "$APPLY_PROTECTION" = "1" ]; then
    echo "→ would apply branch protection on ${BRANCH}:"
    protection_json
  else
    echo "→ branch protection skipped (APPLY_PROTECTION=0)"
  fi
  echo "dry run: nothing was changed"
  exit 0
fi

if ! command -v gh >/dev/null 2>&1; then
  die "gh CLI not found"
fi
if ! gh auth status >/dev/null 2>&1; then
  die "gh is not authenticated (run: gh auth login)"
fi

echo "→ setting description"
if ! gh api --method PATCH "repos/${REPO}" -f description="${DESCRIPTION}" >/dev/null; then
  die "cannot set repository description (needs admin or maintainer access)"
fi

echo "→ setting topics"
topic_args=()
for topic in "${TOPICS[@]}"; do
  topic_args+=(-f "names[]=${topic}")
done
if ! gh api --method PUT "repos/${REPO}/topics" "${topic_args[@]}" >/dev/null; then
  die "cannot set repository topics"
fi

if [ "$APPLY_PROTECTION" = "1" ]; then
  echo "→ applying branch protection on ${BRANCH} (required check: \"${REQUIRED_CHECK}\")"
  if ! protection_json | gh api --method PUT "repos/${REPO}/branches/${BRANCH}/protection" --input - >/dev/null; then
    die "cannot apply branch protection (needs an admin-scoped gh session). Re-run with APPLY_PROTECTION=0 to set metadata only."
  fi
else
  echo "→ branch protection skipped (APPLY_PROTECTION=0)"
  echo "  Required check for a manual rule: \"${REQUIRED_CHECK}\""
fi

echo
echo "Applied. Summary:"
gh api "repos/${REPO}" --jq '"description: \(.description)\ntopics: \(.topics | join(", "))"'
if [ "$APPLY_PROTECTION" = "1" ]; then
  gh api "repos/${REPO}/branches/${BRANCH}/protection" \
    --jq '"checks: \(.required_status_checks.contexts | join(", "))\nreviews: \(.required_pull_request_reviews.required_approving_review_count)"'
fi
