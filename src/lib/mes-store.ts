import { useSyncExternalStore } from "react";
import { mesAtual } from "./finance";

let atual: string | null = null;
const subs = new Set<() => void>();
function ler() {
  if (atual) return atual;
  if (typeof window !== "undefined") atual = sessionStorage.getItem("mes") || mesAtual();
  return atual ?? mesAtual();
}
export function setMes(m: string) { atual = m; sessionStorage.setItem("mes", m); subs.forEach((f) => f()); }
export function useMes() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, ler, () => mesAtual());
}
