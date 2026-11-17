import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, useApp } from "@/components/app/AppShell";
import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { limparTudo, salvarPrefs } from "@/lib/dados";
import { carregarExemplo } from "@/lib/exemplo";
import { exportarExcel, fazerBackup, importarPlanilha, restaurarBackup } from "@/lib/arquivos";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações — Orçamento Familiar Pro" }, { name: "description", content: "Preferências, limites do orçamento, importação, exportação e backup." },
    { property: "og:title", content: "Configurações — Orçamento Familiar Pro" }, { property: "og:description", content: "Preferências, limites do orçamento, importação, exportação e backup." }] }),
  component: () => <AppShell comMes={false} titulo="Configurações" emoji="🔧" sub="Preferências, limites do orçamento e seus dados (importar, exportar, backup)."><Pagina /></AppShell>,
});

function Pagina() {
  const { user, dados, recarregar } = useApp(); const p = dados.prefs;
  const [f, setF] = useState({ familia: p.familia, tema: p.tema, teto: p.teto_variaveis, varp: p.var_projetado, fatp: p.fat_projetado, comp: Math.round(p.teto_comprometimento * 1000) / 10 });
  const [ocupado, setOcupado] = useState(false);
  const planilha = useRef<HTMLInputElement>(null); const backup = useRef<HTMLInputElement>(null);
  const rodar = async (fn: () => Promise<string | void>) => { setOcupado(true); try { const m = await fn(); await recarregar(); if (m) toast.success(m); } catch (e) { toast.error((e as Error).message); } finally { setOcupado(false); } };
  const num = (k: keyof typeof f, label: string, suf = "R$") => (
    <div className="grid gap-1.5"><Label htmlFor={k}>{label}</Label>
      <div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{suf}</span>
        <Input id={k} type="number" min={0} step="0.01" className="pl-10" value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) || 0 })} /></div></div>
  );
  return (
    <>
      <Panel titulo="Preferências" icone="🎨">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="fam">Nome da família / perfil</Label><Input id="fam" value={f.familia} onChange={(e) => setF({ ...f, familia: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label>Tema</Label><Select value={f.tema} onValueChange={(t) => setF({ ...f, tema: t })}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="light">Claro</SelectItem><SelectItem value="dark">Escuro</SelectItem></SelectContent></Select></div>
          {num("teto", "Teto mensal dos gastos variáveis")}{num("varp", "Estimativa de variáveis (só informativa)")}{num("fatp", "Estimativa de faturas (só informativa)")}{num("comp", "Limite de parcelas + faturas na renda (%)", "%")}
        </div>
        <Button variant="hero" className="mt-4" disabled={ocupado} onClick={() => rodar(async () => {
          await salvarPrefs(user.id, { familia: f.familia, tema: f.tema, teto_variaveis: f.teto, var_projetado: f.varp, fat_projetado: f.fatp, teto_comprometimento: f.comp / 100 });
          return "Preferências salvas ✔";
        })}>💾 Salvar preferências</Button>
      </Panel>
      <Panel titulo="Seus dados" icone="🗄️">
        <p className="mb-4 text-sm text-muted-foreground">Seus dados ficam guardados com segurança na sua conta ({user.email}) e só você tem acesso. Acesse de qualquer computador ou celular.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="soft" disabled={ocupado} onClick={() => planilha.current?.click()}>📥 Importar planilha (.xlsx)</Button>
          <Button variant="soft" onClick={() => exportarExcel(dados)}>📤 Exportar para Excel</Button>
          <Button variant="soft" onClick={() => fazerBackup(dados)}>💾 Fazer backup</Button>
          <Button variant="soft" disabled={ocupado} onClick={() => backup.current?.click()}>♻️ Restaurar backup</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button variant="soft" disabled={ocupado} onClick={() => confirm("Carregar os dados de exemplo substitui os dados atuais. Continuar?") && rodar(async () => { await carregarExemplo(user.id); return "Dados de exemplo carregados"; })}>✨ Carregar dados de exemplo</Button>
          <Button variant="danger" disabled={ocupado} onClick={() => confirm("Isso apaga TODOS os dados. Recomendamos fazer backup antes. Continuar?") && rodar(async () => { await limparTudo(user.id); return "Dados apagados"; })}>⚠️ Apagar todos os dados</Button>
        </div>
        <input ref={planilha} type="file" accept=".xlsx,.xlsm" hidden onChange={(e) => { const a = e.target.files?.[0]; e.target.value = "";
          if (a && confirm("A importação substitui os dados atuais (faça backup antes, se precisar). Continuar?")) rodar(async () => { const c = await importarPlanilha(user.id, dados, a); return `Importação concluída: ${c.lancamentos} lançamentos, ${c.fixas} contas fixas e ${c.parcelados} parcelados.`; }); }} />
        <input ref={backup} type="file" accept=".json" hidden onChange={(e) => { const a = e.target.files?.[0]; e.target.value = "";
          if (a && confirm("Restaurar substitui todos os dados atuais. Continuar?")) rodar(async () => { await restaurarBackup(user.id, a); return "Backup restaurado"; }); }} />
      </Panel>
    </>
  );
}
