#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Creating 2GB Swap (for 2C2G servers) ==="
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "Swap enabled:"
  free -h
else
  echo "Swapfile already exists, skipping."
fi

echo "=== 2. Installing Docker & Compose plugin ==="
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
else
  echo "Docker already installed: $(docker --version)"
fi

echo "=== 3. Configuring UFW Firewall (22/80/443) ==="
if command -v ufw >/dev/null 2>&1; then
  ufw allow 22/tcp
  ufw allow 80/tcp
  ufw allow 443/tcp
  ufw allow 443/udp
  ufw --force enable
fi

echo "=== Server bootstrap complete! ==="
