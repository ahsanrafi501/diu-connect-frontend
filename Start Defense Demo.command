#!/bin/zsh
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null 2>&1 && [[ -f "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
if ! command -v npm >/dev/null 2>&1; then
  print 'Node.js is not available. Open this project in your development terminal and run npm run demo.'
  read '?Press Return to close.'
  exit 1
fi
npm run demo
demo_exit_code=$?
if (( demo_exit_code != 0 && demo_exit_code != 130 && demo_exit_code != 143 )); then
  print 'The demo stopped with an error. Review the message above.'
  read '?Press Return to close.'
fi
exit "$demo_exit_code"
