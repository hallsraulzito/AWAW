import { Router } from "express";
import mongoose from "mongoose";
import type { ClientSession } from "mongoose";
import { Contratacao } from "../models/Contratacao.js";
import { Conversa } from "../models/Conversa.js";
import { Proposta } from "../models/Proposta.js";
import { User } from "../models/User.js";
import { exigirLogin } from "../middleware/auth.js";
import {
  ANTECEDENCIA_MINIMA_CANCELAMENTO_DIAS,
  CAMPOS_USUARIO_PUBLICO,
  ErroHttp,
  MAX_SOLICITACOES_CANCELAMENTO,
  TIPOS_CONTRATACAO,
  motivoBloqueioCancelamento,
  executarAtomico,
  instantesDaProposta,
  responderErro,
  usuarioPublico,
  validarDadosProposta,
} from "../lib/contratacao.js";
import type { TipoContratacao } from "../lib/contratacao.js";

const router = Router();

const REGEX_ID = /^[a-f\d]{24}$/i;
const REGEX_CHAVE = /^[A-Za-z0-9_-]{8,80}$/;

const idValido = (v: unknown): v is string => typeof v === "string" && REGEX_ID.test(v);
const sess = (s: ClientSession | undefined) => s ?? null;

/* =========================================================
   Funções de apoio
   ========================================================= */

// Carrega a contratação somente se o usuário for participante (senão: 404, sem revelar que existe).
async function carregarParticipante(id: string, usuarioId: string, session?: ClientSession) {
  if (!idValido(id)) throw new ErroHttp(404, "Contratação não encontrada.");
  const contratacao = await Contratacao.findOne({
    _id: id,
    $or: [{ artista: usuarioId }, { contratante: usuarioId }],
  }).session(sess(session));
  if (!contratacao) throw new ErroHttp(404, "Contratação não encontrada.");
  return contratacao;
}

async function carregarConversa(contratacaoId: unknown, session?: ClientSession) {
  const conversa = await Conversa.findOne({ contratacao: contratacaoId }).session(sess(session));
  if (!conversa) throw new ErroHttp(404, "Conversa não encontrada.");
  return conversa;
}

async function contarSolicitacoesCancelamento(usuarioId: string, session?: ClientSession) {
  const oid = new mongoose.Types.ObjectId(usuarioId);
  const agregacao = Contratacao.aggregate<{ total: number }>([
    { $match: { "solicitacoesCancelamento.solicitante": oid } },
    { $unwind: "$solicitacoesCancelamento" },
    { $match: { "solicitacoesCancelamento.solicitante": oid } },
    { $count: "total" },
  ]);
  if (session) agregacao.session(session);
  const [resultado] = await agregacao;
  return resultado?.total ?? 0;
}

function serializarProposta(p: any) {
  return {
    id: String(p._id),
    remetente: String(p.remetente),
    destinatario: String(p.destinatario),
    valor: p.valor,
    descricao: p.descricao,
    prazoEntrega: p.prazoEntrega ?? null,
    dataServico: p.dataServico ?? null,
    horaInicio: p.horaInicio ?? null,
    horaFim: p.horaFim ?? null,
    formaPagamento: p.formaPagamento,
    status: p.status,
    dataSolicitacao: p.dataSolicitacao,
  };
}

