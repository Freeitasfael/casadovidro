#!/usr/bin/env bash
# ==============================================================================
# VIDROBOT - VPS AUTO-PROVISIONING SCRIPT (Ubuntu 22.04 / 24.04 LTS)
# ==============================================================================
set -e

echo "🚀 Iniciando configuração do ambiente VidroBot na VPS..."

# 1. Update system packages
echo "📦 Atualizando pacotes do sistema operacional..."
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y curl wget git ufw ca-certificates gnupg lsb-release

# 2. Configure Firewall (UFW)
echo "🛡️ Configurando Firewall (portas 22, 80, 443)..."
sudo ufw allow 22/tcp comment 'SSH'
sudo ufw allow 80/tcp comment 'HTTP Caddy'
sudo ufw allow 443/tcp comment 'HTTPS Caddy'
sudo ufw --force enable

# 3. Install Docker & Docker Compose
if ! command -v docker &> /dev/null; then
    echo "🐳 Instalando Docker..."
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

    sudo apt-get update
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    sudo usermod -aG docker $USER
    echo "✅ Docker instalado com sucesso!"
else
    echo "ℹ️ Docker já está instalado."
fi

# 4. Generate .env if not exists
if [ ! -f .env ]; then
    echo "📝 Criando arquivo de ambiente .env a partir do .env.example..."
    cp .env.example .env
    echo "⚠️ Edite o arquivo .env (domínio, senhas e chaves) e rode este script de novo."
    exit 0
fi

# 5. Build and launch containers
echo "🚀 Subindo os serviços com Docker Compose..."
docker compose up -d --build

echo "=============================================================================="
echo "🎉 VIDROBOT INSTALADO COM SUCESSO!"
echo "Acesse seu domínio configurado no Caddy ou http://IP_DA_VPS"
echo "Entre com o ADMIN_EMAIL e o ADMIN_PASSWORD definidos no .env"
echo "=============================================================================="
