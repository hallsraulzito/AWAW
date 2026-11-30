import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Portfolio } from "../models/Portfolio.js";
import { exigirLogin, loginOpcional } from "../middleware/auth.js";

const router = Router();

// GET /api/artistas?categoria=Pintura&cidade=Santos&pagina=1&limite=12
router.get("/", async (req, res) => {
  try {
    const pagina = Math.max(1, Number(req.query.pagina) || 1);
    const limite = Math.min(50, Number(req.query.limite) || 12);

    const filtro: Record<string, unknown> = {
      tipoUsuario: "artista",
      status: "ativo",
      "artista.statusPerfil": "publicado",
    };

    if (typeof req.query.categoria === "string")
      filtro["artista.categoriaArtistica"] = req.query.categoria;

    if (typeof req.query.cidade === "string")
      filtro["artista.cidade"] = req.query.cidade;

    const [artistas, total] = await Promise.all([
      User.find(filtro)
        .select("artista")
        .sort({ "artista.nomeArtistico": 1 })
        .skip((pagina - 1) * limite)
        .limit(limite)
        .lean(),
      User.countDocuments(filtro),
    ]);

    res.json({ artistas, total, pagina, limite });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// GET /api/artistas/sugestoes
router.get("/sugestoes", loginOpcional, async (_req, res) => {
  try {
    const meuId: string | undefined = res.locals.usuario?.id;
    const excluir: unknown[] = meuId ? [meuId] : [];

    if (meuId) {
      const eu = await User.findById(meuId).select("seguindo").lean();
      excluir.push(...(eu?.seguindo || []));
    }

    const artistas = await User.aggregate([
      {
        $match: {
          tipoUsuario: "artista",
          status: "ativo",
          "artista.statusPerfil": "publicado",
          _id: { $nin: excluir },
        },
      },
      { $sample: { size: 5 } },
      { $project: { artista: 1 } },
    ]);

    res.json(
      artistas.map((a) => ({
        id: String(a._id),
        nome: a.artista.nomeArtistico,
        categoria: a.artista.categoriaArtistica || "",
        foto: a.artista.fotoPerfil || null,
      })),
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// POST /api/artistas/:id/seguir
router.post("/:id/seguir", exigirLogin, async (req, res) => {
  try {
    const { id } = req.params;
    const meuId = res.locals.usuario.id;

    if (!mongoose.isValidObjectId(id) || !(await User.exists({ _id: id }))) {
      return res.status(404).json({ erro: "Usuário não encontrado." });
    }

    if (id === meuId)
      return res.status(400).json({
        erro: "Você não pode seguir a si mesmo.",
      });

    const jaSegue = await User.exists({
      _id: meuId,
      seguindo: id,
    });

    await User.updateOne(
      { _id: meuId },
      jaSegue ? { $pull: { seguindo: id } } : { $addToSet: { seguindo: id } },
    );

    res.json({ seguindo: !jaSegue });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// GET /api/artistas/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id))
      return res.status(404).json({
        erro: "Artista não encontrado.",
      });

    const artista = await User.findOne({
      _id: id,
      tipoUsuario: "artista",
    })
      .select("artista")
      .lean();

    if (!artista)
      return res.status(404).json({
        erro: "Artista não encontrado.",
      });

    const portfolios = await Portfolio.find({ artista: id }).lean();

    const publicos = portfolios.map((p) => ({
      ...p,
      trabalhos: p.trabalhos.filter((t) => t.status === "publicado"),
    }));

    res.json({ artista, portfolios: publicos });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// PUT /api/artistas/me
router.put("/me", exigirLogin, async (req, res) => {
  try {
    const { id, tipoUsuario } = res.locals.usuario;

    if (tipoUsuario !== "artista")
      return res.status(403).json({
        erro: "Apenas artistas.",
      });

    const permitidos = [
      "nomeArtistico",
      "biografia",
      "dataNascimento",
      "cidade",
      "estado",
      "fotoPerfil",
      "website",
      "categoriaArtistica",
      "valorHora",
      "disponibilidade",
    ];

    const alteracoes: Record<string, unknown> = {};

    for (const campo of permitidos) {
      if (req.body[campo] !== undefined) {
        alteracoes[`artista.${campo}`] = req.body[campo];
      }
    }

    const atualizado = await User.findByIdAndUpdate(
      id,
      { $set: alteracoes },
      { new: true, runValidators: true },
    )
      .select("artista")
      .lean();

    res.json(atualizado);
  } catch (e: any) {
    if (e.name === "ValidationError")
      return res.status(400).json({ erro: e.message });

    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// POST /api/artistas/me/obras
router.post("/me/obras", exigirLogin, async (req, res) => {
  try {
    const { id, tipoUsuario } = res.locals.usuario;

    if (tipoUsuario !== "artista")
      return res.status(403).json({
        erro: "Apenas artistas.",
      });

    const { titulo, descricao, imagem, tipoTrabalho, preco } = req.body;

    // Validação do título
    if (typeof titulo !== "string" || titulo.trim() === "") {
      return res.status(400).json({
        erro: "O título da obra é obrigatório.",
      });
    }

    // Validação do tipo de trabalho
    if (typeof tipoTrabalho !== "string" || tipoTrabalho.trim() === "") {
      return res.status(400).json({
        erro: "O tipo de trabalho é obrigatório.",
      });
    }

    // Validação do preço (opcional)
    let precoFinal: number | null = null;

    if (preco !== undefined && preco !== null && preco !== "") {
      const precoNumerico = Number(preco);

      if (!Number.isFinite(precoNumerico) || precoNumerico < 0) {
        return res.status(400).json({
          erro: "O preço deve ser um número válido e não negativo.",
        });
      }

      precoFinal = precoNumerico;
    }

    const novoTrabalho = {
      titulo: titulo.trim(),
      descricao,
      imagem,
      tipoTrabalho: tipoTrabalho.trim(),
      preco: precoFinal,
      status: "publicado",
    };

    const portfolio = await Portfolio.findOneAndUpdate(
      { artista: id },
      { $push: { trabalhos: novoTrabalho } },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    ).lean();

    res.status(201).json(portfolio);
  } catch (e: any) {
    if (e.name === "ValidationError")
      return res.status(400).json({ erro: e.message });

    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

export default router;