function serializarContratacao(c: any) {
  return {
    id: String(c._id),
    artista: String(c.artista),
    contratante: String(c.contratante),
    tipoContratacao: c.tipoContratacao ?? null,
    titulo: c.titulo,
    descricao: c.descricao ?? "",
    valor: c.valor ?? null,
    formaPagamento: c.formaPagamento ?? null,
    dataInicio: c.dataInicio ?? null,
    dataFim: c.dataFim ?? null,
    status: c.status,
    evento: c.evento
      ? {
          nome: c.evento.nome ?? null,
          descricao: c.evento.descricao ?? null,
          dataEvento: c.evento.dataEvento ?? null,
          horaInicio: c.evento.horaInicio ?? null,
          horaFim: c.evento.horaFim ?? null,
          local: c.evento.local ?? null,
          cidade: c.evento.cidade ?? null,
          estado: c.evento.estado ?? null,
          quantidadeConvidados: c.evento.quantidadeConvidados ?? null,
          tipoEvento: c.evento.tipoEvento ?? null,
        }
      : null,
    dataSolicitacao: c.dataSolicitacao,
    atualizadoEm: c.atualizadoEm,
    iniciadaEm: c.iniciadaEm ?? null,
    canceladaEm: c.canceladaEm ?? null,
    confirmacaoInicio: {
      artista: c.confirmacaoInicio?.artista ?? null,
      contratante: c.confirmacaoInicio?.contratante ?? null,
    },
    solicitacoesCancelamento: (c.solicitacoesCancelamento ?? []).map((s: any) => ({
      id: String(s._id),
      solicitante: String(s.solicitante),
      motivo: s.motivo ?? null,
      status: s.status,
      dataSolicitacao: s.dataSolicitacao,
      dataResposta: s.dataResposta ?? null,
    })),
  };
}

// Valida e normaliza os dados do evento (apenas para contratações do tipo "evento").
function validarEvento(bruto: unknown) {
  const e = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const texto = (v: unknown, rotulo: string, min: number, max: number, obrigatorio: boolean) => {
    if (v === undefined || v === null || v === "") {
      if (obrigatorio) throw new ErroHttp(400, `Informe ${rotulo}.`);
      return undefined;
    }
    if (typeof v !== "string") throw new ErroHttp(400, `Informe ${rotulo} válido.`);
    const t = v.trim();
    if (t.length < min || t.length > max) {
      throw new ErroHttp(400, `${rotulo.charAt(0).toUpperCase()}${rotulo.slice(1)} deve ter entre ${min} e ${max} caracteres.`);
    }
    return t;
  };

  const nome = texto(e.nome, "o nome do evento", 2, 120, true);
  const descricao = texto(e.descricao, "a descrição do evento", 1, 2000, false);
  const local = texto(e.local, "o local do evento", 2, 200, true);
  const cidade = texto(e.cidade, "a cidade do evento", 2, 100, true);
  const tipoEvento = texto(e.tipoEvento, "o tipo do evento", 1, 60, false);

  if (typeof e.estado !== "string" || !/^[A-Za-z]{2}$/.test(e.estado.trim())) {
    throw new ErroHttp(400, "Informe o estado do evento com a sigla (UF).");
  }
  const estado = e.estado.trim().toUpperCase();

  let quantidadeConvidados: number | undefined;
  if (e.quantidadeConvidados !== undefined && e.quantidadeConvidados !== null && e.quantidadeConvidados !== "") {
    const q = e.quantidadeConvidados;
    if (typeof q !== "number" || !Number.isInteger(q) || q < 1 || q > 1_000_000) {
      throw new ErroHttp(400, "A quantidade de convidados deve ser um número inteiro maior que zero.");
    }
    quantidadeConvidados = q;
  }

  return { nome, descricao, local, cidade, estado, tipoEvento, quantidadeConvidados };
}

async function respostaDeContratacaoExistente(contratacaoId: unknown) {
  const [conversa, proposta] = await Promise.all([
    Conversa.findOne({ contratacao: contratacaoId }).select("_id").lean(),
    Proposta.findOne({ contratacao: contratacaoId }).sort({ dataSolicitacao: 1 }).select("_id").lean(),
  ]);
  return {
    contratacaoId: String(contratacaoId),
    conversaId: conversa ? String(conversa._id) : null,
    propostaId: proposta ? String(proposta._id) : null,
  };
}

/* =========================================================
   POST /api/contratacoes
   Cria contratação + conversa + primeira proposta de forma consistente.
   ========================================================= */
