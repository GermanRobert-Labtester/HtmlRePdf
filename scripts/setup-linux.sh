#!/usr/bin/env bash
# HTML2PDF Studio - Cross-Distro Linux Setup Script
# Fully supports Fedora / RHEL / Rocky / AlmaLinux (dnf/yum) and Debian / Ubuntu / Mint / Pop!_OS (apt-get)

set -euo pipefail

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

if [ -f /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
else
  echo "Error: /etc/os-release not found. Unsupported OS."
  exit 1
fi

DISTRO_ID="${ID:-unknown}"
DISTRO_LIKE="${ID_LIKE:-}"

echo "================================================="
echo "HTML2PDF Studio - Linux System Setup"
echo "Detected OS: ${PRETTY_NAME:-$DISTRO_ID} ($(uname -m))"
echo "================================================="

install_fedora_family() {
  local PKG_MGR="dnf"
  if ! command -v dnf >/dev/null 2>&1; then
    PKG_MGR="yum"
  fi

  echo "[Setup] Installing Chromium & Playwright runtime dependencies via ${PKG_MGR}..."
  $SUDO "$PKG_MGR" install -y \
    nss nspr atk at-spi2-atk cups-libs libdrm \
    libXcomposite libXdamage libXext libXfixes libXrandr \
    mesa-libgbm pango cairo alsa-lib libxkbcommon libXScrnSaver \
    liberation-fonts dejavu-sans-fonts google-noto-sans-fonts \
    ca-certificates curl

  # Install system Chromium as an automatic fallback if available in repo
  if $SUDO "$PKG_MGR" install -y chromium >/dev/null 2>&1; then
    echo "[Setup] Installed system Chromium package for fallback resilience."
  else
    echo "[Setup] Optional system chromium package skipped (will use Playwright Chromium)."
  fi
}

install_debian_family() {
  echo "[Setup] Updating apt package index and installing Chromium dependencies..."
  export DEBIAN_FRONTEND=noninteractive
  $SUDO apt-get update -y

  # Ubuntu 24.04 / Debian 13+ transitioned libasound2 -> libasound2t64
  local ALSA_PKG="libasound2"
  if apt-cache show libasound2t64 >/dev/null 2>&1; then
    ALSA_PKG="libasound2t64"
  fi

  $SUDO apt-get install -y --no-install-recommends \
    ca-certificates curl xdg-utils \
    fonts-liberation fonts-noto-core \
    "$ALSA_PKG" \
    libatk-bridge2.0-0 libatk1.0-0 libcairo2 libcups2 \
    libdbus-1-3 libexpat1 libfontconfig1 libgbm1 \
    libglib2.0-0 libgtk-3-0 libnspr4 libnss3 \
    libpango-1.0-0 libpangocairo-1.0-0 \
    libx11-6 libx11-xcb1 libxcb1 libxcomposite1 libxcursor1 \
    libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 \
    libxrender1 libxss1 libxtst6

  # Install system chromium if available as fallback
  if apt-cache show chromium >/dev/null 2>&1; then
    $SUDO apt-get install -y --no-install-recommends chromium || true
  elif apt-cache show chromium-browser >/dev/null 2>&1; then
    $SUDO apt-get install -y --no-install-recommends chromium-browser || true
  fi
}

case "$DISTRO_ID" in
  fedora|rhel|centos|rocky|almalinux|ol|nobara|bazzite)
    install_fedora_family
    ;;
  debian|ubuntu|linuxmint|pop|elementary|kali|zorin|raspbian)
    install_debian_family
    ;;
  *)
    if echo "$DISTRO_LIKE" | grep -qiE 'fedora|rhel'; then
      install_fedora_family
    elif echo "$DISTRO_LIKE" | grep -qiE 'debian|ubuntu'; then
      install_debian_family
    else
      echo "Unsupported or unrecognized Linux distribution: ${DISTRO_ID} (ID_LIKE=${DISTRO_LIKE})."
      echo "Please install Chromium runtime shared libraries manually and run: npx playwright install chromium"
      exit 1
    fi
    ;;
esac

echo "[Setup] Installing Node.js project dependencies..."
npm install

echo "[Setup] Installing Playwright Chromium browser..."
npx playwright install chromium

echo "[Setup] Running system diagnostics..."
npm run doctor

echo "================================================="
echo "Setup complete! Start HTML2PDF Studio with:"
echo "  npm start"
echo "Or launch stdio MCP server for AI agents:"
echo "  npm run mcp"
echo "================================================="
