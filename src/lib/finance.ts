// Port of the original desktop app's calculation rules (db.py / pages). Pure functions only.
export const BLOCOS = ["Variável", "Fatura", "Receita extra"] as const;
export const CLASSIF = ["Essencial", "Não Essencial"] as const;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export type Divisao = { nome: string; pct: number };
export type Prefs = { divisao: Divisao[]; divisao_mensal?: Record<string, Divisao[]>; familia: string; tema: string; teto_variaveis: number; var_projetado: number; fat_projetado: number; teto_comprometimento: number; boas_vindas: boolean };
export const TIPOS_RENDA = ["Salário fixo", "Outras Rendas", "Rendas Extraordinárias", "Benefícios"] as const;
export type Renda = { id: string; nome: string; valor: number; tipo: string; mes: string | null };
export type BeneficioMov = { id: string; beneficio: string; tipo: string; data: string; valor: number; descricao: string };
export type Acao = { id: string; mes: string; chave: string; texto: string };
export type Categoria = { id: string; nome: string; classificacao: string; limite: number };
export type Lancamento = { id: string; data: string; descricao: string; categoria: string; classificacao: string; bloco: string; valor: number; obs: string };
export type Fixa = { id: string; item: string; categoria: string; classificacao: string; valor: number; inicio: string | null; fim: string | null; obs: string };
export type Parcelado = { id: string; item: string; categoria: string; classificacao: string; valor: number; primeira: string; total: number; taxa: number };
export type Meta = { id: string; nome: string; alvo: number; prazo: string | null; aporte: number; taxa: number; cor: string; icone: string; inicial: number; criada: string };
export type Movimento = { id: string; meta_id: string; data: string; tipo: string; valor: number; obs: string };
export type Divida = { id: string; descricao: string; saldo: number; taxa: number; pagamento: number };
export type Nota = { id: string; titulo: string; conteudo: string; fixada: boolean; atualizada: string };
export type Dados = { prefs: Prefs; rendas: Renda[]; categorias: Categoria[]; lancamentos: Lancamento[]; fixas: Fixa[]; parcelados: Parcelado[]; metas: Meta[]; movimentos: Movimento[]; dividas: Divida[]; notas: Nota[]; beneficio_movs: BeneficioMov[]; controle_acoes: Acao[] };
export type Nivel = "good" | "warn" | "bad";

export const PREFS_PADRAO: Prefs = { divisao: [], familia: "", tema: "light", teto_variaveis: 0, var_projetado: 0, fat_projetado: 0, teto_comprometimento: 0.3, boas_vindas: false };

export function brl(v: number, sinal = false) {
  v = Number(v) || 0;
  const s = Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pre = v < -0.004 ? "-" : sinal && v > 0.004 ? "+" : "";
  return `${pre}R$ ${s}`;
}
export const pct = (v: number) => `${((v || 0) * 100).toFixed(1).replace(".", ",")}%`;
export function hojeISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const mesAtual = (d = new Date()) => hojeISO(d).slice(0, 7);
export function addMeses(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number); const t = y * 12 + mo - 1 + n;
  return `${String(Math.floor(t / 12)).padStart(4, "0")}-${String((t % 12) + 1).padStart(2, "0")}`;
}
export function difMeses(a: string, b: string) {
  const [ya, ma] = a.split("-").map(Number); const [yb, mb] = b.split("-").map(Number);
  return (yb - ya) * 12 + mb - ma;
}
export function nomeMes(m: string, curto = false) {
  const [y, mo] = m.split("-").map(Number);
  return curto ? `${MESES[mo - 1]}/${String(y).slice(2)}` : `${MESES_LONGO[mo - 1]} de ${y}`;
}
export function dataBR(iso: string) {
  if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-"); return d ? `${d}/${m}/${y}` : iso;
}
export const diasNoMes = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };

/** An income counts in month m when it has no month (recurring) or its month is m. Benefits (VA/VR) are never money income. */
const rendaNoMes = (r: Renda, m?: string) => r.tipo !== "Benefícios" && (!r.mes || r.mes === m);
const somaTipo = (d: Dados, m: string | undefined, tipo: string) => d.rendas.filter((r) => (r.tipo || "Salário fixo") === tipo && rendaNoMes({ ...r, tipo }, m)).reduce((s, r) => s + Number(r.valor), 0);
/** Recurring money income (salary + recurring other income). Used for the income split. */
export const rendaBase = (d: Dados) => d.rendas.filter((r) => r.tipo !== "Benefícios" && !r.mes).reduce((s, r) => s + Number(r.valor), 0);
export const salarioFixo = (d: Dados) => d.rendas.filter((r) => (r.tipo || "Salário fixo") === "Salário fixo" && !r.mes).reduce((s, r) => s + Number(r.valor), 0);
export function rendasDoMes(d: Dados, m: string) {
  const salario = somaTipo(d, m, "Salário fixo"); const outras = somaTipo(d, m, "Outras Rendas"); const extraordinarias = somaTipo(d, m, "Rendas Extraordinárias");
  return { salario, outras, extraordinarias, total: salario + outras + extraordinarias };
}
/** VA/VR control: received, used and available balance — kept outside the money balance. */
export function saldoBeneficios(d: Dados, m?: string) {
  return ["VA", "VR"].map((b) => {
    const movs = d.beneficio_movs.filter((x) => x.beneficio === b);
    const doMes = m ? movs.filter((x) => x.data.slice(0, 7) === m) : movs;
    const rec = (a: BeneficioMov[]) => a.filter((x) => x.tipo === "Recebimento").reduce((s, x) => s + Number(x.valor), 0);
    const uso = (a: BeneficioMov[]) => a.filter((x) => x.tipo === "Uso").reduce((s, x) => s + Number(x.valor), 0);
    const previsto = d.rendas.filter((r) => r.tipo === "Benefícios" && r.nome.toUpperCase().includes(b)).reduce((s, r) => s + Number(r.valor), 0);
    return { beneficio: b, previsto, recebidoMes: rec(doMes), usadoMes: uso(doMes), saldo: rec(movs) - uso(movs) };
  });
}
export const fixasMes = (d: Dados, m: string) => d.fixas.filter((f) => (!f.inicio || f.inicio <= m) && (!f.fim || f.fim >= m));
export function parcelasMes(d: Dados, m: string) {
  const out: (Parcelado & { n: number; restantes: number })[] = [];
  for (const p of d.parcelados) {
    const n = difMeses(p.primeira, m) + 1;
    if (n >= 1 && n <= (p.total || 1)) out.push({ ...p, n, restantes: p.total - n + 1 });
  }
  return out;
}
export function lancMes(d: Dados, m: string, bloco?: string) {
  return d.lancamentos.filter((l) => l.data.slice(0, 7) === m && (!bloco || l.bloco === bloco))
    .sort((a, b) => a.data.localeCompare(b.data));
}
export const saldoMeta = (d: Dados, meta: Meta) =>
  Number(meta.inicial || 0) + d.movimentos.filter((x) => x.meta_id === meta.id).reduce((s, x) => s + (x.tipo === "Retirada" ? -x.valor : Number(x.valor)), 0);