router.post("/", exigirLogin, async (req, res) => {
  try {
    const { id: contratanteId } = res.locals.usuario as { id: string };
    const b = (req.body ?? {}) as Record<string, unknown>;

    // --- Artista contratado ---
    if (!idValido(b.artistaId)) throw new ErroHttp(400, "Artista inválido.");
    const artistaId = b.artistaId.toLowerCase();
    if (artistaId === String(contratanteId).toLowerCase()) {
      throw new ErroHttp(400, "Você não pode contratar a si mesmo.");
    }

    // --- Campos do serviço ---
    if (typeof b.titulo !== "string" || b.titulo.trim().length < 3 || b.titulo.trim().length > 120) {
      throw new ErroHttp(400, "O título do serviço deve ter entre 3 e 120 caracteres.");
    }
    const titulo = b.titulo.trim();

    if (typeof b.tipoContratacao !== "string" || !TIPOS_CONTRATACAO.includes(b.tipoContratacao as TipoContratacao)) {
      throw new ErroHttp(400, "Selecione um tipo de contratação válido.");
    }
    const tipo = b.tipoContratacao as TipoContratacao;

    const dados = validarDadosProposta(b);
    if (dados.descricao.length < 10) {
      throw new ErroHttp(400, "Descreva o serviço com pelo menos 10 caracteres.");
    }

    // Campos exigidos conforme o tipo (não obriga o que não faz sentido para o serviço).
    let evento: ReturnType<typeof validarEvento> | undefined;
    if (tipo === "evento") {
      if (!dados.dataServico) throw new ErroHttp(400, "Informe a data do evento.");
      if (!dados.horaInicio || !dados.horaFim) {
        throw new ErroHttp(400, "Informe os horários de início e término do evento.");
      }
      evento = validarEvento(b.evento);
    } else if (tipo === "encomenda") {
      if (!dados.prazoEntrega) throw new ErroHttp(400, "Informe o prazo de entrega da encomenda.");
    } else if (tipo === "aula_oficina") {
      if (!dados.dataServico) throw new ErroHttp(400, "Informe a data da aula ou oficina.");
    }

    let chaveEnvio: string | undefined;
    if (b.chaveEnvio !== undefined && b.chaveEnvio !== null && b.chaveEnvio !== "") {
      if (typeof b.chaveEnvio !== "string" || !REGEX_CHAVE.test(b.chaveEnvio)) {
        throw new ErroHttp(400, "Chave de envio inválida.");
      }
      chaveEnvio = b.chaveEnvio;
    }

    // --- Participantes (confere no banco; não confia no que o frontend diz) ---
    const [contratante, artista] = await Promise.all([
      User.findById(contratanteId).select("tipoUsuario status").lean(),
      User.findOne({ _id: artistaId, tipoUsuario: "artista" })
        .select("_id status artista.statusPerfil")
        .lean(),
    ]);
    if (!contratante || contratante.status !== "ativo") {
      throw new ErroHttp(403, "Sua conta não pode realizar contratações.");
    }
    if (contratante.tipoUsuario === "admin") {
      throw new ErroHttp(403, "Contas administrativas não podem contratar artistas.");
    }
    if (!artista) throw new ErroHttp(404, "Artista não encontrado.");
    if (String(artista._id) === String(contratanteId)) {
      throw new ErroHttp(400, "Você não pode contratar a si mesmo.");
    }
    if (artista.status !== "ativo" || artista.artista?.statusPerfil !== "publicado") {
      throw new ErroHttp(409, "Este artista não está disponível para contratação.");
    }

    // --- Reenvio do mesmo formulário: devolve o que já foi criado ---
    if (chaveEnvio) {
      const existente = await Contratacao.findOne({ contratante: contratanteId, chaveEnvio })
        .select("_id")
        .lean();
      if (existente) {
        return res.status(200).json({
          mensagem: "Esta contratação já havia sido enviada.",
          jaExistia: true,
          ...(await respostaDeContratacaoExistente(existente._id)),
        });
      }
    }

    const { inicio, fim } = instantesDaProposta(dados);

    let criado: { contratacaoId: string; conversaId: string; propostaId: string };
    try {
      criado = await executarAtomico(async (session) => {
        const opcoes = session ? { session } : {};
        let contratacaoId: mongoose.Types.ObjectId | undefined;
        try {
          const [contratacao] = await Contratacao.create(
            [
              {
                artista: artistaId,
                contratante: contratanteId,
                tipoContratacao: tipo,
                titulo,
                descricao: dados.descricao,
                valor: dados.valor,
                formaPagamento: dados.formaPagamento,
                dataInicio: inicio,
                dataFim: fim,
                status: "solicitada",
                chaveEnvio,
                evento: evento
                  ? {
                      ...evento,
                      dataEvento: dados.dataServico,
                      horaInicio: dados.horaInicio,
                      horaFim: dados.horaFim,
                    }
                  : undefined,
              },
            ],
            opcoes,
          );
          contratacaoId = contratacao._id;

          const [conversa] = await Conversa.create(
            [{ artista: artistaId, usuario: contratanteId, contratacao: contratacao._id }],
            opcoes,
          );

          const [proposta] = await Proposta.create(
            [
              {
                contratacao: contratacao._id,
                remetente: contratanteId,
                destinatario: artistaId,
                valor: dados.valor,
                descricao: dados.descricao,
                prazoEntrega: dados.prazoEntrega,
                dataServico: dados.dataServico,
                horaInicio: dados.horaInicio,
                horaFim: dados.horaFim,
                formaPagamento: dados.formaPagamento,
              },
            ],
            opcoes,
          );

          return {
            contratacaoId: String(contratacao._id),
            conversaId: String(conversa._id),
            propostaId: String(proposta._id),
          };
        } catch (e) {
          // Sem transação (MongoDB standalone): desfaz manualmente para não deixar registros órfãos.
          if (!session && contratacaoId) {
            await Promise.allSettled([
              Proposta.deleteMany({ contratacao: contratacaoId }),
              Conversa.deleteMany({ contratacao: contratacaoId }),
              Contratacao.deleteOne({ _id: contratacaoId }),
            ]);
          }
          throw e;
        }
      });
    } catch (e) {
      // Duas requisições simultâneas com a mesma chave: devolve a que venceu.
      if ((e as { code?: number })?.code === 11000 && chaveEnvio) {
        const existente = await Contratacao.findOne({ contratante: contratanteId, chaveEnvio })
          .select("_id")
          .lean();
        if (existente) {
          return res.status(200).json({
            mensagem: "Esta contratação já havia sido enviada.",
            jaExistia: true,
            ...(await respostaDeContratacaoExistente(existente._id)),
          });
        }
      }
      throw e;
    }

    return res.status(201).json({ mensagem: "Proposta enviada com sucesso.", ...criado });
  } catch (e) {
    return responderErro(res, e);
  }
});

