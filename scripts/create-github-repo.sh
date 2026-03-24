#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# create-github-repo.sh
#
# Initialises a local git repo, creates a remote GitHub repo, and pushes.
#
# Usage:
#   ./scripts/create-github-repo.sh [repo-name] [--private|--public]
#
# Examples:
#   ./scripts/create-github-repo.sh                          # prompts for name
#   ./scripts/create-github-repo.sh my-app                  # public by default
#   ./scripts/create-github-repo.sh my-app --private
#
# Requirements:
#   - git
#   - gh (GitHub CLI) — install: https://cli.github.com
#     then authenticate:  gh auth login
# -----------------------------------------------------------------------------

set -euo pipefail

# ── Helpers ──────────────────────────────────────────────────────────────────

red()   { printf '\033[0;31m%s\033[0m\n' "$*"; }
green() { printf '\033[0;32m%s\033[0m\n' "$*"; }
bold()  { printf '\033[1m%s\033[0m\n' "$*"; }

# ── Dependency checks ─────────────────────────────────────────────────────────

if ! command -v git &>/dev/null; then
  red "Error: git is not installed."
  exit 1
fi

if ! command -v gh &>/dev/null; then
  red "Error: GitHub CLI (gh) is not installed."
  echo ""
  echo "Install it:"
  echo "  macOS:   brew install gh"
  echo "  Linux:   https://github.com/cli/cli/blob/trunk/docs/install_linux.md"
  echo "  Windows: winget install --id GitHub.cli"
  echo ""
  echo "Then authenticate:  gh auth login"
  exit 1
fi

if ! gh auth status &>/dev/null; then
  red "Error: not authenticated with GitHub CLI."
  echo "Run:  gh auth login"
  exit 1
fi

# ── Arguments ────────────────────────────────────────────────────────────────

REPO_NAME="${1:-}"
VISIBILITY="--public"

for arg in "$@"; do
  case "$arg" in
    --private) VISIBILITY="--private" ;;
    --public)  VISIBILITY="--public"  ;;
  esac
done

# Prompt for repo name if not provided
if [[ -z "$REPO_NAME" || "$REPO_NAME" == --* ]]; then
  # Default to the current directory name
  DEFAULT_NAME="$(basename "$(pwd)")"
  read -rp "Repository name [${DEFAULT_NAME}]: " REPO_NAME
  REPO_NAME="${REPO_NAME:-$DEFAULT_NAME}"
fi

# Sanitise: lowercase, spaces → hyphens
REPO_NAME="$(echo "$REPO_NAME" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')"

echo ""
bold "Creating GitHub repo: ${REPO_NAME} (${VISIBILITY/--/})"
echo ""

# ── Git init ─────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "$PROJECT_ROOT"

if [[ ! -d ".git" ]]; then
  echo "→ Initialising git repository..."
  git init
  git branch -M main
else
  echo "→ Git repository already initialised."
fi

# ── Initial commit ────────────────────────────────────────────────────────────

if [[ -z "$(git status --porcelain)" ]]; then
  echo "→ Nothing to commit — working tree is clean."
else
  echo "→ Staging all files..."
  git add .

  echo "→ Creating initial commit..."
  git commit -m "Initial commit"
fi

# ── Create GitHub repo ────────────────────────────────────────────────────────

echo "→ Creating GitHub repository..."

# gh repo create exits non-zero if the repo already exists
if gh repo create "$REPO_NAME" \
    "$VISIBILITY" \
    --source . \
    --remote origin \
    --push; then
  echo ""
  green "Done! Repository created and code pushed."
else
  # Repo may already exist — try adding the remote and pushing manually
  echo ""
  echo "gh repo create failed — the repo may already exist."
  echo "Attempting to add remote and push manually..."

  GH_USER="$(gh api user --jq '.login')"
  REMOTE_URL="git@github.com:${GH_USER}/${REPO_NAME}.git"

  if git remote get-url origin &>/dev/null; then
    echo "→ Remote 'origin' already set: $(git remote get-url origin)"
  else
    echo "→ Adding remote origin: ${REMOTE_URL}"
    git remote add origin "$REMOTE_URL"
  fi

  echo "→ Pushing to origin/main..."
  git push -u origin main

  echo ""
  green "Done! Code pushed to existing repository."
fi

# ── Print summary ─────────────────────────────────────────────────────────────

echo ""
bold "Repository URL:"
gh repo view --json url --jq '.url' 2>/dev/null || echo "  https://github.com/$(gh api user --jq '.login')/${REPO_NAME}"
