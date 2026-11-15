import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { FormDialog, Kpi, Panel, Progresso, Secao, Tabela, type Campo } from "@/components/app/ui";
import { ProjecaoMetas } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addMeses, aporteNecessario, brl, custoEssencial, dataBR, difMeses, hojeISO, mesAtual, mesesPara, nomeMes, pct, saldoMeta, taxaMensal, type Meta } from "@/lib/finance";
import { CORES, ICONES, projecaoMetas } from "@/lib/metas";
import { excluir, salvar } from "@/lib/dados";

export const Route = createFileRoute("/reservas")({
  head: () => ({ meta: [{ title: "Reservas & Metas — Orçamento Familiar Pro" }, { name: "description", content: "Crie metas e reservas, registre depósitos e veja a previsão de conclusão." },
    { property: "og:title", content: "Reservas & Metas — Orçamento Familiar Pro" }, { property: "og:description", content: "Crie metas e reservas, registre depósitos e veja a previsão de conclusão." }] }),
  component: () => <AppShell comMes={false} titulo="Reservas & Metas" emoji="🎯" sub="Crie quantas reservas e metas quiser: emergência, viagem, carro… Tudo editável."><Pagina /></AppShell>,
});

const CAMPOS: Campo[] = [{ k: "nome", label: "Nome da meta / reserva", tipo: "text" }, { k: "icone", label: "Ícone", tipo: "select", opcoes: ICONES },
  { k: "cor", label: "Cor", tipo: "select", opcoes: Object.keys(CORES) }, { k: "alvo", label: "Valor que quero juntar", tipo: "money" },
  { k: "inicial", label: "Já tenho guardado (saldo inicial)", tipo: "money" }, { k: "aporte", label: "Aporte mensal planejado", tipo: "money" },
  { k: "prazo", label: "Prazo desejado (opcional)", tipo: "month", opcional: true }, { k: "taxa", label: "Rendimento ao ano (opcional)", tipo: "percent" }];
type V = Record<string, string | number | null>;

function MetaCard({ m, onMov, onEdit, onDel }: { m: Meta; onMov: (t: string) => void; onEdit: () => void; onDel: () => void }) {
  const { dados } = useApp(); const saldo = saldoMeta(dados, m); const alvo = m.alvo || 1; const tm = taxaMensal(m.taxa || 0); const falta = Math.max(0, m.alvo - saldo);
  const n = m.aporte ? mesesPara(m.alvo, saldo, m.aporte, tm) : null;
  const nec = m.prazo ? aporteNecessario(m.alvo, saldo, Math.max(1, difMeses(mesAtual(), m.prazo)), tm) : 0;
  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-full text-xl" style={{ background: m.cor }}>{m.icone || "🎯"}</div>
        <div className="min-w-0"><div className="truncate font-extrabold">{m.nome}</div><div className="text-sm font-bold" style={{ color: m.cor }}>{brl(saldo)} de {brl(m.alvo)}</div></div>
      </div>
      <Progresso valor={(saldo / alvo) * 100} cor={m.cor} />
      <div className="grid gap-0.5 text-xs text-muted-foreground">
        <span>Falta: <b className="text-foreground">{brl(falta)}</b></span><span>Aporte: <b className="text-foreground">{brl(m.aporte)}</b>/mês</span>
        {falta <= 0 ? <b className="text-good">✔ Meta concluída!</b> : <>
          <span>Previsão: <b className="text-foreground">{n ? nomeMes(addMeses(mesAtual(), n), true) : "defina um aporte"}</b></span>
          {m.prazo && <span>Prazo {nomeMes(m.prazo, true)}: precisa <b className={m.aporte >= nec - 0.01 ? "text-good" : "text-bad"}>{brl(nec)}/mês</b></span>}
        </>}
        {m.taxa > 0 && <span>Rende {pct(m.taxa)} a.a.</span>}
      </div>
      <div className="mt-auto flex gap-2 pt-2">
        <Button size="sm" variant="hero" className="flex-1" onClick={() => onMov("Depósito")}><Plus /> Depositar</Button>
        <Button size="sm" variant="soft" className="flex-1" onClick={() => onMov("Retirada")}><Minus /> Retirar</Button>
        <Button size="sm" variant="soft" onClick={onEdit} aria-label="Editar meta"><Pencil /></Button>
        <Button size="sm" variant="danger" onClick={onDel} aria-label="Excluir meta"><Trash2 /></Button>
      </div>
    </div>
  );
}

