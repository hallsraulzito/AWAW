import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import FormObra from "./FormObra"
import { api } from "@/lib/api"
import { carregarCatalogo, formatarPreco } from "@/marketplace/catalogo"
import type { ObraMinha } from "./tipos"

const mensagem = (e: unknown) => (e instanceof Error ? e.message : "Algo deu errado.")

// Lista e gerencia as obras que o artista vende no marketplace
export default function MinhasObras({ slug }: { slug: string }) {
  const [obras, setObras] = useState<ObraMinha[] | null>(null)
  const [editando, setEditando] = useState<ObraMinha | "nova" | null>(null)
  const [erro, setErro] = useState("")

  const carregar = useCallback(async () => {
    try {
      setObras(await api<ObraMinha[]>("/api/produtos/meus"))
    } catch (e) {
      setErro(mensagem(e))
      setObras([])
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Depois de qualquer mudança, atualiza também o cache do marketplace
  async function aposMudanca() {
    setEditando(null)
    await carregar()
    carregarCatalogo(true)
  }

  async function alternarStatus(obra: ObraMinha) {
    setErro("")
    try {
      await api(`/api/produtos/${obra.id}`, { method: "PUT", corpo: { status: obra.status === "ativo" ? "inativo" : "ativo" } })
      await aposMudanca()
    } catch (e) {
      setErro(mensagem(e))
    }
  }

  async function apagar(obra: ObraMinha) {
    if (!window.confirm(`Apagar "${obra.titulo}"? Isso não pode ser desfeito.`)) return
    setErro("")
    try {
      await api(`/api/produtos/${obra.id}`, { method: "DELETE" })
      await aposMudanca()
    } catch (e) {
      setErro(mensagem(e))
    }
  }

  if (editando) {
    return <FormObra obra={editando === "nova" ? undefined : editando} onSalvo={aposMudanca} onCancelar={() => setEditando(null)} />
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-600">
          As obras ativas aparecem no <Link to={`/artista/${slug}/marketplace`} className="font-semibold text-purple-600 hover:underline">seu marketplace</Link> e no marketplace geral.
        </p>
        <button
          onClick={() => setEditando("nova")}
          className="flex items-center gap-2 rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700"
        >
          <Plus className="h-4 w-4" />
          Nova obra
        </button>
      </div>

      {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

      {obras === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-purple-600" /></div>
      ) : obras.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-bold">Você ainda não publicou obras</p>
          <p className="mt-1 text-sm text-neutral-500">Clique em "Nova obra" para colocar sua primeira arte à venda.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {obras.map((o) => (
            <li key={o.id} className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-3">
              <img src={o.imagem} alt={o.titulo} className={`h-20 w-20 shrink-0 rounded-xl object-cover ${o.status !== "ativo" ? "opacity-50" : ""}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{o.titulo}</p>
                <p className="text-sm text-neutral-500">
                  {formatarPreco(o.preco)} · {o.categoria} · {o.quantidade} {o.quantidade === 1 ? "unidade" : "unidades"}
                </p>
                <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${o.status === "ativo" ? "bg-emerald-100 text-emerald-700" : "bg-neutral-200 text-neutral-600"}`}>
                  {o.status === "ativo" ? "À venda" : "Oculta"}
                </span>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => setEditando(o)} title="Editar" className="rounded-full p-2 text-neutral-600 hover:bg-neutral-100"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => alternarStatus(o)} title={o.status === "ativo" ? "Ocultar do marketplace" : "Mostrar no marketplace"} className="rounded-full p-2 text-neutral-600 hover:bg-neutral-100">
                  {o.status === "ativo" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button onClick={() => apagar(o)} title="Apagar" className="rounded-full p-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