/* =========================================================
   GET /api/contratacoes  — contratações em que sou participante
   ========================================================= */
router.get("/", exigirLogin, async (_req, res) => {
  try {
    const { id: usuarioId } = res.locals.usuario as { id: string };

    const contratacoes = await Contratacao.find({
      $or: [{ artista: usuarioId }, { contratante: usuarioId }],
    })
      .sort({ atualizadoEm: -1 })
      .limit(200)
      .lean();

    const ids = contratacoes.map((c) => c._id);
    const idsUsuarios = new Set<string>();
    contratacoes.forEach((c) => {
      idsUsuarios.add(String(c.artista));
      idsUsuarios.add(String(c.contratante));
    });

    const [usuarios, conversas, pendentes] = await Promise.all([
      User.find({ _id: { $in: [...idsUsuarios] } }).select(CAMPOS_USUARIO_PUBLICO).lean(),
      Conversa.find({ contratacao: { $in: ids } }).select("_id contratacao status").lean(),
      Proposta.find({ contratacao: { $in: ids }, status: "pendente" })
        .select("contratacao destinatario")
        .lean(),
    ]);

    const mapaUsuarios = new Map(usuarios.map((u) => [String(u._id), usuarioPublico(u)]));
    const mapaConversas = new Map(conversas.map((c) => [String(c.contratacao), c]));
    const mapaPendentes = new Map(pendentes.map((p) => [String(p.contratacao), p]));

    res.json({
      contratacoes: contratacoes.map((c) => {
        const souArtista = String(c.artista) === usuarioId;
        const conversa = mapaConversas.get(String(c._id));
        const pendente = mapaPendentes.get(String(c._id));
        return {
          id: String(c._id),
          titulo: c.titulo,
          tipoContratacao: c.tipoContratacao ?? null,
          status: c.status,
          valor: c.valor ?? null,
          dataInicio: c.dataInicio ?? null,
          dataSolicitacao: c.dataSolicitacao,
          atualizadoEm: c.atualizadoEm,
          papel: souArtista ? "artista" : "contratante",
          outraParte: mapaUsuarios.get(String(souArtista ? c.contratante : c.artista)) ?? null,
          conversaId: conversa ? String(conversa._id) : null,
          aguardandoMinhaResposta: pendente ? String(pendente.destinatario) === usuarioId : false,
        };
      }),
    });
  } catch (e) {
    responderErro(res, e);
  }
});

