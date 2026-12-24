-- Usuários do painel: papel, acesso ativo e troca obrigatória de senha
ALTER TABLE "admins" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user';
ALTER TABLE "admins" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "admins" ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "admins" ADD COLUMN "last_login_at" TIMESTAMP(3);

-- Quem já existia continua administrador; o e-mail passa a ser sempre minúsculo
UPDATE "admins" SET "role" = 'admin', "email" = lower(trim("email"));
