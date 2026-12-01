import { useCallback, useEffect, useState } from "react"
import type { ReactNode } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Clock, MapPin } from "lucide-react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import ChatContratacao from "@/components/contratacao/ChatContratacao"
import FormProposta from "@/components/contratacao/FormProposta"
import { StatusContratacaoBadge, StatusPropostaBadge } from "@/components/contratacao/StatusBadge"
import { useAuth } from "@/hooks/useAuth"
import {
  ROTULO_TIPO,
  contratacoesApi,
  formatarData,
  formatarDataHora,
  formatarMoeda,
} from "@/lib/contratacoes"
import type { Proposta, PropostaDados, RespostaContratacao } from "@/lib/contratacoes"

const botaoPrimario =
  "rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
const botaoSecundario =
  "rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-60"
const botaoPerigo =
  "rounded-full border border-red-300 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"

function Linha({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{rotulo}</dt>
      <dd className="mt-0.5 text-sm text-neutral-800">{valor}</dd>
    </div>
  )
}

function periodo(p: Proposta) {
  if (!p.horaInicio) return null
  return p.horaFim ? `${p.horaInicio} – ${p.horaFim}` : p.horaInicio
}

export default function ContratacaoDetalhe() {
  const { id = "" } = useParams()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [dados, setDados] = useState<RespostaContratacao | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [erroAcao, setErroAcao] = useState("")
  const [executando, setExecutando] = useState(false)
  const [formulario, setFormulario] = useState<"contra" | "nova" | null>(null)
  const [mostrarCancelamento, setMostrarCancelamento] = useState(false)
  const [motivo, setMotivo] = useState("")

  const recemCriada = Boolean((location.state as { novo?: boolean } | null)?.novo)

  const carregar = useCallback(async () => {
    try {
      const r = await contratacoesApi.obter(id)
      setDados(r)
      setErro("")
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a contratação.")
    } finally {
      setCarregando(false)
    }
  }, [id])

  useEffect(() => {
    if (!isAuthenticated) {
      setCarregando(false)
      return
    }
    carregar()
  }, [carregar, isAuthenticated])

  // Executa uma ação, mostra o retorno do servidor e recarrega os dados.
  async function executar(acao: () => Promise<{ mensagem: string }>) {
    if (executando) return
    setExecutando(true)
    setErroAcao("")
    setAviso("")
    try {
      const r = await acao()
      setAviso(r.mensagem)
      setFormulario(null)
      setMostrarCancelamento(false)
      setMotivo("")
      await carregar()
    } catch (e) {
      setErroAcao(e instanceof Error ? e.message : "Não foi possível concluir a ação.")
      await carregar() // o estado pode ter mudado por outra parte
    } finally {
      setExecutando(false)
    }
  }

  function moldura(conteudo: ReactNode) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-10">{conteudo}</main>
        <Footer />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return moldura(
      <div className="rounded-3xl bg-white p-12 text-center">
        <p className="text-neutral-600">Entre na sua conta para acompanhar a contratação.</p>
        <Link to="/login" className="mt-3 inline-block font-semibold text-purple-700">
          Entrar
        </Link>
      </div>,
    )
  }

  if (carregando) {
    return moldura(<div className="rounded-3xl bg-white p-12 text-center text-neutral-500">Carregando...</div>)
  }

  if (erro || !dados) {
    return moldura(
      <div className="rounded-3xl bg-white p-12 text-center">
        <h1 className="text-2xl font-bold">Contratação não encontrada</h1>
        <p className="mt-2 text-neutral-500">{erro || "Não foi possível encontrar esta contratação."}</p>
        <Link to="/contratacoes" className="mt-4 inline-block font-semibold text-purple-700">
          Minhas contratações
        </Link>
      </div>,
    )
  }

  const { contratacao: c, acoes, propostas, regras } = dados
  const eu = user.id
  const nomeDe = (uid: string) =>
    uid === eu ? "Você" : uid === c.artista ? (dados.artista?.nome ?? "Artista") : (dados.contratante?.nome ?? "Contratante")
  const outraParte = dados.papel === "artista" ? dados.contratante : dados.artista

  const pendente = propostas.find((p) => p.status === "pendente")
  const aceita = [...propostas].reverse().find((p) => p.status === "aceita")
  const referencia: Proposta | undefined = pendente ?? aceita ?? propostas[propostas.length - 1]
  const historico = [...propostas].reverse()
  const cancelamentoPendente = c.solicitacoesCancelamento.find((s) => s.status === "pendente")
  const conversaEncerrada = dados.conversa?.status === "encerrada"

  const proximaConfirmacao = c.status === "aceita" || c.status === "em_andamento"

  return moldura(
    <div className="space-y-6">
      <Link to="/contratacoes" className="inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:underline">
        <ArrowLeft size={16} />
        Minhas contratações
      </Link>

      {recemCriada && (
        <p className="flex items-center gap-2 rounded-2xl bg-green-50 px-5 py-3 text-sm font-semibold text-green-800">
          <CheckCircle2 size={18} />
          Proposta enviada! Ela ficará pendente até {outraParte?.nome ?? "o artista"} responder.
        </p>
      )}
      {aviso && <p className="rounded-2xl bg-green-50 px-5 py-3 text-sm font-semibold text-green-800">{aviso}</p>}
      {erroAcao && <p className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">{erroAcao}</p>}

      {/* Cabeçalho */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-purple-600">
              {c.tipoContratacao ? ROTULO_TIPO[c.tipoContratacao] : "Contratação"}
            </p>
            <h1 className="mt-1 text-3xl font-black">{c.titulo}</h1>
            <p className="mt-2 text-sm text-neutral-500">
              Artista:{" "}
              <Link to={`/artist/${c.artista}`} className="font-semibold text-purple-700 hover:underline">
                {dados.artista?.nome ?? "—"}
              </Link>{" "}
              · Contratante: {dados.contratante?.nome ?? "—"}
            </p>
            <p className="mt-1 text-xs text-neutral-400">Solicitada em {formatarDataHora(c.dataSolicitacao)}</p>
          </div>
          <StatusContratacaoBadge status={c.status} />
        </div>
      </section>

      {/* Dados do serviço */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <h2 className="text-xl font-bold">Dados do serviço</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Linha rotulo="Valor" valor={formatarMoeda(referencia?.valor ?? c.valor)} />
          <Linha rotulo="Forma de pagamento" valor={referencia?.formaPagamento ?? c.formaPagamento ?? "—"} />
          <Linha rotulo="Prazo de entrega" valor={formatarData(referencia?.prazoEntrega)} />
          <Linha rotulo="Data do serviço" valor={formatarData(referencia?.dataServico)} />
          <Linha rotulo="Horário" valor={referencia ? (periodo(referencia) ?? "—") : "—"} />
        </dl>
        {referencia && (
          <p className="mt-2 text-xs text-neutral-400">
            Termos {pendente ? "da proposta pendente" : aceita ? "da proposta aceita" : "da última proposta"}.
          </p>
        )}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">Pedido original</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">{c.descricao || "—"}</p>
        </div>

        {c.evento && (
          <div className="mt-6 rounded-2xl bg-neutral-50 p-5">
            <h3 className="font-bold">Evento: {c.evento.nome}</h3>
            <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Linha rotulo="Tipo" valor={c.evento.tipoEvento ?? "—"} />
              <Linha
                rotulo="Local"
                valor={
                  <span className="inline-flex items-start gap-1">
                    <MapPin size={14} className="mt-0.5 shrink-0" />
                    {[c.evento.local, [c.evento.cidade, c.evento.estado].filter(Boolean).join("/")]
                      .filter(Boolean)
                      .join(" — ")}
                  </span>
                }
              />
              <Linha rotulo="Convidados" valor={c.evento.quantidadeConvidados ?? "—"} />
              <Linha rotulo="Data" valor={formatarData(c.evento.dataEvento)} />
              <Linha
                rotulo="Horário"
                valor={c.evento.horaInicio ? `${c.evento.horaInicio}${c.evento.horaFim ? ` – ${c.evento.horaFim}` : ""}` : "—"}
              />
            </dl>
            {c.evento.descricao && <p className="mt-3 text-sm text-neutral-600">{c.evento.descricao}</p>}
          </div>
        )}
      </section>

      {/* Negociação */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <h2 className="text-xl font-bold">Proposta</h2>

        {pendente ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-amber-900">
                {acoes.podeResponderProposta
                  ? `${nomeDe(pendente.remetente)} enviou uma proposta para você.`
                  : `Aguardando resposta de ${nomeDe(pendente.destinatario)}.`}
              </p>
              <StatusPropostaBadge status={pendente.status} />
            </div>
            <p className="mt-2 text-sm text-neutral-700">
              {formatarMoeda(pendente.valor)} · {pendente.formaPagamento}
            </p>

            {acoes.podeResponderProposta && formulario !== "contra" && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  disabled={executando}
                  onClick={() => executar(() => contratacoesApi.responderProposta(pendente.id, "aceita"))}
                  className={botaoPrimario}
                >
                  Aceitar
                </button>
                <button
                  disabled={executando}
                  onClick={() => {
                    if (window.confirm("Recusar esta proposta?")) {
                      executar(() => contratacoesApi.responderProposta(pendente.id, "recusada"))
                    }
                  }}
                  className={botaoPerigo}
                >
                  Recusar
                </button>
                <button disabled={executando} onClick={() => setFormulario("contra")} className={botaoSecundario}>
                  Enviar contraproposta
                </button>
              </div>
            )}
          </div>
        ) : c.status === "aceita" || c.status === "em_andamento" ? (
          <p className="mt-3 text-sm text-neutral-600">Proposta aceita. Os termos acima estão acordados.</p>
        ) : c.status === "recusada" ? (
          <p className="mt-3 text-sm text-neutral-600">A última proposta foi recusada.</p>
        ) : c.status === "cancelada" ? (
          <p className="mt-3 text-sm text-neutral-600">Esta contratação foi cancelada.</p>
        ) : null}

        {formulario === "contra" && pendente && (
          <FormProposta
            titulo="Contraproposta"
            rotuloEnvio="Enviar contraproposta"
            inicial={pendente}
            onCancelar={() => setFormulario(null)}
            onEnviar={async (d: PropostaDados) => {
              const r = await contratacoesApi.contraproposta(pendente.id, d)
              setAviso(r.mensagem)
              setErroAcao("")
              setFormulario(null)
              await carregar()
            }}
          />
        )}

        {acoes.podeEnviarProposta && dados.conversa && formulario !== "nova" && (
          <button onClick={() => setFormulario("nova")} className={`${botaoSecundario} mt-4`}>
            Enviar nova proposta
          </button>
        )}
        {formulario === "nova" && dados.conversa && (
          <FormProposta
            titulo="Nova proposta"
            rotuloEnvio="Enviar proposta"
            inicial={referencia}
            onCancelar={() => setFormulario(null)}
            onEnviar={async (d: PropostaDados) => {
              const r = await contratacoesApi.novaProposta(dados.conversa!.id, d)
              setAviso(r.mensagem)
              setErroAcao("")
              setFormulario(null)
              await carregar()
            }}
          />
        )}
      </section>

      {/* Início do serviço */}
      {proximaConfirmacao && (
        <section className="rounded-3xl border border-neutral-200 bg-white p-6">
          <h2 className="text-xl font-bold">Início do serviço</h2>
          {c.status === "em_andamento" ? (
            <p className="mt-2 text-sm text-neutral-600">
              As duas partes confirmaram em {formatarDataHora(c.iniciadaEm)}. O serviço está em andamento.
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-neutral-600">
                O serviço só entra em andamento depois que o artista e o contratante confirmarem o início.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {(
                  [
                    ["Artista", c.confirmacaoInicio.artista],
                    ["Contratante", c.confirmacaoInicio.contratante],
                  ] as const
                ).map(([rotulo, quando]) => (
                  <li key={rotulo} className="flex items-center gap-2">
                    {quando ? <CheckCircle2 size={16} className="text-green-600" /> : <Clock size={16} className="text-amber-600" />}
                    <span className="font-semibold">{rotulo}:</span>
                    {quando ? `confirmou em ${formatarDataHora(quando)}` : "aguardando confirmação"}
                  </li>
                ))}
              </ul>
              {acoes.podeConfirmarInicio ? (
                <button
                  disabled={executando}
                  onClick={() => executar(() => contratacoesApi.confirmarInicio(c.id))}
                  className={`${botaoPrimario} mt-4`}
                >
                  Confirmar início do serviço
                </button>
              ) : acoes.jaConfirmeiInicio ? (
                <p className="mt-4 text-sm text-neutral-500">Você já confirmou. Aguardando a outra parte.</p>
              ) : cancelamentoPendente ? (
                <p className="mt-4 text-sm text-neutral-500">
                  A confirmação fica indisponível enquanto há uma solicitação de cancelamento pendente.
                </p>
              ) : null}
            </>
          )}
        </section>
      )}

      {/* Cancelamento */}
      {(c.status === "aceita" || c.solicitacoesCancelamento.length > 0) && (
        <section className="rounded-3xl border border-neutral-200 bg-white p-6">
          <h2 className="text-xl font-bold">Cancelamento</h2>
          <p className="mt-2 text-sm text-neutral-600">
            O cancelamento exige antecedência mínima de {regras.antecedenciaMinimaCancelamentoDias} dias do início do
            serviço, o aceite da outra parte e é limitado a {regras.maxSolicitacoesCancelamento} solicitações por
            usuário. Você ainda tem {acoes.solicitacoesCancelamentoRestantes}.
          </p>

          {cancelamentoPendente && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm">
              <p className="font-semibold text-amber-900">
                {acoes.podeResponderCancelamento
                  ? `${nomeDe(cancelamentoPendente.solicitante)} solicitou o cancelamento desta contratação.`
                  : "Você solicitou o cancelamento. Aguardando a resposta da outra parte."}
              </p>
              {cancelamentoPendente.motivo && <p className="mt-1 text-neutral-700">Motivo: {cancelamentoPendente.motivo}</p>}
              {acoes.podeResponderCancelamento && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    disabled={executando}
                    onClick={() => {
                      if (window.confirm("Aceitar o cancelamento? A contratação será encerrada.")) {
                        executar(() => contratacoesApi.responderCancelamento(c.id, "aceita"))
                      }
                    }}
                    className={botaoPerigo}
                  >
                    Aceitar cancelamento
                  </button>
                  <button
                    disabled={executando}
                    onClick={() => executar(() => contratacoesApi.responderCancelamento(c.id, "recusada"))}
                    className={botaoPrimario}
                  >
                    Recusar e manter contratação
                  </button>
                </div>
              )}
            </div>
          )}

          {c.status === "aceita" && !cancelamentoPendente && (
            <>
              {acoes.podeSolicitarCancelamento ? (
                mostrarCancelamento ? (
                  <div className="mt-4 space-y-3">
                    <textarea
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      rows={3}
                      maxLength={1000}
                      placeholder="Motivo (opcional)"
                      className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                    />
                    <div className="flex gap-3">
                      <button
                        disabled={executando}
                        onClick={() => executar(() => contratacoesApi.solicitarCancelamento(c.id, motivo))}
                        className={botaoPerigo}
                      >
                        Enviar solicitação
                      </button>
                      <button onClick={() => setMostrarCancelamento(false)} className={botaoSecundario}>
                        Voltar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setMostrarCancelamento(true)} className={`${botaoSecundario} mt-4`}>
                    Solicitar cancelamento
                  </button>
                )
              ) : (
                acoes.motivoBloqueioCancelamento && (
                  <p className="mt-4 text-sm text-neutral-500">{acoes.motivoBloqueioCancelamento}</p>
                )
              )}
            </>
          )}

          {c.solicitacoesCancelamento.filter((s) => s.status !== "pendente").length > 0 && (
            <ul className="mt-4 space-y-1 text-xs text-neutral-500">
              {c.solicitacoesCancelamento
                .filter((s) => s.status !== "pendente")
                .map((s) => (
                  <li key={s.id}>
                    {formatarDataHora(s.dataSolicitacao)} — {nomeDe(s.solicitante)} solicitou cancelamento:{" "}
                    {s.status === "aceita" ? "aceito" : "recusado"}
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      {/* Histórico */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <h2 className="text-xl font-bold">Histórico de propostas</h2>
        <ol className="mt-4 space-y-3">
          {historico.map((p) => (
            <li key={p.id} className="rounded-2xl border border-neutral-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {nomeDe(p.remetente)} → {nomeDe(p.destinatario)}
                </p>
                <StatusPropostaBadge status={p.status} />
              </div>
              <p className="mt-1 text-sm text-neutral-700">
                {formatarMoeda(p.valor)} · {p.formaPagamento}
                {p.dataServico && <> · {formatarData(p.dataServico)}</>}
                {periodo(p) && <> · {periodo(p)}</>}
                {p.prazoEntrega && <> · Entrega até {formatarData(p.prazoEntrega)}</>}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-600">{p.descricao}</p>
              <p className="mt-2 text-xs text-neutral-400">{formatarDataHora(p.dataSolicitacao)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Conversa */}
      {dados.conversa ? (
        <ChatContratacao
          conversaId={dados.conversa.id}
          meuId={eu}
          encerrada={conversaEncerrada}
          arquivadaInicial={dados.conversa.arquivada}
        />
      ) : (
        <p className="rounded-3xl bg-white p-6 text-sm text-neutral-500">Conversa indisponível para esta contratação.</p>
      )}
    </div>,
  )
}
