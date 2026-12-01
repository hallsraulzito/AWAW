import { Router } from "express";
import { User } from "../models/User.js";
import { exigirLogin, gerarToken } from "../middleware/auth.js";
import { gerarSlugUnico, urlImagemValida, usuarioSessao } from "../lib/utils.js";

const router = Router();

// Tudo aqui é sobre a PRÓPRIA conta: o id vem do token, nunca do corpo da requisição.
router.use(exigirLogin);

const primeiro = (...valores: (string | undefined | null)[]) => valores.find((v) => v) || "";

// Junta os dados da conta num formato único para o front.
// Contas de artista guardam bio/foto/cidade em "artista.*"; as demais, direto na conta.
function formatarPerfil(u: any) {
  const ehArtista = u.tipoUsuario === "artista";
  const a = u.artista || {};
  return {
    id: String(u._id),
    email: u.email,
    tipoUsuario: u.tipoUsuario as string,
    ehArtista, // <- a "tag" da conta
    nome: u.nome,
    telefone: u.telefone || "",
    biografia: primeiro(ehArtista ? a.biografia : "", u.biografia),
    fotoPerfil: primeiro(ehArtista ? a.fotoPerfil : "", u.fotoPerfil),
    cidade: primeiro(ehArtista ? a.cidade : "", u.cidade),
    estado: primeiro(ehArtista ? a.estado : "", u.estado),
    artista: ehArtista
      ? {
          slug: a.slug || "",
          nomeArtistico: a.nomeArtistico || u.nome,
          categoriaArtistica: a.categoriaArtistica || "",
          valorHora: a.valorHora ?? null,
          disponibilidade: a.disponibilidade || "disponivel",
          statusPerfil: a.statusPerfil || "publicado",
        }
      : null,
  };
}

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

