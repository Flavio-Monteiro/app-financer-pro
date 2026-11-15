import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { FormDialog, Tabela, type Campo, type Col } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addMeses, CLASSIF, mesAtual, nomeMes } from "@/lib/finance";
import { excluir, salvar, type Tabela as T } from "@/lib/dados";

export const Route = createFileRoute("/cadastros")({
  head: () => ({ meta: [{ title: "Cadastros — Orçamento Familiar Pro" }, { name: "description", content: "Rendas, contas fixas, parcelados e categorias da família." },
    { property: "og:title", content: "Cadastros — Orçamento Familiar Pro" }, { property: "og:description", content: "Rendas, contas fixas, parcelados e categorias da família." }] }),
  component: () => <AppShell comMes={false} titulo="Cadastros" emoji="⚙️" sub="Rendas, contas fixas, parcelados e categorias. Cadastre uma vez: entram sozinhos em todos os meses."><Pagina /></AppShell>,
});

type R = Record<string, unknown> & { id: string };
const mf = (m: unknown) => (m ? nomeMes(String(m), true) : "—");

function Crud({ tabela, campos, cols, dica, rows, padrao, pctKeys = [] }: { tabela: T; campos: Campo[]; cols: Col<R>[]; dica: ReactNode; rows: R[]; padrao: Record<string, string | number | null>; pctKeys?: string[] }) {
  const { recarregar } = useApp(); const [sel, setSel] = useState<string[]>([]);
  const [form, setForm] = useState<{ v: Record<string, string | number | null>; id?: string } | null>(null);
  const editar = (r?: R) => { const x = r ?? rows.find((y) => y.id === sel[0]); if (!x) return toast.info("Selecione um item.");
    const v = { ...x } as Record<string, string | number | null>; for (const k of pctKeys) v[k] = Number(v[k] || 0) * 100; setForm({ v, id: x.id }); };
  return (
    <div className="grid gap-3 pt-3">
      <p className="text-sm text-muted-foreground">{dica}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="hero" onClick={() => setForm({ v: padrao })}><Plus /> Novo</Button>
        <Button variant="soft" onClick={() => editar()}><Pencil /> Editar</Button>
        <Button variant="danger" onClick={async () => { if (sel.length && confirm(`Excluir ${sel.length} item(ns)?`)) { await excluir(tabela, sel); setSel([]); await recarregar(); } }}><Trash2 /> Excluir</Button>
      </div>
      <Tabela rows={rows} cols={cols} selecao={sel} onSelecao={setSel} onDuplo={editar} />
      <FormDialog aberto={!!form} onFechar={() => setForm(null)} titulo={form?.id ? "Editar cadastro" : "Novo cadastro"} campos={campos} inicial={form?.v ?? {}}
        onSalvar={async (v) => {
          const row: Record<string, unknown> = {}; for (const c of campos) row[c.k] = pctKeys.includes(c.k) ? Number(v[c.k]) / 100 : c.tipo === "month" ? v[c.k] || null : v[c.k];
          try { await salvar(tabela, row, form?.id); await recarregar(); setForm(null); } catch (e) { toast.error((e as Error).message); }
        }} />
    </div>
  );
}

