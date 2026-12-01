import {
  ROTULO_STATUS_CONTRATACAO,
  ROTULO_STATUS_PROPOSTA,
} from "@/lib/contratacoes"
import type { StatusContratacao, StatusProposta } from "@/lib/contratacoes"

const CORES_CONTRATACAO: Record<StatusContratacao, string> = {
  solicitada: "bg-amber-100 text-amber-800",
  aceita: "bg-green-100 text-green-800",
  recusada: "bg-red-100 text-red-700",
  em_andamento: "bg-blue-100 text-blue-800",
  concluida: "bg-purple-100 text-purple-800",
  cancelada: "bg-neutral-200 text-neutral-700",
}

const CORES_PROPOSTA: Record<StatusProposta, string> = {
  pendente: "bg-amber-100 text-amber-800",
  aceita: "bg-green-100 text-green-800",
  recusada: "bg-red-100 text-red-700",
  substituida: "bg-neutral-200 text-neutral-600",
}

const BASE = "inline-block rounded-full px-3 py-1 text-xs font-bold"

export function StatusContratacaoBadge({ status }: { status: StatusContratacao }) {
  return <span className={`${BASE} ${CORES_CONTRATACAO[status]}`}>{ROTULO_STATUS_CONTRATACAO[status]}</span>
}

export function StatusPropostaBadge({ status }: { status: StatusProposta }) {
  return <span className={`${BASE} ${CORES_PROPOSTA[status]}`}>{ROTULO_STATUS_PROPOSTA[status]}</span>
}
