import { Schema, model } from "mongoose";

/*
  CONTRATACAO + EVENTO + CONTRATO => coleção "contratacaos".
  Evento e contrato são 1:1 com a contratação, então ficam embutidos.
*/
const eventoSchema = new Schema(
  {
    nome: String,
    descricao: String,
    dataEvento: Date,
    horaInicio: String, // "19:30"
    horaFim: String,
    local: String,
    cidade: String,
    estado: String,
    quantidadeConvidados: Number,
    tipoEvento: String,
  },
  { _id: false }
);

const contratoSchema = new Schema(
  {
    numeroContrato: String,
    dataAssinatura: Date,
    dataInicio: Date,
    dataFim: Date,
    valorTotal: Number,
    condicoes: String,
    status: { type: String, enum: ["rascunho", "aguardando_assinatura", "assinado", "cancelado"], default: "rascunho" },
    arquivoContrato: String, // URL do PDF
  },
  { _id: false }
);

// Confirmação individual do início do serviço (cada parte registra a sua).
const confirmacaoInicioSchema = new Schema(
  {
    artista: Date,
    contratante: Date,
  },
  { _id: false }
);

// Solicitações de cancelamento: exigem resposta da outra parte.
const solicitacaoCancelamentoSchema = new Schema({
  solicitante: { type: Schema.Types.ObjectId, ref: "User", required: true },
  motivo: { type: String, maxlength: 1000 },
  status: { type: String, enum: ["pendente", "aceita", "recusada"], default: "pendente" },
  dataSolicitacao: { type: Date, default: Date.now },
  respondidoPor: { type: Schema.Types.ObjectId, ref: "User" },
  dataResposta: Date,
});

const contratacaoSchema = new Schema(
  {
    artista: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    contratante: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tipoContratacao: String,
    titulo: { type: String, required: true },
    descricao: String,
    valor: { type: Number, min: 0 },
    dataInicio: Date,
    dataFim: Date,
    status: {
      type: String,
      enum: ["solicitada", "aceita", "recusada", "em_andamento", "concluida", "cancelada"],
      default: "solicitada",
    },
    formaPagamento: String,
    evento: eventoSchema,
    contrato: contratoSchema,
    // Campos do fluxo de contratação (todos opcionais: documentos antigos continuam válidos).
    confirmacaoInicio: confirmacaoInicioSchema,
    iniciadaEm: Date,
    solicitacoesCancelamento: [solicitacaoCancelamentoSchema],
    canceladaEm: Date,
    // Chave enviada pelo formulário para impedir contratações duplicadas por duplo clique/reenvio.
    chaveEnvio: { type: String, maxlength: 80 },
  },
  { timestamps: { createdAt: "dataSolicitacao", updatedAt: "atualizadoEm" } }
);

contratacaoSchema.index({ "contrato.numeroContrato": 1 }, { unique: true, sparse: true });
// Um mesmo contratante não cria duas contratações com a mesma chave de envio.
contratacaoSchema.index(
  { contratante: 1, chaveEnvio: 1 },
  { unique: true, partialFilterExpression: { chaveEnvio: { $type: "string" } } }
);
// Acelera a contagem de solicitações de cancelamento por usuário.
contratacaoSchema.index({ "solicitacoesCancelamento.solicitante": 1 });

export const Contratacao = model("Contratacao", contratacaoSchema);
