/*
  CATÁLOGO DO MARKETPLACE
  ----------------------------------------------------------------------
  O marketplace junta DUAS fontes:
    1) Artistas FIXOS (Katz e Mazz): têm página própria e suas obras estão neste arquivo.
    2) Artistas CADASTRADOS na plataforma: vêm do MongoDB pela API
       (GET /api/artistas e GET /api/produtos). Cada artista publica as próprias
       obras na área "Meu perfil > Minhas obras".

  Telas que usam isto:
    /marketplace                          marketplace geral
    /katz/marketplace                     marketplace de um artista fixo
    /artista/<slug>/marketplace           marketplace de um artista cadastrado
    /marketplace/<id-da-obra>             página da obra
*/
import { obras as obrasKatz } from "@/Katz/Obras.ts";
import { api } from "@/lib/api";

export interface ArtistaMkt {
  slug: string;
  nome: string;
  funcao: string; // ex.: "Artista visual"
  categoria: string;
  cidade: string;
  foto: string | null;
  bio: string;
  perfil: string; // rota do perfil (só artistas fixos; os demais usam /artista/<slug>)
  fixo: boolean; // true = Katz/Mazz (páginas próprias)
}

export interface ProdutoMkt {
  id: string; // único em todo o marketplace
  artista: string; // slug do artista
  titulo: string;
  descricao: string;
  preco: number; // em reais
  imagem: string;
  categoria: string;
}

export interface Catalogo {
  artistas: ArtistaMkt[];
  produtos: ProdutoMkt[];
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
// 1) ARTISTAS E OBRAS FIXAS
// ---------------------------------------------------------------------
export const ARTISTAS_FIXOS: ArtistaMkt[] = [
  {
    slug: "katz",
    nome: "Katz",
    funcao: "Artista visual",
    categoria: "Desenho & Ilustração",
    cidade: "Peruíbe-SP",
    foto: "/img/Katz/Retrato Kat (2).jpeg",
    bio: "Artista que transforma moda, arte e criatividade em traços, formas e ideias, dando vida a inspirações através de desenhos, croquis e projetos visuais.",
    perfil: "/katz",
    fixo: true,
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
    fixo: true,
  },
];

// "R$ 5.500,00" -> 5500
function precoParaNumero(texto: string): number {
  const n = Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// Katz: montado a partir de src/Katz/Obras.ts (a mesma fonte da página de cada obra).
// Para mudar título, descrição ou preço de uma obra, edite lá.
const produtosKatz: ProdutoMkt[] = Object.entries(obrasKatz).map(([chave, obra]) => {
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
});

// Mazz: ainda não tem obras à venda cadastradas. Quando tiver, adicione aqui, por exemplo:
//   { id: "mazz-1", artista: "mazz", titulo: "Nome da composição", descricao: "...",
//     preco: 150, imagem: "/img/Mazz/capa-1.jpg", categoria: "Música & Composição" },
const produtosMazz: ProdutoMkt[] = [];

export const PRODUTOS_FIXOS: ProdutoMkt[] = [...produtosKatz, ...produtosMazz];

export const CATALOGO_FIXO: Catalogo = { artistas: ARTISTAS_FIXOS, produtos: PRODUTOS_FIXOS };

// ---------------------------------------------------------------------
// 2) ARTISTAS E OBRAS DO BANCO (API)
// ---------------------------------------------------------------------
interface ArtistaApi {
  slug: string;
  nome: string;
  categoria: string;
  foto: string | null;
  bio: string;
  cidade: string;
  estado: string;
}

interface ProdutoApi {
  id: string;
  artista: string; // slug
  titulo: string;
  descricao: string;
  preco: number;
  imagem: string;
  categoria: string;
}

const paraArtista = (a: ArtistaApi): ArtistaMkt => ({
  slug: a.slug,
  nome: a.nome,
  funcao: a.categoria || "Artista",
  categoria: a.categoria,
  cidade: [a.cidade, a.estado].filter(Boolean).join("-"),
  foto: a.foto,
  bio: a.bio,
  perfil: `/artista/${a.slug}`,
  fixo: false,
});

const paraProduto = (p: ProdutoApi): ProdutoMkt => ({
  id: p.id,
  artista: p.artista,
  titulo: p.titulo,
  descricao: p.descricao || "Obra autoral. Fale com o artista para saber técnica, dimensões e disponibilidade.",
  preco: p.preco,
  imagem: p.imagem,
  categoria: p.categoria,
});

// Guarda o resultado por 30 segundos para não pedir ao servidor a cada tela.
let cache: { quando: number; promessa: Promise<Catalogo> } | null = null;

// Busca o catálogo completo (fixos + banco). Nunca dá erro: se a API falhar,
// o marketplace continua funcionando com os artistas fixos.
export function carregarCatalogo(forcar = false): Promise<Catalogo> {
  if (!forcar && cache && Date.now() - cache.quando < 30_000) return cache.promessa;

  const promessa = (async (): Promise<Catalogo> => {
    try {
      const [respostaArtistas, respostaProdutos] = await Promise.all([
        api<{ artistas: ArtistaApi[] }>("/api/artistas?limite=200"),
        api<ProdutoApi[]>("/api/produtos"),
      ]);
      const dinamicos = respostaArtistas.artistas
        .filter((a) => !ARTISTAS_FIXOS.some((f) => f.slug === a.slug))
        .map(paraArtista);
      const slugs = new Set(dinamicos.map((a) => a.slug));
      const produtosBanco = respostaProdutos.filter((p) => slugs.has(p.artista)).map(paraProduto);

      return {
        artistas: [...ARTISTAS_FIXOS, ...dinamicos],
        produtos: [...PRODUTOS_FIXOS, ...produtosBanco],
      };
    } catch {
      return CATALOGO_FIXO;
    }
  })();

  cache = { quando: Date.now(), promessa };
  return promessa;
}

// ---------------------------------------------------------------------
// FUNÇÕES DE CONSULTA (trabalham sobre um catálogo já carregado)
// ---------------------------------------------------------------------
const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function formatarPreco(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const acharArtista = (c: Catalogo, slug: string) => c.artistas.find((a) => a.slug === slug);
export const acharProduto = (c: Catalogo, id: string) => c.produtos.find((p) => p.id === id);

// Endereços: artistas fixos têm página própria (/katz); os cadastrados usam /artista/<slug>
export const rotaPerfil = (a: ArtistaMkt) => (a.fixo ? a.perfil : `/artista/${a.slug}`);
export const rotaMarketplace = (a: ArtistaMkt) => `${a.fixo ? `/${a.slug}` : `/artista/${a.slug}`}/marketplace`;

export function listarCategorias(produtos: ProdutoMkt[]): string[] {
  return [...new Set(produtos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function filtrarProdutos(catalogo: Catalogo, filtros: Filtros = {}): ProdutoMkt[] {
  const termo = filtros.q ? normalizar(filtros.q.trim()) : "";

  const lista = catalogo.produtos.filter((p) => {
    if (filtros.artista && p.artista !== filtros.artista) return false;
    if (filtros.categoria && p.categoria !== filtros.categoria) return false;
    if (filtros.min !== undefined && p.preco < filtros.min) return false;
    if (filtros.max !== undefined && p.preco > filtros.max) return false;
    if (termo) {
      const artista = acharArtista(catalogo, p.artista);
      const texto = normalizar(`${p.titulo} ${p.descricao} ${p.categoria} ${artista?.nome ?? ""}`);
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
      return [...lista].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
    default:
      return lista;
  }
}
