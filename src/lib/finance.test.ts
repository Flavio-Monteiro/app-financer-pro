import { describe, it, expect } from "vitest";
import { resumo, parcelasMes, aporteNecessario, quitar, addMeses, brl, verificacoes, PREFS_PADRAO, divisaoRenda, type Dados } from "./finance";

const base = (): Dados => ({ prefs: { ...PREFS_PADRAO, teto_variaveis: 1000 }, rendas: [{ id: "r", nome: "Salário", valor: 3000 }], categorias: [],
  lancamentos: [{ id: "l1", data: "2026-11-03", descricao: "Mercado", categoria: "Alimentação", classificacao: "Essencial", bloco: "Variável", valor: 400, obs: "" },
    { id: "l2", data: "2026-11-05", descricao: "Bico", categoria: "Outros", classificacao: "Essencial", bloco: "Receita extra", valor: 200, obs: "" }],
  fixas: [{ id: "f", item: "Aluguel", categoria: "Moradia", classificacao: "Essencial", valor: 1200, inicio: "2026-01", fim: "2026-11", obs: "" }],
  parcelados: [{ id: "p", item: "TV", categoria: "Lazer", classificacao: "Não Essencial", valor: 100, primeira: "2026-10", total: 3, taxa: 0 }],
  metas: [{ id: "m", nome: "Reserva", alvo: 1000, prazo: null, aporte: 2000, taxa: 0, cor: "", icone: "", inicial: 0, criada: "" }], movimentos: [], dividas: [], notas: [] });

describe("regras do orçamento", () => {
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
