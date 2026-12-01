import { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { Briefcase, Loader2, MapPin, ShoppingBag } from "lucide-react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Avatar from "@/components/feed/Avatar"
import PostCard from "@/components/feed/PostCard"
import type { Post } from "@/components/feed/util"
import TagConta from "@/components/TagConta"
import ProdutoCard from "@/marketplace/ProdutoCard"
import { ARTISTAS_FIXOS, filtrarProdutos } from "@/marketplace/catalogo"
import { useCatalogo } from "@/marketplace/useCatalogo"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"

interface ArtistaPublicoDados {
  id: string
  slug: string
  nome: string
  categoria: string
  foto: string | null
  bio: string
  cidade: string
  estado: string
  disponibilidade: "disponivel" | "ocupado" | "indisponivel"
  valorHora: number | null
  seguidores: number
  euSigo: boolean
  souEu: boolean
  oculto: boolean
}

const DISPONIBILIDADE = {
  disponivel: { texto: "Disponível para projetos", classe: "bg-emerald-100 text-emerald-700" },
  ocupado: { texto: "Ocupado no momento", classe: "bg-amber-100 text-amber-700" },
  indisponivel: { texto: "Indisponível", classe: "bg-neutral-200 text-neutral-600" },
}

// Perfil público de um artista cadastrado (/artista/<slug>)
export default function ArtistaPublico() {
  const { slug = "" } = useParams()
  const { user } = useAuth()
  const catalogo = useCatalogo()
  const [artista, setArtista] = useState<ArtistaPublicoDados | null>(null)
  const [naoEncontrado, setNaoEncontrado] = useState(false)
  const [posts, setPosts] = useState<Post[]>([])
  const [seguindo, setSeguindo] = useState(false)
  const [seguidores, setSeguidores] = useState(0)

  useEffect(() => {
    let vivo = true
    setNaoEncontrado(false)
    setArtista(null)
    api<ArtistaPublicoDados>(`/api/artistas/publico/${encodeURIComponent(slug)}`)
      .then((a) => {
        if (!vivo) return
        setArtista(a)
        setSeguindo(a.euSigo)
        setSeguidores(a.seguidores)
        // últimas publicações do artista no feed
        api<{ posts: Post[] }>(`/api/posts?autor=${a.id}&limite=10`)
          .then((r) => vivo && setPosts(r.posts))
          .catch(() => undefined)
      })
      .catch(() => vivo && setNaoEncontrado(true))
    return () => {
      vivo = false
    }
  }, [slug, user?.id])

  // Katz e Mazz têm páginas próprias
  const fixo = ARTISTAS_FIXOS.find((a) => a.slug === slug.toLowerCase())
  if (fixo) return <Navigate to={fixo.perfil} replace />

  async function alternarSeguir() {
    if (!artista) return
    try {
      const r = await api<{ seguindo: boolean }>(`/api/artistas/${artista.id}/seguir`, { method: "POST" })
      setSeguindo(r.seguindo)
      setSeguidores((n) => n + (r.seguindo ? 1 : -1))
    } catch {
      /* o botão simplesmente não muda */
    }
  }

  const casca = (conteudo: React.ReactNode) => (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />
      {conteudo}
      <Footer />
    </div>
  )

  if (naoEncontrado) {
    return casca(
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-black">Artista não encontrado</h1>
        <Link to="/artists" className="mt-6 inline-block font-semibold text-purple-600 hover:underline">
          Ver todos os artistas
        </Link>
      </main>,
    )
  }

  if (!artista) {
    return casca(
      <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-purple-600" /></div>,
    )
  }

  const obras = filtrarProdutos(catalogo, { artista: artista.slug })
  const local = [artista.cidade, artista.estado].filter(Boolean).join(" - ")
  const disp = DISPONIBILIDADE[artista.disponibilidade]
  const meuMarketplace = `/artista/${artista.slug}/marketplace`

  return casca(
    <main>
      <header className="border-b border-neutral-200 bg-gradient-to-br from-purple-50 via-white to-emerald-50">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 py-12 sm:px-6 md:flex-row">
          <div className="shrink-0 rounded-full border-4 border-white shadow-lg">
            <Avatar nome={artista.nome} foto={artista.foto} tamanho={144} />
          </div>
          <div className="text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <h1 className="text-4xl font-black text-neutral-900">{artista.nome}</h1>
              <TagConta tipo="artista" />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-neutral-500 md:justify-start">
              {artista.categoria && <span className="font-semibold text-purple-700">{artista.categoria}</span>}
              {local && (
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{local}</span>
              )}
              <span>{seguidores} {seguidores === 1 ? "seguidor" : "seguidores"}</span>
            </div>
            <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${disp.classe}`}>{disp.texto}</span>
            {artista.valorHora != null && (
              <span className="ml-2 text-sm text-neutral-500">A partir de R$ {artista.valorHora.toLocaleString("pt-BR")}/hora</span>
            )}
            {artista.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-neutral-600">{artista.bio}</p>}

            <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
              {artista.souEu ? (
                <Link to="/perfil" className="rounded-full bg-purple-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-700">
                  Editar perfil
                </Link>
              ) : user ? (
                <button
                  onClick={alternarSeguir}
                  className={`rounded-full px-6 py-2.5 text-sm font-bold ${seguindo ? "border border-neutral-300 bg-white text-neutral-800 hover:border-red-300 hover:text-red-600" : "bg-purple-600 text-white hover:bg-purple-700"}`}
                >
                  {seguindo ? "Seguindo" : "Seguir"}
                </button>
              ) : (
                <Link to="/login" className="rounded-full bg-purple-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-700">
                  Entrar para seguir
                </Link>
              )}
              {!artista.souEu && (
                <Link to={`/artist/${artista.id}/contratar`} className="flex items-center gap-2 rounded-full bg-purple-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-700">
                  <Briefcase className="h-4 w-4" /> Contratar artista
                </Link>
              )}
              <Link to={meuMarketplace} className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 py-2.5 text-sm font-bold hover:bg-neutral-50">
                <ShoppingBag className="h-4 w-4" /> Marketplace
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-14 px-4 py-10 sm:px-6">
        {artista.oculto && (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            Seu perfil está <b>oculto</b>: só você consegue ver esta página. Para exibi-lo ao público, ative a opção em{" "}
            <Link to="/perfil" className="font-bold underline">Editar perfil</Link>.
          </p>
        )}

        <section>
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl font-black">Obras à venda</h2>
            {obras.length > 0 && (
              <Link to={meuMarketplace} className="text-sm font-semibold text-purple-600 hover:underline">Ver todas</Link>
            )}
          </div>
          {obras.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-neutral-300 bg-white py-10 text-center text-sm text-neutral-500">
              {artista.nome} ainda não publicou obras no marketplace.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {obras.slice(0, 4).map((p) => (
                <ProdutoCard key={p.id} produto={p} />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-5 text-2xl font-black">Publicações</h2>
          {posts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-neutral-300 bg-white py-10 text-center text-sm text-neutral-500">
              Nenhuma publicação ainda.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} meuId={user?.id} onTag={() => undefined} onApagar={async () => undefined} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>,
  )
}