/* =========================================================
   GET /api/contratacoes/:id  — acompanhamento completo
   ========================================================= */
router.get("/:id", exigirLogin, async (req, res) => {
  try {
    const { id: usuarioId } = res.locals.usuario as { id: string };
    const contratacao = await carregarParticipante(req.params.id, usuarioId);
    const c = contratacao.toObject();

    const [conversa, propostas, artista, contratante, usadas] = await Promise.all([
      Conversa.findOne({ contratacao: c._id }).lean(),
      Proposta.find({ contratacao: c._id }).sort({ dataSolicitacao: 1, _id: 1 }).lean(),
      User.findById(c.artista).select(CAMPOS_USUARIO_PUBLICO).lean(),
      User.findById(c.contratante).select(CAMPOS_USUARIO_PUBLICO).lean(),
      contarSolicitacoesCancelamento(usuarioId),
    ]);

    const souArtista = String(c.artista) === usuarioId;
    const papel = souArtista ? "artista" : "contratante";
    const pendente = propostas.find((p) => p.status === "pendente");
    const conversaAtiva = conversa?.status === "ativa";
    const negociando = c.status === "solicitada" || c.status === "recusada";
    const confirmacaoMinha = c.confirmacaoInicio?.[papel] ?? null;
    const cancelamentoPendente = (c.solicitacoesCancelamento ?? []).find(
      (s) => s.status === "pendente",
    );

    const bloqueioCancelamento = motivoBloqueioCancelamento(
      {
        status: c.status,
        dataInicio: c.dataInicio,
        solicitacoesCancelamento: c.solicitacoesCancelamento,
      },
      usadas,
      new Date(),
    );

    res.json({
      contratacao: serializarContratacao(c),
      papel,
      artista: usuarioPublico(artista),
      contratante: usuarioPublico(contratante),
      conversa: conversa
        ? {
            id: String(conversa._id),
            status: conversa.status,
            arquivada: souArtista ? conversa.artistaArquivou : conversa.usuarioArquivou,
          }
        : null,
      propostas: propostas.map(serializarProposta),
      acoes: {
        podeResponderProposta:
          Boolean(pendente) &&
          String(pendente?.destinatario) === usuarioId &&
          negociando &&
          conversaAtiva,
        podeEnviarProposta: !pendente && negociando && conversaAtiva,
        podeConfirmarInicio:
          c.status === "aceita" && conversaAtiva && !confirmacaoMinha && !cancelamentoPendente,
        jaConfirmeiInicio: Boolean(confirmacaoMinha),
        podeSolicitarCancelamento: bloqueioCancelamento === null && conversaAtiva,
        motivoBloqueioCancelamento: bloqueioCancelamento,
        solicitacoesCancelamentoRestantes: Math.max(0, MAX_SOLICITACOES_CANCELAMENTO - usadas),
        podeResponderCancelamento:
          Boolean(cancelamentoPendente) &&
          String(cancelamentoPendente?.solicitante) !== usuarioId &&
          c.status === "aceita",
      },
      regras: {
        antecedenciaMinimaCancelamentoDias: ANTECEDENCIA_MINIMA_CANCELAMENTO_DIAS,
        maxSolicitacoesCancelamento: MAX_SOLICITACOES_CANCELAMENTO,
      },
    });
  } catch (e) {
    responderErro(res, e);
  }
});

