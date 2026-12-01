import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, MapPin } from "lucide-react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import { useAuth } from "@/hooks/useAuth"
import { buscarPerfilArtista } from "@/lib/artistProfiles"
import type { PerfilArtista } from "@/lib/artistProfiles"
import {
  FORMAS_PAGAMENTO,
  REGRAS_TIPO,
  ROTULO_TIPO,
  contratacoesApi,
  hojeISO,
  lerValor,
  novaChaveEnvio,
} from "@/lib/contratacoes"
import type { NovaContratacao, TipoContratacao } from "@/lib/contratacoes"

const campo =
  "w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm focus:border-purple-500 focus:outline-none"
const rotulo = "block text-sm font-semibold text-neutral-700"

function minutos(h: string) {
  const [hh, mm] = h.split(":").map(Number)
  return hh * 60 + mm
}

export default function Contratar() {
  const { id: artistaId = "" } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const [artista, setArtista] = useState<PerfilArtista | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)

  const [titulo, setTitulo] = useState("")
  const [tipo, setTipo] = useState<TipoContratacao>("evento")
  const [descricao, setDescricao] = useState("")
  const [valor, setValor] = useState("")
  const [formaPagamento, setFormaPagamento] = useState(FORMAS_PAGAMENTO[0])
  const [prazoEntrega, setPrazoEntrega] = useState("")
  const [dataServico, setDataServico] = useState("")
  const [horaInicio, setHoraInicio] = useState("")
  const [horaFim, setHoraFim] = useState("")

  const [eventoNome, setEventoNome] = useState("")
  const [eventoDescricao, setEventoDescricao] = useState("")
  const [eventoTipo, setEventoTipo] = useState("")
  const [eventoLocal, setEventoLocal] = useState("")
  const [eventoCidade, setEventoCidade] = useState("")
  const [eventoEstado, setEventoEstado] = useState("")
  const [eventoConvidados, setEventoConvidados] = useState("")

  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  // Chave única por formulário: impede contratação duplicada se o envio for repetido.
  const chaveEnvio = useRef(novaChaveEnvio())

  const regra = REGRAS_TIPO[tipo]
  const hoje = hojeISO()
  const ehEuMesmo = Boolean(user && user.id === artistaId)
  const contaAdmin = user?.role === "ADMIN"

  useEffect(() => {
    let ativo = true
    if (!artistaId) {
      setCarregando(false)
      setNaoEncontrado(true)
      return
    }
    buscarPerfilArtista(artistaId)
      .then((p) => ativo && setArtista(p))
      .catch(() => ativo && setNaoEncontrado(true))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [artistaId])

  function validar(): NovaContratacao | string {
    if (titulo.trim().length < 3) return "Informe um título com pelo menos 3 caracteres."
    if (descricao.trim().length < 10) return "Descreva o serviço com pelo menos 10 caracteres."

    const v = lerValor(valor)
    if (v === null) return "Informe o valor proposto (use 0 se não houver custo)."
    if (v === "invalido") return "Informe um valor numérico válido, com até duas casas decimais."
    if (!formaPagamento.trim()) return "Informe a forma de pagamento."

    // Só valem os campos visíveis para o tipo escolhido (valores de outros tipos são ignorados).
    const prazo = regra.prazo !== "oculto" ? prazoEntrega : ""
    const data = regra.data !== "oculto" ? dataServico : ""
    const inicio = regra.horas !== "oculto" ? horaInicio : ""
    const fim = regra.horas !== "oculto" ? horaFim : ""

    if (regra.prazo === "obrigatorio" && !prazo) return "Informe o prazo de entrega."
    if (regra.data === "obrigatorio" && !data) return "Informe a data do serviço."
    if (regra.horas === "obrigatorio" && (!inicio || !fim)) {
      return "Informe os horários de início e término."
    }
    if (prazo && prazo < hoje) return "O prazo de entrega não pode estar no passado."
    if (data && data < hoje) return "A data do serviço não pode estar no passado."
    if ((inicio || fim) && !data) return "Informe a data do serviço para definir horários."
    if (fim && !inicio) return "Informe o horário de início junto com o de término."
    if (inicio && fim && minutos(inicio) >= minutos(fim)) {
      return "O horário de início deve ser antes do horário de término."
    }

    const dados: NovaContratacao = {
      artistaId,
      titulo: titulo.trim(),
      tipoContratacao: tipo,
      descricao: descricao.trim(),
      valor: v,
      formaPagamento: formaPagamento.trim(),
      prazoEntrega: prazo || undefined,
      dataServico: data || undefined,
      horaInicio: inicio || undefined,
      horaFim: fim || undefined,
      chaveEnvio: chaveEnvio.current,
    }

    if (regra.evento) {
      if (eventoNome.trim().length < 2) return "Informe o nome do evento."
      if (eventoLocal.trim().length < 2) return "Informe o local do evento."
      if (eventoCidade.trim().length < 2) return "Informe a cidade do evento."
      if (!/^[A-Za-z]{2}$/.test(eventoEstado.trim())) return "Informe o estado com a sigla (ex.: SP)."
      let convidados: number | undefined
      if (eventoConvidados.trim() !== "") {
        convidados = Number(eventoConvidados)
        if (!Number.isInteger(convidados) || convidados < 1) {
          return "A quantidade de convidados deve ser um número inteiro maior que zero."
        }
      }
      dados.evento = {
        nome: eventoNome.trim(),
        descricao: eventoDescricao.trim() || undefined,
        local: eventoLocal.trim(),
        cidade: eventoCidade.trim(),
        estado: eventoEstado.trim().toUpperCase(),
        quantidadeConvidados: convidados,
        tipoEvento: eventoTipo.trim() || undefined,
      }
    }
    return dados
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    setErro("")
    const resultado = validar()
    if (typeof resultado === "string") {
      setErro(resultado)
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    setEnviando(true)
    try {
      const r = await contratacoesApi.criar(resultado)
      navigate(`/contratacoes/${r.contratacaoId}`, { state: { novo: true } })
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar a proposta.")
      window.scrollTo({ top: 0, behavior: "smooth" })
      setEnviando(false)
    }
  }

  function aviso(titulo: string, texto: string, link?: { to: string; rotulo: string }) {
    return (
      <div className="rounded-3xl bg-white p-12 text-center">
        <h1 className="text-2xl font-bold">{titulo}</h1>
        <p className="mt-2 text-neutral-500">{texto}</p>
        {link && (
          <Link to={link.to} className="mt-4 inline-block font-semibold text-purple-700">
            {link.rotulo}
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-10">
        <Link
          to={`/artist/${artistaId}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:underline"
        >
          <ArrowLeft size={16} />
          Voltar ao perfil
        </Link>

        {carregando ? (
          <div className="rounded-3xl bg-white p-12 text-center text-neutral-500">Carregando...</div>
        ) : naoEncontrado || !artista ? (
          aviso("Artista não encontrado", "Não foi possível encontrar esse artista.", {
            to: "/artists",
            rotulo: "Voltar aos artistas",
          })
        ) : !isAuthenticated ? (
          aviso("Faça login para contratar", `Entre na sua conta para contratar ${artista.nome}.`, {
            to: "/login",
            rotulo: "Entrar",
          })
        ) : ehEuMesmo ? (
          aviso("Você não pode contratar a si mesmo", "Este é o seu próprio perfil.", {
            to: "/contratacoes",
            rotulo: "Ver minhas contratações",
          })
        ) : contaAdmin ? (
          aviso("Conta administrativa", "Contas administrativas não podem contratar artistas.")
        ) : (
          <form onSubmit={enviar} className="space-y-6">
            <header className="flex items-center gap-4 rounded-3xl border border-neutral-200 bg-white p-6">
              {artista.foto ? (
                <img src={artista.foto} alt={artista.nome} className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-full bg-purple-100 text-2xl font-bold text-purple-600">
                  {artista.nome.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-purple-600">Contratar artista</p>
                <h1 className="text-2xl font-black">{artista.nome}</h1>
                <p className="flex items-center gap-1.5 text-sm text-neutral-500">
                  <MapPin size={14} />
                  {artista.cidade || "Artista da comunidade"} · {artista.categoria || "Arte"}
                </p>
              </div>
            </header>

            {erro && <p className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">{erro}</p>}

            <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6">
              <h2 className="text-lg font-bold">O serviço</h2>

              <label className={rotulo}>
                Título do serviço *
                <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} className={`${campo} mt-1`} />
              </label>

              <label className={rotulo}>
                Tipo de contratação *
                <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoContratacao)} className={`${campo} mt-1 bg-white`}>
                  {(Object.keys(ROTULO_TIPO) as TipoContratacao[]).map((t) => (
                    <option key={t} value={t}>
                      {ROTULO_TIPO[t]}
                    </option>
                  ))}
                </select>
              </label>

              <label className={rotulo}>
                Descrição detalhada *
                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={5}
                  maxLength={5000}
                  placeholder="Explique o que você precisa, referências, tamanho, estilo..."
                  className={`${campo} mt-1`}
                />
              </label>
            </section>

            <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6">
              <h2 className="text-lg font-bold">Valor e pagamento</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={rotulo}>
                  Valor proposto (R$) *
                  <input
                    inputMode="decimal"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    placeholder="0,00"
                    className={`${campo} mt-1`}
                  />
                  <span className="mt-1 block text-xs font-normal text-neutral-500">
                    Informe 0 apenas se o serviço não tiver custo.
                  </span>
                </label>
                <label className={rotulo}>
                  Forma de pagamento *
                  <select value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)} className={`${campo} mt-1 bg-white`}>
                    {FORMAS_PAGAMENTO.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            {(regra.prazo !== "oculto" || regra.data !== "oculto") && (
              <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6">
                <h2 className="text-lg font-bold">Prazos e horários</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {regra.prazo !== "oculto" && (
                    <label className={rotulo}>
                      Prazo de entrega {regra.prazo === "obrigatorio" && "*"}
                      <input type="date" min={hoje} value={prazoEntrega} onChange={(e) => setPrazoEntrega(e.target.value)} className={`${campo} mt-1`} />
                    </label>
                  )}
                  {regra.data !== "oculto" && (
                    <label className={rotulo}>
                      {tipo === "evento" ? "Data do evento" : "Data do serviço"} {regra.data === "obrigatorio" && "*"}
                      <input type="date" min={hoje} value={dataServico} onChange={(e) => setDataServico(e.target.value)} className={`${campo} mt-1`} />
                    </label>
                  )}
                  {regra.horas !== "oculto" && (
                    <>
                      <label className={rotulo}>
                        Horário de início {regra.horas === "obrigatorio" && "*"}
                        <input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} className={`${campo} mt-1`} />
                      </label>
                      <label className={rotulo}>
                        Horário de término {regra.horas === "obrigatorio" && "*"}
                        <input type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} className={`${campo} mt-1`} />
                      </label>
                    </>
                  )}
                </div>
                <p className="text-xs text-neutral-500">Datas e horários no fuso de Brasília.</p>
              </section>
            )}

            {regra.evento && (
              <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6">
                <h2 className="text-lg font-bold">Informações do evento</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={rotulo}>
                    Nome do evento *
                    <input value={eventoNome} onChange={(e) => setEventoNome(e.target.value)} maxLength={120} className={`${campo} mt-1`} />
                  </label>
                  <label className={rotulo}>
                    Tipo de evento
                    <input value={eventoTipo} onChange={(e) => setEventoTipo(e.target.value)} maxLength={60} placeholder="Casamento, festival, corporativo..." className={`${campo} mt-1`} />
                  </label>
                </div>
                <label className={rotulo}>
                  Descrição do evento
                  <textarea value={eventoDescricao} onChange={(e) => setEventoDescricao(e.target.value)} rows={2} maxLength={2000} className={`${campo} mt-1`} />
                </label>
                <label className={rotulo}>
                  Local *
                  <input value={eventoLocal} onChange={(e) => setEventoLocal(e.target.value)} maxLength={200} className={`${campo} mt-1`} />
                </label>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className={`${rotulo} sm:col-span-1`}>
                    Cidade *
                    <input value={eventoCidade} onChange={(e) => setEventoCidade(e.target.value)} maxLength={100} className={`${campo} mt-1`} />
                  </label>
                  <label className={rotulo}>
                    Estado (UF) *
                    <input value={eventoEstado} onChange={(e) => setEventoEstado(e.target.value.slice(0, 2))} placeholder="SP" className={`${campo} mt-1 uppercase`} />
                  </label>
                  <label className={rotulo}>
                    Convidados
                    <input inputMode="numeric" value={eventoConvidados} onChange={(e) => setEventoConvidados(e.target.value.replace(/\D/g, ""))} className={`${campo} mt-1`} />
                  </label>
                </div>
              </section>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button
                disabled={enviando}
                className="rounded-full bg-purple-600 px-8 py-3 font-bold text-white hover:bg-purple-700 disabled:opacity-60"
              >
                {enviando ? "Enviando proposta..." : "Enviar proposta"}
              </button>
              <p className="text-xs text-neutral-500">
                A proposta fica pendente até {artista.nome} aceitar, recusar ou enviar uma contraproposta.
              </p>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  )
}
