#!/bin/bash
# Gives Claude the repo state and the path to a published artifact. Read-only; installs nothing (no dependencies).
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
if command -v node >/dev/null 2>&1; then
  node scripts/onboard.mjs || true
else
  printf '%s' '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"Brainmeter: Node.js is missing. The build needs Node 18+. Ask the user to install it, then use /publish-brainmeter."}}'
fi
exit 0
