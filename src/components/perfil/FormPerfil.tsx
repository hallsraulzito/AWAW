import { useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { Loader2 } from "lucide-react"
import UploadImagem from "./UploadImagem"
import { api, atualizarSessao } from "@/lib/api"
import type { UsuarioApi } from "@/lib/api"
import { CATEGORIAS_ARTE } from "@/lib/categorias"
import type { PerfilDados } from "./tipos"

interface Props {
  perfil: PerfilDados
  onSalvo: (perfil: PerfilDados) => void
}

const campo =
  "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:outline-none"
const rotulo = "mb-1.5 block text-sm font-semibold text-neutral-700"

export default function FormPerfil({ perfil, onSalvo }: Props) {
  const a = perfil.artista
  const [f, setF] = useState({
    nome: perfil.nome,
    telefone: perfil.telefone,
    biografia: perfil.biografia,
    fotoPerfil: perfil.fotoPerfil,
    cidade: perfil.cidade,
    estado: perfil.estado,
    nomeArtistico: a?.nomeArtistico ?? "",
    categoriaArtistica: a?.categoriaArtistica ?? "",
    valorHora: a?.valorHora != null ? String(a.valorHora) : "",
    disponibilidade: a?.disponibilidade ?? "disponivel",
    statusPerfil: a?.statusPerfil ?? "publicado",
  })
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState("")
  const [erro, setErro] = useState("")

  const mudar = (nomeCampo: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [nomeCampo]: e.target.value })

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro("")
    setMensagem("")
    setSalvando(true)
    try {
      const corpo: Record<string, unknown> = {
        nome: f.nome,
        telefone: f.telefone,
        biografia: f.biografia,
        fotoPerfil: f.fotoPerfil,
        cidade: f.cidade,
        estado: f.estado,
      }
      if (perfil.ehArtista) {
        Object.assign(corpo, {
          nomeArtistico: f.nomeArtistico,
          categoriaArtistica: f.categoriaArtistica,
          valorHora: f.valorHora === "" ? null : Number(f.valorHora),
          disponibilidade: f.disponibilidade,
          ...(f.statusPerfil !== "suspenso" ? { statusPerfil: f.statusPerfil } : {}),
        })
      }
      const r = await api<{ perfil: PerfilDados; usuario: UsuarioApi }>("/api/perfil", { method: "PUT", corpo })
      atualizarSessao(r.usuario) // a Navbar mostra o novo nome/foto na hora
      onSalvo(r.perfil)
      setMensagem("Perfil salvo com sucesso!")
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar.")
    } finally {
      setSalvando(false)
    }
  }

  const suspenso = f.statusPerfil === "suspenso"

  return (
    <form onSubmit={salvar} className="space-y-8">
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="mb-5 text-lg font-bold">Foto de perfil</h2>
        <UploadImagem
          valor={f.fotoPerfil}
          onChange={(url) => setF({ ...f, fotoPerfil: url })}
          rotulo="Escolher foto"
          formato="redondo"
          nome={f.nomeArtistico || f.nome}
        />
      </section>

      <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-bold">Sobre você</h2>

        {perfil.ehArtista && (
          <div>
            <label className={rotulo}>Nome artístico</label>
            <input value={f.nomeArtistico} onChange={mudar("nomeArtistico")} required maxLength={60} className={campo} />
            <p className="mt-1 text-xs text-neutral-500">É o nome que aparece no seu perfil, no marketplace e na página de artistas.</p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={rotulo}>Nome completo</label>
            <input value={f.nome} onChange={mudar("nome")} required maxLength={80} className={campo} />
          </div>
          <div>
            <label className={rotulo}>Telefone</label>
            <input value={f.telefone} onChange={mudar("telefone")} maxLength={30} placeholder="(13) 99999-9999" className={campo} />
          </div>
        </div>

        <div>
          <label className={rotulo}>Biografia</label>
          <textarea
            value={f.biografia}
            onChange={mudar("biografia")}
            rows={5}
            maxLength={600}
            placeholder={perfil.ehArtista ? "Conte sua história, seu estilo e suas inspirações..." : "Fale um pouco sobre você..."}
            className={campo}
          />
          <p className="mt-1 text-right text-xs text-neutral-400">{f.biografia.length}/600</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-[1fr_120px]">
          <div>
            <label className={rotulo}>Cidade</label>
            <input value={f.cidade} onChange={mudar("cidade")} maxLength={60} className={campo} />
          </div>
          <div>
            <label className={rotulo}>Estado (UF)</label>
            <input value={f.estado} onChange={mudar("estado")} maxLength={2} placeholder="SP" className={`${campo} uppercase`} />
          </div>
        </div>
      </section>

      {perfil.ehArtista && (
        <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold">Perfil de artista</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={rotulo}>Categoria artística</label>
              <select value={f.categoriaArtistica} onChange={mudar("categoriaArtistica")} className={campo}>
                <option value="">Selecione...</option>
                {CATEGORIAS_ARTE.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={rotulo}>Disponibilidade para projetos</label>
              <select value={f.disponibilidade} onChange={mudar("disponibilidade")} className={campo}>
                <option value="disponivel">Disponível</option>
                <option value="ocupado">Ocupado</option>
                <option value="indisponivel">Indisponível</option>
              </select>
            </div>
          </div>

          <div className="sm:w-1/2">
            <label className={rotulo}>Valor por hora (R$) <span className="font-normal text-neutral-400">- opcional</span></label>
            <input type="number" min={0} step="0.01" value={f.valorHora} onChange={mudar("valorHora")} className={campo} />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-neutral-50 p-4">
            <input
              type="checkbox"
              disabled={suspenso}
              checked={f.statusPerfil === "publicado"}
              onChange={(e) => setF({ ...f, statusPerfil: e.target.checked ? "publicado" : "rascunho" })}
              className="mt-1 h-4 w-4 accent-purple-600"
            />
            <span className="text-sm">
              <span className="block font-semibold text-neutral-800">Exibir meu perfil na página de Artistas e no marketplace</span>
              <span className="text-neutral-500">
                {suspenso
                  ? "Seu perfil está suspenso pela administração."
                  : "Desmarque para ocultar seu perfil e suas obras do público."}
              </span>
            </span>
          </label>
        </section>
      )}

      {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
      {mensagem && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{mensagem}</p>}

      <button
        disabled={salvando}
        className="flex items-center gap-2 rounded-full bg-purple-600 px-8 py-3 font-bold text-white shadow-md hover:bg-purple-700 disabled:opacity-60"
      >
        {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
        Salvar perfil
      </button>
    </form>
  )
}
