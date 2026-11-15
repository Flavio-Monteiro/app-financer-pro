import { toast } from "sonner";
import { BLOCOS, CLASSIF, hojeISO, type Lancamento } from "@/lib/finance";
import { garantirCategoria, salvar } from "@/lib/dados";
import { FormDialog } from "./ui";
import { useApp } from "./AppShell";
import { useMemo } from "react";

export function LancamentoDialog({ aberto, onFechar, valores, id }: { aberto: boolean; onFechar: () => void; valores?: Partial<Lancamento>; id?: string }) {
  const { dados, recarregar } = useApp();
  const classifDe = (c: string) => dados.categorias.find((x) => x.nome === c)?.classificacao ?? "Essencial";
  const inicial = useMemo(() => {
    const cat = valores?.categoria ?? dados.categorias[0]?.nome ?? "Outros";
    return { data: valores?.data ?? hojeISO(), descricao: valores?.descricao ?? "", categoria: cat, classificacao: valores?.classificacao ?? classifDe(cat),
      bloco: valores?.bloco ?? "Variável", valor: valores?.valor ?? 0, obs: valores?.obs ?? "" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valores, aberto]);
  return (
    <FormDialog aberto={aberto} onFechar={onFechar} titulo={id ? "Editar lançamento" : "Novo lançamento"} inicial={inicial}
      campos={[{ k: "data", label: "Data", tipo: "date" }, { k: "descricao", label: "Descrição", tipo: "text" },
        { k: "categoria", label: "Categoria", tipo: "combo", opcoes: dados.categorias.map((c) => c.nome).sort() },
        { k: "classificacao", label: "Classificação", tipo: "select", opcoes: [...CLASSIF] }, { k: "bloco", label: "Tipo", tipo: "select", opcoes: [...BLOCOS] },
        { k: "valor", label: "Valor", tipo: "money" }, { k: "obs", label: "Observação", tipo: "text" }]}
      onMudar={(k, v) => (k === "categoria" && !id ? { ...v, classificacao: classifDe(String(v.categoria)) } : v)}
      onSalvar={async (v) => {
        if (!String(v.descricao).trim() || Number(v.valor) <= 0) { toast.warning("Informe a descrição e um valor maior que zero."); return; }
        const cat = String(v.categoria || "").trim() || "Outros";
        try {
          await garantirCategoria(dados, cat, String(v.classificacao));
          await salvar("lancamentos", { ...v, categoria: cat, descricao: String(v.descricao).trim() }, id);
          await recarregar(); toast.success(id ? "Lançamento atualizado" : "Lançamento salvo"); onFechar();
        } catch (e) { toast.error("Não foi possível salvar: " + (e as Error).message); }
      }} />
  );
}
