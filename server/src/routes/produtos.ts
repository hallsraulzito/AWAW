import { Router } from "express";
import mongoose from "mongoose";
import { Produto } from "../models/Produto.js";
import { exigirLogin, soArtista } from "../middleware/auth.js";
import { urlImagemValida } from "../lib/utils.js";

const router = Router();

// Campos do artista que precisamos para saber se a obra pode aparecer no marketplace
const CAMPOS_ARTISTA = "status artista.slug artista.statusPerfil";

// Formato que o front recebe (o campo "nome" do banco vira "titulo")
function formatarProduto(p: any) {
  const populado = p.artista && typeof p.artista === "object" && p.artista.status !== undefined;
  const artistaId = String(populado ? p.artista._id : p.artista);
  return {
    id: String(p._id),
    artistaId,
    artista: (populado && p.artista.artista?.slug) || artistaId, // slug do artista
    titulo: p.nome,
    descricao: p.descricao || "",
    preco: p.preco,
    imagem: p.imagem || "",
    categoria: p.categoria || "Outros",
    quantidade: p.quantidade,
    status: p.status,
    criadoEm: p.createdAt,
  };
}

// Valida os campos de uma obra. "parcial" = edição (só valida o que foi enviado).
function lerCampos(b: any, parcial: boolean): { erro?: string; dados: Record<string, unknown> } {
  const d: Record<string, unknown> = {};

  if (!parcial || b.titulo !== undefined) {
    const titulo = String(b.titulo ?? "").trim();
    if (!titulo || titulo.length > 120) return { erro: "Informe o título da obra (até 120 caracteres).", dados: d };
    d.nome = titulo;
  }
  if (b.descricao !== undefined) d.descricao = String(b.descricao).trim().slice(0, 2000);

  if (!parcial || b.preco !== undefined) {
    const bruto = b.preco;
    const preco = Number(bruto);
    if (bruto === "" || bruto === null || bruto === undefined || !Number.isFinite(preco) || preco < 0 || preco > 10_000_000) {
      return { erro: "Informe um preço válido.", dados: d };
    }
    d.preco = Math.round(preco * 100) / 100;
  }
  if (!parcial || b.imagem !== undefined) {
    if (!urlImagemValida(b.imagem)) return { erro: "Envie uma imagem da obra.", dados: d };
    d.imagem = b.imagem;
  }
  if (b.categoria !== undefined) d.categoria = String(b.categoria).trim().slice(0, 60) || "Outros";
  if (b.quantidade !== undefined) {
    const q = Number(b.quantidade);
    if (!Number.isInteger(q) || q < 0 || q > 9999) return { erro: "Quantidade inválida.", dados: d };
    d.quantidade = q;
  }
  if (b.status !== undefined) {
    if (!["ativo", "inativo"].includes(b.status)) return { erro: "Status inválido.", dados: d };
    d.status = b.status;
  }
  return { dados: d };
}

// ---------------------------------------------------------------
// GET /api/produtos  -> obras à venda no marketplace (público)
// Só aparecem obras ativas de artistas com perfil publicado.
// ---------------------------------------------------------------
router.get("/", async (req, res) => {
  try {
    const limite = Math.min(300, Number(req.query.limite) || 200);
    const filtro: Record<string, unknown> = { status: "ativo" };
    if (typeof req.query.artista === "string" && mongoose.isValidObjectId(req.query.artista)) {
      filtro.artista = req.query.artista;
    }

    const produtos = await Produto.find(filtro)
      .sort({ createdAt: -1 })
      .limit(limite)
      .populate("artista", CAMPOS_ARTISTA)
      .lean();

    const visiveis = produtos.filter((p: any) => p.artista && p.artista.status === "ativo" && p.artista.artista?.statusPerfil === "publicado");
    res.json(visiveis.map(formatarProduto));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// GET /api/produtos/meus -> todas as MINHAS obras (inclusive as ocultas)
// (fica antes de qualquer rota com :id)
router.get("/meus", exigirLogin, soArtista, async (_req, res) => {
  try {
    const produtos = await Produto.find({ artista: res.locals.usuario.id }).sort({ createdAt: -1 }).lean();
    res.json(produtos.map(formatarProduto));
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// POST /api/produtos -> publicar uma obra no marketplace
router.post("/", exigirLogin, soArtista, async (req, res) => {
  try {
    const { erro, dados } = lerCampos(req.body || {}, false);
    if (erro) return res.status(400).json({ erro });

    const total = await Produto.countDocuments({ artista: res.locals.usuario.id });
    if (total >= 200) return res.status(400).json({ erro: "Limite de 200 obras por artista atingido." });

    const produto = await Produto.create({
      quantidade: 1,
      categoria: "Outros",
      ...dados,
      artista: res.locals.usuario.id, // sempre o dono do token
      status: "ativo",
      dataPublicacao: new Date(),
    });
    res.status(201).json(formatarProduto(produto.toObject()));
  } catch (e: any) {
    if (e.name === "ValidationError") return res.status(400).json({ erro: e.message });
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// PUT /api/produtos/:id -> edita uma obra MINHA (ou oculta/mostra com status)
router.put("/:id", exigirLogin, soArtista, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ erro: "Obra não encontrada." });

    const { erro, dados } = lerCampos(req.body || {}, true);
    if (erro) return res.status(400).json({ erro });

    // O filtro { artista: meuId } garante que ninguém edita a obra de outra pessoa
    const produto = await Produto.findOneAndUpdate(
      { _id: id, artista: res.locals.usuario.id },
      { $set: dados },
      { new: true, runValidators: true },
    ).lean();
    if (!produto) return res.status(404).json({ erro: "Obra não encontrada." });
    res.json(formatarProduto(produto));
  } catch (e: any) {
    if (e.name === "ValidationError") return res.status(400).json({ erro: e.message });
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

// DELETE /api/produtos/:id -> apaga uma obra MINHA
router.delete("/:id", exigirLogin, soArtista, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ erro: "Obra não encontrada." });

    const apagado = await Produto.findOneAndDelete({ _id: id, artista: res.locals.usuario.id });
    if (!apagado) return res.status(404).json({ erro: "Obra não encontrada." });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
});

export default router;
