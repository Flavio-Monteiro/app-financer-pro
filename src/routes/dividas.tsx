import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { FormDialog, Kpi, Secao, Tabela } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { addMeses, brl, nomeMes, parcelasMes, pct, quitar, type Divida } from "@/lib/finance";
import { excluir, salvar } from "@/lib/dados";

export const Route = createFileRoute("/dividas")({
  head: () => ({ meta: [{ title: "Dívidas — Orçamento Familiar Pro" }, { name: "description", content: "Veja quanto os juros custam e qual dívida quitar primeiro." },
    { property: "og:title", content: "Dívidas — Orçamento Familiar Pro" }, { property: "og:description", content: "Veja quanto os juros custam e qual dívida quitar primeiro." }] }),
  component: () => <AppShell titulo="Dívidas: juros e prioridade" emoji="🧾" sub="Veja quanto os juros custam e qual dívida quitar primeiro (maior taxa primeiro)."><Pagina /></AppShell>,
});

function Pagina() {
  const { dados, mes, recarregar } = useApp(); const [sel, setSel] = useState<string[]>([]);
  const [form, setForm] = useState<{ v: Record<string, string | number | null>; id?: string } | null>(null);
  const ds = [...dados.dividas].sort((a, b) => b.taxa - a.taxa).map((d, i) => { const [n, j] = quitar(d.saldo, d.taxa, d.pagamento); return { ...d, pri: i + 1, n, j }; });
  const ps = parcelasMes(dados, mes).map((p) => ({ ...p }));
  const editar = (d?: Divida) => { const x = d ?? dados.dividas.find((y) => y.id === sel[0]); if (x) setForm({ id: x.id, v: { ...x, taxa: x.taxa * 100 } }); else toast.info("Selecione uma dívida."); };
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Restante em parcelas" icone="☰" cor="blue" valor={brl(ps.reduce((s, p) => s + p.valor * p.restantes, 0))} sub={`${ps.length} parcelamento(s)`} />
        <Kpi titulo="Outras dívidas" icone="▭" cor="red" valor={brl(ds.reduce((s, d) => s + d.saldo, 0))} sub={`${ds.length} dívida(s)`} />
        <Kpi titulo="Juros por mês" icone="%" cor="orange" valor={brl(ds.reduce((s, d) => s + d.saldo * d.taxa, 0))} sub="nas outras dívidas" />
        <Kpi titulo="Pagamento mensal" icone="▦" cor="purple" valor={brl(ds.reduce((s, d) => s + d.pagamento, 0) + ps.reduce((s, p) => s + p.valor, 0))} sub="dívidas + parcelas" />
      </div>
      <Secao icone="💳">Outras dívidas (rotativo, cheque especial, empréstimos)</Secao>
      <div className="flex flex-wrap gap-3">
        <Button variant="hero" onClick={() => setForm({ v: { descricao: "", saldo: 0, taxa: 0, pagamento: 0 } })}><Plus /> Nova dívida</Button>
        <Button variant="soft" onClick={() => editar()}><Pencil /> Editar</Button>
        <Button variant="danger" onClick={async () => { if (sel.length) { await excluir("dividas", sel); setSel([]); await recarregar(); } }}><Trash2 /> Excluir</Button>
      </div>
      <Tabela rows={ds} selecao={sel} onSelecao={setSel} onDuplo={editar} vazio="Nenhuma dívida cadastrada. Ótimo!"
        cols={[{ titulo: "Prioridade", render: (d) => `${d.pri}º` }, { titulo: "Descrição", render: (d) => d.descricao }, { titulo: "Saldo devedor", render: (d) => d.saldo, dinheiro: true },
          { titulo: "Taxa ao mês", render: (d) => pct(d.taxa) }, { titulo: "Pagamento/mês", render: (d) => d.pagamento, dinheiro: true }, { titulo: "Juros/mês", render: (d) => d.saldo * d.taxa, dinheiro: true },
          { titulo: "Meses p/ quitar", render: (d) => (d.n ? String(d.n) : "nunca (aumente o pagamento)"), className: (d) => (d.n ? undefined : "text-bad font-semibold") },
          { titulo: "Juros até quitar", render: (d) => d.j ?? 0, dinheiro: true }]} />
      <p className="text-sm text-muted-foreground">Estratégia “avalanche”: pague o mínimo de todas e coloque toda sobra na dívida de maior taxa. Rotativo do cartão e cheque especial quase sempre vêm primeiro.</p>
      <Secao icone="☰">Parcelamentos ativos no mês</Secao>
      <Tabela rows={ps} vazio="Nenhum parcelamento ativo neste mês." cols={[{ titulo: "Item", render: (p) => p.item }, { titulo: "Categoria", render: (p) => p.categoria },
        { titulo: "Parcela", render: (p) => `${p.n}/${p.total}` }, { titulo: "Valor da parcela", render: (p) => p.valor, dinheiro: true }, { titulo: "Restantes", render: (p) => p.restantes },
        { titulo: "Total restante", render: (p) => p.valor * p.restantes, dinheiro: true }, { titulo: "Termina em", render: (p) => nomeMes(addMeses(p.primeira, p.total - 1), true) }]} />
      <FormDialog aberto={!!form} onFechar={() => setForm(null)} titulo={form?.id ? "Editar dívida" : "Nova dívida"} inicial={form?.v ?? {}}
        campos={[{ k: "descricao", label: "Descrição", tipo: "text" }, { k: "saldo", label: "Saldo devedor", tipo: "money" }, { k: "taxa", label: "Taxa de juros ao mês", tipo: "percent" }, { k: "pagamento", label: "Pagamento por mês", tipo: "money" }]}
        onSalvar={async (v) => { await salvar("dividas", { descricao: v.descricao, saldo: v.saldo, taxa: Number(v.taxa) / 100, pagamento: v.pagamento }, form?.id); await recarregar(); setForm(null); }} />
    </>
  );
}
