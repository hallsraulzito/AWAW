import { api } from "@/lib/api"

// ---------------------------------------------------------------------------
// Tipos (espelham as respostas de /api/contratacoes)
// ---------------------------------------------------------------------------
export type StatusContratacao =
  | "solicitada"
  | "aceita"
  | "recusada"
  | "em_andamento"
  | "concluida"
  | "cancelada"

export type StatusProposta = "pendente" | "aceita" | "recusada" | "substituida"

export type TipoContratacao = "evento" | "encomenda" | "mural" | "aula_oficina" | "outro"

export interface UsuarioPublico {
  id: string
  nome: string
  tipoUsuario: string
  foto: string
}

export interface PropostaDados {
  valor: number
  descricao: string
  formaPagamento: string
  prazoEntrega?: string
  dataServico?: string
  horaInicio?: string
  horaFim?: string
}

export interface Proposta {
  id: string
  remetente: string
  destinatario: string
  valor: number
  descricao: string
  prazoEntrega: string | null
  dataServico: string | null
  horaInicio: string | null
  horaFim: string | null
  formaPagamento: string
  status: StatusProposta
  dataSolicitacao: string
}

export interface EventoContratacao {
  nome: string | null
  descricao: string | null
  dataEvento: string | null
  horaInicio: string | null
  horaFim: string | null
  local: string | null
  cidade: string | null
  estado: string | null
  quantidadeConvidados: number | null
  tipoEvento: string | null
}

export interface SolicitacaoCancelamento {
  id: string
  solicitante: string
  motivo: string | null
  status: "pendente" | "aceita" | "recusada"
  dataSolicitacao: string
  dataResposta: string | null
}

export interface ContratacaoDetalhe {
  id: string
  artista: string
  contratante: string
  tipoContratacao: TipoContratacao | null
  titulo: string
  descricao: string
  valor: number | null
  formaPagamento: string | null
  dataInicio: string | null
  dataFim: string | null
  status: StatusContratacao
  evento: EventoContratacao | null
  dataSolicitacao: string
  atualizadoEm: string
  iniciadaEm: string | null
  canceladaEm: string | null
  confirmacaoInicio: { artista: string | null; contratante: string | null }
  solicitacoesCancelamento: SolicitacaoCancelamento[]
}

export interface RespostaContratacao {
  contratacao: ContratacaoDetalhe
  papel: "artista" | "contratante"
  artista: UsuarioPublico | null
  contratante: UsuarioPublico | null
  conversa: { id: string; status: "ativa" | "encerrada"; arquivada: boolean } | null
  propostas: Proposta[]
  acoes: {
    podeResponderProposta: boolean
    podeEnviarProposta: boolean
    podeConfirmarInicio: boolean
    jaConfirmeiInicio: boolean
    podeSolicitarCancelamento: boolean
    motivoBloqueioCancelamento: string | null
    solicitacoesCancelamentoRestantes: number
    podeResponderCancelamento: boolean
  }
  regras: {
    antecedenciaMinimaCancelamentoDias: number
    maxSolicitacoesCancelamento: number
  }
}

export interface ResumoContratacao {
  id: string
  titulo: string
  tipoContratacao: TipoContratacao | null
  status: StatusContratacao
  valor: number | null
  dataInicio: string | null
  dataSolicitacao: string
  atualizadoEm: string
  papel: "artista" | "contratante"
  outraParte: UsuarioPublico | null
  conversaId: string | null
  aguardandoMinhaResposta: boolean
}

export interface NovaContratacao extends PropostaDados {
  artistaId: string
  titulo: string
  tipoContratacao: TipoContratacao
  chaveEnvio: string
  evento?: {
    nome: string
    descricao?: string
    local: string
    cidade: string
    estado: string
    quantidadeConvidados?: number
    tipoEvento?: string
  }
}

export interface Mensagem {
  _id: string
  remetente: string
  conteudo: string
  visualizada: boolean
  dataEnvio: string
}

// ---------------------------------------------------------------------------
// Rótulos
// ---------------------------------------------------------------------------
export const ROTULO_STATUS_CONTRATACAO: Record<StatusContratacao, string> = {
  solicitada: "Aguardando resposta",
  aceita: "Aceita",
  recusada: "Recusada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
}

export const ROTULO_STATUS_PROPOSTA: Record<StatusProposta, string> = {
  pendente: "Pendente",
  aceita: "Aceita",
  recusada: "Recusada",
  substituida: "Substituída",
}

export const ROTULO_TIPO: Record<TipoContratacao, string> = {
  evento: "Evento / apresentação",
  encomenda: "Obra sob encomenda",
  mural: "Mural / intervenção",
  aula_oficina: "Aula ou oficina",
  outro: "Outro",
}

export const FORMAS_PAGAMENTO = ["Pix", "Transferência bancária", "Cartão", "Dinheiro", "A combinar"]

