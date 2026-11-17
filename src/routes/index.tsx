import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Alerta, Kpi, Panel, Secao } from "@/components/app/ui";
import { BarrasH, ProjecaoMetas, ReceitasDespesas, Rosca } from "@/components/app/charts";
import { LancamentoDialog } from "@/components/app/LancamentoDialog";
import { Button } from "@/components/ui/button";
import { addMeses, alertaMes, brl, gastosDetalhados, nomeMes, pct, porCategoria, resumo, saldoMeta, verificacoes } from "@/lib/finance";
import { projecaoMetas } from "@/lib/metas";
import { carregarExemplo } from "@/lib/exemplo";
import { salvarPrefs } from "@/lib/dados";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Início — Orçamento Familiar Pro" },
    { name: "description", content: "Resumo do mês da família: quanto entrou, quanto saiu, quanto sobra e o que dá para gastar." },
    { property: "og:title", content: "Orçamento Familiar Pro" },
    { property: "og:description", content: "Controle financeiro da família com metas, simulador, dívidas e alertas do mês." },
  ] }),
  component: () => (
    <AppShell titulo="Orçamento da Família" emoji="👪" sub={({ dados, mes }) => {
      const r = resumo(dados, mes);
      return <>{dados.prefs.familia || "Mês em análise"}: <b>{nomeMes(mes)}</b> — escolha outro mês ao lado.</>;
    }}><Inicio /></AppShell>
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

function Inicio() {
  const { dados, mes } = useApp(); const [novo, setNovo] = useState(false);
  const r = resumo(dados, mes); const al = alertaMes(r); const rec = r.receitas || 1;
  const guard = dados.metas.reduce((s, m) => s + saldoMeta(dados, m), 0); const alvo = dados.metas.reduce((s, m) => s + m.alvo, 0);
  const cs = verificacoes(dados, mes); const ok = cs.filter((c) => c.nivel === "good").length;
  const it = gastosDetalhados(dados, mes); const es = it.filter((i) => i.classif === "Essencial").reduce((s, i) => s + i.valor, 0);
  const tot = it.reduce((s, i) => s + i.valor, 0);
  const cats = Object.entries(porCategoria(it)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([nome, valor]) => ({ nome, valor }));
  const doze = Array.from({ length: 12 }, (_, i) => { const m = addMeses(mes, i); const z = resumo(dados, m); return { mes: nomeMes(m, true), receitas: z.receitas, despesas: z.despesas, saldo: z.saldo }; });
  return (
    <>
      <BoasVindas />
      <Alerta nivel={al.nivel}>{al.texto}</Alerta>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi titulo="Entrou" icone="↓" cor="blue" valor={brl(r.receitas)} sub="renda do mês" />
        <Kpi titulo="Saiu (previsto)" icone="↑" cor="green" valor={brl(r.despesas)} sub="fixas + parcelas + gastos" />
        <Kpi titulo="Sobra / falta" icone="$" cor="yellow" valor={brl(r.saldo)} negativo={r.saldo < 0} sub="o que sobra (ou falta)" />
        <Kpi titulo="Ainda posso gastar" icone="▤" cor="orange" valor={r.teto ? brl(r.pode_gastar) : "—"} negativo={r.pode_gastar < 0}
          sub={r.teto ? `do teto de ${brl(r.teto)} dos variáveis` : "defina o teto em Configurações"} />
        <Kpi titulo="Falta cortar" icone="✂" cor="red" valor={brl(r.falta_cortar)} sub="para fechar no azul e poupar" />
        <Kpi titulo="Minhas reservas" icone="🐷" cor="purple" valor={brl(guard)} sub={dados.metas.length ? `de ${brl(alvo)} em ${dados.metas.length} meta(s)` : "crie sua primeira meta"} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="hero" onClick={() => setNovo(true)}><Plus /> Anotar um gasto</Button>
        <Button variant="soft" asChild><Link to="/reservas">🎯 Nova meta</Link></Button>
        <Button variant="soft" asChild><Link to="/simulador">🧮 Simular objetivo</Link></Button>
        <Button variant="soft" asChild><Link to="/anotacoes">📝 Anotações</Link></Button>
      </div>
      <Secao icone="📊">Para onde vai o dinheiro neste mês</Secao>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Despesas fixas" icone="⌂" cor="cyan" valor={brl(r.fixas)} sub={`${pct(r.fixas / rec)} da renda · ${r.n_fixas} conta(s)`} />
        <Kpi titulo="Gastos variáveis" icone="🛒" cor="red" valor={brl(r.variaveis)} sub={`${pct(r.variaveis / rec)} da renda · ${r.projetado && r.estimado ? `estimativa ${brl(r.estimado)} (não somada)` : "já gastos"}`} />
        <Kpi titulo="Parcelas" icone="☰" cor="blue" valor={brl(r.parcelas)} sub={`${pct(r.parcelas / rec)} da renda · ${r.n_parc} ativo(s)`} />
        <Kpi titulo="Faturas de cartão" icone="▭" cor="teal" valor={brl(r.faturas)} sub={`${pct(r.faturas / rec)} da renda`} />
      </div>
      <p className="text-sm text-muted-foreground">{ok} de {cs.length} verificações OK — veja os detalhes em <Link to="/controle" className="font-semibold text-primary underline">Controle & Cortes</Link>.</p>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel titulo="Receitas × despesas × saldo (12 meses)" icone="📊"><ReceitasDespesas dados={doze} /></Panel>
        <Panel titulo="Essencial × não essencial" icone="🥧"><Rosca dados={[{ nome: "Essencial", valor: es }, { nome: "Não essencial", valor: tot - es }]} centro={brl(tot)} /></Panel>
        <Panel titulo="Top categorias do mês" icone="🏷️"><BarrasH dados={cats} cor="var(--c5)" /></Panel>
        <Panel titulo="Evolução das reservas (36 meses)" icone="📈"><ProjecaoMetas series={projecaoMetas(dados)} metas={dados.metas} /></Panel>
      </div>
      <LancamentoDialog aberto={novo} onFechar={() => setNovo(false)} />
    </>
  );
}
