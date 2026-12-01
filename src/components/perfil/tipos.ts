// Formato dos dados que a API devolve para a área de perfil

export interface PerfilDados {
  id: string
  email: string
  tipoUsuario: "artista" | "cliente" | "empresa" | "admin"
  ehArtista: boolean // a "tag" da conta
  nome: string
  telefone: string
  biografia: string
  fotoPerfil: string
  cidade: string
  estado: string
  artista: {
    slug: string
    nomeArtistico: string
    categoriaArtistica: string
    valorHora: number | null
    disponibilidade: "disponivel" | "ocupado" | "indisponivel"
    statusPerfil: "rascunho" | "publicado" | "suspenso"
  } | null
}

export interface ObraMinha {
  id: string
  titulo: string
  descricao: string
  preco: number
  imagem: string
  categoria: string
  quantidade: number
  status: "ativo" | "inativo" | "rascunho" | "esgotado"
}
