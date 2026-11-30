import { Router } from "express";
import mongoose from "mongoose";
import type { ClientSession } from "mongoose";
import { Proposta } from "../models/Proposta.js";
import { Conversa } from "../models/Conversa.js";
import { Contratacao } from "../models/Contratacao.js";
import { exigirLogin } from "../middleware/auth.js";
import {
  ErroHttp,
  executarAtomico,
  instantesDaProposta,
  responderErro,
  validarDadosProposta,
} from "../lib/contratacao.js";

const conversaRouter = Router();
const propostaRouter = Router();

const sess = (s: ClientSession | undefined) => s ?? null;

// Garante que contratação, conversa e proposta pertencem aos mesmos dois participantes.
function validarParticipantes(
  contratacao: { artista: mongoose.Types.ObjectId; contratante: mongoose.Types.ObjectId },
  conversa: { artista: mongoose.Types.ObjectId; usuario: mongoose.Types.ObjectId },
) {
  if (
    !contratacao.artista.equals(conversa.artista) ||
    !contratacao.contratante.equals(conversa.usuario)
  ) {
    throw new ErroHttp(403, "A contratação não corresponde aos participantes da conversa.");
  }
}

// POST /api/conversas/:id/propostas
conversaRouter.post("/:id/propostas", exigirLogin, async (req, res) => {
  try {
    const { id } = req.params;
    const { id: usuarioId } = res.locals.usuario;

    // Verifica se a conversa existe e se o usuário tem permissão para enviar uma proposta
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ erro: "Conversa não encontrada." });
    }

    const proposta = await executarAtomico(async (session) => {
      const conversa = await Conversa.findOne({
        _id: id,
        $or: [{ artista: usuarioId }, { usuario: usuarioId }],
      }).session(sess(session));
      if (!conversa) throw new ErroHttp(404, "Conversa não encontrada.");
      if (conversa.status !== "ativa") {
        throw new ErroHttp(403, "Esta conversa está encerrada.");
      }

      const contratacao = await Contratacao.findById(conversa.contratacao).session(sess(session));
      if (!contratacao) throw new ErroHttp(404, "Contratação não encontrada.");
      if (["aceita", "em_andamento", "concluida", "cancelada"].includes(contratacao.status)) {
        throw new ErroHttp(403, "Esta contratação não aceita novas propostas.");
      }
      validarParticipantes(contratacao, conversa);

      // Verifica se já existe uma proposta pendente para esta contratação
      const propostaPendente = await Proposta.findOne({
        contratacao: contratacao._id,
        status: "pendente",
      }).session(sess(session));
      if (propostaPendente) {
        throw new ErroHttp(409, "Já existe uma proposta pendente nesta contratação.");
      }

      const destinatario =
        conversa.artista.toString() === usuarioId ? conversa.usuario : conversa.artista;

      // Valida os campos da proposta (valor, descrição, pagamento, datas e horários)
      const dados = validarDadosProposta(req.body);

      // Cria a proposta no banco (o índice único parcial impede duas pendentes)
      const [nova] = await Proposta.create(
        [{ contratacao: contratacao._id, remetente: usuarioId, destinatario, ...dados }],
        session ? { session } : {},
      );

      // Uma nova proposta depois de uma recusa reabre a negociação.
      if (contratacao.status !== "solicitada") {
        await Contratacao.updateOne(
          { _id: contratacao._id },
          { status: "solicitada" },
          { session },
        );
      }

      // Atualiza a data da última atividade da conversa
      await Conversa.updateOne({ _id: conversa._id }, { atualizadoEm: new Date() }, { session });

      return nova;
    });

    // Retorna a proposta criada
    return res.status(201).json({
      mensagem: "Proposta enviada com sucesso.",
      proposta,
    });
  } catch (e) {
    if ((e as { code?: number })?.code === 11000) {
      return res.status(409).json({
        erro: "Já existe uma proposta pendente nesta contratação.",
      });
    }
    return responderErro(res, e);
  }
});