/* =========================================================
   POST /api/contratacoes/:id/confirmar-inicio
   Cada parte confirma individualmente; só com as duas confirmações vira "em_andamento".
   ========================================================= */
router.post("/:id/confirmar-inicio", exigirLogin, async (req, res) => {
  try {
    const { id: usuarioId } = res.locals.usuario as { id: string };

    const resultado = await executarAtomico(async (session) => {
      const contratacao = await carregarParticipante(req.params.id, usuarioId, session);
      const conversa = await carregarConversa(contratacao._id, session);

      if (contratacao.status === "em_andamento") {
        throw new ErroHttp(409, "O serviço já foi iniciado.");
      }
      if (contratacao.status !== "aceita") {
        throw new ErroHttp(409, "Só é possível confirmar o início de contratações aceitas.");
      }
      if (conversa.status !== "ativa") {
        throw new ErroHttp(403, "Esta conversa está encerrada.");
      }
      if (contratacao.solicitacoesCancelamento.some((s) => s.status === "pendente")) {
        throw new ErroHttp(409, "Há uma solicitação de cancelamento aguardando resposta.");
      }

      const papel = contratacao.artista.equals(usuarioId) ? "artista" : "contratante";
      const campo = `confirmacaoInicio.${papel}`;
      const agora = new Date();

      // Registra apenas a confirmação de quem chamou (e só uma vez).
      await Contratacao.updateOne(
        { _id: contratacao._id, status: "aceita", [campo]: null },
        { $set: { [campo]: agora } },
        { session },
      );

      // Relê: se as duas partes já confirmaram, o serviço entra em andamento.
      const atual = await Contratacao.findById(contratacao._id).session(sess(session));
      if (!atual) throw new ErroHttp(404, "Contratação não encontrada.");
      if (
        atual.status === "aceita" &&
        atual.confirmacaoInicio?.artista &&
        atual.confirmacaoInicio?.contratante
      ) {
        await Contratacao.updateOne(
          { _id: atual._id, status: "aceita" },
          { $set: { status: "em_andamento", iniciadaEm: agora } },
          { session },
        );
      }

      await Conversa.updateOne({ _id: conversa._id }, { atualizadoEm: agora }, { session });
      return Contratacao.findById(contratacao._id).session(sess(session));
    });

    const iniciou = resultado?.status === "em_andamento";
    res.json({
      mensagem: iniciou
        ? "As duas partes confirmaram. O serviço está em andamento."
        : "Sua confirmação foi registrada. Aguardando a confirmação da outra parte.",
      contratacao: resultado ? serializarContratacao(resultado.toObject()) : null,
    });
  } catch (e) {
    responderErro(res, e);
  }
});

/* =========================================================
   POST /api/contratacoes/:id/cancelamento  — SOLICITAR cancelamento
   Não cancela nada: a outra parte precisa aceitar.
   ========================================================= */
router.post("/:id/cancelamento", exigirLogin, async (req, res) => {
  try {
    const { id: usuarioId } = res.locals.usuario as { id: string };

    const { motivo } = (req.body ?? {}) as { motivo?: unknown };
    let motivoLimpo: string | undefined;
    if (motivo !== undefined && motivo !== null && motivo !== "") {
      if (typeof motivo !== "string" || motivo.trim().length > 1000) {
        throw new ErroHttp(400, "O motivo pode ter no máximo 1000 caracteres.");
      }
      motivoLimpo = motivo.trim() || undefined;
    }

    const resultado = await executarAtomico(async (session) => {
      const contratacao = await carregarParticipante(req.params.id, usuarioId, session);
      const conversa = await carregarConversa(contratacao._id, session);
      if (conversa.status !== "ativa") throw new ErroHttp(403, "Esta conversa está encerrada.");

      const agora = new Date();
      const usadas = await contarSolicitacoesCancelamento(usuarioId, session);
      const bloqueio = motivoBloqueioCancelamento(contratacao.toObject(), usadas, agora);
      if (bloqueio) throw new ErroHttp(409, bloqueio);

      // Condição atômica: só insere se ainda estiver aceita e sem outra solicitação pendente.
      const r = await Contratacao.updateOne(
        {
          _id: contratacao._id,
          status: "aceita",
          "solicitacoesCancelamento.status": { $ne: "pendente" },
        },
        {
          $push: {
            solicitacoesCancelamento: {
              solicitante: usuarioId,
              motivo: motivoLimpo,
              status: "pendente",
              dataSolicitacao: agora,
            },
          },
        },
        { session },
      );
      if (r.modifiedCount === 0) {
        throw new ErroHttp(409, "Já existe uma solicitação de cancelamento aguardando resposta.");
      }

      await Conversa.updateOne({ _id: conversa._id }, { atualizadoEm: agora }, { session });
      return Contratacao.findById(contratacao._id).session(sess(session));
    });

    res.status(201).json({
      mensagem: "Solicitação de cancelamento enviada. Aguardando resposta da outra parte.",
      contratacao: resultado ? serializarContratacao(resultado.toObject()) : null,
    });
  } catch (e) {
    responderErro(res, e);
  }
});

