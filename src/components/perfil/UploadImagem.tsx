import { useRef, useState } from "react"
import type { ChangeEvent } from "react"
import { ImagePlus, Loader2, Trash2 } from "lucide-react"
import Avatar from "@/components/feed/Avatar"
import { enviarImagem, MAX_MB } from "@/lib/upload"

interface Props {
  valor: string // URL atual da imagem ("" se não houver)
  onChange: (url: string) => void
  rotulo: string
  formato?: "redondo" | "quadro" // redondo = foto de perfil; quadro = obra
  nome?: string // usado na inicial quando não há foto
}

// Botão de enviar imagem com pré-visualização. Usado na foto de perfil e nas obras.
export default function UploadImagem({ valor, onChange, rotulo, formato = "quadro", nome = "" }: Props) {
  const entrada = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = "" // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    setErro("")
    setEnviando(true)
    try {
      onChange(await enviarImagem(arquivo))
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar a imagem.")
    } finally {
      setEnviando(false)
    }
  }

  const botoes = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        disabled={enviando}
        className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-60"
      >
        {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {valor ? "Trocar imagem" : rotulo}
      </button>
      {valor && !enviando && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
          Remover
        </button>
      )}
    </div>
  )

  return (
    <div>
      <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={escolher} />

      {formato === "redondo" ? (
        <div className="flex items-center gap-5">
          <Avatar nome={nome || "?"} foto={valor || null} tamanho={104} />
          <div className="space-y-2">
            {botoes}
            <p className="text-xs text-neutral-500">JPG, PNG, WEBP ou GIF de até {MAX_MB} MB.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {valor ? (
            <img src={valor} alt="Pré-visualização" className="h-56 w-full rounded-2xl border border-neutral-200 object-cover" />
          ) : (
            <button
              type="button"
              onClick={() => entrada.current?.click()}
              className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-neutral-300 text-neutral-500 hover:border-purple-400 hover:text-purple-600"
            >
              <ImagePlus className="h-8 w-8" />
              <span className="text-sm font-semibold">{rotulo}</span>
            </button>
          )}
          {botoes}
          <p className="text-xs text-neutral-500">JPG, PNG, WEBP ou GIF de até {MAX_MB} MB.</p>
        </div>
      )}

      {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
    </div>
  )
}
