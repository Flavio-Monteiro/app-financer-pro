import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Kpi, Panel, Secao, Tabela } from "@/components/app/ui";
import { Area, AreaChart, Box, CartesianGrid, COR, eixo, Legend, moneyTick, ReferenceLine, Tooltip, tt, XAxis, YAxis } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addMeses, aporteNecessario, brl, evolucao, hojeISO, mesAtual, nomeMes, pct, resumo, taxaMensal } from "@/lib/finance";
import { CORES } from "@/lib/metas";
import { salvar } from "@/lib/dados";

export const Route = createFileRoute("/simulador")({
  head: () => ({ meta: [{ title: "Simulador — Orçamento Familiar Pro" }, { name: "description", content: "Calcule quanto guardar por mês para chegar ao seu objetivo, com rendimento e inflação." },
    { property: "og:title", content: "Simulador de objetivos — Orçamento Familiar Pro" }, { property: "og:description", content: "Calcule quanto guardar por mês para chegar ao seu objetivo." }] }),
  component: () => <AppShell comMes={false} titulo="Simulador de objetivos" emoji="🧮" sub="Diga quanto quer ter e em quanto tempo: calculamos quanto guardar por mês."><Pagina /></AppShell>,
});

const PRESETS: [string, number | null][] = [["Sem rendimento", 0], ["Poupança (~6,2% a.a.)", 6.2], ["Tesouro Selic (~10,5% a.a.)", 10.5], ["CDB 100% CDI (~11% a.a.)", 11], ["Personalizado", null]];

function Num({ id, label, v, on, disabled, sufixo }: { id: string; label: string; v: number; on: (n: number) => void; disabled?: boolean; sufixo?: string }) {
  return (
    <div className="grid gap-1.5"><Label htmlFor={id}>{label}</Label>
      <div className="relative"><Input id={id} type="number" min={0} step="0.01" disabled={disabled} value={v} onChange={(e) => on(Number(e.target.value) || 0)} className={sufixo ? "pr-14" : ""} />
        {sufixo && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{sufixo}</span>}</div></div>
  );
}

