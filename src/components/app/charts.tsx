import type { ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { brl } from "@/lib/finance";

export const COR = Array.from({ length: 10 }, (_, i) => `var(--c${i + 1})`);
export const moneyTick = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k` : `${Math.round(v)}`);
const tt = { contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--foreground)" }, formatter: (v: number) => brl(v) };
const eixo = { stroke: "var(--muted-foreground)", fontSize: 11 };

export function Vazio({ texto = "Sem dados para este mês" }: { texto?: string }) {
  return <div className="grid h-64 place-items-center text-sm text-muted-foreground">{texto}</div>;
}
function Box({ children, h = 280 }: { children: ReactNode; h?: number }) {
  return <div style={{ height: h }}><ResponsiveContainer width="100%" height="100%">{children as never}</ResponsiveContainer></div>;
}

export function Rosca({ dados, centro, semLegenda, cheia }: { dados: { nome: string; valor: number }[]; centro?: string; semLegenda?: boolean; cheia?: boolean }) {
  const tot = dados.reduce((s, d) => s + d.valor, 0);
  if (tot <= 0) return semLegenda ? <div className="size-full rounded-full border-8 border-border" /> : <Vazio />;
  if (semLegenda) return (
    <ResponsiveContainer width="100%" height="100%"><PieChart>
      <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius={cheia ? 0 : "68%"} outerRadius="100%" stroke="var(--card)" strokeWidth={2} isAnimationActive={false}>
        {dados.map((_, i) => <Cell key={i} fill={cheia ? COR[i % 10] : i === 0 ? COR[1] : COR[2]} />)}</Pie><Tooltip {...tt} /></PieChart></ResponsiveContainer>
  );
  return (
    <div className="relative">
      <Box>
        <PieChart>
          <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius="55%" outerRadius="85%" stroke="var(--card)" strokeWidth={2}
            label={({ percent }: { percent: number }) => (percent >= 0.04 ? `${(percent * 100).toFixed(0)}%` : "")} labelLine={false}>
            {dados.map((_, i) => <Cell key={i} fill={COR[i % 10]} />)}
          </Pie>
          <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </Box>
      {centro && <div className="pointer-events-none absolute inset-x-0 top-[calc(50%-24px)] text-center text-sm font-black">{centro}</div>}
    </div>
  );
}

export function BarrasH({ dados, cor }: { dados: { nome: string; valor: number }[]; cor?: string }) {
  if (!dados.length) return <Vazio />;
  return (
    <Box h={Math.max(220, dados.length * 34)}>
      <BarChart data={dados} layout="vertical" margin={{ left: 10, right: 30 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" tickFormatter={moneyTick} {...eixo} /><YAxis type="category" dataKey="nome" width={110} {...eixo} />
        <Tooltip {...tt} />
        <Bar dataKey="valor" radius={[0, 6, 6, 0]}>{dados.map((_, i) => <Cell key={i} fill={cor ?? COR[i % 10]} />)}</Bar>
      </BarChart>
    </Box>
  );
}

export function ReceitasDespesas({ dados }: { dados: { mes: string; receitas: number; despesas: number; saldo: number }[] }) {
  return (
    <Box>
      <ComposedChart data={dados}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="mes" {...eixo} /><YAxis tickFormatter={moneyTick} {...eixo} />
        <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} /><ReferenceLine y={0} stroke="var(--border)" />
        <Bar dataKey="receitas" name="Receitas" fill={COR[0]} radius={[4, 4, 0, 0]} />
        <Bar dataKey="despesas" name="Despesas" fill={COR[1]} radius={[4, 4, 0, 0]} />
        <Line dataKey="saldo" name="Saldo" stroke={COR[2]} strokeWidth={2.5} dot={{ r: 3 }} />
      </ComposedChart>
    </Box>
  );
}

export function ProjecaoMetas({ series, metas }: { series: Record<string, number | string>[]; metas: { nome: string; cor: string; alvo: number }[] }) {
  if (!metas.length) return <Vazio texto="Crie metas em Reservas & Metas para ver a projeção" />;
  return (
    <Box>
      <LineChart data={series}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="mes" {...eixo} interval={2} /><YAxis tickFormatter={moneyTick} {...eixo} />
        <Tooltip {...tt} /><Legend wrapperStyle={{ fontSize: 12 }} />
        {metas.map((m, i) => <Line key={m.nome + i} dataKey={`m${i}`} name={m.nome} stroke={m.cor || COR[i % 10]} strokeWidth={2.2} dot={false} />)}
        {metas.map((m, i) => <ReferenceLine key={"r" + i} y={m.alvo} stroke={m.cor || COR[i % 10]} strokeDasharray="5 4" strokeOpacity={0.6} />)}
      </LineChart>
    </Box>
  );
}

export { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis, Box, tt, eixo };
