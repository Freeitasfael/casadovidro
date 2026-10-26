#!/usr/bin/env bash
# ==============================================================================
# VIDROBOT - AUTOMATED BACKUP SCRIPT
# ==============================================================================
set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

echo "💾 Iniciando backup completo do VidroBot [$TIMESTAMP]..."

# 1. PostgreSQL Dump
echo "🗄️ Realizando dump do banco de dados PostgreSQL..."
docker compose exec -T postgres pg_dump -U vidrobot -d vidrobot | gzip > "$BACKUP_DIR/db_backup_$TIMESTAMP.sql.gz"

# 2. Uploads folder backup (drawings, photos, PDFs)
echo "📁 Compactando arquivos anexos e mídias..."
if docker volume inspect vidracaria-whatsapp_backend_uploads &>/dev/null; then
    docker run --rm \
      -v vidracaria-whatsapp_backend_uploads:/uploads:ro \
      -v "$(pwd)/$BACKUP_DIR":/backup \
      alpine tar czf "/backup/uploads_backup_$TIMESTAMP.tar.gz" -C /uploads .
fi

# 3. Clean older backups (keep last 7 days)
find "$BACKUP_DIR" -type f -mtime +7 -delete

echo "✅ Backup finalizado com sucesso em $BACKUP_DIR/"
ls -lh "$BACKUP_DIR"/*"$TIMESTAMP"*