// PATCH /api/propostas/:id/responder
propostaRouter.patch("/:id/responder", exigirLogin, async (req, res) => {
  try {
    const { id } = req.params;
    const { id: usuarioId } = res.locals.usuario;

    // Verifica se a proposta existe e se o usuário tem permissão para respondê-la
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ erro: "Proposta não encontrada." });
    }

    // Valida a resposta
    const { resposta } = req.body ?? {};
    if (resposta !== "aceita" && resposta !== "recusada") {
      return res.status(400).json({
        erro: "Resposta inválida. Use 'aceita' ou 'recusada'.",
      });
    }

    const propostaAtualizada = await executarAtomico(async (session) => {
      const proposta = await Proposta.findById(id).session(sess(session));
      if (!proposta) throw new ErroHttp(404, "Proposta não encontrada.");

      // Somente o destinatário responde (404 para quem não participa, 403 para os demais)
      if (!proposta.destinatario.equals(usuarioId)) {
        throw new ErroHttp(403, "Você não tem permissão para responder a esta proposta.");
      }

      // Verifica se a proposta ainda está pendente
      if (proposta.status !== "pendente") {
        throw new ErroHttp(409, "Esta proposta não está mais pendente.");
      }

      const contratacao = await Contratacao.findById(proposta.contratacao).session(sess(session));
      if (!contratacao) throw new ErroHttp(404, "Contratação não encontrada.");

      const conversa = await Conversa.findOne({ contratacao: contratacao._id }).session(
        sess(session),
      );
      if (!conversa) throw new ErroHttp(404, "Conversa não encontrada.");

      validarParticipantes(contratacao, conversa);

      if (
        !(
          (proposta.remetente.equals(conversa.artista) &&
            proposta.destinatario.equals(conversa.usuario)) ||
          (proposta.remetente.equals(conversa.usuario) &&
            proposta.destinatario.equals(conversa.artista))
        )
      ) {
        throw new ErroHttp(403, "A proposta não corresponde aos participantes da conversa.");
      }

      if (conversa.status !== "ativa") {
        throw new ErroHttp(403, "Esta conversa está encerrada.");
      }

      // Verifica se a contratação permite novas respostas
      if (contratacao.status !== "solicitada" && contratacao.status !== "recusada") {
        throw new ErroHttp(409, "Esta contratação não permite novas respostas.");
      }

      // Reivindica a proposta de forma atômica: se outra requisição respondeu antes, falha.
      const reivindicada = await Proposta.findOneAndUpdate(
        { _id: proposta._id, status: "pendente", destinatario: usuarioId },
        { status: resposta },
        { new: true, session },
      );
      if (!reivindicada) throw new ErroHttp(409, "Esta proposta não está mais pendente.");

      // Atualiza a contratação de acordo com a resposta
      const atualizacao: Record<string, unknown> = {
        status: resposta === "aceita" ? "aceita" : "recusada",
      };
      if (resposta === "aceita") {
        // A contratação passa a refletir os termos da proposta aceita.
        const { inicio, fim } = instantesDaProposta(reivindicada);
        atualizacao.valor = reivindicada.valor;
        atualizacao.formaPagamento = reivindicada.formaPagamento;
        atualizacao.dataInicio = inicio ?? null;
        atualizacao.dataFim = fim ?? null;
        if (contratacao.evento) {
          atualizacao["evento.dataEvento"] = reivindicada.dataServico ?? null;
          atualizacao["evento.horaInicio"] = reivindicada.horaInicio ?? null;
          atualizacao["evento.horaFim"] = reivindicada.horaFim ?? null;
        }
      }
      await Contratacao.updateOne({ _id: contratacao._id }, { $set: atualizacao }, { session });

      await Conversa.updateOne({ _id: conversa._id }, { atualizadoEm: new Date() }, { session });

      return reivindicada;
    });

    return res.json({
      mensagem: `Proposta ${resposta} com sucesso.`,
      proposta: propostaAtualizada,
    });
  } catch (e) {
    return responderErro(res, e);
  }
});

