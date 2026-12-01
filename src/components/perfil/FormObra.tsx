import { useState } from "react"
import type { FormEvent } from "react"
import { Loader2 } from "lucide-react"
import UploadImagem from "./UploadImagem"
import { api } from "@/lib/api"
import { CATEGORIAS_ARTE } from "@/lib/categorias"
import type { ObraMinha } from "./tipos"

interface Props {
  obra?: ObraMinha // se vier, é edição; senão, nova obra
  onSalvo: () => void
  onCancelar: () => void
}

const campo = "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm focus:border-purple-500 focus:outline-none"
const rotulo = "mb-1.5 block text-sm font-semibold text-neutral-700"

export default function FormObra({ obra, onSalvo, onCancelar }: Props) {
  const [titulo, setTitulo] = useState(obra?.titulo ?? "")
  const [descricao, setDescricao] = useState(obra?.descricao ?? "")
  const [preco, setPreco] = useState(obra ? String(obra.preco) : "")
  const [categoria, setCategoria] = useState(obra?.categoria ?? "Outros")
  const [quantidade, setQuantidade] = useState(obra ? String(obra.quantidade) : "1")
  const [imagem, setImagem] = useState(obra?.imagem ?? "")
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro("")
    if (!imagem) return setErro("Envie uma imagem da obra.")

    setSalvando(true)
    try {
      const corpo = { titulo, descricao, preco, categoria, quantidade: Number(quantidade), imagem }
      if (obra) await api(`/api/produtos/${obra.id}`, { method: "PUT", corpo })
      else await api("/api/produtos", { method: "POST", corpo })
      onSalvo()
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar a obra.")
    } finally {
      setSalvando(false)
    }
  }

  // Categorias da lista + a atual da obra (caso seja uma antiga que não está mais na lista)
  const categorias = [...new Set([...CATEGORIAS_ARTE, "Outros", categoria])]

  return (
    <form onSubmit={salvar} className="space-y-5 rounded-2xl border border-purple-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-bold">{obra ? "Editar obra" : "Nova obra no marketplace"}</h3>

      <UploadImagem valor={imagem} onChange={setImagem} rotulo="Enviar imagem da obra" />

      <div>
        <label className={rotulo}>Título</label>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} required maxLength={120} className={campo} />
      </div>

      <div>
        <label className={rotulo}>Descrição</label>
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Técnica, dimensões, inspiração..."
          className={campo}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label className={rotulo}>Preço (R$)</label>
          <input type="number" min={0} step="0.01" value={preco} onChange={(e) => setPreco(e.target.value)} required className={campo} />
        </div>
        <div>
          <label className={rotulo}>Categoria</label>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>
            {categorias.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={rotulo}>Quantidade</label>
          <input type="number" min={0} max={9999} step={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className={campo} />
        </div>
      </div>

      {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

      <div className="flex gap-3">
        <button
          disabled={salvando}
          className="flex items-center gap-2 rounded-full bg-purple-600 px-7 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
        >
          {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
          {obra ? "Salvar alterações" : "Publicar obra"}
        </button>
        <button type="button" onClick={onCancelar} className="rounded-full border border-neutral-300 px-7 py-2.5 text-sm font-bold hover:bg-neutral-50">
          Cancelar
        </button>
      </div>
    </form>
  )
}
