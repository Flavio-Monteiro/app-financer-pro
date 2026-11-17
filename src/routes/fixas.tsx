import { createFileRoute } from "@tanstack/react-router";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Crud, mf, type R } from "@/components/app/Crud";
import { Kpi } from "@/components/app/ui";
import { brl, CLASSIF, fixasMes } from "@/lib/finance";

export const Route = createFileRoute("/fixas")({
  head: () => ({ meta: [{ title: "Despesas Fixas — Orçamento Familiar Pro" }, { name: "description", content: "Aluguel, escola, internet e outras contas que se repetem todo mês." },
    { property: "og:title", content: "Despesas Fixas — Orçamento Familiar Pro" }, { property: "og:description", content: "Contas que se repetem todo mês." }] }),
  component: () => <AppShell titulo="Despesas Fixas" emoji="🏠" sub="Contas que se repetem todo mês. Cadastre uma vez: entram sozinhas em todos os meses."><Pagina /></AppShell>,
});

function Pagina() {
  const { dados, mes } = useApp(); const cats = dados.categorias.map((c) => c.nome).sort(); const ativas = fixasMes(dados, mes);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2"><Kpi titulo="Fixas no mês" icone="⌂" cor="cyan" valor={brl(ativas.reduce((s, f) => s + f.valor, 0))} sub={`${ativas.length} conta(s) ativas`} />
        <Kpi titulo="Essenciais" icone="✔" cor="green" valor={brl(ativas.filter((f) => f.classificacao === "Essencial").reduce((s, f) => s + f.valor, 0))} sub="não dá para cortar" /></div>
      <Crud tabela="fixas" rows={dados.fixas as unknown as R[]} padrao={{ item: "", categoria: cats[0] ?? "Outros", classificacao: "Essencial", valor: 0, inicio: null, fim: null, obs: "" }}
        dica="Se o valor mudar, informe o “Fim” na conta antiga e cadastre uma nova."
        campos={[{ k: "item", label: "Conta", tipo: "text" }, { k: "categoria", label: "Categoria", tipo: "combo", opcoes: cats }, { k: "classificacao", label: "Classificação", tipo: "select", opcoes: [...CLASSIF] },
          { k: "valor", label: "Valor mensal", tipo: "money" }, { k: "inicio", label: "Início (opcional)", tipo: "month", opcional: true }, { k: "fim", label: "Fim (opcional)", tipo: "month", opcional: true }, { k: "obs", label: "Observação", tipo: "text" }]}
        cols={[{ titulo: "Conta", render: (r) => String(r.item) }, { titulo: "Categoria", render: (r) => String(r.categoria) }, { titulo: "Classificação", render: (r) => String(r.classificacao) },
          { titulo: "Valor", render: (r) => Number(r.valor), dinheiro: true }, { titulo: "Início", render: (r) => mf(r.inicio) }, { titulo: "Fim", render: (r) => mf(r.fim) }, { titulo: "Obs.", render: (r) => String(r.obs ?? "") }]} />
    </>
  );
}
