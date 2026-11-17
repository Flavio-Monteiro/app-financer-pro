import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Kpi, Tabela } from "@/components/app/ui";
import { LancamentoDialog } from "@/components/app/LancamentoDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { brl, dataBR, hojeISO, type Lancamento } from "@/lib/finance";
import { excluir } from "@/lib/dados";

export const Route = createFileRoute("/lancamentos")({
  head: () => ({ meta: [{ title: "Despesas Variáveis — Orçamento Familiar Pro" }, { name: "description", content: "Anote compras, faturas de cartão e receitas extras do mês." },
    { property: "og:title", content: "Despesas Variáveis — Orçamento Familiar Pro" }, { property: "og:description", content: "Anote compras, faturas de cartão e receitas extras do mês." }] }),
  component: () => <AppShell titulo="Despesas Variáveis" emoji="🛒" sub="Gastos do dia a dia, faturas do cartão e receitas extras. O mês é calculado pela data."><Pagina /></AppShell>,
});

function Pagina() {
  const { dados, mes, recarregar } = useApp();
  const [busca, setBusca] = useState(""); const [todos, setTodos] = useState(false); const [sel, setSel] = useState<string[]>([]);
  const [dlg, setDlg] = useState<{ v?: Partial<Lancamento>; id?: string } | null>(null);
  const b = busca.toLowerCase();
  const rs = dados.lancamentos.filter((l) => (todos || l.data.slice(0, 7) === mes) && (!b || l.descricao.toLowerCase().includes(b) || l.categoria.toLowerCase().includes(b)))
    .sort((x, y) => y.data.localeCompare(x.data));
  const g = rs.filter((r) => r.bloco !== "Receita extra"); const soma = (a: Lancamento[]) => a.reduce((s, l) => s + l.valor, 0);
  const um = () => { const l = dados.lancamentos.find((x) => x.id === sel[0]); if (!l) toast.info("Selecione um lançamento na tabela."); return l; };
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Total de gastos" icone="Σ" cor="blue" valor={brl(soma(g))} sub={`${g.length} gasto(s) listados`} />
        <Kpi titulo="Essenciais" icone="✔" cor="green" valor={brl(soma(g.filter((r) => r.classificacao === "Essencial")))} sub="o que não dá para cortar" />
        <Kpi titulo="Não essenciais" icone="✂" cor="orange" valor={brl(soma(g.filter((r) => r.classificacao !== "Essencial")))} sub="onde dá para economizar" />
        <Kpi titulo="Receitas extras" icone="＋" cor="teal" valor={brl(soma(rs.filter((r) => r.bloco === "Receita extra")))} sub="somadas à renda do mês" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="hero" onClick={() => setDlg({})}><Plus /> Nova despesa</Button>
        <Button variant="soft" onClick={() => { const l = um(); if (l) setDlg({ v: l, id: l.id }); }}><Pencil /> Editar</Button>
        <Button variant="soft" onClick={() => { const l = um(); if (l) setDlg({ v: { ...l, data: hojeISO() } }); }}><Copy /> Duplicar</Button>
        <Button variant="danger" onClick={async () => {
          if (!sel.length) return toast.info("Selecione um lançamento na tabela.");
          if (!confirm(`Excluir ${sel.length} lançamento(s)?`)) return;
          await excluir("lancamentos", sel); setSel([]); await recarregar();
        }}><Trash2 /> Excluir selecionados</Button>
        <label className="ml-auto flex items-center gap-2 text-sm"><Checkbox checked={todos} onCheckedChange={(v) => setTodos(!!v)} /> Mostrar todos os meses</label>
      </div>
      <Input placeholder="🔎 Buscar por descrição ou categoria…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <Tabela rows={rs} selecao={sel} onSelecao={setSel} onDuplo={(l) => setDlg({ v: l, id: l.id })} vazio="Nenhum lançamento neste mês."
        cols={[{ titulo: "Data", render: (r) => dataBR(r.data) }, { titulo: "Descrição", render: (r) => r.descricao }, { titulo: "Categoria", render: (r) => r.categoria },
          { titulo: "Classificação", render: (r) => r.classificacao, className: (r) => (r.classificacao === "Essencial" ? "text-good font-semibold" : "text-warn font-semibold") },
          { titulo: "Tipo", render: (r) => r.bloco }, { titulo: "Valor", render: (r) => r.valor, dinheiro: true }, { titulo: "Observação", render: (r) => r.obs }]} />
      <LancamentoDialog aberto={!!dlg} onFechar={() => setDlg(null)} valores={dlg?.v} id={dlg?.id} />
    </>
  );
}
