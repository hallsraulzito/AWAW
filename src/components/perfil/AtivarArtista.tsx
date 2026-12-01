import { useState } from "react"
import { Loader2, Palette } from "lucide-react"
import { api, atualizarSessao } from "@/lib/api"
import type { UsuarioApi } from "@/lib/api"
import { CATEGORIAS_ARTE } from "@/lib/categorias"
import type { PerfilDados } from "./tipos"

interface Props {
  nomeInicial: string
  onAtivado: (perfil: PerfilDados) => void
}

// Convite para uma conta comum virar conta de ARTISTA
export default function AtivarArtista({ nomeInicial, onAtivado }: Props) {
  const [nomeArtistico, setNomeArtistico] = useState(nomeInicial)
  const [categoria, setCategoria] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")

  async function ativar() {
    setErro("")
    setEnviando(true)
    try {
      const r = await api<{ token: string; perfil: PerfilDados; usuario: UsuarioApi }>("/api/perfil/virar-artista", {
        method: "POST",
        corpo: { nomeArtistico, categoriaArtistica: categoria },
      })
      atualizarSessao(r.usuario, r.token) // a API devolve um token novo, já como artista
      onAtivado(r.perfil)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ativar.")
    } finally {
      setEnviando(false)
    }
  }

  const campo = "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:outline-none"

  return (
    <section className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 to-white p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-full bg-purple-600 p-2 text-white"><Palette className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-bold">Você é artista?</h2>
          <p className="text-sm text-neutral-600">
            Ative o perfil de artista para aparecer na página de Artistas, publicar obras no marketplace e receber a tag{" "}
            <b>Artista</b> na sua conta.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <input value={nomeArtistico} onChange={(e) => setNomeArtistico(e.target.value)} maxLength={60} placeholder="Nome artístico" className={campo} />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>
          <option value="">Categoria artística</option>
          {CATEGORIAS_ARTE.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}

      <button
        onClick={ativar}
        disabled={enviando || !nomeArtistico.trim()}
        className="mt-4 flex items-center gap-2 rounded-full bg-purple-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
      >
        {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
        Ativar perfil de artista
      </button>
    </section>
  )
}
