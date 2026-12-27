#!/bin/bash
cd "$(dirname "$0")" || exit 1
fail() { echo; echo "CÓ LỖI. Hãy chụp màn hình cửa sổ này và gửi cho Claude."; read -r -p "Bấm Enter để đóng."; exit 1; }
if ! node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" 2>/dev/null; then
  if [ ! -x .node/bin/node ]; then
    echo "Đang tải Node.js (chỉ lần đầu, cần có mạng)..."
    arch=$([ "$(uname -m)" = "arm64" ] && echo arm64 || echo x64)
    base=https://nodejs.org/dist/latest-v22.x
    line=$(curl -fsSL $base/SHASUMS256.txt | grep "darwin-$arch.tar.gz$") || fail
    file=${line##* }
    curl -fSLO "$base/$file" || fail
    echo "$line" | shasum -a 256 -c - || fail
    mkdir -p .node && tar -xzf "$file" -C .node --strip-components=1 && rm "$file" || fail
  fi
  export PATH="$PWD/.node/bin:$PATH"
fi
if [ ! -f node_modules/.ok ]; then
  echo "Đang cài thư viện (chỉ lần đầu, mất vài phút)..."
  npm install --no-audit --no-fund && touch node_modules/.ok || fail
fi
node scripts/start.mjs || fail