export type Resumo = ReturnType<typeof resumo>;
export function resumo(d: Dados, m: string, hoje = mesAtual()) {
  const lanc = lancMes(d, m);
  const tem = lanc.some((l) => l.bloco !== "Receita extra");
  const projetado = !tem && m > hoje;
  const sum = (b: string) => lanc.filter((l) => l.bloco === b).reduce((s, l) => s + Number(l.valor), 0);
  const rm = rendasDoMes(d, m);
  const receitas = rm.total + sum("Receita extra");
  const fx = fixasMes(d, m); const fixas = fx.reduce((s, f) => s + Number(f.valor), 0);
  const parc = parcelasMes(d, m); const parcelas = parc.reduce((s, p) => s + Number(p.valor), 0);
  // Only what was really spent counts. The variable-spending limit and the future estimates are shown apart, never as an expense.
  const variaveis = sum("Variável");
  const faturas = sum("Fatura");
  const estimado = projetado ? Number(d.prefs.var_projetado) + Number(d.prefs.fat_projetado) : 0;
  const despesas = fixas + parcelas + variaveis + faturas;
  const teto = Number(d.prefs.teto_variaveis) || 0;
  const aporte = d.metas.reduce((s, x) => s + Number(x.aporte || 0), 0);
  const saldo = receitas - despesas;
  return { mes: m, salario: rm.salario, outras_rendas: rm.outras, extraordinarias: rm.extraordinarias, receitas_extras: sum("Receita extra"), receitas, fixas, parcelas, variaveis, faturas, despesas, saldo, projetado, estimado, n_fixas: fx.length, n_parc: parc.length, teto,
    pode_gastar: teto ? teto - variaveis : 0, aporte_planejado: aporte, falta_cortar: Math.max(0, aporte - saldo) };
}

/** Splits the registered monthly income by the user's percentages. */
export function divisaoDoMes(p: Prefs, m: string): Divisao[] {
  return p.divisao_mensal?.[m] ?? p.divisao ?? [];
}
export function divisaoRenda(d: Dados, m?: string) {
  const renda = m ? rendasDoMes(d, m).total + lancMes(d, m, "Receita extra").reduce((s, l) => s + Number(l.valor), 0) : rendaBase(d);
  const itens = (m ? divisaoDoMes(d.prefs, m) : d.prefs.divisao ?? []).map((x) => ({ ...x, valor: (renda * (Number(x.pct) || 0)) / 100 }));
  const total = itens.reduce((s, x) => s + (Number(x.pct) || 0), 0);
  return { renda, itens, totalPct: total, livre: renda - itens.reduce((s, x) => s + x.valor, 0) };
}

/** Real monthly needs vs. the user's split, plus a suggested split that covers what is owed. */
export function analisarDivisao(d: Dados, m: string) {
  const renda = rendasDoMes(d, m).total + lancMes(d, m, "Receita extra").reduce((s, l) => s + Number(l.valor), 0);
  const g = gastosDetalhados(d, m);
  const dividas = d.dividas.reduce((s, x) => s + Number(x.pagamento || 0), 0);
  const essencial = g.filter((x) => x.classif === "Essencial").reduce((s, x) => s + x.valor, 0) + dividas;
  const naoEssencial = g.filter((x) => x.classif !== "Essencial").reduce((s, x) => s + x.valor, 0);
  const p = (v: number) => (renda ? Math.ceil((v / renda) * 1000) / 10 : 0);
  const necEss = p(essencial), necLazer = p(naoEssencial);
  // suggestion: cover essentials first, then leisure (capped at 15%), remaining split 60/40 investments/reserve
  let ess = Math.min(100, necEss); let lazer = Math.min(necLazer, 15, 100 - ess); const resto = Math.max(0, 100 - ess - lazer);
  const invest = Math.round(resto * 0.6 * 10) / 10; const reserva = Math.round((resto - invest) * 10) / 10;
  ess = Math.round(ess * 10) / 10; lazer = Math.round(lazer * 10) / 10;
  const sugestao: Divisao[] = [{ nome: "Essencial", pct: ess }, { nome: "Lazer", pct: lazer }, { nome: "Investimentos", pct: invest }, { nome: "Reserva", pct: reserva }];
  return { renda, essencial, naoEssencial, dividas, necEss, necLazer, falta: Math.max(0, essencial + naoEssencial - renda), sugestao };
}

