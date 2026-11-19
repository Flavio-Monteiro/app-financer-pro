import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "./AppShell";
import { FormDialog, Kpi, Panel, Tabela } from "./ui";
import { Button } from "@/components/ui/button";
import { brl, dataBR, hojeISO, saldoBeneficios } from "@/lib/finance";
import { excluir, salvar } from "@/lib/dados";

/** VA/VR control: receipts, usage and balance. Never counted as money income. */
export function Beneficios() {
  const { dados, mes, recarregar } = useApp(); const [sel, setSel] = useState<string[]>([]);
  const [form, setForm] = useState<{ beneficio: string; tipo: string } | null>(null);
  const bs = saldoBeneficios(dados, mes);
  const movs = [...dados.beneficio_movs].sort((a, b) => b.data.localeCompare(a.data));
  return (
    <div className="grid gap-4 pt-3">
      <p className="text-sm text-muted-foreground">Vale-Alimentação e Vale-Refeição têm controle próprio: não entram na renda nem no saldo do mês. Cadastre o valor mensal na aba Rendas (tipo “Benefícios”, nome VA ou VR) e registre aqui os recebimentos e o que usou.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {bs.map((b) => (
          <Panel key={b.beneficio} titulo={b.beneficio === "VA" ? "Vale-Alimentação (VA)" : "Vale-Refeição (VR)"} icone={b.beneficio === "VA" ? "🛒" : "🍽️"}>
            <div className="grid grid-cols-2 gap-3">
              <Kpi titulo="Saldo disponível" icone="💳" cor="teal" valor={brl(b.saldo)} negativo={b.saldo < 0} />
              <Kpi titulo="Previsto por mês" icone="📅" cor="blue" valor={brl(b.previsto)} />
              <Kpi titulo="Recebido no mês" icone="↓" cor="green" valor={brl(b.recebidoMes)} />
              <Kpi titulo="Usado no mês" icone="↑" cor="orange" valor={brl(b.usadoMes)} />
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="hero" className="flex-1" onClick={() => setForm({ beneficio: b.beneficio, tipo: "Recebimento" })}><Plus /> Recebi</Button>
              <Button variant="soft" className="flex-1" onClick={() => setForm({ beneficio: b.beneficio, tipo: "Uso" })}><Minus /> Usei</Button>
            </div>
          </Panel>
        ))}
      </div>
      <div className="flex justify-end"><Button variant="danger" onClick={async () => { if (sel.length && confirm(`Excluir ${sel.length} registro(s)?`)) { await excluir("beneficio_movs", sel); setSel([]); await recarregar(); } }}><Trash2 /> Excluir selecionados</Button></div>
      <Tabela rows={movs} selecao={sel} onSelecao={setSel} vazio="Nenhum registro de VA/VR."
        cols={[{ titulo: "Data", render: (x) => dataBR(x.data) }, { titulo: "Benefício", render: (x) => x.beneficio },
          { titulo: "Tipo", render: (x) => x.tipo, className: (x) => (x.tipo === "Recebimento" ? "text-good font-semibold" : "text-warn font-semibold") },
          { titulo: "Descrição", render: (x) => x.descricao }, { titulo: "Valor", render: (x) => x.valor, dinheiro: true }]} />
      <FormDialog aberto={!!form} onFechar={() => setForm(null)} titulo={form ? `${form.tipo === "Uso" ? "Uso" : "Recebimento"} — ${form.beneficio}` : ""}
        inicial={form ? { data: hojeISO(), valor: form.tipo === "Recebimento" ? bs.find((b) => b.beneficio === form.beneficio)?.previsto ?? 0 : 0, descricao: form.tipo === "Recebimento" ? "Crédito do mês" : "" } : {}}
        campos={[{ k: "data", label: "Data", tipo: "date" }, { k: "valor", label: "Valor", tipo: "money" }, { k: "descricao", label: "Descrição (ex.: supermercado, almoço)", tipo: "text" }]}
        onSalvar={async (v) => {
          if (!form || Number(v.valor) <= 0) return void toast.warning("Informe um valor maior que zero.");
          await salvar("beneficio_movs", { beneficio: form.beneficio, tipo: form.tipo, data: v.data, valor: v.valor, descricao: v.descricao }); await recarregar(); setForm(null);
        }} />
    </div>
  );
}
