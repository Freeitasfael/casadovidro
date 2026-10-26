#!/usr/bin/env bash
# ==============================================================================
# VIDROBOT - RESTORE SCRIPT
# ==============================================================================
set -e

if [ -z "$1" ]; then
    echo "Uso: ./scripts/restore.sh <caminho_para_db_backup.sql.gz> [caminho_para_uploads.tar.gz]"
    exit 1
fi

DB_FILE="$1"
UPLOADS_FILE="$2"

echo "⚠️ ATENÇÃO: Esta operação restaurará a base de dados a partir de $DB_FILE."
read -p "Deseja continuar? (s/n): " confirm
if [ "$confirm" != "s" ]; then
    echo "Operação cancelada."
    exit 0
fi

echo "🔄 Restaurando banco de dados..."
gunzip -c "$DB_FILE" | docker compose exec -T postgres psql -U vidrobot -d vidrobot

if [ -n "$UPLOADS_FILE" ] && [ -f "$UPLOADS_FILE" ]; then
    echo "🔄 Restaurando pasta de uploads..."
    docker run --rm \
      -v vidracaria-whatsapp_backend_uploads:/uploads \
      -v "$(pwd)":/host \
      alpine tar xzf "/host/$UPLOADS_FILE" -C /uploads
fi

echo "🎉 Restauração concluída com sucesso!"
