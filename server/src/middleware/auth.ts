import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { User } from "../models/User.js";

function segredo() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET não definido no arquivo .env");
  return s;
}

// Cria o "crachá" (token) que o front guarda depois do login
export function gerarToken(id: string, tipoUsuario: string) {
  return jwt.sign({ tipoUsuario }, segredo(), { subject: id, expiresIn: "7d" });
}

// Use em rotas que exigem login: router.put("/me", exigirLogin, ...)
// O front manda o cabeçalho:  Authorization: Bearer <token>
export function exigirLogin(req: Request, res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization;
  if (!cabecalho?.startsWith("Bearer ")) {
    return res.status(401).json({ erro: "Faça login para continuar." });
  }
  try {
    const dados = jwt.verify(cabecalho.slice(7), segredo()) as jwt.JwtPayload;
    res.locals.usuario = { id: dados.sub, tipoUsuario: dados.tipoUsuario };
    next();
  } catch {
    res.status(401).json({ erro: "Sessão inválida ou expirada." });
  }
}

// Igual ao exigirLogin, mas NÃO bloqueia quem não está logado.
// Serve para rotas públicas que mostram algo a mais para quem tem conta
// (ex.: no feed, saber se EU já curti um post).
export function loginOpcional(req: Request, res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization;
  if (cabecalho?.startsWith("Bearer ")) {
    try {
      const dados = jwt.verify(cabecalho.slice(7), segredo()) as jwt.JwtPayload;
      res.locals.usuario = { id: dados.sub, tipoUsuario: dados.tipoUsuario };
    } catch {
      /* token inválido: segue como visitante */
    }
  }
  next();
}

// Use DEPOIS do exigirLogin: só deixa passar contas de artista.
// Confere no BANCO (e não no token), porque o token guarda o tipo da conta na hora do login
// e a pessoa pode ter virado artista depois.
export async function soArtista(_req: Request, res: Response, next: NextFunction) {
  try {
    const u = await User.findById(res.locals.usuario?.id).select("tipoUsuario status").lean();
    if (!u || u.status !== "ativo" || u.tipoUsuario !== "artista") {
      return res.status(403).json({ erro: "Apenas contas de artista podem fazer isso." });
    }
    next();
  } catch (e) {
    next(e);
  }
}
