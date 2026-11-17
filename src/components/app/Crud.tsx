import { useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./AppShell";
import { FormDialog, Tabela, type Campo, type Col } from "./ui";
import { Button } from "@/components/ui/button";
import { nomeMes } from "@/lib/finance";
import { excluir, salvar, type Tabela as T } from "@/lib/dados";

export type R = Record<string, unknown> & { id: string };
export const mf = (m: unknown) => (m ? nomeMes(String(m), true) : "—");

export function Crud({ tabela, campos, cols, dica, rows, padrao, pctKeys = [] }: { tabela: T; campos: Campo[]; cols: Col<R>[]; dica: ReactNode; rows: R[]; padrao: Record<string, string | number | null>; pctKeys?: string[] }) {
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