// POST /api/propostas/:id/contraproposta
propostaRouter.post("/:id/contraproposta", exigirLogin, async (req, res) => {
  try {
    const { id } = req.params;
    const { id: usuarioId } = res.locals.usuario;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ erro: "Proposta não encontrada." });
    }

    const novaProposta = await executarAtomico(async (session) => {
      // Verifica se a proposta existe e se o usuário tem permissão para enviar uma contraproposta
      const proposta = await Proposta.findById(id).session(sess(session));
      if (!proposta) throw new ErroHttp(404, "Proposta não encontrada.");

      // Verifica se o usuário logado é o destinatário da proposta
      if (!proposta.destinatario.equals(usuarioId)) {
        throw new ErroHttp(403, "Você não tem permissão para enviar uma contraproposta.");
      }

      // Verifica se a proposta ainda está pendente
      if (proposta.status !== "pendente") {
        throw new ErroHttp(409, "Esta proposta não está mais pendente.");
      }

      const contratacao = await Contratacao.findById(proposta.contratacao).session(sess(session));
      if (!contratacao) throw new ErroHttp(404, "Contratação não encontrada.");

      if (contratacao.status !== "solicitada" && contratacao.status !== "recusada") {
        throw new ErroHttp(409, "Esta contratação não aceita contrapropostas.");
      }

      const conversa = await Conversa.findOne({ contratacao: proposta.contratacao }).session(
        sess(session),
      );
      if (!conversa) throw new ErroHttp(404, "Conversa não encontrada.");

      validarParticipantes(contratacao, conversa);

      if (
        !(
          (proposta.remetente.equals(conversa.artista) &&
            proposta.destinatario.equals(conversa.usuario)) ||
          (proposta.remetente.equals(conversa.usuario) &&
            proposta.destinatario.equals(conversa.artista))
        )
      ) {
        throw new ErroHttp(403, "A proposta não corresponde aos participantes da conversa.");
      }

      if (conversa.status !== "ativa") {
        throw new ErroHttp(403, "Esta conversa está encerrada.");
      }

      // Valida os dados da contraproposta antes de alterar qualquer coisa
      const dados = validarDadosProposta(req.body);

      // Marca a proposta original como substituída (preservando seus dados e o histórico).
      // A condição de status impede que duas contrapropostas simultâneas substituam a mesma.
      const substituida = await Proposta.findOneAndUpdate(
        { _id: proposta._id, status: "pendente", destinatario: usuarioId },
        { status: "substituida" },
        { new: true, session },
      );
      if (!substituida) throw new ErroHttp(409, "Esta proposta não está mais pendente.");

      try {
        // Remetente e destinatário se invertem na contraproposta
        const [criada] = await Proposta.create(
          [
            {
              contratacao: proposta.contratacao,
              remetente: proposta.destinatario,
              destinatario: proposta.remetente,
              ...dados,
            },
          ],
          session ? { session } : {},
        );

        // A contratação volta a aguardar a resposta da contraproposta
        await Contratacao.updateOne({ _id: contratacao._id }, { status: "solicitada" }, { session });

        // Atualiza a data da última atividade da conversa
        await Conversa.updateOne({ _id: conversa._id }, { atualizadoEm: new Date() }, { session });

        return criada;
      } catch (erro) {
        // Sem transação: restaura a proposta original para não deixar a negociação sem pendente.
        if (!session) {
          await Proposta.updateOne({ _id: proposta._id }, { status: "pendente" });
        }
        throw erro;
      }
    });

    return res.status(201).json({
      mensagem: "Contraproposta enviada com sucesso.",
      proposta: novaProposta,
    });
  } catch (e) {
    if ((e as { code?: number })?.code === 11000) {
      return res.status(409).json({
        erro: "Já existe uma proposta pendente nesta contratação.",
      });
    }
    return responderErro(res, e);
  }
});

export { conversaRouter, propostaRouter };