export type Gasto = { desc: string; cat: string; classif: string; tipo: string; valor: number };
export function gastosDetalhados(d: Dados, m: string): Gasto[] {
  return [
    ...fixasMes(d, m).map((f) => ({ desc: f.item, cat: f.categoria, classif: f.classificacao, tipo: "Fixa", valor: Number(f.valor) })),
    ...parcelasMes(d, m).map((p) => ({ desc: p.item, cat: p.categoria, classif: p.classificacao, tipo: "Parcela", valor: Number(p.valor) })),
    ...lancMes(d, m).filter((l) => l.bloco !== "Receita extra").map((l) => ({ desc: l.descricao, cat: l.categoria, classif: l.classificacao, tipo: l.bloco, valor: Number(l.valor) })),
  ];
}
export const custoEssencial = (d: Dados, m: string) => gastosDetalhados(d, m).filter((g) => g.classif === "Essencial").reduce((s, g) => s + g.valor, 0);
export function porCategoria(g: Gasto[]) {
  const c: Record<string, number> = {}; for (const i of g) c[i.cat] = (c[i.cat] || 0) + i.valor; return c;
}

export function aporteNecessario(alvo: number, inicial: number, meses: number, taxaMes: number) {
  if (meses <= 0) return Math.max(0, alvo - inicial);
  if (taxaMes <= 0) return Math.max(0, (alvo - inicial) / meses);
  const f = (1 + taxaMes) ** meses; return Math.max(0, ((alvo - inicial * f) * taxaMes) / (f - 1));
}
export function mesesPara(alvo: number, inicial: number, aporte: number, taxaMes: number, limite = 1200) {
  let s = inicial, n = 0; while (s < alvo && n < limite) { s = s * (1 + taxaMes) + aporte; n++; }
  return s >= alvo ? n : null;
}
export const taxaMensal = (taxaAno: number) => (1 + taxaAno) ** (1 / 12) - 1;
export function evolucao(inicial: number, aporte: number, taxaMes: number, meses: number) {
  let s = inicial, inv = inicial; const out = [{ mes: 0, saldo: inicial, investido: inicial }];
  for (let i = 1; i <= meses; i++) { s = s * (1 + taxaMes) + aporte; inv += aporte; out.push({ mes: i, saldo: s, investido: inv }); }
  return out;
}
export function quitar(saldo: number, taxa: number, pag: number): [number | null, number | null] {
  if (pag <= saldo * taxa) return [null, null];
  let s = saldo, n = 0, j = 0; while (s > 0.01 && n < 600) { const ju = s * taxa; s = s + ju - pag; j += ju; n++; }
  return [n, j];
}

