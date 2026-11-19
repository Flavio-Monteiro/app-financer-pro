import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Panel } from "@/components/app/ui";
import { COR, ReceitasDespesas, Rosca } from "@/components/app/charts";
import { KpiSpark } from "@/components/app/KpiSpark";
import { LancamentoDialog } from "@/components/app/LancamentoDialog";
import { Button } from "@/components/ui/button";
import { addMeses, alertaMes, brl, fixasMes, gastosDetalhados, nomeMes, parcelasMes, pct, porCategoria, resumo, saldoBeneficios, saldoMeta } from "@/lib/finance";
import { carregarExemplo } from "@/lib/exemplo";
import { salvarPrefs } from "@/lib/dados";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Início — Finanças Familiar PRO" },
    { name: "description", content: "Resumo do mês da família: quanto entrou, quanto saiu, quanto sobra e o que dá para gastar." },
    { property: "og:title", content: "Finanças Familiar PRO" },
    { property: "og:description", content: "Controle financeiro da família com metas, simulador, dívidas e alertas do mês." },
  ] }),
  component: () => (
    <AppShell titulo="Orçamento da Família" emoji="👪" sub={({ dados }) => <>{dados.prefs.familia ? `${dados.prefs.familia} — ` : ""}Controle suas finanças, realize seus planos e construa um futuro mais seguro.</>}><Inicio /></AppShell>
  ),
});

function BoasVindas() {
  const { user, dados, recarregar } = useApp(); const [ocupado, setOcupado] = useState(false);
  const vazio = !dados.lancamentos.length && !dados.fixas.length && !dados.rendas.length && !dados.metas.length;
  if (!vazio || dados.prefs.boas_vindas) return null;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-blue2 bg-blue1 p-5">
      <div className="text-3xl">👋</div>
      <div className="min-w-60 flex-1"><div className="font-extrabold">Bem-vindo ao Orçamento Familiar!</div>
        <div className="text-sm text-muted-foreground">Comece cadastrando suas rendas e contas fixas, ou explore o app com dados de exemplo.</div></div>
      <Button variant="hero" disabled={ocupado} onClick={async () => {
        setOcupado(true);
        try { await carregarExemplo(user.id); await salvarPrefs(user.id, { boas_vindas: true }); await recarregar(); toast.success("Dados de exemplo carregados"); }
        catch (e) { toast.error((e as Error).message); } finally { setOcupado(false); }
      }}>✨ Carregar exemplo</Button>
      <Button variant="soft" asChild><Link to="/cadastros">Começar do zero</Link></Button>
      <Button variant="ghost" onClick={async () => { await salvarPrefs(user.id, { boas_vindas: true }); await recarregar(); }}>Fechar</Button>
    </div>
  );
}

function variacao(atual: number, anterior: number) {
  if (!anterior) return null; const v = (atual - anterior) / Math.abs(anterior);
  return <span className={v >= 0 ? "text-good" : "text-bad"}>{v >= 0 ? "↑" : "↓"} {Math.abs(v * 100).toFixed(0)}% vs. mês anterior</span>;
}