/* =========================================================
   PATCH /api/contratacoes/:id/cancelamento/responder
   Só a outra parte (quem NÃO solicitou) pode aceitar ou recusar.
   ========================================================= */
router.patch("/:id/cancelamento/responder", exigirLogin, async (req, res) => {
  try {
    const { id: usuarioId } = res.locals.usuario as { id: string };
    const { resposta } = (req.body ?? {}) as { resposta?: unknown };
    if (resposta !== "aceita" && resposta !== "recusada") {
      throw new ErroHttp(400, "Resposta inválida. Use 'aceita' ou 'recusada'.");
    }

    const resultado = await executarAtomico(async (session) => {
      const contratacao = await carregarParticipante(req.params.id, usuarioId, session);
      const conversa = await carregarConversa(contratacao._id, session);

      const solicitacao = contratacao.solicitacoesCancelamento.find((s) => s.status === "pendente");
      if (!solicitacao) {
        throw new ErroHttp(409, "Não há solicitação de cancelamento pendente.");
      }
      if (solicitacao.solicitante.equals(usuarioId)) {
        throw new ErroHttp(403, "Você não pode responder à sua própria solicitação.");
      }
      if (contratacao.status !== "aceita") {
        throw new ErroHttp(409, "Esta contratação não permite mais o cancelamento.");
      }

      const agora = new Date();
      if (
        resposta === "aceita" &&
        contratacao.dataInicio &&
        new Date(contratacao.dataInicio).getTime() <= agora.getTime()
      ) {
        throw new ErroHttp(409, "O serviço já começou e não pode mais ser cancelado.");
      }

      const set: Record<string, unknown> = {
        "solicitacoesCancelamento.$.status": resposta,
        "solicitacoesCancelamento.$.respondidoPor": usuarioId,
        "solicitacoesCancelamento.$.dataResposta": agora,
      };
      if (resposta === "aceita") {
        set.status = "cancelada";
        set.canceladaEm = agora;
      }

      const r = await Contratacao.updateOne(
        {
          _id: contratacao._id,
          status: "aceita",
          solicitacoesCancelamento: { $elemMatch: { _id: solicitacao._id, status: "pendente" } },
        },
        { $set: set },
        { session },
      );
      if (r.modifiedCount === 0) {
        throw new ErroHttp(409, "Esta solicitação já foi respondida.");
      }

      // Cancelamento efetivado: a conversa é encerrada (histórico preservado, sem novas interações).
      await Conversa.updateOne(
        { _id: conversa._id },
        resposta === "aceita" ? { status: "encerrada", atualizadoEm: agora } : { atualizadoEm: agora },
        { session },
      );

      return Contratacao.findById(contratacao._id).session(sess(session));
    });

    res.json({
      mensagem:
        resposta === "aceita"
          ? "Cancelamento aceito. A contratação foi cancelada."
          : "Solicitação de cancelamento recusada. A contratação continua ativa.",
      contratacao: resultado ? serializarContratacao(resultado.toObject()) : null,
    });
  } catch (e) {
    responderErro(res, e);
  }
});

export default router;
