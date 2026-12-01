import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ExternalLink, Loader2, ShoppingBag } from "lucide-react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Avatar from "@/components/feed/Avatar"
import TagConta from "@/components/TagConta"
import FormPerfil from "@/components/perfil/FormPerfil"
import MinhasObras from "@/components/perfil/MinhasObras"
import AtivarArtista from "@/components/perfil/AtivarArtista"
import type { PerfilDados } from "@/components/perfil/tipos"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"

type Aba = "perfil" | "obras"

// Área de perfil: a pessoa edita foto, bio e dados; artistas também gerenciam suas obras do marketplace.
export default function Perfil() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const meuId = user?.id
  const [perfil, setPerfil] = useState<PerfilDados | null>(null)
  const [erro, setErro] = useState("")
  const [aba, setAba] = useState<Aba>("perfil")

  // Quem não está logado vai para o login
  useEffect(() => {
    if (!meuId) navigate("/login", { replace: true })
  }, [meuId, navigate])

  useEffect(() => {
    if (!meuId) return
    api<PerfilDados>("/api/perfil")
      .then(setPerfil)
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : "Não foi possível carregar o perfil."))
  }, [meuId])

  if (!user) return null

  const slug = perfil?.artista?.slug || ""

  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {erro && <p className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{erro}</p>}

        {!perfil && !erro && (
          <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-purple-600" /></div>
        )}

        {perfil && (
          <>
            {/* Cabeçalho da conta */}
            <header className="mb-8 flex flex-wrap items-center gap-5 rounded-2xl border border-neutral-200 bg-white p-6">
              <Avatar nome={perfil.artista?.nomeArtistico || perfil.nome} foto={perfil.fotoPerfil || null} tamanho={80} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-black">{perfil.artista?.nomeArtistico || perfil.nome}</h1>
                  <TagConta tipo={perfil.tipoUsuario} />
                </div>
                <p className="truncate text-sm text-neutral-500">{perfil.email}</p>
              </div>
              {perfil.ehArtista && slug && (
                <div className="flex flex-wrap gap-2">
                  <Link to={`/artista/${slug}`} className="flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">
                    <ExternalLink className="h-4 w-4" /> Ver perfil público
                  </Link>
                  <Link to={`/artista/${slug}/marketplace`} className="flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">
                    <ShoppingBag className="h-4 w-4" /> Meu marketplace
                  </Link>
                </div>
              )}
            </header>

            {/* Contas comuns podem virar artistas */}
            {perfil.tipoUsuario === "cliente" && (
              <div className="mb-8">
                <AtivarArtista nomeInicial={perfil.nome} onAtivado={setPerfil} />
              </div>
            )}

            {/* Abas */}
            {perfil.ehArtista && (
              <div className="mb-6 flex gap-2 border-b border-neutral-200">
                {([["perfil", "Meu perfil"], ["obras", "Minhas obras"]] as [Aba, string][]).map(([valor, texto]) => (
                  <button
                    key={valor}
                    onClick={() => setAba(valor)}
                    className={`-mb-px border-b-2 px-5 py-3 text-sm font-bold transition-colors ${
                      aba === valor ? "border-purple-600 text-purple-700" : "border-transparent text-neutral-500 hover:text-neutral-800"
                    }`}
                  >
                    {texto}
                  </button>
                ))}
              </div>
            )}

            {aba === "obras" && perfil.ehArtista ? (
              <MinhasObras slug={slug} />
            ) : (
              <FormPerfil key={perfil.id + perfil.tipoUsuario} perfil={perfil} onSalvo={setPerfil} />
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
