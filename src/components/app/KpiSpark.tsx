import type { ReactNode } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import type { Cor } from "./ui";

const C: Record<Cor, { box: string; bubble: string; text: string; stroke: string }> = {
  blue: { box: "from-blue1 to-blue2 border-blue2", bubble: "bg-blue2 text-blue3", text: "text-blue3", stroke: "var(--blue3)" },
  green: { box: "from-green1 to-green2 border-green2", bubble: "bg-green2 text-green3", text: "text-green3", stroke: "var(--green3)" },
  yellow: { box: "from-yellow1 to-yellow2 border-yellow2", bubble: "bg-yellow2 text-yellow3", text: "text-yellow3", stroke: "var(--yellow3)" },
  orange: { box: "from-orange1 to-orange2 border-orange2", bubble: "bg-orange2 text-orange3", text: "text-orange3", stroke: "var(--orange3)" },
  purple: { box: "from-purple1 to-purple2 border-purple2", bubble: "bg-purple2 text-purple3", text: "text-purple3", stroke: "var(--purple3)" },
  red: { box: "from-red1 to-red2 border-red2", bubble: "bg-red2 text-red3", text: "text-red3", stroke: "var(--red3)" },
  cyan: { box: "from-cyan1 to-cyan2 border-cyan2", bubble: "bg-cyan2 text-cyan3", text: "text-cyan3", stroke: "var(--cyan3)" },
  teal: { box: "from-teal1 to-teal2 border-teal2", bubble: "bg-teal2 text-teal3", text: "text-teal3", stroke: "var(--teal3)" },
};

/** Dashboard KPI card with a small trend line at the bottom (matches the reference panel). */
export function KpiSpark({ titulo, valor, sub, icone, cor, serie, negativo }: { titulo: string; valor: ReactNode; sub?: ReactNode; icone: ReactNode; cor: Cor; serie: number[]; negativo?: boolean }) {
  const c = C[cor]; const id = `sp-${cor}`;
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-gradient-to-br shadow-soft", c.box)}>
      <div className="flex items-start gap-3 p-4 pb-1">
        <div className={cn("grid size-12 shrink-0 place-items-center rounded-full text-xl", c.bubble)}>{icone}</div>
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wide">{titulo}</div>
          <div className={cn("truncate text-2xl font-black", negativo ? "text-bad" : c.text)}>{valor}</div>
          {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
        </div>
      </div>
      <div className="h-12">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={serie.map((v, i) => ({ i, v }))} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}>
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c.stroke} stopOpacity={0.35} /><stop offset="100%" stopColor={c.stroke} stopOpacity={0} /></linearGradient></defs>
            <Area type="monotone" dataKey="v" stroke={c.stroke} strokeWidth={2} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
