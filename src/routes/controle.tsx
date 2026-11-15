import { createFileRoute } from "@tanstack/react-router";
import { AppShell, useApp } from "@/components/app/AppShell";
import { corNivel, Kpi, Secao, Tabela } from "@/components/app/ui";
import { brl, gastosDetalhados, lancMes, pct, resumo, verificacoes } from "@/lib/finance";

export const Route = createFileRoute("/controle")({
  head: () => ({ meta: [{ title: "Controle & Cortes — Orçamento Familiar Pro" }, { name: "description", content: "Semáforo do mês com 8 verificações e onde dá para economizar." },
    { property: "og:title", content: "Controle & Cortes — Orçamento Familiar Pro" }, { property: "og:description", content: "Semáforo do mês com 8 verificações e onde dá para economizar." }] }),
  component: () => <AppShell titulo="Controle & Cortes" emoji="🚦" sub="Semáforo do mês: verde = OK · amarelo = atenção · vermelho = perigo. E onde dá para economizar."><Pagina /></AppShell>,
});

const NOME = { good: "● OK", warn: "● ATENÇÃO", bad: "● PERIGO" };
function Pagina() {
  const { dados, mes } = useApp();
  const cs = verificacoes(dados, mes).map((c, i) => ({ ...c, id: String(i) })); const ok = cs.filter((c) => c.nivel === "good").length;
  const r = resumo(dados, mes);
  const cat: Record<string, number> = {};
  for (const g of gastosDetalhados(dados, mes)) if (g.classif !== "Essencial") cat[g.cat] = (cat[g.cat] || 0) + g.valor;
  const tot = Object.values(cat).reduce((s, v) => s + v, 0);
  const cortes = Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([c, v]) => ({ id: c, c, v }));
  const lv = lancMes(dados, mes, "Variável"); const tv = lv.reduce((s, l) => s + l.valor, 0) || 1;
  const top5 = [...lv].sort((a, b) => b.valor - a.valor).slice(0, 5);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Kpi titulo="Verificações em ordem" icone="✔" cor="green" valor={`${ok} de ${cs.length}`} sub={ok === cs.length ? "Excelente!" : "Resolva os itens amarelos e vermelhos."} />
        <Kpi titulo="Saldo do mês" icone="$" cor="blue" valor={brl(r.saldo)} negativo={r.saldo < 0} sub="receitas − despesas" />
        <Kpi titulo="Economia possível" icone="✂" cor="orange" valor={brl(tot * 0.3)} sub="cortando 30% dos não essenciais" />
      </div>
      <Secao icone="🚦">Semáforo — está tudo sob controle?</Secao>
      <Tabela rows={cs} cols={[{ titulo: "Verificação", render: (c) => c.nome }, { titulo: "Resultado", render: (c) => c.resultado }, { titulo: "Meta / limite", render: (c) => c.meta },
        { titulo: "Situação", render: (c) => NOME[c.nivel], className: (c) => `font-bold whitespace-nowrap ${corNivel[c.nivel]}` }, { titulo: "O que fazer", render: (c) => c.acao }]} />
      <Secao icone="✂">Onde posso economizar (gastos não essenciais)</Secao>
      <p className="-mt-3 text-sm text-muted-foreground">Sugestão: reduzir 30% de cada categoria não essencial. Ajuste à sua realidade.</p>
      <Tabela rows={cortes} vazio="Nenhum gasto não essencial neste mês." cols={[{ titulo: "Categoria", render: (x) => x.c }, { titulo: "Gasto no mês", render: (x) => x.v, dinheiro: true },
        { titulo: "% dos não essenciais", render: (x) => pct(x.v / (tot || 1)) }, { titulo: "Cortando 30%", render: (x) => x.v * 0.3, dinheiro: true },
        { titulo: "Economia em 12 meses", render: (x) => x.v * 0.3 * 12, dinheiro: true }]} />
      <Secao icone="🔝">Os 5 maiores gastos variáveis do mês</Secao>
      <Tabela rows={top5} vazio="Nenhum gasto variável neste mês." cols={[{ titulo: "O que foi", render: (l) => l.descricao }, { titulo: "Categoria", render: (l) => l.categoria },
        { titulo: "Classificação", render: (l) => l.classificacao }, { titulo: "Valor", render: (l) => l.valor, dinheiro: true }, { titulo: "% dos variáveis", render: (l) => pct(l.valor / tv) }]} />
    </>
  );
}
