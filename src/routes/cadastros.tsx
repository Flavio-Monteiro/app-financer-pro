import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Crud, type R } from "@/components/app/Crud";
import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { brl, CLASSIF, divisaoRenda, type Divisao } from "@/lib/finance";
import { salvarPrefs } from "@/lib/dados";

export const Route = createFileRoute("/cadastros")({
  head: () => ({ meta: [{ title: "Rendas & Categorias — Orçamento Familiar Pro" }, { name: "description", content: "Rendas da família, divisão da renda em percentuais e categorias." },
    { property: "og:title", content: "Rendas & Categorias — Orçamento Familiar Pro" }, { property: "og:description", content: "Rendas, divisão da renda e categorias." }] }),
  component: () => <AppShell comMes={false} titulo="Rendas & Categorias" emoji="💰" sub="Cadastre suas rendas, defina quanto separar de cada parte e organize as categorias."><Pagina /></AppShell>,
});

const SUGESTAO: Divisao[] = [{ nome: "Essencial", pct: 50 }, { nome: "Lazer", pct: 15 }, { nome: "Investimentos", pct: 20 }, { nome: "Reserva", pct: 15 }];

function DivisaoPainel() {
  const { user, dados, recarregar } = useApp();
  const [itens, setItens] = useState<Divisao[]>(dados.prefs.divisao.length ? dados.prefs.divisao : SUGESTAO);
  const calc = divisaoRenda({ ...dados, prefs: { ...dados.prefs, divisao: itens } });
  const set = (i: number, k: keyof Divisao, v: string) => setItens(itens.map((x, j) => (j === i ? { ...x, [k]: k === "pct" ? Number(v) || 0 : v } : x)));
  return (
    <Panel titulo="Divisão da renda" icone="🥧">
      <p className="mb-3 text-sm text-muted-foreground">Escolha quanto da renda vai para cada parte. Os valores são calculados sozinhos a partir da renda cadastrada ({brl(calc.renda)}).</p>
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
      <div className={`mt-3 text-sm font-bold ${calc.totalPct > 100 ? "text-bad" : calc.totalPct === 100 ? "text-good" : "text-warn"}`}>
        Total: {calc.totalPct.toLocaleString("pt-BR")}% {calc.totalPct > 100 ? "— passou de 100%" : calc.totalPct < 100 ? `— sobram ${brl(calc.livre)} sem destino` : "— renda toda distribuída ✔"}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant="soft" onClick={() => setItens([...itens, { nome: "Nova parte", pct: 0 }])}><Plus /> Adicionar parte</Button>
        <Button variant="hero" onClick={async () => {
          if (calc.totalPct > 100) return void toast.warning("A soma dos percentuais passou de 100%.");
          await salvarPrefs(user.id, { divisao: itens.filter((x) => x.nome.trim()) }); await recarregar(); toast.success("Divisão salva");
        }}>💾 Salvar divisão</Button>
      </div>
    </Panel>
  );
}

function Pagina() {
  const { dados } = useApp(); const cl = [...CLASSIF];
  return (
    <Tabs defaultValue="rendas">
      <TabsList className="flex-wrap"><TabsTrigger value="rendas">💰 Rendas</TabsTrigger><TabsTrigger value="cats">🏷️ Categorias</TabsTrigger></TabsList>
      <TabsContent value="rendas" className="grid gap-5">
        <Crud tabela="rendas" rows={dados.rendas as unknown as R[]} padrao={{ nome: "", valor: 0 }}
          dica="Rendas que entram todo mês (salário, pensão…). Rendas pontuais: lance como “Receita extra” em Despesas Variáveis."
          campos={[{ k: "nome", label: "Nome da renda", tipo: "text" }, { k: "valor", label: "Valor mensal", tipo: "money" }]}
          cols={[{ titulo: "Renda", render: (r) => String(r.nome) }, { titulo: "Valor mensal", render: (r) => Number(r.valor), dinheiro: true }]} />
        <DivisaoPainel />
      </TabsContent>
      <TabsContent value="cats"><Crud tabela="categorias" rows={[...dados.categorias].sort((a, b) => a.nome.localeCompare(b.nome)) as unknown as R[]} padrao={{ nome: "", classificacao: "Essencial", limite: 0 }}
        dica="Defina limites para receber alertas em Controle & Cortes."
        campos={[{ k: "nome", label: "Categoria", tipo: "text" }, { k: "classificacao", label: "Classificação padrão", tipo: "select", opcoes: cl }, { k: "limite", label: "Limite mensal (0 = sem limite)", tipo: "money" }]}
        cols={[{ titulo: "Categoria", render: (r) => String(r.nome) }, { titulo: "Classificação", render: (r) => String(r.classificacao) }, { titulo: "Limite mensal", render: (r) => Number(r.limite || 0), dinheiro: true }]} /></TabsContent>
    </Tabs>
  );
}
