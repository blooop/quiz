#!/bin/bash
# Browser tests. Usage: tools/browser/run.sh [quiz ...]   (default: engine-test diseases)
# Starts its own server, runs the app checks, then the screen-fit check of every question of each
# quiz at four sizes. Prints counts only, never question ids; details go to $OUT.
cd "$(dirname "$0")" || exit 1
export PORT=${PORT:-8791} OUT=${OUT:-$(mktemp -d)} NODE_PATH=${NODE_PATH:-$PWD/node_modules}
export BASE=http://localhost:$PORT; fail=0
python3 -m http.server "$PORT" --directory ../.. >/dev/null 2>&1 & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
for _ in $(seq 50); do curl -sf -o /dev/null "$BASE/index.html" && break; sleep 0.1; done
fits() { local z=$1 v=$2 k n
  for k in 0 1; do NODE_OPTIONS="-r $PWD/allow-fake.cjs" timeout 170 node fit.cjs "$BASE/?all" --all --quiz "$z" --vp "$v" --half $k/2 > "$OUT/fit-$z-$v-$k.txt" 2>&1 & done; wait
  n=$(cat "$OUT/fit-$z-$v"-[01].txt | grep -c "^$v:")
  [ "$n" = 2 ] || { echo "fit $z $v: DID NOT FINISH"; return 1; }
  echo "fit $z $v: $(cat "$OUT/fit-$z-$v"-[01].txt | awk '/^problems:/{s+=$2} END{print s+0}') problem(s)"; }
app() { NODE_OPTIONS="$2" timeout 170 node $1.cjs > "$OUT/$1.txt" 2>&1 && grep -q "$3" "$OUT/$1.txt" && echo "$1: ok" || { echo "$1: FAILED"; return 1; }; }
[ $# = 0 ] && set -- engine-test diseases
p=()
app taps "-r $PWD/allow-fake.cjs" 'all checks passed' & p+=($!)
app reset "" 'errors: none' & p+=($!)
app last "" 'last-set note: true' & p+=($!)
for q in "$@"; do for v in 1280x720 1920x1080 1180x820 1024x768; do fits "$q" $v & p+=($!); done; done
for x in "${p[@]}"; do wait "$x" || fail=1; done
echo "details: $OUT"; exit $fail
