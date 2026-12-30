#!/usr/bin/env bash
# Skopíruje testy na váš účet GitHub a zapne GitHub Pages. Potrebuje GitHub CLI (gh).
set -u
SOURCE="adam-213/driving-test-kit"
NAME="driving-test-kit"
fail() { echo; echo "Chyba: $1"; exit 1; }

command -v gh >/dev/null 2>&1 || fail "Chýba GitHub CLI. Nainštalujte ho z https://cli.github.com a spustite skript znova."
gh auth status --hostname github.com >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web || fail "Prihlásenie sa nepodarilo."

LOGIN=$(gh api user --jq .login) || fail "Nepodarilo sa zistiť váš účet."
[ "$LOGIN" = "${SOURCE%%/*}" ] && fail "Ste prihlásení ako $LOGIN, teda majiteľ pôvodnej verzie. Kópiu treba vytvoriť na inom účte."
REPO="$LOGIN/$NAME"
echo "Vytvorím verejnú kópiu $REPO a zapnem pre ňu GitHub Pages."
read -r -p "Pokračovať? (a/n) " ANSWER
case "$ANSWER" in a|A|ano|áno) ;; *) echo "Nič sa nezmenilo."; exit 0;; esac

if PARENT=$(gh api "repos/$REPO" --jq .parent.full_name 2>/dev/null); then
  [ "$PARENT" = "$SOURCE" ] || fail "Na účte už máte iný repozitár s názvom $NAME. Skript ho nezmenil."
  echo "Kópia už existuje, pokračujem."
else
  gh repo fork "$SOURCE" --clone=false || fail "Kópiu sa nepodarilo vytvoriť."
fi

echo "Čakám, kým GitHub kópiu pripraví..."
READY=""
for _ in $(seq 1 30); do
  gh api "repos/$REPO/branches/main" >/dev/null 2>&1 && { READY=1; break; }
  sleep 3
done
[ -n "$READY" ] || fail "Kópia ešte nie je pripravená. Skúste skript spustiť znova o pár minút."

if ! gh api "repos/$REPO/pages" >/dev/null 2>&1; then
  gh api -X POST "repos/$REPO/pages" -f build_type=legacy -f 'source[branch]=main' -f 'source[path]=/' >/dev/null ||
    fail "Pages sa nepodarilo zapnúť. Zapnite ich ručne: https://github.com/$REPO/settings/pages"
fi

echo "Pages sú zapnuté, čakám na zverejnenie..."
for _ in $(seq 1 40); do
  [ "$(gh api "repos/$REPO/pages" --jq .status 2>/dev/null)" = "built" ] && { READY=2; break; }
  sleep 6
done
URL=$(gh api "repos/$REPO/pages" --jq .html_url)
echo
if [ "$READY" = 2 ]; then echo "Hotovo! Vaša stránka: $URL"
else echo "Pages sú zapnuté, ale stránka ešte nie je hotová. Skúste o pár minút: $URL"; fi
