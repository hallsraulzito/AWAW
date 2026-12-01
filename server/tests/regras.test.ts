import test from "node:test";
import assert from "node:assert/strict";
import {
  ErroHttp,
  diaCivil,
  instanteNoFuso,
  instantesDaProposta,
  lerData,
  motivoBloqueioCancelamento,
  validarDadosProposta,
} from "../src/lib/regras.js";

// "Agora" fixo: sábado, 28/11/2026, 12:00 em São Paulo.
const AGORA = new Date("2026-11-28T15:00:00Z");

const base = {
  valor: 500,
  descricao: "Pintura de mural na fachada",
  formaPagamento: "pix",
};

function erro400(fn: () => unknown, trecho?: RegExp) {
  assert.throws(fn, (e: unknown) => {
    assert.ok(e instanceof ErroHttp);
    assert.equal(e.status, 400);
    if (trecho) assert.match(e.message, trecho);
    return true;
  });
}

/* ---------- datas e fuso ---------- */
test("lerData: dia simples vira meio-dia em São Paulo e mantém o dia civil", () => {
  const d = lerData("2026-12-10", "x")!;
  assert.equal(d.toISOString(), "2026-12-10T15:00:00.000Z");
  assert.equal(diaCivil(d), "2026-12-10");
});

test("lerData: vazio é undefined; inválidos são rejeitados", () => {
  assert.equal(lerData(undefined, "x"), undefined);
  assert.equal(lerData("", "x"), undefined);
  erro400(() => lerData("2026-02-30", "x"));
  erro400(() => lerData("10/12/2026", "x"));
  erro400(() => lerData(20261210, "x"));
  erro400(() => lerData({}, "x"));
});

test("instanteNoFuso: 19:30 em São Paulo = 22:30 UTC", () => {
  const d = lerData("2026-12-10", "x")!;
  assert.equal(instanteNoFuso(d, "19:30").toISOString(), "2026-12-10T22:30:00.000Z");
});

/* ---------- validação da proposta ---------- */
test("valor zero é aceito, mas ausência de valor não é zero", () => {
  assert.equal(validarDadosProposta({ ...base, valor: 0 }, AGORA).valor, 0);
  erro400(() => validarDadosProposta({ descricao: "a", formaPagamento: "pix" }, AGORA), /valor/i);
  erro400(() => validarDadosProposta({ ...base, valor: null }, AGORA));
  erro400(() => validarDadosProposta({ ...base, valor: "" }, AGORA));
});

test("valor inválido: NaN, infinito, negativo, texto, muitas casas, enorme", () => {
  for (const valor of [NaN, Infinity, -1, "100", 10.555, 2_000_000_000]) {
    erro400(() => validarDadosProposta({ ...base, valor }, AGORA));
  }
  assert.equal(validarDadosProposta({ ...base, valor: 199.9 }, AGORA).valor, 199.9);
});

test("descrição e forma de pagamento são obrigatórias", () => {
  erro400(() => validarDadosProposta({ ...base, descricao: "   " }, AGORA));
  erro400(() => validarDadosProposta({ ...base, formaPagamento: "" }, AGORA));
  erro400(() => validarDadosProposta({ ...base, descricao: "x".repeat(5001) }, AGORA));
});

test("datas no passado são rejeitadas; hoje e futuro são aceitos", () => {
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-11-27" }, AGORA));
  erro400(() => validarDadosProposta({ ...base, prazoEntrega: "2026-11-01" }, AGORA));
  assert.ok(validarDadosProposta({ ...base, dataServico: "2026-11-28" }, AGORA).dataServico);
  assert.ok(validarDadosProposta({ ...base, prazoEntrega: "2027-01-10" }, AGORA).prazoEntrega);
});

test("fuso: 22:00 de 28/11 em SP (01:00Z de 29/11) ainda é o dia 28", () => {
  const tarde = new Date("2026-11-29T01:00:00Z");
  assert.ok(validarDadosProposta({ ...base, dataServico: "2026-11-28" }, tarde).dataServico);
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-11-27" }, tarde));
});

