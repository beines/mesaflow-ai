import type { QueueStatus, ReservationStatus, TableStatus } from "./types";

export const TABLE_STATUS_LABEL: Record<TableStatus, string> = {
  disponivel: "Disponível",
  ocupada: "Ocupada",
  reservada: "Reservada",
  limpeza: "Em limpeza",
};

export const TABLE_STATUS_STYLE: Record<TableStatus, { dot: string; soft: string; bar: string }> = {
  disponivel: {
    dot: "bg-status-available",
    soft: "border-status-available/25 bg-status-available/10 text-status-available",
    bar: "bg-status-available",
  },
  ocupada: {
    dot: "bg-status-occupied",
    soft: "border-status-occupied/25 bg-status-occupied/10 text-status-occupied",
    bar: "bg-status-occupied",
  },
  reservada: {
    dot: "bg-status-reserved",
    soft: "border-status-reserved/30 bg-status-reserved/12 text-status-reserved",
    bar: "bg-status-reserved",
  },
  limpeza: {
    dot: "bg-status-cleaning",
    soft: "border-status-cleaning/25 bg-status-cleaning/10 text-status-cleaning",
    bar: "bg-status-cleaning",
  },
};

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  confirmada: "Confirmada",
  pendente: "Pendente",
  concluida: "Concluída",
  cancelada: "Cancelada",
  no_show: "Não compareceu",
};

export const QUEUE_STATUS_LABEL: Record<QueueStatus, string> = {
  aguardando: "Aguardando",
  chamado: "Chamado",
  atendido: "Atendido",
  desistiu: "Desistiu",
};