// Quais campos fazem sentido (e quais são obrigatórios) para cada tipo de serviço.
export interface RegraTipo {
  prazo: "oculto" | "opcional" | "obrigatorio"
  data: "oculto" | "opcional" | "obrigatorio"
  horas: "oculto" | "opcional" | "obrigatorio"
  evento: boolean
}

export const REGRAS_TIPO: Record<TipoContratacao, RegraTipo> = {
  evento: { prazo: "oculto", data: "obrigatorio", horas: "obrigatorio", evento: true },
  encomenda: { prazo: "obrigatorio", data: "oculto", horas: "oculto", evento: false },
  mural: { prazo: "opcional", data: "opcional", horas: "opcional", evento: false },
  aula_oficina: { prazo: "oculto", data: "obrigatorio", horas: "opcional", evento: false },
  outro: { prazo: "opcional", data: "opcional", horas: "opcional", evento: false },
}

// ---------------------------------------------------------------------------
// Formatação (sempre no fuso de São Paulo)
// ---------------------------------------------------------------------------
const FUSO = "America/Sao_Paulo"

export function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "—"
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("pt-BR", { timeZone: FUSO })
}

export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("pt-BR", { timeZone: FUSO, dateStyle: "short", timeStyle: "short" })
}

// Dia de hoje no fuso de São Paulo, no formato aceito por <input type="date">.
export function hojeISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

// Dia civil (YYYY-MM-DD) de uma data vinda da API, no fuso de São Paulo.
export function diaISO(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d)
}

// Converte o texto digitado em número. "" => null (ausência), "0" => 0 (valor zero válido).
export function lerValor(texto: string): number | null | "invalido" {
  const t = texto.trim().replace(/^R\$\s*/, "")
  if (t === "") return null
  const normal = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)
    ? t.replace(/\./g, "").replace(",", ".")
    : /^\d+([.,]\d{1,2})?$/.test(t)
      ? t.replace(",", ".")
      : null
  if (normal === null) return "invalido"
  const n = Number(normal)
  return Number.isFinite(n) && n <= 1_000_000_000 ? n : "invalido"
}

export function novaChaveEnvio(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  } catch {
    /* segue para o fallback */
  }
  return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}

// ---------------------------------------------------------------------------
// Chamadas à API
// ---------------------------------------------------------------------------
export const contratacoesApi = {
  criar: (dados: NovaContratacao) =>
    api<{ mensagem: string; contratacaoId: string; conversaId: string | null; propostaId: string | null }>(
      "/api/contratacoes",
      { method: "POST", corpo: dados },
    ),
  listar: () => api<{ contratacoes: ResumoContratacao[] }>("/api/contratacoes"),
  obter: (id: string) => api<RespostaContratacao>(`/api/contratacoes/${id}`),
  confirmarInicio: (id: string) =>
    api<{ mensagem: string }>(`/api/contratacoes/${id}/confirmar-inicio`, { method: "POST" }),
  solicitarCancelamento: (id: string, motivo: string) =>
    api<{ mensagem: string }>(`/api/contratacoes/${id}/cancelamento`, {
      method: "POST",
      corpo: { motivo },
    }),
  responderCancelamento: (id: string, resposta: "aceita" | "recusada") =>
    api<{ mensagem: string }>(`/api/contratacoes/${id}/cancelamento/responder`, {
      method: "PATCH",
      corpo: { resposta },
    }),
  responderProposta: (propostaId: string, resposta: "aceita" | "recusada") =>
    api<{ mensagem: string }>(`/api/propostas/${propostaId}/responder`, {
      method: "PATCH",
      corpo: { resposta },
    }),
  contraproposta: (propostaId: string, dados: PropostaDados) =>
    api<{ mensagem: string }>(`/api/propostas/${propostaId}/contraproposta`, {
      method: "POST",
      corpo: dados,
    }),
  novaProposta: (conversaId: string, dados: PropostaDados) =>
    api<{ mensagem: string }>(`/api/conversas/${conversaId}/propostas`, {
      method: "POST",
      corpo: dados,
    }),
  conversa: (conversaId: string) =>
    api<{ conversa: { _id: string; status: "ativa" | "encerrada" }; mensagens: Mensagem[] }>(
      `/api/conversas/${conversaId}`,
    ),
  enviarMensagem: (conversaId: string, conteudo: string) =>
    api<Mensagem>(`/api/conversas/${conversaId}/mensagens`, { method: "POST", corpo: { conteudo } }),
  marcarVisualizadas: (conversaId: string) =>
    api(`/api/conversas/${conversaId}/visualizadas`, { method: "PATCH" }),
  arquivar: (conversaId: string, arquivada: boolean) =>
    api(`/api/conversas/${conversaId}/arquivamento`, { method: "PATCH", corpo: { arquivada } }),
}