function Pagina() {
  const { dados, recarregar } = useApp(); const nav = useNavigate();
  const [modo, setModo] = useState("0"); const [nome, setNome] = useState("Meu objetivo");
  const [alvo, setAlvo] = useState(20000); const [aporteIn, setAporte] = useState(500); const [ini, setIni] = useState(0);
  const [anos, setAnos] = useState(2); const [mm, setMm] = useState(0); const [pre, setPre] = useState("2"); const [taxa, setTaxa] = useState(10.5); const [infl, setInfl] = useState(0);
  const n = Math.max(1, anos * 12 + mm); const tm = taxaMensal((1 + taxa / 100) / (1 + infl / 100) - 1);
  const ap = modo === "0" ? aporteNecessario(alvo, ini, n, tm) : aporteIn;
  const ev = evolucao(ini, ap, tm, n); const final = ev[ev.length - 1].saldo; const dep = ev[ev.length - 1].investido;
  const sobra = resumo(dados, mesAtual()).saldo;
  const cen = [...new Set([Math.max(1, Math.floor(n / 2)), n, Math.floor(n * 1.5), n * 2])].sort((a, b) => a - b).map((k) => {
    const a = aporteNecessario(modo === "1" ? final : alvo, ini, k, tm); const e = evolucao(ini, a, tm, k).at(-1)!;
    return { id: String(k), prazo: `${k} meses (${(k / 12).toFixed(1).replace(".", ",")} anos)`, a, dep: e.investido, rend: e.saldo - e.investido };
  });
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
        <Panel titulo="Seu objetivo" icone="🎯">
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label>Tipo de simulação</Label>
              <Select value={modo} onValueChange={setModo}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="0">Quanto preciso guardar por mês?</SelectItem><SelectItem value="1">Quanto vou ter no final?</SelectItem></SelectContent></Select></div>
            <div className="grid gap-1.5"><Label htmlFor="nome">Nome do objetivo</Label><Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <Num id="alvo" label="Quero ter (R$)" v={alvo} on={setAlvo} disabled={modo !== "0"} />
            <Num id="ap" label="Vou guardar por mês (R$)" v={modo === "0" ? Math.round(ap * 100) / 100 : aporteIn} on={setAporte} disabled={modo !== "1"} />
            <Num id="ini" label="Já tenho (R$)" v={ini} on={setIni} />
            <div className="grid grid-cols-2 gap-3"><Num id="anos" label="Em quanto tempo" v={anos} on={(x) => setAnos(Math.min(50, Math.floor(x)))} sufixo="ano(s)" /><Num id="mm" label="‎" v={mm} on={(x) => setMm(Math.min(11, Math.floor(x)))} sufixo="mês(es)" /></div>
            <div className="grid gap-1.5"><Label>Onde vou aplicar</Label>
              <Select value={pre} onValueChange={(x) => { setPre(x); const p = PRESETS[Number(x)][1]; if (p !== null) setTaxa(p); }}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRESETS.map(([t], i) => <SelectItem key={t} value={String(i)}>{t}</SelectItem>)}</SelectContent></Select></div>
            <Num id="taxa" label="Rendimento" v={taxa} on={(x) => { setTaxa(x); setPre("4"); }} sufixo="% a.a." />
            <Num id="infl" label="Descontar inflação" v={infl} on={setInfl} sufixo="% a.a." />
            <Button variant="hero" onClick={async () => {
              const alvoMeta = modo === "0" ? alvo : final; const cor = Object.values(CORES)[dados.metas.length % 8];
              await salvar("metas", { nome: nome || "Objetivo", alvo: Math.round(alvoMeta * 100) / 100, prazo: addMeses(mesAtual(), n), aporte: Math.round(ap * 100) / 100, taxa: taxa / 100, cor, icone: "⭐", inicial: ini, criada: hojeISO() });
              await recarregar(); toast.success(`“${nome}” foi salva em Reservas & Metas com aporte de ${brl(ap)}/mês.`, { action: { label: "Ver", onClick: () => nav({ to: "/reservas" }) } });
            }}>💾 Salvar como meta</Button>
          </div>
        </Panel>
        <div className="grid content-start gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Kpi titulo="Guardar por mês" icone="▦" cor="green" valor={brl(ap)} sub={`durante ${n} meses`} />
            <Kpi titulo="Valor final" icone="⚑" cor="blue" valor={brl(final)} sub={`em ${nomeMes(addMeses(mesAtual(), n))}`} />
            <Kpi titulo="Total que você deposita" icone="$" cor="purple" valor={brl(dep)} sub="saldo inicial + aportes" />
            <Kpi titulo="Rendimento ganho" icone="↗" cor="orange" valor={brl(final - dep)} sub={`${pct((final - dep) / (final || 1))} do valor final`} />
          </div>
          <Panel titulo="Evolução do patrimônio" icone="📈">
            <Box><AreaChart data={ev.map((e) => ({ mes: e.mes, investido: e.investido, rend: e.saldo - e.investido }))}>
              <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="mes" {...eixo} label={{ value: "meses", position: "insideBottomRight", offset: -4, fill: "var(--muted-foreground)", fontSize: 11 }} />
              <YAxis tickFormatter={moneyTick} {...eixo} /><Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Area dataKey="investido" name="Você depositou" stackId="1" stroke={COR[0]} fill={COR[0]} fillOpacity={0.55} />
              <Area dataKey="rend" name="Rendimento" stackId="1" stroke={COR[2]} fill={COR[2]} fillOpacity={0.55} />
              {modo === "0" && <ReferenceLine y={alvo} stroke={COR[1]} strokeDasharray="6 4" label={{ value: "Objetivo", fill: "var(--muted-foreground)", fontSize: 11 }} />}
            </AreaChart></Box>
          </Panel>
          <p className="text-sm text-muted-foreground">💡 Hoje sobram {brl(sobra)} por mês no seu orçamento. {ap <= sobra ? "Este aporte cabe no orçamento! ✔" : `Faltam ${brl(ap - sobra)}/mês: veja Controle & Cortes ou aumente o prazo.`}</p>
        </div>
      </div>
      <Secao icone="⚖️">Comparar cenários de prazo</Secao>
      <Tabela rows={cen} cols={[{ titulo: "Prazo", render: (c) => c.prazo }, { titulo: "Guardar por mês", render: (c) => c.a, dinheiro: true },
        { titulo: "Total depositado", render: (c) => c.dep, dinheiro: true }, { titulo: "Rendimento", render: (c) => c.rend, dinheiro: true }]} />
    </>
  );
}
