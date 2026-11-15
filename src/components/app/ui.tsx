import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { brl, type Nivel } from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type Cor = "blue" | "green" | "yellow" | "orange" | "purple" | "red" | "cyan" | "teal";
const CARD: Record<Cor, { box: string; bubble: string; text: string }> = {
  blue: { box: "from-blue1 to-blue2 border-blue2", bubble: "bg-blue3", text: "text-blue3" },
  green: { box: "from-green1 to-green2 border-green2", bubble: "bg-green3", text: "text-green3" },
  yellow: { box: "from-yellow1 to-yellow2 border-yellow2", bubble: "bg-yellow3", text: "text-yellow3" },
  orange: { box: "from-orange1 to-orange2 border-orange2", bubble: "bg-orange3", text: "text-orange3" },
  purple: { box: "from-purple1 to-purple2 border-purple2", bubble: "bg-purple3", text: "text-purple3" },
  red: { box: "from-red1 to-red2 border-red2", bubble: "bg-red3", text: "text-red3" },
  cyan: { box: "from-cyan1 to-cyan2 border-cyan2", bubble: "bg-cyan3", text: "text-cyan3" },
  teal: { box: "from-teal1 to-teal2 border-teal2", bubble: "bg-teal3", text: "text-teal3" },
};

export function Kpi({ titulo, valor, sub, icone, cor, negativo }: { titulo: string; valor: ReactNode; sub?: ReactNode; icone: ReactNode; cor: Cor; negativo?: boolean }) {
  const c = CARD[cor];
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border bg-gradient-to-br p-4 shadow-soft", c.box)}>
      <div className={cn("grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold text-card dark:text-background", c.bubble)}>{icone}</div>
      <div className="min-w-0">
        <div className="text-[11px] font-extrabold uppercase tracking-wide text-foreground">{titulo}</div>
        <div className={cn("truncate text-2xl font-black", negativo ? "text-bad" : c.text)}>{valor}</div>
        {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}

export function Panel({ titulo, icone, children, className, acoes }: { titulo: string; icone?: ReactNode; children: ReactNode; className?: string; acoes?: ReactNode }) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card shadow-soft", className)}>
      <header className="flex items-center gap-2 bg-table-head px-4 py-3 text-sm font-bold text-on-dark">
        {icone && <span>{icone}</span>}<span className="flex-1">{titulo}</span>{acoes}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Secao({ children, icone }: { children: ReactNode; icone?: ReactNode }) {
  return <h2 className="flex items-center gap-2 pt-2 text-lg font-extrabold">{icone}{children}</h2>;
}

const NIVEL: Record<Nivel, string> = { good: "bg-good-bg text-good border-good", warn: "bg-warn-bg text-warn border-warn", bad: "bg-bad-bg text-bad border-bad" };
export function Alerta({ nivel, children }: { nivel: Nivel; children: ReactNode }) {
  return <div className={cn("rounded-xl border px-4 py-3 text-sm font-bold", NIVEL[nivel])}>{nivel === "good" ? "✔ " : "⚠ "}{children}</div>;
}
export const corNivel: Record<Nivel, string> = { good: "text-good", warn: "text-warn", bad: "text-bad" };

export type Col<T> = { titulo: string; render: (r: T) => ReactNode; dinheiro?: boolean; className?: (r: T) => string | undefined };
export function Tabela<T extends { id?: string }>({ cols, rows, selecao, onSelecao, onDuplo, vazio = "Nada por aqui ainda." }: {
  cols: Col<T>[]; rows: T[]; selecao?: string[]; onSelecao?: (ids: string[]) => void; onDuplo?: (r: T) => void; vazio?: string;
}) {
  const sel = new Set(selecao ?? []);
  return (
    <div className="overflow-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-table-head text-left text-on-dark">
          <tr>{onSelecao && <th className="w-8 px-3" />}{cols.map((c) => <th key={c.titulo} className={cn("whitespace-nowrap px-3 py-2.5 font-bold", c.dinheiro && "text-right")}>{c.titulo}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={cols.length + 1} className="px-3 py-6 text-center text-muted-foreground">{vazio}</td></tr>}
          {rows.map((r, i) => {
            const id = r.id ?? String(i); const on = sel.has(id);
            return (
              <tr key={id} onDoubleClick={() => onDuplo?.(r)}
                onClick={() => onSelecao && onSelecao(on ? [...sel].filter((x) => x !== id) : [...sel, id])}
                className={cn("border-t even:bg-surface2", onSelecao && "cursor-pointer", on && "bg-blue1 even:bg-blue1")}>
                {onSelecao && <td className="px-3"><input type="checkbox" readOnly checked={on} aria-label="Selecionar" className="accent-primary" /></td>}
                {cols.map((c) => {
                  const v = c.render(r);
                  return <td key={c.titulo} className={cn("px-3 py-2", c.dinheiro && "whitespace-nowrap text-right tabular-nums", c.className?.(r))}>{c.dinheiro && typeof v === "number" ? brl(v) : v}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export type Campo = { k: string; label: string; tipo: "text" | "date" | "money" | "percent" | "int" | "month" | "select" | "combo"; opcoes?: string[]; opcional?: boolean };
type Vals = Record<string, string | number | null>;
export function FormDialog({ aberto, onFechar, titulo, campos, inicial, onSalvar, onMudar }: {
  aberto: boolean; onFechar: () => void; titulo: string; campos: Campo[]; inicial: Vals; onSalvar: (v: Vals) => Promise<void> | void;
  onMudar?: (k: string, v: Vals) => Vals;
}) {
  const [v, setV] = useState<Vals>(inicial);
  const [salvando, setSalvando] = useState(false);
  const [chave, setChave] = useState(inicial);
  if (chave !== inicial) { setChave(inicial); setV(inicial); }
  const set = (k: string, x: string | number | null) => { let n = { ...v, [k]: x }; if (onMudar) n = onMudar(k, n); setV(n); };
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>{titulo}</DialogTitle></DialogHeader>
        <form id="fd" className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); setSalvando(true); try { await onSalvar(v); } finally { setSalvando(false); } }}>
          {campos.map((c) => (
            <div key={c.k} className="grid gap-1.5">
              <Label htmlFor={`f-${c.k}`}>{c.label}</Label>
              {c.tipo === "select" ? (
                <Select value={String(v[c.k] ?? "")} onValueChange={(x) => set(c.k, x)}>
                  <SelectTrigger id={`f-${c.k}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{c.opcoes!.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              ) : c.tipo === "combo" ? (
                <>
                  <Input id={`f-${c.k}`} list={`l-${c.k}`} value={String(v[c.k] ?? "")} onChange={(e) => set(c.k, e.target.value)} />
                  <datalist id={`l-${c.k}`}>{c.opcoes!.map((o) => <option key={o} value={o} />)}</datalist>
                </>
              ) : (
                <div className="relative">
                  {c.tipo === "money" && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>}
                  <Input id={`f-${c.k}`} className={cn(c.tipo === "money" && "pl-9", c.tipo === "percent" && "pr-8")}
                    type={c.tipo === "date" ? "date" : c.tipo === "month" ? "month" : c.tipo === "text" ? "text" : "number"}
                    step={c.tipo === "int" ? 1 : "0.01"} min={c.tipo === "text" || c.tipo === "date" || c.tipo === "month" ? undefined : 0}
                    required={c.tipo === "date" || (c.tipo === "month" && !c.opcional)}
                    value={v[c.k] == null ? "" : String(v[c.k])}
                    onChange={(e) => set(c.k, ["money", "percent", "int"].includes(c.tipo) ? (e.target.value === "" ? 0 : Number(e.target.value)) : c.tipo === "month" && !e.target.value ? null : e.target.value)} />
                  {c.tipo === "percent" && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>}
                </div>
              )}
            </div>
          ))}
        </form>
        <DialogFooter>
          <Button variant="soft" onClick={onFechar}>Cancelar</Button>
          <Button variant="hero" type="submit" form="fd" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Progresso({ valor, cor }: { valor: number; cor: string }) {
  const p = Math.max(0, Math.min(100, valor));
  return (
    <div className="relative h-4 overflow-hidden rounded-full border bg-surface2">
      <div className="h-full rounded-full transition-all" style={{ width: `${p}%`, background: cor }} />
      <span className="absolute inset-0 grid place-items-center text-[10px] font-bold">{valor.toFixed(0)}%</span>
    </div>
  );
}
