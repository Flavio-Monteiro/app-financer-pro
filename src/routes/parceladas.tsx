import { createFileRoute } from "@tanstack/react-router";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Crud, mf, type R } from "@/components/app/Crud";
import { Kpi } from "@/components/app/ui";
import { addMeses, brl, CLASSIF, mesAtual, parcelasMes } from "@/lib/finance";

export const Route = createFileRoute("/parceladas")({
  head: () => ({ meta: [{ title: "Parceladas — Orçamento Familiar Pro" }, { name: "description", content: "Compras parceladas que avançam sozinhas a cada mês." },
    { property: "og:title", content: "Parceladas — Orçamento Familiar Pro" }, { property: "og:description", content: "Compras parceladas que avançam sozinhas a cada mês." }] }),
  component: () => <AppShell titulo="Despesas Parceladas" emoji="☰" sub="A parcela avança sozinha a cada mês e some depois da última."><Pagina /></AppShell>,
});

function Pagina() {
  const { dados, mes } = useApp(); const cats = dados.categorias.map((c) => c.nome).sort(); const ps = parcelasMes(dados, mes);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2"><Kpi titulo="Parcelas no mês" icone="☰" cor="blue" valor={brl(ps.reduce((s, p) => s + p.valor, 0))} sub={`${ps.length} ativa(s)`} />
        <Kpi titulo="Ainda falta pagar" icone="▦" cor="orange" valor={brl(ps.reduce((s, p) => s + p.valor * p.restantes, 0))} sub="somando as parcelas restantes" /></div>
      <Crud tabela="parcelados" rows={dados.parcelados as unknown as R[]} pctKeys={["taxa"]} padrao={{ item: "", categoria: cats[0] ?? "Outros", classificacao: "Essencial", valor: 0, primeira: mesAtual(), total: 1, taxa: 0 }}
        dica="Informe o valor da parcela, o mês da 1ª e quantas são."
        campos={[{ k: "item", label: "Item", tipo: "text" }, { k: "categoria", label: "Categoria", tipo: "combo", opcoes: cats }, { k: "classificacao", label: "Classificação", tipo: "select", opcoes: [...CLASSIF] },
          { k: "valor", label: "Valor da parcela", tipo: "money" }, { k: "primeira", label: "Mês da 1ª parcela", tipo: "month" }, { k: "total", label: "Total de parcelas", tipo: "int" }, { k: "taxa", label: "Juros ao mês (informativo)", tipo: "percent" }]}
        cols={[{ titulo: "Item", render: (r) => String(r.item) }, { titulo: "Categoria", render: (r) => String(r.categoria) }, { titulo: "Parcela", render: (r) => Number(r.valor), dinheiro: true },
          { titulo: "1ª parcela", render: (r) => mf(r.primeira) }, { titulo: "Última", render: (r) => mf(addMeses(String(r.primeira), (Number(r.total) || 1) - 1)) }, { titulo: "Total", render: (r) => String(r.total) }]} />
    </>
  );
}