// GET /api/perfil -> dados da minha conta
router.get("/", async (_req, res) => {
  try {
    const id = res.locals.usuario.id;
    const u = await User.findById(id).lean();
    if (!u) return res.status(404).json({ erro: "Conta não encontrada." });

    // Artistas antigos (criados antes do slug existir) ganham o slug na primeira visita
    if (u.tipoUsuario === "artista" && !u.artista?.slug) {
      const slug = await gerarSlugUnico(u.artista?.nomeArtistico || u.nome, id);
      await User.updateOne({ _id: id }, { $set: { "artista.slug": slug } });
      u.artista = { ...(u.artista as any), slug };
    }
    res.json(formatarPerfil(u));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// PUT /api/perfil -> edita minha conta (só os campos enviados)
router.put("/", async (req, res) => {
  try {
    const id = res.locals.usuario.id;
    const b = req.body || {};
    const eu = await User.findById(id).select("tipoUsuario").lean();
    if (!eu) return res.status(404).json({ erro: "Conta não encontrada." });
    const ehArtista = eu.tipoUsuario === "artista";

    const set: Record<string, unknown> = {};

    if (b.nome !== undefined) {
      const nome = texto(b.nome, 80);
      if (!nome) return res.status(400).json({ erro: "O nome não pode ficar vazio." });
      set.nome = nome;
    }
    if (b.telefone !== undefined) set.telefone = texto(b.telefone, 30) ?? "";

    // Campos de perfil: gravados na conta e, se for artista, também em "artista.*"
    const comuns: Record<string, string> = {};
    if (b.biografia !== undefined) comuns.biografia = texto(b.biografia, 600) ?? "";
    if (b.cidade !== undefined) comuns.cidade = texto(b.cidade, 60) ?? "";
    if (b.estado !== undefined) comuns.estado = (texto(b.estado, 2) ?? "").toUpperCase();
    if (b.fotoPerfil !== undefined) {
      if (b.fotoPerfil !== "" && !urlImagemValida(b.fotoPerfil)) {
        return res.status(400).json({ erro: "Foto inválida. Envie a imagem pelo botão de upload." });
      }
      comuns.fotoPerfil = b.fotoPerfil;
    }
    for (const [campo, valor] of Object.entries(comuns)) {
      set[campo] = valor;
      if (ehArtista) set[`artista.${campo}`] = valor;
    }

    if (ehArtista) {
      if (b.nomeArtistico !== undefined) {
        const nomeArtistico = texto(b.nomeArtistico, 60);
        if (!nomeArtistico) return res.status(400).json({ erro: "Informe seu nome artístico." });
        set["artista.nomeArtistico"] = nomeArtistico;
      }
      if (b.categoriaArtistica !== undefined) set["artista.categoriaArtistica"] = texto(b.categoriaArtistica, 60) ?? "";
      if (b.valorHora !== undefined) {
        if (b.valorHora === null || b.valorHora === "") {
          set["artista.valorHora"] = null;
        } else {
          const v = Number(b.valorHora);
          if (!Number.isFinite(v) || v < 0 || v > 1_000_000) return res.status(400).json({ erro: "Valor por hora inválido." });
          set["artista.valorHora"] = v;
        }
      }
      if (b.disponibilidade !== undefined) {
        if (!["disponivel", "ocupado", "indisponivel"].includes(b.disponibilidade)) {
          return res.status(400).json({ erro: "Disponibilidade inválida." });
        }
        set["artista.disponibilidade"] = b.disponibilidade;
      }
      // O artista só alterna entre "publicado" e "rascunho". "suspenso" é decisão da administração.
      if (b.statusPerfil !== undefined) {
        if (!["publicado", "rascunho"].includes(b.statusPerfil)) return res.status(400).json({ erro: "Status inválido." });
        const atual = await User.findById(id).select("artista.statusPerfil").lean();
        if (atual?.artista?.statusPerfil === "suspenso") {
          return res.status(403).json({ erro: "Seu perfil está suspenso. Fale com a administração." });
        }
        set["artista.statusPerfil"] = b.statusPerfil;
      }
    }

    const u = await User.findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true }).lean();
    res.json({ perfil: formatarPerfil(u), usuario: usuarioSessao(u) });
  } catch (e: any) {
    if (e.name === "ValidationError") return res.status(400).json({ erro: e.message });
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// POST /api/perfil/virar-artista -> uma conta comum (cliente) ativa o perfil de artista
router.post("/virar-artista", async (req, res) => {
  try {
    const id = res.locals.usuario.id;
    const u = await User.findById(id).lean();
    if (!u) return res.status(404).json({ erro: "Conta não encontrada." });
    if (u.tipoUsuario === "artista") return res.json({ perfil: formatarPerfil(u), usuario: usuarioSessao(u) });
    if (u.tipoUsuario !== "cliente") {
      return res.status(400).json({ erro: "Apenas contas pessoais podem ativar o perfil de artista." });
    }

    const nomeArtistico = texto(req.body?.nomeArtistico, 60) || u.nome;
    const categoriaArtistica = texto(req.body?.categoriaArtistica, 60) ?? "";
    const slug = await gerarSlugUnico(nomeArtistico, id);

    const atualizado = await User.findByIdAndUpdate(
      id,
      {
        $set: {
          tipoUsuario: "artista",
          artista: {
            nomeArtistico,
            slug,
            categoriaArtistica,
            biografia: u.biografia || "",
            fotoPerfil: u.fotoPerfil || "",
            cidade: u.cidade || "",
            estado: u.estado || "",
          },
        },
      },
      { new: true, runValidators: true },
    ).lean();

    // O token guarda o tipo da conta, então devolvemos um novo já como "artista"
    res.json({
      token: gerarToken(id, "artista"),
      perfil: formatarPerfil(atualizado),
      usuario: usuarioSessao(atualizado),
    });
  } catch (e: any) {
    if (e.name === "ValidationError") return res.status(400).json({ erro: e.message });
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

export default router;
