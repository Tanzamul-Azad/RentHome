#!/usr/bin/env bash
# Once, on a new Ubuntu 24.04 server (docs/DEPLOY_FREE.md), as the ubuntu user: Docker, room in
# memory for the build, the firewall opened for the web, and the code. Safe to run again.
#   curl -fsSL https://raw.githubusercontent.com/Tanzamul-Azad/FindSpace/main/infra/deploy/prepare-server.sh | bash
set -euo pipefail

sudo apt-get update -q
sudo DEBIAN_FRONTEND=noninteractive apt-get install -yq docker.io docker-compose-v2 docker-buildx git iptables-persistent
sudo usermod -aG docker "$USER"

if [ ! -f /swapfile ]; then
  sudo fallocate -l 4G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
fi

# Oracle's Ubuntu image refuses everything but SSH; the rules go above its last one, which rejects.
for rule in "tcp 80" "tcp 443" "udp 443"; do
  read -r protocol port <<< "$rule"
  sudo iptables -C INPUT -p "$protocol" --dport "$port" -j ACCEPT 2> /dev/null ||
    sudo iptables -I INPUT 1 -p "$protocol" --dport "$port" -j ACCEPT
done
sudo netfilter-persistent save

[ -d ~/FindSpace ] || git clone https://github.com/Tanzamul-Azad/FindSpace.git ~/FindSpace
echo "Ready. Log out, log in again, then run: ~/FindSpace/infra/deploy/start.sh <address> --sample"
