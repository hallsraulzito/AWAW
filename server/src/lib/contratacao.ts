import mongoose from "mongoose";
import type { ClientSession } from "mongoose";
import type { Response } from "express";
import { ErroHttp } from "./regras.js";

// Regras puras (datas, validação, cancelamento) ficam em regras.ts.
export * from "./regras.js";

// Converte qualquer erro em uma resposta HTTP adequada.
export function responderErro(res: Response, e: unknown) {
  if (e instanceof ErroHttp) {
    return res.status(e.status).json({ erro: e.message });
  }
  const erro = e as { code?: number; name?: string; message?: string };
  if (erro?.code === 11000) {
    return res
      .status(409)
      .json({ erro: "Registro duplicado ou conflito com outra operação em andamento." });
  }
  if (erro?.name === "ValidationError") {
    return res.status(400).json({ erro: "Dados inválidos." });
  }
  if (erro?.name === "CastError") {
    return res.status(400).json({ erro: "Identificador inválido." });
  }
  console.error(e);
  return res.status(500).json({ erro: "Erro interno do servidor." });
}

/* =========================================================
   Transações MongoDB (só se o ambiente suportar)
   ========================================================= */
let suporteTransacao: boolean | null = null;

// Transações exigem replica set (Atlas) ou mongos. Em MongoDB standalone, não.
export async function ambienteSuportaTransacao(): Promise<boolean> {
  if (suporteTransacao !== null) return suporteTransacao;
  try {
    const db = mongoose.connection.db;
    if (!db) return false;
    const info = (await db.admin().command({ hello: 1 })) as {
      setName?: string;
      msg?: string;
    };
    suporteTransacao = Boolean(info.setName) || info.msg === "isdbgrid";
  } catch {
    suporteTransacao = false;
  }
  return suporteTransacao;
}

export function reiniciarDeteccaoTransacao() {
  suporteTransacao = null;
}

/*
  Executa o trabalho dentro de uma transação quando possível.
  A função pode ser executada mais de uma vez (retentativa de erro transitório),
  então ela deve ler os dados dentro dela mesma.
  Sem suporte a transação, executa direto (session = undefined).
*/
export async function executarAtomico<T>(
  trabalho: (session: ClientSession | undefined) => Promise<T>,
): Promise<T> {
  if (!(await ambienteSuportaTransacao())) return trabalho(undefined);

  const session = await mongoose.startSession();
  try {
    let resultado: T | undefined;
    await session.withTransaction(async () => {
      resultado = await trabalho(session);
    });
    return resultado as T;
  } finally {
    await session.endSession();
  }
}

/* =========================================================
   Dados públicos de usuário (nunca expor e-mail, telefone, CPF, etc.)
   ========================================================= */
export function usuarioPublico(u: any) {
  if (!u) return null;
  return {
    id: String(u._id),
    nome: u.artista?.nomeArtistico || u.empresa?.nomeFantasia || u.nome,
    tipoUsuario: u.tipoUsuario,
    foto: u.artista?.fotoPerfil || u.empresa?.logo || "",
  };
}

export const CAMPOS_USUARIO_PUBLICO =
  "nome tipoUsuario artista.nomeArtistico artista.fotoPerfil empresa.nomeFantasia empresa.logo";
