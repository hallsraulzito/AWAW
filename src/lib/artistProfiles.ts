
import { api } from "@/lib/api";

// Dados de uma obra armazenada no backend.
export type TrabalhoApi = {
  _id: string;
  titulo: string;
  descricao?: string;
  tipoTrabalho?: string;
  imagem?: string;
  video?: string;
  linkExterno?: string;
  dataPublicacao?: string;
  status?: "rascunho" | "publicado" | "arquivado";
};

// Perfil utilizado pelo frontend.
export type PerfilArtista = {
  id: string;
  nome: string;
  biografia: string;
  foto: string;
  categoria: string;
  cidade: string;
  website?: string;
  obras: ObraArtista[];
};

// Obra utilizada pelo frontend.
export type ObraArtista = {
  id: string;
  titulo: string;
  descricao: string;
  imagem: string;
  preco: number;
  categoria: string;
};

// Estrutura recebida pela API ao consultar um artista.
export type RespostaPerfilArtista = {
  artista: {
    _id: string;
    artista: {
      nomeArtistico?: string;
      biografia?: string;
      fotoPerfil?: string;
      categoriaArtistica?: string;
      cidade?: string;
      website?: string;
    };
  };
  portfolios: {
    trabalhos: TrabalhoApi[];
  }[];
};

const CHAVE_PERFIS = "awaw_artist_profiles";

// Busca os perfis armazenados localmente.
export function obterPerfisArtistasLocais(): PerfilArtista[] {
  try {
    return JSON.parse(
      localStorage.getItem(CHAVE_PERFIS) || "[]"
    ) as PerfilArtista[];
  } catch {
    return [];
  }
}

// Busca um perfil específico no armazenamento local.
export function obterPerfilArtistaLocal(
  id: string
): PerfilArtista | undefined {
  return obterPerfisArtistasLocais().find(
    (perfil) => perfil.id === id
  );
}

// Salva ou atualiza um perfil no armazenamento local.
export function salvarPerfilArtistaLocal(
  perfil: PerfilArtista
): void {
  const perfis = obterPerfisArtistasLocais();

  const indice = perfis.findIndex(
    (item) => item.id === perfil.id
  );

  if (indice >= 0) {
    perfis[indice] = perfil;
  } else {
    perfis.push(perfil);
  }

  localStorage.setItem(
    CHAVE_PERFIS,
    JSON.stringify(perfis)
  );
}

// Busca um perfil individual no backend e converte os dados.
export async function buscarPerfilArtista(
  id: string
): Promise<PerfilArtista> {
  const resposta = await api<RespostaPerfilArtista>(
    `/api/artistas/${id}`
  );

  const dadosArtista = resposta.artista.artista;

  const obras: ObraArtista[] = resposta.portfolios.flatMap(
    (portfolio) =>
      portfolio.trabalhos.map((trabalho) => ({
        id: trabalho._id,
        titulo: trabalho.titulo,
        descricao: trabalho.descricao || "",
        imagem: trabalho.imagem || "",
        preco: 0,
        categoria: trabalho.tipoTrabalho || "",
      }))
  );

  return {
    id: resposta.artista._id,
    nome: dadosArtista.nomeArtistico || "",
    biografia: dadosArtista.biografia || "",
    foto: dadosArtista.fotoPerfil || "",
    categoria: dadosArtista.categoriaArtistica || "",
    cidade: dadosArtista.cidade || "",
    website: dadosArtista.website || "",
    obras,
  };
}
