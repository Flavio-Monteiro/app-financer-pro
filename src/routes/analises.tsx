import { createFileRoute } from "@tanstack/react-router";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Kpi, Panel, Secao, Tabela } from "@/components/app/ui";
import { Area, AreaChart, Bar, BarChart, BarrasH, Box, CartesianGrid, Cell, COR, eixo, Legend, Line, LineChart, moneyTick, ReferenceLine, Rosca, Tooltip, tt, Vazio, XAxis, YAxis } from "@/components/app/charts";
import { addMeses, brl, diasNoMes, gastosDetalhados, lancMes, mesAtual, nomeMes, pct, porCategoria, resumo } from "@/lib/finance";

export const Route = createFileRoute("/analises")({
  head: () => ({ meta: [{ title: "Análises — Orçamento Familiar Pro" }, { name: "description", content: "Gráficos de essenciais, categorias, ritmo de gastos e taxa de poupança." },
    { property: "og:title", content: "Análises — Orçamento Familiar Pro" }, { property: "og:description", content: "Gráficos de essenciais, categorias, ritmo de gastos e taxa de poupança." }] }),
  component: () => <AppShell titulo="Análises & Gráficos" emoji="📈" sub="Entenda para onde vai seu dinheiro: essenciais, categorias, ritmo e poupança."><Pagina /></AppShell>,
});

