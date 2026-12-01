import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { MessageSquare } from "lucide-react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import { StatusContratacaoBadge } from "@/components/contratacao/StatusBadge"
import { useAuth } from "@/hooks/useAuth"
import { ROTULO_TIPO, contratacoesApi, formatarData, formatarMoeda } from "@/lib/contratacoes"
import type { ResumoContratacao } from "@/lib/contratacoes"

export default function Contratacoes() {
  const { isAuthenticated } = useAuth()
  const [itens, setItens] = useState<ResumoContratacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState("")

  useEffect(() => {
    if (!isAuthenticated) {
      setCarregando(false)
      return
    }
    let ativo = true
    contratacoesApi
      .listar()
      .then((r) => ativo && setItens(r.contratacoes))
      .catch((e) => ativo && setErro(e instanceof Error ? e.message : "Não foi possível carregar."))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [isAuthenticated])

  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm font-bold uppercase tracking-widest text-purple-600">Contratações</p>
        <h1 className="mt-1 text-3xl font-black">Minhas contratações</h1>
        <p className="mt-1 text-neutral-500">Propostas enviadas e recebidas, com o andamento de cada uma.</p>

        <div className="mt-8 space-y-4">
          {!isAuthenticated ? (
            <div className="rounded-3xl bg-white p-12 text-center">
              <p className="text-neutral-600">Entre na sua conta para ver suas contratações.</p>
              <Link to="/login" className="mt-3 inline-block font-semibold text-purple-700">
                Entrar
              </Link>
            </div>
          ) : carregando ? (
            <div className="rounded-3xl bg-white p-12 text-center text-neutral-500">Carregando...</div>
          ) : erro ? (
            <p className="rounded-3xl bg-red-50 p-6 text-red-700">{erro}</p>
          ) : itens.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-12 text-center text-neutral-500">
              Você ainda não tem contratações.{" "}
              <Link to="/artists" className="font-semibold text-purple-700">
                Encontre um artista
              </Link>
            </div>
          ) : (
            itens.map((c) => (
              <Link
                key={c.id}
                to={`/contratacoes/${c.id}`}
                className="block rounded-3xl border border-neutral-200 bg-white p-6 transition hover:border-purple-300 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">{c.titulo}</h2>
                    <p className="mt-1 text-sm text-neutral-500">
                      {c.papel === "artista" ? "Contratante" : "Artista"}: {c.outraParte?.nome ?? "—"}
                      {c.tipoContratacao && <> · {ROTULO_TIPO[c.tipoContratacao]}</>}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusContratacaoBadge status={c.status} />
                    {c.aguardandoMinhaResposta && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-700">
                        <MessageSquare size={13} />
                        Aguardando sua resposta
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm text-neutral-600">
                  {formatarMoeda(c.valor)} · Início: {formatarData(c.dataInicio)} · Solicitada em{" "}
                  {formatarData(c.dataSolicitacao)}
                </p>
              </Link>
            ))
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
