import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PREFS_PADRAO, type Dados, type Prefs } from "./finance";

export const TABELAS = ["rendas", "categorias", "lancamentos", "fixas", "parcelados", "metas", "movimentos", "dividas", "notas", "beneficio_movs", "controle_acoes"] as const;
export type Tabela = (typeof TABELAS)[number];

const NUM: Record<string, string[]> = {
  rendas: ["valor"], categorias: ["limite"], lancamentos: ["valor"], fixas: ["valor"], parcelados: ["valor", "total", "taxa"],
  metas: ["alvo", "aporte", "taxa", "inicial"], movimentos: ["valor"], dividas: ["saldo", "taxa", "pagamento"], notas: [], beneficio_movs: ["valor"], controle_acoes: [],
};

async function todas(t: Tabela) {
  const out: Record<string, unknown>[] = []; const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase.from(t).select("*").range(from, from + page - 1);
    if (error) throw error;
    out.push(...(data as Record<string, unknown>[]));
    if (!data || data.length < page) break;
  }
  return out.map((r) => { const x = { ...r }; for (const k of NUM[t]) x[k] = Number(x[k] ?? 0); return x; });
}

export async function carregarDados(): Promise<Dados> {
  const [pref, ...rest] = await Promise.all([supabase.from("preferencias").select("*").maybeSingle(), ...TABELAS.map(todas)]);
  if (pref.error) throw pref.error;
  const p = pref.data;
  const prefs: Prefs = p ? { familia: p.familia, tema: p.tema, teto_variaveis: Number(p.teto_variaveis), var_projetado: Number(p.var_projetado),
    fat_projetado: Number(p.fat_projetado), teto_comprometimento: Number(p.teto_comprometimento), boas_vindas: p.boas_vindas, divisao: (Array.isArray(p.divisao) ? p.divisao : []) as Prefs["divisao"], divisao_mensal: (p.divisao_mensal ?? {}) as Record<string, Prefs["divisao"]> } : { ...PREFS_PADRAO };
  const d = Object.fromEntries(TABELAS.map((t, i) => [t, rest[i]])) as unknown as Omit<Dados, "prefs">;
  return { prefs, ...d };
}

export const dadosQuery = (userId: string) => queryOptions({ queryKey: ["dados", userId], queryFn: carregarDados, staleTime: 30_000 });

export function useDados(userId: string) { return useSuspenseQuery(dadosQuery(userId)).data; }
export function useRecarregar() { const qc = useQueryClient(); return () => qc.invalidateQueries({ queryKey: ["dados"] }); }

type Row = Record<string, unknown>;
export async function salvar(t: Tabela, row: Row, id?: string) {
  const r = { ...row }; delete r.id; delete r.user_id;
  const q = id ? supabase.from(t).update(r as never).eq("id", id) : supabase.from(t).insert(r as never);
  const { error } = await q; if (error) throw error;
}
export async function inserirMuitos(t: Tabela, rows: Row[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(t).insert(rows.slice(i, i + 500).map((r) => { const x = { ...r }; delete x.user_id; return x; }) as never);
    if (error) throw error;
  }
}
export async function excluir(t: Tabela, ids: string[]) {
  if (!ids.length) return; const { error } = await supabase.from(t).delete().in("id", ids); if (error) throw error;
}
export async function salvarPrefs(userId: string, p: Partial<Prefs>) {
  const { error } = await supabase.from("preferencias").upsert({ user_id: userId, ...p, updated_at: new Date().toISOString() } as never);
  if (error) throw error;
}
export async function garantirCategoria(d: Dados, nome: string, classificacao: string) {
  if (d.categorias.some((c) => c.nome === nome)) return;
  const { error } = await supabase.from("categorias").upsert({ nome, classificacao } as never, { onConflict: "user_id,nome", ignoreDuplicates: true });
  if (error) throw error;
}
/** Apaga os dados do orçamento (mantém categorias e preferências), como "limpar" no app original. */
export async function limparTudo(userId: string) {
  for (const t of ["movimentos", "metas", "rendas", "lancamentos", "fixas", "parcelados", "dividas", "notas", "beneficio_movs", "controle_acoes"] as Tabela[]) {
    const { error } = await supabase.from(t).delete().eq("user_id", userId); if (error) throw error;
  }
}