function Pagina() {
  const { dados, recarregar } = useApp(); const ms = dados.metas;
  const [form, setForm] = useState<{ v: V; id?: string } | null>(null);
  const [mov, setMov] = useState<{ m: Meta; tipo: string } | null>(null);
  const [sugestao, setSugestao] = useState<number | null>(null);
  const [filtro, setFiltro] = useState("todas"); const [sel, setSel] = useState<string[]>([]);
  const saldos = ms.map((m) => saldoMeta(dados, m));
  const nomes = Object.fromEntries(ms.map((m) => [m.id, m.nome]));
  const movs = dados.movimentos.filter((x) => filtro === "todas" || x.meta_id === filtro).sort((a, b) => b.data.localeCompare(a.data));
  const novaV = (o: V = {}): V => ({ nome: "", icone: ICONES[0], cor: "Azul", alvo: 1000, inicial: 0, aporte: 0, prazo: null, taxa: 0, ...o });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Total guardado" icone="🐷" cor="purple" valor={brl(saldos.reduce((s, x) => s + x, 0))} sub="somando todas as metas" />
        <Kpi titulo="Soma das metas" icone="◎" cor="blue" valor={brl(ms.reduce((s, m) => s + m.alvo, 0))} sub={`${ms.length} meta(s)`} />
        <Kpi titulo="Aporte mensal planejado" icone="▦" cor="green" valor={brl(ms.reduce((s, m) => s + m.aporte, 0))} sub="a separar todo mês" />
        <Kpi titulo="Metas concluídas" icone="★" cor="yellow" valor={String(ms.filter((m, i) => saldos[i] >= m.alvo).length)} sub={`de ${ms.length}`} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="hero" onClick={() => setForm({ v: novaV() })}><Plus /> Nova meta / reserva</Button>
        <Button variant="soft" onClick={() => { const e = custoEssencial(dados, mesAtual()); if (!e) return toast.info("Cadastre contas fixas e lançamentos para calcular seu custo essencial."); setSugestao(e); }}>🛟 Sugerir reserva de emergência</Button>
        <Button variant="soft" asChild><Link to="/simulador">🧮 Abrir simulador</Link></Button>
      </div>
      {!ms.length && <p className="text-sm text-muted-foreground">Você ainda não tem metas. Clique em “Nova meta / reserva” ou use a sugestão de reserva de emergência.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ms.map((m) => <MetaCard key={m.id} m={m} onMov={(tipo) => setMov({ m, tipo })}
          onEdit={() => setForm({ id: m.id, v: { ...m, cor: Object.keys(CORES).find((k) => CORES[k] === m.cor) ?? "Azul", taxa: (m.taxa || 0) * 100 } })}
          onDel={async () => { if (confirm(`Excluir a meta “${m.nome}” e seus movimentos?`)) { await excluir("metas", [m.id]); await recarregar(); } }} />)}
      </div>
      <Panel titulo="Projeção das metas (36 meses)" icone="📈"><ProjecaoMetas series={projecaoMetas(dados)} metas={ms} /></Panel>
      <Secao icone="🧾">Registro de depósitos e retiradas</Secao>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm">Meta:</span>
        <Select value={filtro} onValueChange={setFiltro}><SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas</SelectItem>{ms.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}</SelectContent></Select>
        <Button variant="danger" onClick={async () => { if (sel.length && confirm(`Excluir ${sel.length} movimento(s)?`)) { await excluir("movimentos", sel); setSel([]); await recarregar(); } }}><Trash2 /> Excluir selecionados</Button>
      </div>
      <Tabela rows={movs} selecao={sel} onSelecao={setSel} vazio="Nenhum movimento registrado."
        cols={[{ titulo: "Data", render: (x) => dataBR(x.data) }, { titulo: "Meta", render: (x) => nomes[x.meta_id] }, { titulo: "Tipo", render: (x) => x.tipo, className: (x) => (x.tipo === "Depósito" ? "text-good font-semibold" : "text-bad font-semibold") },
          { titulo: "Valor", render: (x) => x.valor, dinheiro: true }, { titulo: "Observação", render: (x) => x.obs }]} />

      <FormDialog aberto={!!form} onFechar={() => setForm(null)} titulo={form?.id ? "Editar meta" : "Nova meta / reserva"} campos={CAMPOS} inicial={form?.v ?? {}}
        onSalvar={async (v) => {
          if (!String(v.nome).trim() || Number(v.alvo) <= 0) return void toast.warning("Informe nome e valor da meta.");
          const row = { nome: v.nome, alvo: v.alvo, prazo: v.prazo || null, aporte: v.aporte, taxa: Number(v.taxa) / 100, cor: CORES[String(v.cor)] ?? v.cor, icone: v.icone, inicial: v.inicial };
          await salvar("metas", form?.id ? row : { ...row, criada: hojeISO() }, form?.id); await recarregar(); setForm(null);
        }} />
      <FormDialog aberto={!!mov} onFechar={() => setMov(null)} titulo={mov ? `${mov.tipo} — ${mov.m.nome}` : ""}
        campos={[{ k: "data", label: "Data", tipo: "date" }, { k: "valor", label: "Valor", tipo: "money" }, { k: "obs", label: "Observação", tipo: "text" }]}
        inicial={mov ? { data: hojeISO(), valor: mov.tipo === "Depósito" ? mov.m.aporte : 0, obs: mov.tipo === "Depósito" ? "Aporte do mês" : "" } : {}}
        onSalvar={async (v) => {
          if (Number(v.valor) <= 0 || !mov) return;
          await salvar("movimentos", { meta_id: mov.m.id, tipo: mov.tipo, data: v.data, valor: v.valor, obs: v.obs }); await recarregar(); setMov(null);
        }} />
      <Dialog open={sugestao !== null} onOpenChange={(o) => !o && setSugestao(null)}>
        <DialogContent><DialogHeader><DialogTitle>Reserva de emergência</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Seu custo essencial mensal é <b>{brl(sugestao ?? 0)}</b>. Escolha o tamanho (você poderá editar depois):</p>
          <div className="grid gap-2">{[1, 3, 6].map((k) => (
            <Button key={k} variant="soft" className="justify-start" onClick={() => { setSugestao(null); setForm({ v: novaV({ nome: `Reserva de emergência (${k} ${k === 1 ? "mês" : "meses"})`, icone: "🛟", alvo: Math.round((sugestao ?? 0) * k * 100) / 100 }) }); }}>
              {k === 1 ? "1 mês de contas essenciais" : k === 3 ? "3 meses" : "6 meses (reserva completa)"} — {brl((sugestao ?? 0) * k)}
            </Button>))}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}