function Inicio() {
  const { dados, mes } = useApp(); const [novo, setNovo] = useState(false); const [alertaOk, setAlertaOk] = useState(true);
  const r = resumo(dados, mes); const ant = resumo(dados, addMeses(mes, -1)); const al = alertaMes(r);
  const meta0 = dados.metas[0];
  const guard = dados.metas.reduce((s, m) => s + saldoMeta(dados, m), 0); const alvo = dados.metas.reduce((s, m) => s + m.alvo, 0);
  const it = gastosDetalhados(dados, mes); const tot = it.reduce((s, i) => s + i.valor, 0);
  const catsAll = Object.entries(porCategoria(it)).sort((a, b) => b[1] - a[1]);
  const cats = [...catsAll.slice(0, 4), ...(catsAll.length > 4 ? [["Outros", catsAll.slice(4).reduce((s, x) => s + x[1], 0)] as [string, number]] : [])];
  const hist = Array.from({ length: 12 }, (_, i) => resumo(dados, addMeses(mes, i - 11)));
  const visao = Array.from({ length: 12 }, (_, i) => { const m = addMeses(mes, i - 5); const z = resumo(dados, m); return { mes: nomeMes(m, true), receitas: z.receitas, despesas: z.despesas, saldo: z.saldo }; });
  const gastoPct = r.receitas ? r.despesas / r.receitas : 0;
  const prox = addMeses(mes, 1);
  const compromissos = [...fixasMes(dados, prox).map((f) => ({ nome: f.item, valor: f.valor })), ...parcelasMes(dados, prox).map((p) => ({ nome: `${p.item} (${p.n}/${p.total})`, valor: p.valor }))]
    .sort((a, b) => b.valor - a.valor);
  const ben = saldoBeneficios(dados);
  return (
    <>
      <BoasVindas />
      {alertaOk && (
        <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${al.nivel === "good" ? "border-good bg-good-bg" : al.nivel === "warn" ? "border-warn bg-warn-bg" : "border-bad bg-bad-bg"}`}>
          <span className={`grid size-7 place-items-center rounded-full text-on-dark ${al.nivel === "good" ? "bg-good" : al.nivel === "warn" ? "bg-warn" : "bg-bad"}`}>{al.nivel === "good" ? "✓" : "!"}</span>
          <span className="flex-1"><b>{al.nivel === "good" ? "Tudo sob controle!" : al.nivel === "warn" ? "Atenção!" : "Cuidado!"}</b> {al.texto.replace(/^[A-ZÁÇÃÊ ]+: /, "")}</span>
          <button aria-label="Fechar aviso" onClick={() => setAlertaOk(false)} className="text-lg text-muted-foreground hover:text-foreground">✕</button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiSpark titulo="Entrada do mês" icone="👛" cor="blue" valor={brl(r.receitas)} sub={variacao(r.receitas, ant.receitas) ?? "renda do mês"} serie={hist.map((h) => h.receitas)} />
        <KpiSpark titulo="Saldo previsto" icone="⇄" cor="green" valor={brl(r.saldo)} negativo={r.saldo < 0} sub={variacao(r.saldo, ant.saldo) ?? "receitas − despesas"} serie={hist.map((h) => h.saldo)} />
        <KpiSpark titulo="Despesas até agora" icone="🧾" cor="orange" valor={brl(r.despesas)} sub={variacao(r.despesas, ant.despesas) ?? "fixas + parcelas + gastos"} serie={hist.map((h) => h.despesas)} />
        <KpiSpark titulo="Ainda posso gastar" icone="⚠️" cor="red" valor={r.teto ? brl(r.pode_gastar) : "—"} negativo={r.pode_gastar < 0} sub={r.teto ? "do limite do mês" : "defina o limite em Configurações"} serie={hist.map((h) => h.variaveis)} />
        <KpiSpark titulo="Minha reserva" icone="🐷" cor="purple" valor={brl(guard)} sub={dados.metas.length ? `meta: ${brl(alvo)}` : "crie sua primeira meta"} serie={hist.map((_, i) => guard * (0.6 + i / 30))} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel titulo="Visão Geral do Mês" icone="📊"><ReceitasDespesas dados={visao} /></Panel>
        <Panel titulo="Resumo Financeiro" icone="🛡️">
          <div className="flex flex-wrap items-center gap-6">
            <div className="relative size-44 shrink-0">
              <Rosca dados={[{ nome: "Despesas", valor: r.despesas }, { nome: "Saldo", valor: Math.max(0, r.saldo) }]} semLegenda />
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><div className="text-3xl font-black">{Math.round(gastoPct * 100)}%</div><div className="text-xs text-muted-foreground">do mês</div></div></div>
            </div>
            <dl className="grid min-w-48 flex-1 gap-3 text-sm">
              {[["Receitas", r.receitas, "bg-c1"], ["Despesas", r.despesas, "bg-c2"], ["Saldo", r.saldo, "bg-c3"]].map(([n, v, cor]) => (
                <div key={n as string} className="flex items-center gap-2"><span className={`size-3 rounded-full ${cor}`} /><dt className="flex-1">{n}</dt><dd className="font-black tabular-nums">{brl(v as number)}</dd></div>))}
              {ben.some((b) => b.previsto || b.saldo) && <div className="flex items-center gap-2 text-muted-foreground"><span className="size-3 rounded-full bg-teal3" /><dt className="flex-1">VA/VR (à parte)</dt><dd className="font-bold tabular-nums">{brl(ben.reduce((s, b) => s + b.saldo, 0))}</dd></div>}
            </dl>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-blue1 p-3 text-sm">💡<span>Você comprometeu <b>{Math.round(gastoPct * 100)}%</b> da entrada neste mês. {gastoPct <= 0.8 ? "Continue assim!" : "Hora de rever os cortes."}</span></div>
        </Panel>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel titulo="Principais Categorias de Despesas" icone="🏷️">
          {cats.length ? <div className="flex items-center gap-4">
            <div className="size-36 shrink-0"><Rosca dados={cats.map(([nome, valor]) => ({ nome, valor }))} semLegenda cheia /></div>
            <ul className="grid flex-1 gap-1.5 text-sm">{cats.map(([n, v], i) => <li key={n} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: COR[i] }} /><span className="flex-1 truncate">{n}</span><b className="tabular-nums">{pct(v / (tot || 1))}</b></li>)}</ul>
          </div> : <p className="py-10 text-center text-sm text-muted-foreground">Sem despesas neste mês.</p>}
        </Panel>
        <Panel titulo="Metas e Reservas" icone="🎯">
          {meta0 ? <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1"><div className="font-extrabold">{meta0.nome}</div>
              <div className="my-2 h-3 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-good" style={{ width: `${Math.min(100, (saldoMeta(dados, meta0) / (meta0.alvo || 1)) * 100)}%` }} /></div>
              <div className="text-sm">{brl(saldoMeta(dados, meta0))} / {brl(meta0.alvo)}</div></div>
            <div className="grid size-16 place-items-center rounded-full bg-good-bg text-3xl">🛡️</div>
          </div> : <p className="text-sm text-muted-foreground">Nenhuma meta ainda.</p>}
          <div className="mt-4 text-center"><Button variant="hero" asChild className="bg-none bg-good"><Link to="/reservas"><Plus /> Adicionar Meta</Link></Button></div>
        </Panel>
        <Panel titulo="Próximos Compromissos" icone="📅" acoes={<Link to="/fixas" className="text-xs font-semibold">Ver todos →</Link>}>
          {compromissos.length ? <ul className="grid gap-2 text-sm">{compromissos.slice(0, 4).map((c, i) => (
            <li key={i} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: COR[i] }} /><span className="flex-1 truncate">{c.nome}</span><span className="text-muted-foreground">{nomeMes(prox, true)}</span><b className="w-24 text-right tabular-nums text-bad">{brl(c.valor)}</b></li>))}</ul>
            : <p className="text-sm text-muted-foreground">Nada previsto para {nomeMes(prox)}.</p>}
        </Panel>
      </div>
      <Button variant="hero" size="lg" className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-5 z-30 rounded-full shadow-soft md:bottom-8 md:right-8" onClick={() => setNovo(true)}><Plus /> Anotar gasto</Button>
      <LancamentoDialog aberto={novo} onFechar={() => setNovo(false)} />
    </>
  );
}
