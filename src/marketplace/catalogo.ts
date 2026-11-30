/*
  CATÁLOGO DO MARKETPLACE
  ----------------------------------------------------------------------
  Esta é a ÚNICA fonte de dados do marketplace. As três telas usam isto:
    - /marketplace                       -> marketplace geral (todos os artistas)
    - /<artista>/marketplace             -> marketplace de um artista
    - /marketplace/<id-da-obra>          -> página da obra

  Hoje os dados ficam aqui no código. As funções no final do arquivo
  são o ponto de troca para a futura integração com o MongoDB.

  COMO ADICIONAR UM ARTISTA
    1) Coloque um objeto em ARTISTAS.
    2) Adicione os produtos dele em PRODUTOS.
*/
import { obras as obrasKatz } from "@/Katz/Obras.ts";
import {
  obterPerfisArtistasLocais,
  obterPerfilArtistaLocal,
} from "@/lib/artistProfiles";

export interface ArtistaMkt {
  slug: string;
  nome: string;
  funcao: string;
  categoria: string;
  cidade: string;
  foto: string;
  bio: string;
  perfil: string;
}

export interface ProdutoMkt {
  id: string;
  artista: string;
  titulo: string;
  descricao: string;
  preco: number;
  imagem: string;
  categoria: string;
}

export type Ordem = "padrao" | "menor-preco" | "maior-preco" | "nome";

export interface Filtros {
  q?: string;
  artista?: string;
  categoria?: string;
  min?: number;
  max?: number;
  ordem?: Ordem;
}

// ---------------------------------------------------------------------
// ARTISTAS
// ---------------------------------------------------------------------
export const ARTISTAS: ArtistaMkt[] = [
  {
    slug: "katz",
    nome: "Katz",
    funcao: "Artista visual",
    categoria: "Desenho & Ilustração",
    cidade: "Peruíbe-SP",
    foto: "/img/Katz/Retrato Kat (2).jpeg",
    bio: "Artista que transforma moda, arte e criatividade em traços, formas e ideias, dando vida a inspirações através de desenhos, croquis e projetos visuais.",
    perfil: "/katz",
  },
  {
    slug: "mazz",
    nome: "Mazz",
    funcao: "Cantor & Compositor",
    categoria: "Música & Composição",
    cidade: "Peruíbe-SP",
    foto: "/img/Mazz/Retrato Mazz.jpg",
    bio: "Artista com várias composições envolvendo poemas e músicas, abordando temas como amor, desilusão, superação e reflexões internas.",
    perfil: "/mazz",
  },
];

// ---------------------------------------------------------------------
// PRODUTOS
// ---------------------------------------------------------------------

// "R$ 5.500,00" -> 5500
function precoParaNumero(texto: string): number {
  const n = Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// Katz: montado a partir de src/Katz/Obras.ts.
const produtosKatz: ProdutoMkt[] = Object.entries(obrasKatz).map(
  ([chave, obra]) => {
    const numero = Number(chave.replace("obra", ""));

    return {
      id: `katz-${chave}`,
      artista: "katz",
      titulo: obra.titulo || `Obra ${numero}`,
      descricao:
        obra.descricao ||
        "Obra autoral de Katz. Fale com a artista para saber técnica, dimensões e disponibilidade.",
      preco: precoParaNumero(obra.preco),
      imagem: `/img/Katz/obra ${numero}.jpeg`,
      categoria: "Desenho & Ilustração",
    };
  },
);

// Mazz: ainda não tem obras à venda cadastradas.
const produtosMazz: ProdutoMkt[] = [];

export const PRODUTOS: ProdutoMkt[] = [...produtosKatz, ...produtosMazz];

// ---------------------------------------------------------------------
// FUNÇÕES DE CONSULTA
// ---------------------------------------------------------------------
const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function formatarPreco(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function obterArtista(slug: string): ArtistaMkt | undefined {
  const conhecido = ARTISTAS.find((artista) => artista.slug === slug);

  if (conhecido) return conhecido;

  const perfil = obterPerfilArtistaLocal(slug);

  return perfil
    ? {
        slug: perfil.id,
        nome: perfil.nome,
        funcao: "Artista independente",
        categoria: perfil.categoria || "Arte",
        cidade: perfil.cidade || "",
        foto: perfil.foto || "",
        bio: perfil.biografia || "",
        perfil: `/artist/${perfil.id}`,
      }
    : undefined;
}

export function obterProduto(id: string): ProdutoMkt | undefined {
  return listarTodosProdutos().find((produto) => produto.id === id);
}

function listarTodosProdutos(): ProdutoMkt[] {
  const produtosComunidade: ProdutoMkt[] = obterPerfisArtistasLocais().flatMap(
    (perfil) =>
      perfil.obras.map((obra) => ({
        id: obra.id,
        artista: perfil.id,
        titulo: obra.titulo,
        descricao: obra.descricao,
        preco: obra.preco,
        imagem: obra.imagem,
        categoria: obra.categoria,
      })),
  );

  return [...PRODUTOS, ...produtosComunidade];
}

export function listarArtistas(): ArtistaMkt[] {
  const artistasComunidade: ArtistaMkt[] = obterPerfisArtistasLocais().map(
    (perfil) => ({
      slug: perfil.id,
      nome: perfil.nome,
      funcao: "Artista independente",
      categoria: perfil.categoria || "Arte",
      cidade: perfil.cidade || "",
      foto: perfil.foto || "",
      bio: perfil.biografia || "",
      perfil: `/artist/${perfil.id}`,
    }),
  );

  return [...ARTISTAS, ...artistasComunidade];
}

export function listarCategorias(): string[] {
  return [
    ...new Set(listarTodosProdutos().map((produto) => produto.categoria)),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function listarProdutos(filtros: Filtros = {}): ProdutoMkt[] {
  const termo = filtros.q ? normalizar(filtros.q.trim()) : "";

  const lista = listarTodosProdutos().filter((produto) => {
    if (filtros.artista && produto.artista !== filtros.artista) {
      return false;
    }

    if (filtros.categoria && produto.categoria !== filtros.categoria) {
      return false;
    }

    if (filtros.min !== undefined && produto.preco < filtros.min) {
      return false;
    }

    if (filtros.max !== undefined && produto.preco > filtros.max) {
      return false;
    }

    if (termo) {
      const artista = obterArtista(produto.artista);
      const texto = normalizar(
        `${produto.titulo} ${produto.descricao} ${produto.categoria} ${artista?.nome ?? ""}`,
      );

      if (!texto.includes(termo)) return false;
    }

    return true;
  });

  switch (filtros.ordem) {
    case "menor-preco":
      return [...lista].sort((a, b) => a.preco - b.preco);

    case "maior-preco":
      return [...lista].sort((a, b) => b.preco - a.preco);

    case "nome":
      return [...lista].sort((a, b) =>
        a.titulo.localeCompare(b.titulo, "pt-BR"),
      );

    default:
      return lista;
  }
}
