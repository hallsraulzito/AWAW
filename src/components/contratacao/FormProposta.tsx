import { useState } from "react"
import type { FormEvent } from "react"
import { FORMAS_PAGAMENTO, diaISO, hojeISO, lerValor } from "@/lib/contratacoes"
import type { Proposta, PropostaDados } from "@/lib/contratacoes"

interface Props {
  titulo: string
  rotuloEnvio: string
  // Dados da proposta atual, usados para pré-preencher uma contraproposta.
  inicial?: Proposta | null
  onEnviar: (dados: PropostaDados) => Promise<void>
  onCancelar: () => void
}

const campo =
  "w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-purple-500 focus:outline-none"

function minutos(h: string) {
  const [hh, mm] = h.split(":").map(Number)
  return hh * 60 + mm
}

export default function FormProposta({ titulo, rotuloEnvio, inicial, onEnviar, onCancelar }: Props) {
  const [valor, setValor] = useState(
    inicial ? inicial.valor.toFixed(2).replace(".", ",") : "",
  )
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "")
  const [formaPagamento, setFormaPagamento] = useState(inicial?.formaPagamento ?? FORMAS_PAGAMENTO[0])
  const [prazoEntrega, setPrazoEntrega] = useState(diaISO(inicial?.prazoEntrega))
  const [dataServico, setDataServico] = useState(diaISO(inicial?.dataServico))
  const [horaInicio, setHoraInicio] = useState(inicial?.horaInicio ?? "")
  const [horaFim, setHoraFim] = useState(inicial?.horaFim ?? "")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  const hoje = hojeISO()

  function validar(): PropostaDados | string {
    const v = lerValor(valor)
    if (v === null) return "Informe o valor (use 0 se não houver custo)."
    if (v === "invalido") return "Informe um valor numérico válido, com até duas casas decimais."
    if (!descricao.trim()) return "Descreva a proposta."
    if (!formaPagamento.trim()) return "Informe a forma de pagamento."
    if (prazoEntrega && prazoEntrega < hoje) return "O prazo de entrega não pode estar no passado."
    if (dataServico && dataServico < hoje) return "A data do serviço não pode estar no passado."
    if ((horaInicio || horaFim) && !dataServico) return "Informe a data do serviço para definir horários."
    if (horaFim && !horaInicio) return "Informe o horário de início junto com o de término."
    if (horaInicio && horaFim && minutos(horaInicio) >= minutos(horaFim)) {
      return "O horário de início deve ser antes do horário de término."
    }
    return {
      valor: v,
      descricao: descricao.trim(),
      formaPagamento: formaPagamento.trim(),
      prazoEntrega: prazoEntrega || undefined,
      dataServico: dataServico || undefined,
      horaInicio: horaInicio || undefined,
      horaFim: horaFim || undefined,
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro("")
    const resultado = validar()
    if (typeof resultado === "string") {
      setErro(resultado)
      return
    }
    setEnviando(true)
    try {
      await onEnviar(resultado)
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-4 rounded-2xl border border-purple-200 bg-purple-50/40 p-5">
      <h3 className="font-bold text-neutral-900">{titulo}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-neutral-700">
          Valor (R$) *
          <input
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="0,00"
            className={`${campo} mt-1`}
          />
        </label>
        <label className="text-sm font-semibold text-neutral-700">
          Forma de pagamento *
          <select value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)} className={`${campo} mt-1 bg-white`}>
            {!FORMAS_PAGAMENTO.includes(formaPagamento) && <option>{formaPagamento}</option>}
            {FORMAS_PAGAMENTO.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-sm font-semibold text-neutral-700">
        Descrição *
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          rows={3}
          maxLength={5000}
          className={`${campo} mt-1`}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold text-neutral-700">
          Prazo de entrega
          <input type="date" min={hoje} value={prazoEntrega} onChange={(e) => setPrazoEntrega(e.target.value)} className={`${campo} mt-1`} />
        </label>
        <label className="text-sm font-semibold text-neutral-700">
          Data do serviço
          <input type="date" min={hoje} value={dataServico} onChange={(e) => setDataServico(e.target.value)} className={`${campo} mt-1`} />
        </label>
        <label className="text-sm font-semibold text-neutral-700">
          Início
          <input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} className={`${campo} mt-1`} />
        </label>
        <label className="text-sm font-semibold text-neutral-700">
          Término
          <input type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} className={`${campo} mt-1`} />
        </label>
      </div>
      <p className="text-xs text-neutral-500">Datas e horários no fuso de Brasília.</p>

      {erro && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{erro}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          disabled={enviando}
          className="rounded-full bg-purple-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
        >
          {enviando ? "Enviando..." : rotuloEnvio}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          disabled={enviando}
          className="rounded-full border border-neutral-300 px-6 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-100"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
