#!/data/data/com.termux/files/usr/bin/sh
set -eu
umask 077
cd "$HOME/budgetsoft/synchro"
if node sync.mjs envoyer; then
  printf '%s  Export transmis\n' "$(date -Iseconds)" > "$HOME/.budgetsoft-hello/etat.txt"
else
  printf '%s  Vérifier la connexion et le consentement\n' "$(date -Iseconds)" > "$HOME/.budgetsoft-hello/etat.txt"
  exit 1
fi
