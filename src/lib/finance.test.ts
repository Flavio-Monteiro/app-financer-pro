import { describe, it, expect } from "vitest";
import { resumo, parcelasMes, aporteNecessario, quitar, addMeses, brl, verificacoes, PREFS_PADRAO, divisaoRenda, analisarDivisao, saldoBeneficios, salarioFixo, type Dados } from "./finance";

const base = (): Dados => ({ prefs: { ...PREFS_PADRAO, teto_variaveis: 1000 }, rendas: [{ id: "r", nome: "Salário", valor: 3000, tipo: "Salário fixo", mes: null }], categorias: [],
  lancamentos: [{ id: "l1", data: "2026-11-03", descricao: "Mercado", categoria: "Alimentação", classificacao: "Essencial", bloco: "Variável", valor: 400, obs: "" },
    { id: "l2", data: "2026-11-05", descricao: "Bico", categoria: "Outros", classificacao: "Essencial", bloco: "Receita extra", valor: 200, obs: "" }],
  fixas: [{ id: "f", item: "Aluguel", categoria: "Moradia", classificacao: "Essencial", valor: 1200, inicio: "2026-01", fim: "2026-11", obs: "" }],
  parcelados: [{ id: "p", item: "TV", categoria: "Lazer", classificacao: "Não Essencial", valor: 100, primeira: "2026-10", total: 3, taxa: 0 }],
  metas: [{ id: "m", nome: "Reserva", alvo: 1000, prazo: null, aporte: 2000, taxa: 0, cor: "", icone: "", inicial: 0, criada: "" }], movimentos: [], dividas: [], notas: [], beneficio_movs: [], controle_acoes: [] });

describe("regras do orçamento", () => {
  it("mantém divisões independentes entre novembro e dezembro", () => {
    const d = base();
    d.prefs.divisao_mensal = { "2026-11": [{ nome: "Essencial", pct: 40 }], "2026-12": [{ nome: "Essencial", pct: 70 }] };
    expect(divisaoRenda(d, "2026-11").itens[0].valor).toBe(1280);
    expect(divisaoRenda(d, "2026-12").itens[0].valor).toBe(2100);
    d.prefs.divisao_mensal["2026-12"] = [{ nome: "Essencial", pct: 80 }];
    expect(divisaoRenda(d, "2026-11").itens[0].pct).toBe(40);
    expect(divisaoRenda(d, "2026-12").itens[0].pct).toBe(80);
  });
  it("preserva a divisão antiga como ponto de partida sem preencher outros meses", () => {
    const d = base(); d.prefs.divisao = [{ nome: "Essencial", pct: 50 }];
    d.prefs.divisao_mensal = { "2026-11": [] };
    expect(divisaoRenda(d, "2026-11").itens).toEqual([]);
    expect(divisaoRenda(d, "2026-12").itens[0].pct).toBe(50);
    expect(d.prefs.divisao_mensal["2026-12"]).toBeUndefined();
  });
  it("divisão sugerida cobre as despesas essenciais e dívidas primeiro", () => {
    const d = base(); d.dividas = [{ id: "x", descricao: "Cartão", saldo: 1000, taxa: 0.1, pagamento: 300 }];
    const a = analisarDivisao(d, "2026-11");
    // essenciais: aluguel 1200 + mercado 400 + dívida 300 = 1900 de 3200 (com receita extra) → 59,4%
    expect(a.essencial).toBe(1900);
    expect(a.necEss).toBe(59.4);
    expect(a.sugestao[0].pct).toBe(59.4);
    expect(a.sugestao.reduce((s, x) => s + x.pct, 0)).toBeCloseTo(100, 1);
  });
  it("VA/VR não entram na renda nem no saldo, e têm saldo próprio", () => {
    const d = base();
    d.rendas.push({ id: "va", nome: "VA", valor: 800, tipo: "Benefícios", mes: null });
    d.beneficio_movs = [{ id: "1", beneficio: "VA", tipo: "Recebimento", data: "2026-11-01", valor: 800, descricao: "" }, { id: "2", beneficio: "VA", tipo: "Uso", data: "2026-11-10", valor: 300, descricao: "" }];
    const r = resumo(d, "2026-11", "2026-11");
    expect(r.receitas).toBe(3200);
    expect(saldoBeneficios(d, "2026-11")[0]).toMatchObject({ previsto: 800, recebidoMes: 800, usadoMes: 300, saldo: 500 });
  });
  it("rendas extraordinárias entram só no mês informado e não alteram o salário fixo", () => {
    const d = base();
    d.rendas.push({ id: "13", nome: "13º", valor: 3000, tipo: "Rendas Extraordinárias", mes: "2026-12" });
    d.rendas.push({ id: "b", nome: "Comissão", valor: 500, tipo: "Outras Rendas", mes: null });
    expect(resumo(d, "2026-11", "2026-11").receitas).toBe(3000 + 500 + 200);
    expect(resumo(d, "2026-12", "2026-11").extraordinarias).toBe(3000);
    expect(salarioFixo(d)).toBe(3000);
  });
  it("receitas = renda fixa + receitas extras; despesas = fixas + parcelas + variáveis + faturas", () => {
    const r = resumo(base(), "2026-11", "2026-11");
    expect(r.receitas).toBe(3200);
    expect(r.despesas).toBe(1200 + 100 + 400);
    expect(r.saldo).toBe(1500);
    expect(r.pode_gastar).toBe(600);
    expect(r.falta_cortar).toBe(500);
  });
  it("conta fixa sai depois do mês de fim", () => {
    expect(resumo(base(), "2026-12", "2026-11").fixas).toBe(0);
  });
  it("teto e estimativas não contam como despesa quando nada foi gasto", () => {
    const d = base(); d.prefs.var_projetado = 900; d.prefs.teto_variaveis = 1500;
    const r = resumo(d, "2027-01", "2026-11");
    expect(r.variaveis).toBe(0);
    expect(r.despesas).toBe(0);
    expect(r.estimado).toBe(900);
  });
  it("divide a renda pelos percentuais escolhidos", () => {
    const d = base(); d.prefs.divisao = [{ nome: "Essencial", pct: 40 }, { nome: "Lazer", pct: 15 }, { nome: "Investimentos", pct: 45 }];
    const r = divisaoRenda(d);
    expect(r.itens.map((x) => x.valor)).toEqual([1200, 450, 1350]);
    expect(r.totalPct).toBe(100);
    expect(r.livre).toBe(0);
  });
  it("parcela avança sozinha e some depois da última", () => {
    expect(parcelasMes(base(), "2026-12")[0]).toMatchObject({ n: 3, restantes: 1 });
    expect(parcelasMes(base(), "2027-01")).toHaveLength(0);
  });
  it("aporte necessário sem rendimento divide o que falta pelos meses", () => {
    expect(aporteNecessario(12000, 0, 12, 0)).toBe(1000);
  });
  it("dívida cujo pagamento não cobre os juros nunca é quitada", () => {
    expect(quitar(1000, 0.1, 100)[0]).toBeNull();
    expect(quitar(1000, 0, 250)[0]).toBe(4);
  });
  it("formata reais e meses", () => {
    expect(brl(-1234.5)).toBe("-R$ 1.234,50");
    expect(addMeses("2026-11", 3)).toBe("2027-02");
  });
  it("semáforo marca saldo negativo como perigo", () => {
    const d = base(); d.rendas[0].valor = 100;
    expect(verificacoes(d, "2026-11", new Date(2026, 10, 15))[0].nivel).toBe("bad");
  });
});