export type Check = { nome: string; resultado: string; meta: string; nivel: Nivel; acao: string };
export function verificacoes(d: Dados, m: string, hoje = new Date()): Check[] {
  const r = resumo(d, m, mesAtual(hoje)); const out: Check[] = []; const meta = r.aporte_planejado;
  out.push({ nome: "Saldo do mês (receita − despesas)", resultado: brl(r.saldo), meta: brl(meta),
    nivel: r.saldo < 0 ? "bad" : r.saldo < meta ? "warn" : "good",
    acao: r.saldo < 0 ? "Faltam recursos: veja os cortes abaixo." : r.saldo < meta ? "Fecha no azul, mas não cobre os aportes das metas." : "Sobra o suficiente: faça os depósitos nas metas." });
  if (r.teto) {
    const u = r.variaveis / r.teto;
    out.push({ nome: "Gastos variáveis × teto", resultado: brl(r.variaveis), meta: brl(r.teto), nivel: u > 1 ? "bad" : u > 0.85 ? "warn" : "good",
      acao: u <= 1 ? `Ainda pode gastar ${brl(r.teto - r.variaveis)}.` : `Estourou ${brl(r.variaveis - r.teto)}.` });
    if (m === mesAtual(hoje)) {
      const prev = (r.variaveis / hoje.getDate()) * diasNoMes(m);
      out.push({ nome: "Ritmo: onde o mês vai fechar", resultado: brl(prev), meta: brl(r.teto), nivel: prev > r.teto ? "bad" : "good",
        acao: prev > r.teto ? "Diminua o ritmo de gastos." : "No ritmo atual, fecha dentro do teto." });
    }
  } else out.push({ nome: "Teto dos gastos variáveis", resultado: "não definido", meta: "—", nivel: "warn", acao: "Defina um teto em Configurações." });
  const lim = Number(d.prefs.teto_comprometimento ?? 0.3); const peso = (r.parcelas + r.faturas) / (r.receitas || 1);
  out.push({ nome: "Peso das parcelas + faturas na renda", resultado: pct(peso), meta: pct(lim), nivel: peso > lim ? "bad" : peso > lim * 0.8 ? "warn" : "good",
    acao: peso > lim * 0.8 ? "Evite novos parcelamentos." : "Comprometimento saudável." });
  const pe = custoEssencial(d, m) / (r.receitas || 1);
  out.push({ nome: "Custo essencial × renda", resultado: pct(pe), meta: pct(0.6), nivel: pe > 0.8 ? "bad" : pe > 0.6 ? "warn" : "good",
    acao: pe > 0.6 ? "Essenciais muito altos: renegocie contas fixas." : "Essenciais sob controle." });
  const lm = lancMes(d, m);
  const estour = d.categorias.filter((c) => c.limite > 0 && lm.filter((l) => l.categoria === c.nome && l.bloco !== "Receita extra").reduce((s, l) => s + Number(l.valor), 0) > c.limite);
  out.push({ nome: "Categorias acima do limite", resultado: String(estour.length), meta: "0", nivel: estour.length ? "bad" : "good",
    acao: estour.length ? "Estouradas: " + estour.map((c) => c.nome).join(", ") : "Nenhuma categoria estourou." });
  const metas = d.metas.filter((x) => x.aporte > 0);
  const feitas = metas.filter((mt) => d.movimentos.some((mv) => mv.meta_id === mt.id && mv.data.slice(0, 7) === m && mv.tipo === "Depósito"));
  out.push({ nome: "Aportes das metas feitos no mês", resultado: `${feitas.length} de ${metas.length}`, meta: String(metas.length),
    nivel: feitas.length >= metas.length ? "good" : feitas.length ? "warn" : "bad",
    acao: feitas.length >= metas.length ? "Todos os aportes feitos!" : "Registre os depósitos em Reservas & Metas." });
  const fim = parcelasMes(d, m).filter((p) => p.restantes === 1);
  out.push({ nome: "Parcelamentos terminando este mês", resultado: String(fim.length), meta: "—", nivel: "good",
    acao: fim.length ? `Folga de ${brl(fim.reduce((s, p) => s + Number(p.valor), 0))} no próximo mês: direcione para uma meta!` : "Nenhum termina este mês." });
  return out;
}

export function alertaMes(r: Resumo): { nivel: Nivel; texto: string } {
  if (r.saldo < 0) return { nivel: "bad", texto: `ATENÇÃO: neste mês as contas passam da renda em ${brl(-r.saldo)}` };
  if (r.saldo < r.aporte_planejado) return { nivel: "warn", texto: `CUIDADO: fecha no azul (sobram ${brl(r.saldo)}), mas não dá para fazer todos os aportes (${brl(r.aporte_planejado)})` };
  return { nivel: "good", texto: `TUDO CERTO: sobram ${brl(r.saldo)} e dá para guardar nas reservas` };
}

export function mesesLista(d: Dados, hoje = mesAtual()) {
  const min = d.lancamentos.reduce<string | null>((a, l) => (!a || l.data.slice(0, 7) < a ? l.data.slice(0, 7) : a), null);
  const lim = addMeses(hoje, -12); const ini = !min || lim < min ? lim : min;
  const n = Math.max(0, difMeses(ini, hoje));
  return Array.from({ length: n + 37 }, (_, i) => addMeses(ini, i));
}