function Pagina() {
  const { dados: d, mes: m } = useApp();
  const it = gastosDetalhados(d, m); const r = resumo(d, m);
  const tot = it.reduce((s, i) => s + i.valor, 0); const es = it.filter((i) => i.classif === "Essencial").reduce((s, i) => s + i.valor, 0);
  const cat = porCategoria(it); const catOrd = Object.entries(cat).sort((a, b) => b[1] - a[1]);
  const dias = diasNoMes(m); const dd = m === mesAtual() ? new Date().getDate() : dias;
  const tx = r.saldo / (r.receitas || 1);

  const seis = Array.from({ length: 6 }, (_, i) => addMeses(m, i - 5)); const tops = catOrd.slice(0, 5).map(([c]) => c);
  const evo = seis.map((x) => { const pc = porCategoria(gastosDetalhados(d, x)); return { mes: nomeMes(x, true), ...Object.fromEntries(tops.map((c) => [c, pc[c] || 0])) }; });

  const lv = lancMes(d, m, "Variável"); const porDia: number[] = Array(dias + 1).fill(0);
  for (const l of lv) porDia[Number(l.data.slice(8, 10))] += l.valor;
  let ac = 0; const ritmo = Array.from({ length: dias }, (_, i) => { ac += porDia[i + 1]; return { dia: i + 1, acumulado: ac, ideal: r.teto ? (r.teto * i) / (dias - 1 || 1) : undefined }; });

  const doze = Array.from({ length: 12 }, (_, i) => addMeses(m, i - 11)).map((x) => {
    const g = gastosDetalhados(d, x); const e = g.filter((i) => i.classif === "Essencial").reduce((s, i) => s + i.valor, 0);
    const rr = resumo(d, x); return { mes: nomeMes(x, true), essencial: e, nao: g.reduce((s, i) => s + i.valor, 0) - e, taxa: (rr.saldo / (rr.receitas || 1)) * 100 };
  });
  const ec: Record<string, number> = {}; for (const i of it) if (i.classif === "Essencial") ec[i.cat] = (ec[i.cat] || 0) + i.valor;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Peso dos essenciais" icone="✔" cor="blue" valor={pct(es / (tot || 1))} sub={`${brl(es)} de ${brl(tot)}`} />
        <Kpi titulo="Categoria campeã" icone="★" cor="orange" valor={catOrd[0]?.[0] ?? "—"} sub={catOrd[0] ? `${brl(catOrd[0][1])} · ${pct(catOrd[0][1] / (tot || 1))} do total` : "sem gastos"} />
        <Kpi titulo="Média diária (variáveis)" icone="◷" cor="teal" valor={brl(r.variaveis / dd)} sub={`em ${dd} dia(s)`} />
        <Kpi titulo="Taxa de poupança" icone="🐷" cor="green" valor={pct(tx)} negativo={tx < 0} sub="saldo ÷ receitas" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel titulo="Essencial × não essencial" icone="🥧"><Rosca dados={[{ nome: "Essencial", valor: es }, { nome: "Não essencial", valor: tot - es }]} centro={brl(tot)} /></Panel>
        <Panel titulo="Categorias que mais gastam" icone="🏷️"><BarrasH dados={catOrd.slice(0, 10).map(([nome, valor]) => ({ nome, valor }))} /></Panel>
        <Panel titulo="Despesas por tipo" icone="🧩"><Rosca centro={brl(r.despesas)} dados={[{ nome: "Fixas", valor: r.fixas }, { nome: "Variáveis", valor: r.variaveis }, { nome: "Parcelas", valor: r.parcelas }, { nome: "Faturas", valor: r.faturas }]} /></Panel>
        <Panel titulo="Evolução das top categorias (6 meses)" icone="📊">
          {tops.length ? <Box><BarChart data={evo}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="mes" {...eixo} /><YAxis tickFormatter={moneyTick} {...eixo} />
            <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />{tops.map((c, k) => <Bar key={c} dataKey={c} stackId="a" fill={COR[k]} />)}</BarChart></Box> : <Vazio />}
        </Panel>
        <Panel titulo="Gasto acumulado no mês × teto" icone="📉">
          {lv.length || r.teto ? <Box><LineChart data={ritmo}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="dia" {...eixo} /><YAxis tickFormatter={moneyTick} {...eixo} />
            <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Line dataKey="acumulado" name="Acumulado" stroke={COR[0]} strokeWidth={2.4} dot={false} />
            {r.teto > 0 && <Line dataKey="ideal" name="Ritmo ideal" stroke={COR[2]} strokeDasharray="3 3" dot={false} />}
            {r.teto > 0 && <ReferenceLine y={r.teto} stroke={COR[1]} strokeDasharray="6 4" label={{ value: "Teto", fill: "var(--muted-foreground)", fontSize: 11 }} />}
          </LineChart></Box> : <Vazio />}
        </Panel>
        <Panel titulo="Essenciais × não essenciais (12 meses)" icone="📈">
          <Box><AreaChart data={doze}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="mes" {...eixo} /><YAxis tickFormatter={moneyTick} {...eixo} />
            <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Area dataKey="essencial" name="Essencial" stackId="1" stroke={COR[0]} fill={COR[0]} fillOpacity={0.8} />
            <Area dataKey="nao" name="Não essencial" stackId="1" stroke={COR[3]} fill={COR[3]} fillOpacity={0.8} /></AreaChart></Box>
        </Panel>
        <Panel titulo="Taxa de poupança (12 meses)" icone="🐷">
          <Box><BarChart data={doze}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="mes" {...eixo} /><YAxis tickFormatter={(v) => `${Math.round(v)}%`} {...eixo} />
            <Tooltip {...tt} formatter={(v: number) => `${v.toFixed(1).replace(".", ",")}%`} />
            <ReferenceLine y={10} stroke="var(--muted-foreground)" strokeDasharray="5 4" label={{ value: "meta 10%", fill: "var(--muted-foreground)", fontSize: 11, position: "insideTopLeft" }} />
            <Bar dataKey="taxa" name="Taxa" radius={[4, 4, 0, 0]}>{doze.map((x, i) => <Cell key={i} fill={x.taxa >= 10 ? "var(--good)" : x.taxa >= 0 ? "var(--warn)" : "var(--bad)"} />)}</Bar></BarChart></Box>
        </Panel>
        <Panel titulo="Essenciais por categoria" icone="🧾"><Rosca centro={brl(es)} dados={Object.entries(ec).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([nome, valor]) => ({ nome, valor }))} /></Panel>
      </div>
      <Secao icone="🔝">Os 10 maiores gastos do mês</Secao>
      <Tabela rows={[...it].sort((a, b) => b.valor - a.valor).slice(0, 10).map((g, i) => ({ ...g, id: String(i) }))}
        cols={[{ titulo: "Descrição", render: (g) => g.desc }, { titulo: "Categoria", render: (g) => g.cat }, { titulo: "Classificação", render: (g) => g.classif },
          { titulo: "Tipo", render: (g) => g.tipo }, { titulo: "Valor", render: (g) => g.valor, dinheiro: true }]} />
    </>
  );
}
