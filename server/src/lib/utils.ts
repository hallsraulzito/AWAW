import { User } from "../models/User.js";

/*
  Funções de apoio usadas por várias rotas.
*/

// Só aceitamos imagens que passaram pelo upload do AWAW (Vercel Blob).
// Isso impede que alguém grave um link qualquer (ex.: site malicioso) como foto ou obra.
export function urlImagemValida(url: unknown): url is string {
  return (
    typeof url === "string" &&
    url.length <= 600 &&
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/\S+$/i.test(url)
  );
}

// "Marina Luz!" -> "marina-luz"
export function slugify(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "artista"
  );
}

// Endereços que já têm uma página própria no site (não podem virar slug de artista)
const SLUGS_RESERVADOS = new Set(["katz", "mazz", "novo", "editar", "perfil", "marketplace", "admin", "api"]);

// Gera um slug que ninguém usa ainda: marina-luz, marina-luz-2, marina-luz-3...
export async function gerarSlugUnico(base: string, ignorarId?: string): Promise<string> {
  const raiz = slugify(base);
  let slug = raiz;
  let n = 1;
  while (
    SLUGS_RESERVADOS.has(slug) ||
    (await User.exists({ "artista.slug": slug, ...(ignorarId ? { _id: { $ne: ignorarId } } : {}) }))
  ) {
    n += 1;
    slug = `${raiz}-${n}`;
  }
  return slug;
}

// Dados do usuário que o front guarda no navegador depois do login
export function usuarioSessao(u: any) {
  const a = u.artista || {};
  return {
    id: String(u._id ?? u.id),
    nome: u.nome,
    email: u.email,
    tipoUsuario: u.tipoUsuario,
    foto: a.fotoPerfil || u.fotoPerfil || "",
    slug: a.slug || "",
  };
}
