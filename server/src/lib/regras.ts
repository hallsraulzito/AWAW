// Regras puras da contratação (sem dependências de banco ou servidor): fáceis de testar.

/* =========================================================
   Constantes das regras de negócio
   ========================================================= */
export const FUSO_HORARIO = "America/Sao_Paulo"; // UTC-03:00 (sem horário de verão desde 2019)
const OFFSET_FUSO = "-03:00";
export const ANTECEDENCIA_MINIMA_CANCELAMENTO_DIAS = 7;
export const MAX_SOLICITACOES_CANCELAMENTO = 5;
export const MAX_VALOR = 1_000_000_000;

export const TIPOS_CONTRATACAO = [
  "evento",
  "encomenda",
  "mural",
  "aula_oficina",
  "outro",
] as const;
export type TipoContratacao = (typeof TIPOS_CONTRATACAO)[number];

/* =========================================================
   Erros HTTP
   ========================================================= */
export class ErroHttp extends Error {
  status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

/* =========================================================
   Datas e horários (fuso America/Sao_Paulo)
   ========================================================= */
const formatadorDia = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_HORARIO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "YYYY-MM-DD" do dia civil de uma data, no fuso de São Paulo.
export function diaCivil(data: Date): string {
  return formatadorDia.format(data);
}

const REGEX_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
export const REGEX_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

function diaExiste(ano: number, mes: number, dia: number) {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
  );
}

