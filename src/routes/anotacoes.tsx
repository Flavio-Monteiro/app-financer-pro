import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bold, Italic, List, Plus, Trash2 } from "lucide-react";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { excluir } from "@/lib/dados";
import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";

export const Route = createFileRoute("/anotacoes")({
  head: () => ({ meta: [{ title: "Anotações — Orçamento Familiar Pro" }, { name: "description", content: "Ideias, combinados da família, listas e lembretes com salvamento automático." },
    { property: "og:title", content: "Anotações — Orçamento Familiar Pro" }, { property: "og:description", content: "Ideias, combinados da família, listas e lembretes." }] }),
  component: () => <AppShell comMes={false} titulo="Anotações" emoji="📝" sub="Ideias, combinados da família, listas e lembretes. Salvo automaticamente."><Pagina /></AppShell>,
});

const MODELOS: Record<string, string> = {
  "Lista de compras": "<h3>🛒 Lista de compras</h3><ul><li>Arroz</li><li>Feijão</li><li></li></ul>",
  "Planejamento do mês": "<h3>📅 Planejamento do mês</h3><p><b>Contas a pagar:</b></p><ul><li></li></ul><p><b>Metas do mês:</b></p><ul><li></li></ul>",
  "Reunião financeira da família": "<h3>👪 Reunião da família</h3><p><b>O que deu certo:</b></p><p><b>O que vamos melhorar:</b></p><p><b>Combinados:</b></p>",
};
const quando = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

function Pagina() {
  const { dados, recarregar } = useApp();
  const [busca, setBusca] = useState(""); const [cur, setCur] = useState<string | null>(null);
  const [titulo, setTitulo] = useState(""); const [fixada, setFixada] = useState(false); const [info, setInfo] = useState("");
  const ed = useRef<HTMLDivElement>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const b = busca.toLowerCase();
  const lista = [...dados.notas].sort((x, y) => Number(y.fixada) - Number(x.fixada) || y.atualizada.localeCompare(x.atualizada))
    .filter((n) => !b || n.titulo.toLowerCase().includes(b) || n.conteudo.toLowerCase().includes(b));

  function abrir(id: string) {
    const n = dados.notas.find((x) => x.id === id); if (!n) return;
    setCur(id); setTitulo(n.titulo); setFixada(n.fixada); setInfo(`Atualizada em ${quando(n.atualizada)}`);
    if (ed.current) ed.current.innerHTML = DOMPurify.sanitize(n.conteudo);
  }
  useEffect(() => { if (!cur && lista[0]) abrir(lista[0].id); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dados.notas.length]);

  async function gravar(over: { titulo?: string; fixada?: boolean } = {}) {
    if (!cur) return;
    await supabase.from("notas").update({ titulo: over.titulo ?? titulo, fixada: over.fixada ?? fixada, conteudo: ed.current?.innerHTML ?? "", atualizada: new Date().toISOString() }).eq("id", cur);
    setInfo("✔ Salvo automaticamente"); await recarregar();
  }
  const agendar = (o?: { titulo?: string }) => { clearTimeout(timer.current); timer.current = setTimeout(() => gravar(o), 600); };
  async function nova(html = "", t = "Nova anotação") {
    clearTimeout(timer.current); if (cur) await gravar();
    const { data } = await supabase.from("notas").insert({ titulo: t, conteudo: html }).select("*").single();
    await recarregar(); if (data) { setCur(data.id); setTitulo(data.titulo); setFixada(false); if (ed.current) ed.current.innerHTML = html; setInfo(""); }
  }
  const cmd = (c: string) => { document.execCommand(c); ed.current?.focus(); agendar(); };

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <div className="grid content-start gap-3">
        <Button variant="hero" onClick={() => nova()}><Plus /> Nova anotação</Button>
        <Select value="" onValueChange={(k) => nova(MODELOS[k], k)}><SelectTrigger><SelectValue placeholder="＋ Nova a partir de modelo…" /></SelectTrigger>
          <SelectContent>{Object.keys(MODELOS).map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select>
        <Input placeholder="🔎 Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="grid max-h-[480px] gap-1 overflow-y-auto rounded-xl border bg-card p-1">
          {lista.length === 0 && <div className="p-4 text-sm text-muted-foreground">Nenhuma anotação.</div>}
          {lista.map((n) => (
            <button key={n.id} onClick={async () => { clearTimeout(timer.current); if (cur) await gravar(); abrir(n.id); }}
              className={cn("rounded-lg px-3 py-2 text-left text-sm hover:bg-surface2", n.id === cur && "bg-blue1")}>
              <div className="font-semibold">{n.fixada ? "📌" : "📝"} {n.titulo || "Sem título"}</div><div className="text-xs text-muted-foreground">{quando(n.atualizada)}</div>
            </button>
          ))}
        </div>
      </div>
      <Panel titulo="Editor" icone="✎">
        <div className={cn("grid gap-3", !cur && "pointer-events-none opacity-50")}>
          <Input className="text-lg font-bold" placeholder="Título" value={titulo} onChange={(e) => { setTitulo(e.target.value); agendar({ titulo: e.target.value }); }} />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="soft" onClick={() => cmd("bold")} aria-label="Negrito"><Bold /></Button>
            <Button size="sm" variant="soft" onClick={() => cmd("italic")} aria-label="Itálico"><Italic /></Button>
            <Button size="sm" variant="soft" onClick={() => cmd("insertUnorderedList")}><List /> Lista</Button>
            <Button size="sm" variant="soft" onClick={() => { document.execCommand("insertText", false, "☐ "); agendar(); }}>☐ Tarefa</Button>
            <label className="ml-auto flex items-center gap-2 text-sm"><Checkbox checked={fixada} onCheckedChange={(v) => { setFixada(!!v); gravar({ fixada: !!v }); }} /> 📌 Fixar no topo</label>
            <Button size="sm" variant="danger" onClick={async () => { if (cur && confirm("Excluir esta anotação?")) { await excluir("notas", [cur]); setCur(null); setTitulo(""); if (ed.current) ed.current.innerHTML = ""; await recarregar(); } }}><Trash2 /> Excluir</Button>
          </div>
          <div ref={ed} contentEditable={!!cur} suppressContentEditableWarning onInput={() => agendar()}
            className="nota min-h-[420px] rounded-lg border bg-surface2 p-4 text-sm outline-none focus:border-primary [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-extrabold [&_li]:ml-5 [&_ul]:list-disc" />
          <div className="text-xs text-muted-foreground">{info}</div>
        </div>
      </Panel>
    </div>
  );
}
