import { addMeses, mesAtual, nomeMes, saldoMeta, taxaMensal, type Dados } from "./finance";
export const ICONES = ["🛟", "🏠", "🚗", "✈️", "🎓", "💍", "👶", "💻", "🏖️", "🩺", "🎁", "📈", "🐷", "⭐"];
export const CORES: Record<string, string> = { Azul: "#2563eb", Verde: "#16a34a", Roxo: "#7c3aed", Laranja: "#ea580c", Rosa: "#db2777", Ciano: "#0891b2", Amarelo: "#ca8a04", Vermelho: "#dc2626" };
export function projecaoMetas(d: Dados) {
  const xs = Array.from({ length: 37 }, (_, i) => i);
  const saldos = d.metas.map((m) => { let s = saldoMeta(d, m); const tm = taxaMensal(m.taxa || 0); return xs.map(() => { const v = s; s = s * (1 + tm) + (m.aporte || 0); return v; }); });
  return xs.map((i) => ({ mes: nomeMes(addMeses(mesAtual(), i), true), ...Object.fromEntries(saldos.map((s, k) => [`m${k}`, Math.round(s[i] * 100) / 100])) }));
}