/*
  Converte a data recebida em Date.
  - "YYYY-MM-DD" vira meio-dia em São Paulo (evita o dia "voltar" ao exibir em outro fuso).
  - ISO completo com horário é aceito como está.
  Retorna undefined quando vazio e lança 400 quando inválido.
*/
export function lerData(valor: unknown, rotulo: string): Date | undefined {
  if (valor === undefined || valor === null || valor === "") return undefined;
  if (typeof valor !== "string") {
    throw new ErroHttp(400, `Informe uma data válida para ${rotulo}.`);
  }
  const texto = valor.trim();
  const m = REGEX_DIA.exec(texto);
  if (m) {
    if (!diaExiste(Number(m[1]), Number(m[2]), Number(m[3]))) {
      throw new ErroHttp(400, `Informe uma data válida para ${rotulo}.`);
    }
    return new Date(`${texto}T12:00:00${OFFSET_FUSO}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(texto)) {
    throw new ErroHttp(400, `Informe uma data válida para ${rotulo}.`);
  }
  const data = new Date(texto);
  if (Number.isNaN(data.getTime())) {
    throw new ErroHttp(400, `Informe uma data válida para ${rotulo}.`);
  }
  return data;
}

// Instante (UTC) correspondente a "dia + HH:mm" no fuso de São Paulo.
export function instanteNoFuso(dia: Date, hora?: string): Date {
  return new Date(`${diaCivil(dia)}T${hora || "00:00"}:00${OFFSET_FUSO}`);
}

function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/* =========================================================
   Validação dos dados da proposta (usada por todas as rotas)
   ========================================================= */
export interface DadosProposta {
  valor: number;
  descricao: string;
  formaPagamento: string;
  prazoEntrega?: Date;
  dataServico?: Date;
  horaInicio?: string;
  horaFim?: string;
}

export function validarDadosProposta(
  corpo: Record<string, unknown> | undefined,
  agora: Date = new Date(),
): DadosProposta {
  const b = corpo ?? {};

  // Valor: ausência NÃO é zero. Zero é aceito; negativos, NaN e infinitos não.
  const { valor } = b;
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    throw new ErroHttp(400, "Informe um valor numérico válido (zero ou maior).");
  }
  if (valor > MAX_VALOR) {
    throw new ErroHttp(400, "O valor informado é muito alto.");
  }
  if (Math.abs(Math.round(valor * 100) - valor * 100) > 1e-6) {
    throw new ErroHttp(400, "O valor deve ter no máximo duas casas decimais.");
  }

  if (typeof b.descricao !== "string" || !b.descricao.trim()) {
    throw new ErroHttp(400, "Informe uma descrição.");
  }
  const descricao = b.descricao.trim();
  if (descricao.length > 5000) {
    throw new ErroHttp(400, "A descrição pode ter no máximo 5000 caracteres.");
  }

  if (typeof b.formaPagamento !== "string" || !b.formaPagamento.trim()) {
    throw new ErroHttp(400, "Informe a forma de pagamento.");
  }
  const formaPagamento = b.formaPagamento.trim();
  if (formaPagamento.length > 100) {
    throw new ErroHttp(400, "A forma de pagamento pode ter no máximo 100 caracteres.");
  }

  const prazoEntrega = lerData(b.prazoEntrega, "o prazo de entrega");
  const dataServico = lerData(b.dataServico, "a data do serviço");

  const hoje = diaCivil(agora);
  if (prazoEntrega && diaCivil(prazoEntrega) < hoje) {
    throw new ErroHttp(400, "O prazo de entrega não pode estar no passado.");
  }
  if (dataServico && diaCivil(dataServico) < hoje) {
    throw new ErroHttp(400, "A data do serviço não pode estar no passado.");
  }

  // Horários
  for (const [campo, rotulo] of [
    ["horaInicio", "início"],
    ["horaFim", "término"],
  ] as const) {
    const v = b[campo];
    if (v !== undefined && v !== null && v !== "") {
      if (typeof v !== "string" || !REGEX_HORA.test(v)) {
        throw new ErroHttp(400, `Informe o horário de ${rotulo} no formato HH:mm.`);
      }
    }
  }
  const horaInicio =
    typeof b.horaInicio === "string" && b.horaInicio ? b.horaInicio : undefined;
  const horaFim = typeof b.horaFim === "string" && b.horaFim ? b.horaFim : undefined;

  if ((horaInicio || horaFim) && !dataServico) {
    throw new ErroHttp(400, "Informe a data do serviço para definir horários.");
  }
  if (horaFim && !horaInicio) {
    throw new ErroHttp(400, "Informe o horário de início junto com o de término.");
  }
  if (horaInicio && horaFim && minutos(horaInicio) >= minutos(horaFim)) {
    throw new ErroHttp(400, "O horário de início deve ser antes do horário de fim.");
  }
  if (dataServico && horaInicio) {
    if (instanteNoFuso(dataServico, horaInicio).getTime() <= agora.getTime()) {
      throw new ErroHttp(400, "O início do serviço deve estar no futuro.");
    }
  }

  return { valor, descricao, formaPagamento, prazoEntrega, dataServico, horaInicio, horaFim };
}

/* =========================================================
   Datas derivadas da proposta aceita
   ========================================================= */
export function instantesDaProposta(p: {
  dataServico?: Date | null;
  horaInicio?: string | null;
  horaFim?: string | null;
  prazoEntrega?: Date | null;
}): { inicio?: Date; fim?: Date } {
  if (p.dataServico) {
    return {
      inicio: instanteNoFuso(p.dataServico, p.horaInicio || undefined),
      fim: p.horaFim ? instanteNoFuso(p.dataServico, p.horaFim) : undefined,
    };
  }
  return { inicio: undefined, fim: p.prazoEntrega ?? undefined };
}


/* =========================================================
   Regra de SOLICITAÇÃO de cancelamento
   ========================================================= */
export type ContratacaoParaCancelamento = {
  status: string;
  dataInicio?: Date | null;
  solicitacoesCancelamento?: { status: string }[];
};

const DIA_MS = 24 * 60 * 60 * 1000;

/*
  Retorna o motivo do bloqueio ou null se a solicitação é permitida.
  - Só contratações aceitas (ainda não iniciadas) podem ter cancelamento solicitado.
  - O serviço não pode ter começado (status em_andamento ou início já passou).
  - Antecedência mínima de 7 dias em relação ao início do serviço.
  - No máximo 5 solicitações por usuário.
*/
export function motivoBloqueioCancelamento(
  c: ContratacaoParaCancelamento,
  solicitacoesUsadas: number,
  agora: Date,
): string | null {
  if (c.status === "em_andamento") {
    return "O serviço já foi iniciado e não pode mais ser cancelado.";
  }
  if (c.status === "concluida") return "Esta contratação já foi concluída.";
  if (c.status === "cancelada") return "Esta contratação já foi cancelada.";
  if (c.status !== "aceita") {
    return "O cancelamento só pode ser solicitado em contratações aceitas. Enquanto a proposta está em negociação, ela pode ser recusada pelo destinatário.";
  }
  if (c.solicitacoesCancelamento?.some((s) => s.status === "pendente")) {
    return "Já existe uma solicitação de cancelamento aguardando resposta.";
  }
  if (c.dataInicio) {
    const inicio = new Date(c.dataInicio).getTime();
    if (inicio <= agora.getTime()) {
      return "O serviço já começou e não pode mais ser cancelado.";
    }
    if (inicio - agora.getTime() < ANTECEDENCIA_MINIMA_CANCELAMENTO_DIAS * DIA_MS) {
      return `O cancelamento exige antecedência mínima de ${ANTECEDENCIA_MINIMA_CANCELAMENTO_DIAS} dias do início do serviço.`;
    }
  }
  if (solicitacoesUsadas >= MAX_SOLICITACOES_CANCELAMENTO) {
    return `Você atingiu o limite de ${MAX_SOLICITACOES_CANCELAMENTO} solicitações de cancelamento.`;
  }
  return null;
}
