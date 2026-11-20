import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Secao, Tabela } from "@/components/app/ui";
import { addMeses, brl, gastosDetalhados, lancMes, pct, resumo, verificacoes, type Check, type Nivel } from "@/lib/finance";
import { ChevronDown } from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/controle")({
  head: () => ({ meta: [{ title: "Controle & Cortes — Finanças Familiar PRO" }, { name: "description", content: "Semáforo do mês com 8 verificações e onde dá para economizar." },
    { property: "og:title", content: "Controle & Cortes — Finanças Familiar PRO" }, { property: "og:description", content: "Semáforo do mês com 8 verificações e onde dá para economizar." }] }),
  component: () => <AppShell titulo="Controle & Cortes" emoji="✂️" sub="Monitore seu mês, identifique excessos e faça os cortes necessários."><Pagina /></AppShell>,
});

const BADGE = { good: { t: "OK", c: "border-good bg-good-bg text-good", i: "✔" }, warn: { t: "Atenção", c: "border-warn bg-warn-bg text-warn", i: "!" }, bad: { t: "Perigo", c: "border-bad bg-bad-bg text-bad", i: "▲" } };
const ICONES = ["📅", "📊", "🗓️", "📄", "🪙", "🔲", "🎯", "☰"];
const PONTO = { good: "bg-good", warn: "bg-warn", bad: "bg-bad" };

function AcaoEditavel({ chave, sugestao, nivel }: { chave: string; sugestao: string; nivel: Nivel }) {
  const { dados, mes, recarregar } = useApp();
  const atual = dados.controle_acoes.find((a) => a.mes === mes && a.chave === chave);
  const [txt, setTxt] = useState(atual?.texto ?? "");
  const [visto, setVisto] = useState(atual?.texto ?? "");
  if ((atual?.texto ?? "") !== visto) { setVisto(atual?.texto ?? ""); setTxt(atual?.texto ?? ""); }
  async function gravar() {
    if (txt === (atual?.texto ?? "")) return;
    const { error } = await supabase.from("controle_acoes").upsert({ mes, chave, texto: txt, updated_at: new Date().toISOString() } as never, { onConflict: "user_id,mes,chave" });
    if (error) toast.error(error.message); else { toast.success("Anotado ✔"); await recarregar(); }
  }
  return (
    <div className="grid grid-cols-[14px_1fr] items-start gap-x-3 gap-y-1">
      <span className={`mt-3 size-3 rounded-full ${PONTO[nivel]}`} />
      <Textarea rows={1} value={txt} placeholder="Digite o que você vai fazer…" aria-label={`O que vou fazer: ${chave}`} onChange={(e) => setTxt(e.target.value)} onBlur={gravar} className="min-h-10 resize-y bg-surface2 text-sm" />
      <span />
      <span className="text-xs text-muted-foreground">💡 {sugestao}</span>
    </div>
  );
}

function Linha({ c, i }: { c: Check; i: number }) {
  const [aberto, setAberto] = useState(false); const b = BADGE[c.nivel];
  return (
    <>
      <tr className="border-t">
        <td className="px-4 py-3"><div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue1 text-lg">{ICONES[i % 8]}</span><span className="font-semibold">{c.nome}</span></div></td>
        <td className="px-3 py-3 tabular-nums">{c.resultado}</td>
        <td className="px-3 py-3 tabular-nums">{c.meta}</td>
        <td className="px-3 py-3"><span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${b.c}`}>{b.i} {b.t}</span></td>
        <td className="px-3 py-3 text-right"><Button size="sm" variant="soft" onClick={() => setAberto(!aberto)}>Ver detalhes <ChevronDown className={aberto ? "rotate-180" : ""} /></Button></td>
      </tr>
      {aberto && <tr className="bg-surface2"><td colSpan={5} className="px-4 py-3 text-sm">💡 {c.acao}</td></tr>}
    </>
  );
}

function Pagina() {
  const { dados, mes } = useApp();
  const cs = verificacoes(dados, mes); const ok = cs.filter((c) => c.nivel === "good").length;
  const r = resumo(dados, mes);
  const cat: Record<string, number> = {};
  for (const g of gastosDetalhados(dados, mes)) if (g.classif !== "Essencial") cat[g.cat] = (cat[g.cat] || 0) + g.valor;
  const tot = Object.values(cat).reduce((s, v) => s + v, 0);
  const cortes = Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([c, v]) => ({ id: c, c, v }));
  const lv = lancMes(dados, mes, "Variável"); const tv = lv.reduce((s, l) => s + l.valor, 0) || 1;
  const top5 = [...lv].sort((a, b) => b.valor - a.valor).slice(0, 5);
  const pctOk = cs.length ? ok / cs.length : 0;
  const saldos = Array.from({ length: 8 }, (_, i) => ({ i, v: resumo(dados, addMeses(mes, i - 7)).saldo }));
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl bg-ctl-green p-5 text-on-dark shadow-soft">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-good text-2xl">✔</span>
          <div className="min-w-0 flex-1"><div className="text-[11px] font-extrabold uppercase tracking-wide">Verificações em ordem</div>
            <div className="text-3xl font-black">{ok} de {cs.length}</div><div className="text-xs text-on-dark-muted">{ok === cs.length ? "Excelente!" : "Resolva os itens amarelos e vermelhos."}</div></div>
          <div className="relative grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--good) ${pctOk * 360}deg, color-mix(in oklch, var(--on-dark) 15%, transparent) 0)` }}>
            <span className="grid size-16 place-items-center rounded-full bg-ctl-green-solid text-sm font-black">{Math.round(pctOk * 100)}%</span></div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl bg-header-grad p-5 text-on-dark shadow-soft">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-2xl font-black">$</span>
          <div className="min-w-0"><div className="text-[11px] font-extrabold uppercase tracking-wide">Saldo do mês</div>
            <div className={`text-3xl font-black ${r.saldo < 0 ? "text-bad-bg" : ""}`}>{brl(r.saldo)}</div><div className="text-xs text-on-dark-muted">Receitas – Despesas</div></div>
          <div className="h-14 min-w-20 flex-1"><ResponsiveContainer width="100%" height="100%"><LineChart data={saldos}><Line dataKey="v" stroke="var(--on-dark)" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl bg-ctl-orange p-5 text-on-dark shadow-soft">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-orange3 text-2xl">✂</span>
          <div className="min-w-0 flex-1"><div className="text-[11px] font-extrabold uppercase tracking-wide">Economia possível</div>
            <div className="text-3xl font-black">{brl(tot * 0.3)}</div><div className="text-xs text-on-dark-muted">Cortando 30% dos não essenciais</div></div>
          <span className="text-5xl">🐷</span>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section className="overflow-hidden rounded-2xl border bg-card shadow-soft">
          <h2 className="flex items-center gap-2 border-b px-5 py-4 text-lg font-extrabold"><span>📋</span><span className="border-b-2 border-primary pb-1">Itens para Controle</span></h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface2 text-left"><tr>{["Verificação", "Resultado", "Meta / Limite", "Situação", "Ações"].map((t) => <th key={t} className={`px-4 py-3 font-bold ${t === "Ações" ? "text-right" : ""}`}>{t}</th>)}</tr></thead>
              <tbody>{cs.map((c, i) => <Linha key={c.nome} c={c} i={i} />)}</tbody>
            </table>
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">💡 O que vou fazer?</h2>
          <div className="grid gap-4">{cs.map((c) => <AcaoEditavel key={c.nome} chave={c.nome} sugestao={c.acao} nivel={c.nivel} />)}</div>
        </section>
      </div>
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
