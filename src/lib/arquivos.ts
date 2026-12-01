import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { addMeses, hojeISO, type Dados } from "./finance";
import { garantirCategoria, inserirMuitos, limparTudo, salvarPrefs, TABELAS } from "./dados";

function baixar(blob: Blob, nome: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const semUser = (rows: object[]) => rows.map((r) => { const { user_id: _u, ...x } = r as Record<string, unknown>; return x; });

export function exportarExcel(d: Dados) {
  const wb = XLSX.utils.book_new();
  const abas: [keyof Dados, string][] = [["lancamentos", "Lançamentos"], ["fixas", "Fixas"], ["parcelados", "Parcelados"], ["rendas", "Rendas"], ["metas", "Metas"], ["movimentos", "Movimentos metas"], ["dividas", "Dívidas"], ["categorias", "Categorias"]];
  for (const [k, nome] of abas) {
    const ws = XLSX.utils.json_to_sheet(semUser(d[k] as object[])); ws["!cols"] = Array(12).fill({ wch: 18 }); XLSX.utils.book_append_sheet(wb, ws, nome);
  }
  XLSX.writeFile(wb, `orcamento_${hojeISO()}.xlsx`);
}

export function fazerBackup(d: Dados) {
  const conteudo = { app: "Orçamento Familiar Pro", versao: 2, criado: new Date().toISOString(), prefs: d.prefs, ...Object.fromEntries(TABELAS.map((t) => [t, semUser(d[t] as object[])])) };
  baixar(new Blob([JSON.stringify(conteudo, null, 1)], { type: "application/json" }), `backup_orcamento_${hojeISO()}.json`);
}

/** Restaura um backup .json deste app. Substitui todos os dados atuais. */
export async function restaurarBackup(userId: string, arquivo: File) {
  const b = JSON.parse(await arquivo.text());
  if (b?.app !== "Orçamento Familiar Pro") throw new Error("Este arquivo não é um backup do Orçamento Familiar.");
  await limparTudo(userId);
  await supabase.from("categorias").delete().eq("user_id", userId);
  if (b.prefs) { const { familia, tema, teto_variaveis, var_projetado, fat_projetado, teto_comprometimento } = b.prefs; await salvarPrefs(userId, { familia, tema, teto_variaveis, var_projetado, fat_projetado, teto_comprometimento, divisao: b.prefs.divisao ?? [], divisao_mensal: b.prefs.divisao_mensal ?? {}, boas_vindas: true }); }
  // fresh ids (a backup may come from another account); metas get new ids and movimentos are remapped
  const mapa: Record<string, string> = {};
  const metas = (b.metas ?? []).map((m: Record<string, unknown>) => { const id = crypto.randomUUID(); mapa[String(m.id)] = id; return { ...m, id }; });
  const limpo = (rows: Record<string, unknown>[] = []) => rows.map(({ id: _i, ...x }) => x);
  for (const t of ["categorias", "rendas", "fixas", "parcelados", "lancamentos", "dividas", "notas", "beneficio_movs", "controle_acoes"] as const) if (Array.isArray(b[t]) && b[t].length) await inserirMuitos(t, limpo(b[t]));
  if (metas.length) await inserirMuitos("metas", metas);
  const movs = limpo(b.movimentos).filter((m) => mapa[String(m.meta_id)]).map((m) => ({ ...m, meta_id: mapa[String(m.meta_id)] }));
  if (movs.length) await inserirMuitos("movimentos", movs);
}

// ---- Importação da planilha "Orçamento Familiar" (.xlsx), port de importador.py ----
type WS = XLSX.WorkSheet;
const cel = (ws: WS, r: number, c: number) => ws[XLSX.utils.encode_cell({ r: r - 1, c: c - 1 })]?.v as unknown;
const dataDe = (v: unknown): Date | null => (v instanceof Date ? v : typeof v === "number" && v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5) + 12 * 36e5) : null);
const ym = (v: unknown) => { const d = dataDe(v); return d ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}` : null; };
const iso = (v: unknown) => { const d = dataDe(v); return d ? `${ym(v)}-${String(d.getUTCDate()).padStart(2, "0")}` : null; };
const num = (v: unknown) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
function achar(ws: WS, texto: string): [number, number] | null {
  const ref = ws["!ref"]; if (!ref) return null; const rg = XLSX.utils.decode_range(ref);
  for (let r = rg.s.r; r <= rg.e.r; r++) for (let c = rg.s.c; c <= rg.e.c; c++) { const v = ws[XLSX.utils.encode_cell({ r, c })]?.v; if (typeof v === "string" && v.trim().startsWith(texto)) return [r + 1, c + 1]; }
  return null;
}
const maxRow = (ws: WS) => (ws["!ref"] ? XLSX.utils.decode_range(ws["!ref"]).e.r + 1 : 0);

export async function importarPlanilha(userId: string, d: Dados, arquivo: File) {
  const wb = XLSX.read(await arquivo.arrayBuffer(), { cellDates: false });
  await limparTudo(userId);
  const cats = new Set(d.categorias.map((c) => c.nome));
  const cat = async (nome: unknown, cls = "Essencial") => { const n = String(nome ?? "").trim() || "Outros"; if (!cats.has(n)) { await garantirCategoria({ ...d, categorias: [] } as Dados, n, cls); cats.add(n); } return n; };
  const cont = { lancamentos: 0, fixas: 0, parcelados: 0 }; const prefs: Record<string, number> = {};
  const P = wb.Sheets["Premissas"];
  if (P) {
    const pos = achar(P, "Renda mensal"); const rendas = [];
    if (pos) for (let r = pos[0] + 1; cel(P, r, 1) && !String(cel(P, r, 1)).startsWith("Renda total"); r++) { const v = num(cel(P, r, 2)); if (v) rendas.push({ nome: String(cel(P, r, 1)).trim(), valor: v }); }
    await inserirMuitos("rendas", rendas);
    for (const [rot, k] of [["Variáveis projetados", "var_projetado"], ["Faturas de cartão projetadas", "fat_projetado"]]) { const p = achar(P, rot); const v = p && num(cel(P, p[0], 2)); if (v != null && p) prefs[k] = v; }
    const g = (t: string) => { const p = achar(P, t); return p ? num(cel(P, p[0], 2)) : null; };
    const meta = g("Meta da reserva");
    if (meta) {
      const { data, error } = await supabase.from("metas").insert({ nome: "Reserva de emergência", alvo: meta, aporte: g("Reserva — aporte") ?? 0, cor: "#2563eb", icone: "🛟", inicial: g("Saldo inicial da reserva") ?? 0, criada: hojeISO() }).select("id").single();
      if (error) throw error;
      const R = wb.Sheets["RESERVA"]; const p = R && achar(R, "4. Registro"); const movs = [];
      if (R && p) for (let r = p[0] + 2; r <= maxRow(R); r++) { const dt = iso(cel(R, r, 1)); const v = num(cel(R, r, 3)); if (dt && v) movs.push({ meta_id: data.id, data: dt, tipo: String(cel(R, r, 2) ?? "").toLowerCase().startsWith("ret") ? "Retirada" : "Depósito", valor: v, obs: String(cel(R, r, 4) ?? "") }); }
      await inserirMuitos("movimentos", movs);
    }
  }
  const C = wb.Sheets["CONTROLE"]; const pc = C && achar(C, "Gastos variáveis do mês"); if (C && pc && num(cel(C, pc[0], 3))) prefs.teto_variaveis = num(cel(C, pc[0], 3))!;
  const F = wb.Sheets["Fixas"]; const pf = F && achar(F, "Item");
  if (F && pf) { const rows = [];
    for (let r = pf[0] + 1; r <= maxRow(F); r++) { const item = cel(F, r, 1); const v = num(cel(F, r, 4)); if (!item || String(item).startsWith("TOTAL") || !v) continue;
      const cls = String(cel(F, r, 3) ?? "Essencial"); const obs = cel(F, r, 7);
      rows.push({ item: String(item).trim(), categoria: await cat(cel(F, r, 2), cls), classificacao: cls, valor: v, inicio: ym(cel(F, r, 5)), fim: ym(cel(F, r, 6)), obs: typeof obs === "string" ? obs : "" }); }
    await inserirMuitos("fixas", rows); cont.fixas = rows.length; }
  const Pa = wb.Sheets["Parcelados"]; const pp = Pa && achar(Pa, "Item");
  if (Pa && pp) { const rows = [];
    for (let r = pp[0] + 1; r <= maxRow(Pa); r++) { const item = cel(Pa, r, 1); if (!item || /^(TOTAL|Variação|%|Saldo|Nº|Confer|Parcelados)/.test(String(item))) continue;
      const v = num(cel(Pa, r, 4)); const k = num(cel(Pa, r, 5)); const mm = ym(cel(Pa, r, 6)); const tot = num(cel(Pa, r, 7)); if (!(v && k && mm)) continue;
      rows.push({ item: String(item).trim(), categoria: await cat(cel(Pa, r, 2)), classificacao: "Essencial", valor: v, primeira: addMeses(mm, -Math.trunc(k) + 1), total: Math.trunc(tot || k) }); }
    await inserirMuitos("parcelados", rows); cont.parcelados = rows.length; }
  const L = wb.Sheets["Lançamentos"]; const pl = L && achar(L, "Data");
  if (L && pl) { const rows = [];
    for (let r = pl[0] + 1; r <= maxRow(L); r++) { const dt = iso(cel(L, r, 1)); const v = num(cel(L, r, 8)); if (!dt || !v) continue;
      const cls = String(cel(L, r, 5) ?? "Essencial"); const bl = String(cel(L, r, 6) ?? "Variável"); const obs = cel(L, r, 9);
      rows.push({ data: dt, descricao: String(cel(L, r, 3) ?? "").trim(), categoria: await cat(cel(L, r, 4), cls), classificacao: cls, bloco: ["Variável", "Fatura", "Receita extra"].includes(bl) ? bl : "Variável", valor: v, obs: typeof obs === "string" ? obs : "" }); }
    await inserirMuitos("lancamentos", rows); cont.lancamentos = rows.length; }
  if (Object.keys(prefs).length) await salvarPrefs(userId, prefs);
  return cont;
}