test("horários: formato, ordem, dependência da data e início no futuro", () => {
  const ok = validarDadosProposta(
    { ...base, dataServico: "2026-12-10", horaInicio: "19:00", horaFim: "22:30" },
    AGORA,
  );
  assert.equal(ok.horaInicio, "19:00");
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-12-10", horaInicio: "7:00" }, AGORA));
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-12-10", horaInicio: "25:00" }, AGORA));
  erro400(() =>
    validarDadosProposta({ ...base, dataServico: "2026-12-10", horaInicio: "20:00", horaFim: "20:00" }, AGORA),
  );
  erro400(() =>
    validarDadosProposta({ ...base, dataServico: "2026-12-10", horaInicio: "22:00", horaFim: "21:00" }, AGORA),
  );
  erro400(() => validarDadosProposta({ ...base, horaInicio: "10:00" }, AGORA), /data do servi/i);
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-12-10", horaFim: "10:00" }, AGORA));
  // hoje às 10:00 (SP) já passou (agora = 12:00 SP)
  erro400(() => validarDadosProposta({ ...base, dataServico: "2026-11-28", horaInicio: "10:00" }, AGORA));
  assert.ok(validarDadosProposta({ ...base, dataServico: "2026-11-28", horaInicio: "18:00" }, AGORA));
});

test("corpo ausente é tratado como inválido (400), nunca como erro interno", () => {
  erro400(() => validarDadosProposta(undefined, AGORA));
});

test("instantesDaProposta calcula início/fim no fuso correto", () => {
  const d = lerData("2026-12-10", "x")!;
  const { inicio, fim } = instantesDaProposta({ dataServico: d, horaInicio: "19:00", horaFim: "22:00" });
  assert.equal(inicio!.toISOString(), "2026-12-10T22:00:00.000Z");
  assert.equal(fim!.toISOString(), "2026-12-11T01:00:00.000Z");
  const prazo = new Date("2027-01-10T15:00:00Z");
  assert.deepEqual(instantesDaProposta({ prazoEntrega: prazo }), { inicio: undefined, fim: prazo });
});

/* ---------- regras de cancelamento ---------- */
const dias = (n: number) => new Date(AGORA.getTime() + n * 24 * 60 * 60 * 1000);
const aceita = (dataInicio?: Date) => ({ status: "aceita", dataInicio, solicitacoesCancelamento: [] });

test("cancelamento: antecedência mínima de 7 dias", () => {
  assert.equal(motivoBloqueioCancelamento(aceita(dias(10)), 0, AGORA), null);
  assert.equal(motivoBloqueioCancelamento(aceita(dias(7)), 0, AGORA), null); // exatamente 7 dias
  assert.match(motivoBloqueioCancelamento(aceita(dias(6.9)), 0, AGORA)!, /7 dias/);
  assert.match(motivoBloqueioCancelamento(aceita(dias(1)), 0, AGORA)!, /7 dias/);
});

test("cancelamento: não é possível depois do início do serviço", () => {
  assert.match(motivoBloqueioCancelamento(aceita(dias(-1)), 0, AGORA)!, /já começou/);
  assert.match(
    motivoBloqueioCancelamento({ status: "em_andamento", dataInicio: dias(30) }, 0, AGORA)!,
    /já foi iniciado/,
  );
});

test("cancelamento: limite de 5 solicitações por usuário", () => {
  assert.equal(motivoBloqueioCancelamento(aceita(dias(20)), 4, AGORA), null);
  assert.match(motivoBloqueioCancelamento(aceita(dias(20)), 5, AGORA)!, /limite de 5/);
});

test("cancelamento: só em contratações aceitas e sem solicitação pendente", () => {
  for (const status of ["solicitada", "recusada", "concluida", "cancelada"]) {
    assert.ok(motivoBloqueioCancelamento({ status, dataInicio: dias(30) }, 0, AGORA));
  }
  assert.match(
    motivoBloqueioCancelamento(
      { status: "aceita", dataInicio: dias(30), solicitacoesCancelamento: [{ status: "pendente" }] },
      0,
      AGORA,
    )!,
    /aguardando resposta/,
  );
  // solicitação anterior recusada não bloqueia uma nova (apenas conta no limite)
  assert.equal(
    motivoBloqueioCancelamento(
      { status: "aceita", dataInicio: dias(30), solicitacoesCancelamento: [{ status: "recusada" }] },
      1,
      AGORA,
    ),
    null,
  );
});

test("cancelamento: sem data de início definida, a antecedência não é avaliável (decisão registrada)", () => {
  assert.equal(motivoBloqueioCancelamento(aceita(undefined), 0, AGORA), null);
});