function Pagina() {
  const { dados } = useApp(); const cats = dados.categorias.map((c) => c.nome).sort();
  const cl = [...CLASSIF];
  return (
    <Tabs defaultValue="rendas">
      <TabsList className="flex-wrap"><TabsTrigger value="rendas">💰 Rendas</TabsTrigger><TabsTrigger value="fixas">🏠 Contas fixas</TabsTrigger><TabsTrigger value="parc">☰ Parcelados</TabsTrigger><TabsTrigger value="cats">🏷️ Categorias</TabsTrigger></TabsList>
      <TabsContent value="rendas"><Crud tabela="rendas" rows={dados.rendas as unknown as R[]} padrao={{ nome: "", valor: 0 }}
        dica="Rendas que entram todo mês (salário, pensão…). Rendas pontuais: lance como “Receita extra” em Lançamentos."
        campos={[{ k: "nome", label: "Nome da renda", tipo: "text" }, { k: "valor", label: "Valor mensal", tipo: "money" }]}
        cols={[{ titulo: "Renda", render: (r) => String(r.nome) }, { titulo: "Valor mensal", render: (r) => Number(r.valor), dinheiro: true }]} /></TabsContent>
      <TabsContent value="fixas"><Crud tabela="fixas" rows={dados.fixas as unknown as R[]} padrao={{ item: "", categoria: cats[0] ?? "Outros", classificacao: "Essencial", valor: 0, inicio: null, fim: null, obs: "" }}
        dica="Se o valor mudar, informe o “Fim” na conta antiga e cadastre uma nova."
        campos={[{ k: "item", label: "Conta", tipo: "text" }, { k: "categoria", label: "Categoria", tipo: "combo", opcoes: cats }, { k: "classificacao", label: "Classificação", tipo: "select", opcoes: cl },
          { k: "valor", label: "Valor mensal", tipo: "money" }, { k: "inicio", label: "Início (opcional)", tipo: "month", opcional: true }, { k: "fim", label: "Fim (opcional)", tipo: "month", opcional: true }, { k: "obs", label: "Observação", tipo: "text" }]}
        cols={[{ titulo: "Conta", render: (r) => String(r.item) }, { titulo: "Categoria", render: (r) => String(r.categoria) }, { titulo: "Classificação", render: (r) => String(r.classificacao) },
          { titulo: "Valor", render: (r) => Number(r.valor), dinheiro: true }, { titulo: "Início", render: (r) => mf(r.inicio) }, { titulo: "Fim", render: (r) => mf(r.fim) }, { titulo: "Obs.", render: (r) => String(r.obs ?? "") }]} /></TabsContent>
      <TabsContent value="parc"><Crud tabela="parcelados" rows={dados.parcelados as unknown as R[]} pctKeys={["taxa"]} padrao={{ item: "", categoria: cats[0] ?? "Outros", classificacao: "Essencial", valor: 0, primeira: mesAtual(), total: 1, taxa: 0 }}
        dica="A parcela avança sozinha a cada mês e some depois da última."
        campos={[{ k: "item", label: "Item", tipo: "text" }, { k: "categoria", label: "Categoria", tipo: "combo", opcoes: cats }, { k: "classificacao", label: "Classificação", tipo: "select", opcoes: cl },
          { k: "valor", label: "Valor da parcela", tipo: "money" }, { k: "primeira", label: "Mês da 1ª parcela", tipo: "month" }, { k: "total", label: "Total de parcelas", tipo: "int" }, { k: "taxa", label: "Juros ao mês (informativo)", tipo: "percent" }]}
        cols={[{ titulo: "Item", render: (r) => String(r.item) }, { titulo: "Categoria", render: (r) => String(r.categoria) }, { titulo: "Parcela", render: (r) => Number(r.valor), dinheiro: true },
          { titulo: "1ª parcela", render: (r) => mf(r.primeira) }, { titulo: "Última", render: (r) => mf(addMeses(String(r.primeira), (Number(r.total) || 1) - 1)) }, { titulo: "Total", render: (r) => String(r.total) }]} /></TabsContent>
      <TabsContent value="cats"><Crud tabela="categorias" rows={[...dados.categorias].sort((a, b) => a.nome.localeCompare(b.nome)) as unknown as R[]} padrao={{ nome: "", classificacao: "Essencial", limite: 0 }}
        dica="Defina limites para receber alertas em Controle & Cortes."
        campos={[{ k: "nome", label: "Categoria", tipo: "text" }, { k: "classificacao", label: "Classificação padrão", tipo: "select", opcoes: cl }, { k: "limite", label: "Limite mensal (0 = sem limite)", tipo: "money" }]}
        cols={[{ titulo: "Categoria", render: (r) => String(r.nome) }, { titulo: "Classificação", render: (r) => String(r.classificacao) }, { titulo: "Limite mensal", render: (r) => Number(r.limite || 0), dinheiro: true }]} /></TabsContent>
    </Tabs>
  );
}
