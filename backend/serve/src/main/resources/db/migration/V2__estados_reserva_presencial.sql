-- Migração separada: PostgreSQL exige commit antes de usar os novos valores ENUM.
ALTER TYPE reservas.status_reserva ADD VALUE IF NOT EXISTS 'SOLICITADA';
ALTER TYPE reservas.status_reserva ADD VALUE IF NOT EXISTS 'REJEITADA';
