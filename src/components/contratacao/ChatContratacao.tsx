import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { Archive, ArchiveRestore, Send } from "lucide-react"
import { contratacoesApi, formatarDataHora } from "@/lib/contratacoes"
import type { Mensagem } from "@/lib/contratacoes"

interface Props {
  conversaId: string
  meuId: string
  encerrada: boolean
  arquivadaInicial: boolean
}

const INTERVALO_ATUALIZACAO_MS = 10_000

export default function ChatContratacao({ conversaId, meuId, encerrada, arquivadaInicial }: Props) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [texto, setTexto] = useState("")
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [arquivada, setArquivada] = useState(arquivadaInicial)
  const fim = useRef<HTMLDivElement>(null)

  const carregar = useCallback(async () => {
    try {
      const r = await contratacoesApi.conversa(conversaId)
      setMensagens(r.mensagens)
      setErro("")
      // Marca como visualizadas as mensagens recebidas.
      if (r.mensagens.some((m) => !m.visualizada && m.remetente !== meuId)) {
        contratacoesApi.marcarVisualizadas(conversaId).catch(() => undefined)
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a conversa.")
    } finally {
      setCarregando(false)
    }
  }, [conversaId, meuId])

  useEffect(() => {
    carregar()
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") carregar()
    }, INTERVALO_ATUALIZACAO_MS)
    return () => clearInterval(timer)
  }, [carregar])

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "nearest" })
  }, [mensagens.length])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const conteudo = texto.trim()
    if (!conteudo || enviando) return
    setEnviando(true)
    setErro("")
    try {
      const nova = await contratacoesApi.enviarMensagem(conversaId, conteudo)
      setMensagens((atual) => [...atual, nova])
      setTexto("")
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a mensagem.")
    } finally {
      setEnviando(false)
    }
  }

  async function alternarArquivamento() {
    setErro("")
    try {
      await contratacoesApi.arquivar(conversaId, !arquivada)
      setArquivada(!arquivada)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível alterar o arquivamento.")
    }
  }

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Conversa</h2>
        <button
          onClick={alternarArquivamento}
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
          title="O arquivamento é só seu: a outra parte continua vendo a conversa."
        >
          {arquivada ? <ArchiveRestore size={14} /> : <Archive size={14} />}
          {arquivada ? "Desarquivar" : "Arquivar para mim"}
        </button>
      </div>

      <div className="h-72 space-y-3 overflow-y-auto rounded-2xl bg-neutral-50 p-4">
        {carregando ? (
          <p className="text-center text-sm text-neutral-500">Carregando mensagens...</p>
        ) : mensagens.length === 0 ? (
          <p className="text-center text-sm text-neutral-500">Nenhuma mensagem ainda. Comece a conversa!</p>
        ) : (
          mensagens.map((m) => {
            const minha = m.remetente === meuId
            return (
              <div key={m._id} className={`flex ${minha ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                    minha ? "bg-purple-600 text-white" : "bg-white text-neutral-800 border border-neutral-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.conteudo}</p>
                  <p className={`mt-1 text-[10px] ${minha ? "text-purple-200" : "text-neutral-400"}`}>
                    {formatarDataHora(m.dataEnvio)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={fim} />
      </div>

      {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}

      {encerrada ? (
        <p className="mt-4 rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-600">
          Esta conversa foi encerrada. O histórico foi preservado, mas não é possível enviar novas mensagens.
        </p>
      ) : (
        <form onSubmit={enviar} className="mt-4 flex gap-3">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={2000}
            placeholder="Escreva uma mensagem..."
            className="flex-1 rounded-full border border-neutral-300 px-5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
          />
          <button
            disabled={enviando || !texto.trim()}
            className="inline-flex items-center gap-2 rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
          >
            <Send size={15} />
            Enviar
          </button>
        </form>
      )}
    </section>
  )
}
