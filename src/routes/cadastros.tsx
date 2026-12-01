import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Crud, mf, type R } from "@/components/app/Crud";
import { Beneficios } from "@/components/app/Beneficios";
import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nomeMes, analisarDivisao, brl, CLASSIF, divisaoDoMes, divisaoRenda, rendasDoMes, saldoBeneficios, TIPOS_RENDA, type Divisao } from "@/lib/finance";
import { Kpi } from "@/components/app/ui";
import { salvarPrefs } from "@/lib/dados";

export const Route = createFileRoute("/cadastros")({
  head: () => ({ meta: [{ title: "Rendas & Categorias — Finanças Familiar PRO" }, { name: "description", content: "Rendas da família, divisão da renda em percentuais e categorias." },
    { property: "og:title", content: "Rendas & Categorias — Finanças Familiar PRO" }, { property: "og:description", content: "Rendas, divisão da renda e categorias." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <AppShell titulo="Rendas & Categorias" emoji="💰" sub="Cadastre suas rendas, defina quanto separar de cada parte e organize as categorias."><Pagina /></AppShell>,
});

const SUGESTAO: Divisao[] = [{ nome: "Essencial", pct: 50 }, { nome: "Lazer", pct: 15 }, { nome: "Investimentos", pct: 20 }, { nome: "Reserva", pct: 15 }];

function AnaliseDivisao({ itens, onAplicar }: { itens: Divisao[]; onAplicar: (d: Divisao[]) => void }) {
  const { dados, mes } = useApp(); const a = analisarDivisao(dados, mes);
  if (!a.renda) return null;
  const pctDe = (re: RegExp) => itens.filter((x) => re.test(x.nome.toLowerCase())).reduce((s, x) => s + x.pct, 0);
  const essAtual = pctDe(/essenc/); const lazAtual = pctDe(/lazer/);
  const linhas = [
    { nome: "Essencial (contas + dívidas)", gasto: a.essencial, nec: a.necEss, atual: essAtual },
    { nome: "Lazer / não essenciais", gasto: a.naoEssencial, nec: a.necLazer, atual: lazAtual },
  ];
  return (
    <div className="mt-4 grid gap-3 rounded-xl border bg-surface2 p-4">
      <div className="font-extrabold">📐 Sua divisão cobre o que está comprometido em {nomeMes(mes)}?</div><div className="-mt-2 text-xs text-muted-foreground">Renda do mês: {brl(a.renda)} · troque o mês no calendário para recalcular.</div>
      <div className="grid gap-2 text-sm">
        {linhas.map((l) => { const ok = l.atual >= l.nec;
          return (
            <div key={l.nome} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="min-w-48 flex-1 font-semibold">{l.nome}</span>
              <span>gasto: <b>{brl(l.gasto)}</b></span>
              <span>precisa de <b>{l.nec.toLocaleString("pt-BR")}%</b></span>
              <span className={ok ? "font-bold text-good" : "font-bold text-bad"}>{ok ? `✔ você separou ${l.atual}%` : `✖ você separou ${l.atual}% — faltam ${brl(((l.nec - l.atual) / 100) * a.renda)}`}</span>
            </div>
          ); })}
        {a.falta > 0 && <div className="font-bold text-bad">⚠ As despesas passam a renda em {brl(a.falta)}: nenhuma divisão cobre tudo — veja Controle & Cortes.</div>}
      </div>
      <div className="text-sm font-semibold">Sugestão de acordo com a sua situação:</div>
      <div className="grid gap-1 text-sm sm:grid-cols-2">
        {a.sugestao.map((s) => <div key={s.nome} className="flex justify-between rounded-lg bg-card px-3 py-1.5"><span>{s.nome}</span><b className="tabular-nums">{s.pct.toLocaleString("pt-BR")}% = {brl((s.pct / 100) * a.renda)}</b></div>)}
      </div>
      <Button variant="soft" size="sm" className="justify-self-start" onClick={() => onAplicar(a.sugestao)}>Usar esta sugestão</Button>
    </div>
  );
}

function DivisaoPainel() {
  const { user, dados, recarregar, mes } = useApp();
  const inicial = divisaoDoMes(dados.prefs, mes);
  const [itens, setItens] = useState<Divisao[]>(inicial.length || dados.prefs.divisao_mensal?.[mes] ? inicial : SUGESTAO);
  const [salvando, setSalvando] = useState(false);
  const calc = divisaoRenda({ ...dados, prefs: { ...dados.prefs, divisao_mensal: { ...dados.prefs.divisao_mensal, [mes]: itens } } }, mes);
  const set = (i: number, k: keyof Divisao, v: string) => setItens(itens.map((x, j) => (j === i ? { ...x, [k]: k === "pct" ? Number(v) || 0 : v } : x)));
  return (
    <Panel titulo={`Divisão da renda · ${nomeMes(mes)}`} icone="🥧">
      <p className="mb-3 text-sm text-muted-foreground">Renda de {nomeMes(mes)}: {brl(calc.renda)} · {dados.prefs.divisao_mensal?.[mes] ? "Divisão salva neste mês" : "Divisão ainda não salva neste mês"}</p>
      <div className="grid gap-2">
        {calc.itens.map((x, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_130px_auto] items-center gap-2">
            <Input aria-label="Nome" value={x.nome} onChange={(e) => set(i, "nome", e.target.value)} />
            <div className="relative"><Input aria-label="Percentual" type="number" min={0} max={100} step="0.5" className="pr-7" value={x.pct} onChange={(e) => set(i, "pct", e.target.value)} />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span></div>
            <div className="text-right font-bold tabular-nums">{brl(x.valor)}</div>
            <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => setItens(itens.filter((_, j) => j !== i))}><Trash2 /></Button>
          </div>
        ))}
      </div>
      <AnaliseDivisao itens={itens} onAplicar={setItens} />
      <div className={`mt-3 text-sm font-bold ${calc.totalPct > 100 ? "text-bad" : calc.totalPct === 100 ? "text-good" : "text-warn"}`}>
        Total: {calc.totalPct.toLocaleString("pt-BR")}% {calc.totalPct > 100 ? "— passou de 100%" : calc.totalPct < 100 ? `— sobram ${brl(calc.livre)} sem destino` : "— renda toda distribuída ✔"}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant="soft" onClick={() => setItens([...itens, { nome: "Nova parte", pct: 0 }])}><Plus /> Adicionar parte</Button>
        <Button variant="hero" disabled={salvando} onClick={async () => {
          if (calc.totalPct > 100) return void toast.warning("A soma dos percentuais passou de 100%.");
          setSalvando(true);
          try {
            await salvarPrefs(user.id, { divisao_mensal: { ...dados.prefs.divisao_mensal, [mes]: itens.filter((x) => x.nome.trim()) } });
            await recarregar(); toast.success(`Divisão salva para ${nomeMes(mes)}`);
          } catch (e) { toast.error("Não foi possível salvar: " + (e as Error).message); }
          finally { setSalvando(false); }
        }}>💾 {salvando ? "Salvando…" : "Salvar divisão do mês"}</Button>
      </div>
    </Panel>
  );
}

function ResumoRendas() {
  const { dados, mes } = useApp(); const r = rendasDoMes(dados, mes); const b = saldoBeneficios(dados);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi titulo="Salário fixo" icone="💼" cor="blue" valor={brl(r.salario)} sub="todo mês" />
      <Kpi titulo="Outras Rendas" icone="➕" cor="green" valor={brl(r.outras)} sub="bônus, comissões, extras" />
      <Kpi titulo="Extraordinárias" icone="🎁" cor="purple" valor={brl(r.extraordinarias)} sub="neste mês (13º, férias…)" />
      <Kpi titulo="Benefícios VA/VR" icone="🍽️" cor="teal" valor={brl(dados.rendas.filter((x) => x.tipo === "Benefícios").reduce((s, x) => s + Number(x.valor), 0))}
        sub={`por mês · saldo ${brl(b.reduce((s, x) => s + x.saldo, 0))} · fora do dinheiro`} />
    </div>
  );
}

function Pagina() {
  const { dados, mes } = useApp(); const cl = [...CLASSIF];
  return (
    <Tabs defaultValue="rendas">
      <TabsList className="flex-wrap"><TabsTrigger value="rendas">💰 Rendas</TabsTrigger><TabsTrigger value="benef">🍽️ Benefícios VA/VR</TabsTrigger><TabsTrigger value="cats">🏷️ Categorias</TabsTrigger></TabsList>
      <TabsContent value="rendas" className="grid gap-5">
        <ResumoRendas />
        <Crud tabela="rendas" rows={[...dados.rendas].sort((a, b) => TIPOS_RENDA.indexOf(a.tipo as never) - TIPOS_RENDA.indexOf(b.tipo as never)) as unknown as R[]} padrao={{ nome: "", valor: 0, tipo: "Salário fixo", mes: null }}
          dica={<>Cada tipo fica separado do salário fixo. <b>Outras Rendas</b>: bonificações, comissões, trabalhos extras. <b>Rendas Extraordinárias</b>: 13º, férias, recebimentos eventuais (informe o mês). <b>Benefícios</b>: VA e VR — não somam ao dinheiro do mês; controle na aba “Benefícios VA/VR”. Sem mês = entra todo mês.</>}
          campos={[{ k: "tipo", label: "Tipo de entrada", tipo: "select", opcoes: [...TIPOS_RENDA] }, { k: "nome", label: "Nome (ex.: Salário, Comissão, 13º, VA, VR)", tipo: "text" },
            { k: "valor", label: "Valor", tipo: "money" }, { k: "mes", label: "Mês (vazio = todo mês)", tipo: "month", opcional: true }]}
          cols={[{ titulo: "Tipo", render: (r) => String(r.tipo || "Salário fixo"), className: (r) => (r.tipo === "Benefícios" ? "text-teal3 font-semibold" : r.tipo === "Salário fixo" ? "font-semibold" : "text-primary font-semibold") },
            { titulo: "Renda", render: (r) => String(r.nome) }, { titulo: "Valor", render: (r) => Number(r.valor), dinheiro: true }, { titulo: "Quando", render: (r) => (r.mes ? mf(r.mes) : "todo mês") }]} />
        <DivisaoPainel key={mes} />
      </TabsContent>
      <TabsContent value="benef"><Beneficios /></TabsContent>
      <TabsContent value="cats"><Crud tabela="categorias" rows={[...dados.categorias].sort((a, b) => a.nome.localeCompare(b.nome)) as unknown as R[]} padrao={{ nome: "", classificacao: "Essencial", limite: 0 }}
        dica="Defina limites para receber alertas em Controle & Cortes."
        campos={[{ k: "nome", label: "Categoria", tipo: "text" }, { k: "classificacao", label: "Classificação padrão", tipo: "select", opcoes: cl }, { k: "limite", label: "Limite mensal (0 = sem limite)", tipo: "money" }]}
        cols={[{ titulo: "Categoria", render: (r) => String(r.nome) }, { titulo: "Classificação", render: (r) => String(r.classificacao) }, { titulo: "Limite mensal", render: (r) => Number(r.limite || 0), dinheiro: true }]} /></TabsContent>
    </Tabs>
  );
}
