import { createContext, Suspense, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Download, CalendarDays, ChevronLeft, ChevronRight, LogOut, Menu, Moon, Sun, Home, ShoppingCart, Target, ChartPie } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDados, useRecarregar, salvarPrefs } from "@/lib/dados";
import { mesAtual, nomeMes, type Dados } from "@/lib/finance";
import { setMes, useMes } from "@/lib/mes-store";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

type BIP = Event & { prompt: () => Promise<void> };
function useInstalar() {
  const [ev, setEv] = useState<BIP | null>(null);
  useEffect(() => { const h = (e: Event) => { e.preventDefault(); setEv(e as BIP); }; window.addEventListener("beforeinstallprompt", h); return () => window.removeEventListener("beforeinstallprompt", h); }, []);
  return ev ? async () => { await ev.prompt(); setEv(null); } : null;
}

type Ctx = { user: User; dados: Dados; mes: string; recarregar: () => Promise<void> };
const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(AppCtx); if (!c) throw new Error("useApp fora do AppShell"); return c; };

export const NAV = [
  { secao: "Dia a dia", itens: [{ to: "/", e: "🏠", n: "Início" }] },
  { secao: "Despesas", itens: [{ to: "/lancamentos", e: "🛒", n: "Despesas Variáveis" }, { to: "/fixas", e: "🏠", n: "Despesas Fixas" }, { to: "/parceladas", e: "☰", n: "Parceladas" }, { to: "/dividas", e: "🧾", n: "Dívidas" }] },
  { secao: "Acompanhar", itens: [{ to: "/controle", e: "🚦", n: "Controle & Cortes" }, { to: "/analises", e: "📈", n: "Análises" }] },
  { secao: "Planejar", itens: [{ to: "/reservas", e: "🎯", n: "Reservas & Metas" }, { to: "/simulador", e: "🧮", n: "Simulador" }] },
  { secao: "Organizar", itens: [{ to: "/anotacoes", e: "📝", n: "Anotações" }, { to: "/cadastros", e: "💰", n: "Rendas & Categorias" }, { to: "/configuracoes", e: "🔧", n: "Configurações" }, { to: "/guia", e: "📘", n: "Guia de uso" }] },
] as const;

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function MesSelect({ variante }: { dados: Dados; variante: "side" | "header" }) {
  const mes = useMes(); const [aberto, setAberto] = useState(false); const [ano, setAno] = useState(Number(mes.slice(0, 4)));
  const hoje = mesAtual();
  return (
    <Popover open={aberto} onOpenChange={(o) => { setAberto(o); if (o) setAno(Number(mes.slice(0, 4))); }}>
      <PopoverTrigger asChild>
        <button aria-label="Mês em análise" className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${variante === "side"
          ? "border border-on-dark/20 bg-on-dark/10 text-side-text" : "md:min-w-52 bg-card text-head1 dark:text-foreground"}`}>
          <CalendarDays className="size-4" /><span className="flex-1 text-left">{nomeMes(mes)}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="mb-3 flex items-center justify-between">
          <Button size="icon" variant="ghost" aria-label="Ano anterior" onClick={() => setAno(ano - 1)}><ChevronLeft /></Button>
          <span className="font-black">{ano}</span>
          <Button size="icon" variant="ghost" aria-label="Próximo ano" onClick={() => setAno(ano + 1)}><ChevronRight /></Button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {MESES_CURTOS.map((n, i) => {
            const m = `${ano}-${String(i + 1).padStart(2, "0")}`; const sel = m === mes;
            return (
              <button key={m} onClick={() => { setMes(m); setAberto(false); }}
                className={`rounded-lg py-2 text-sm font-semibold capitalize transition-colors ${sel ? "bg-primary text-primary-foreground" : m === hoje ? "border border-primary text-primary hover:bg-blue1" : "hover:bg-blue1"}`}>{n}</button>
            );
          })}
        </div>
        <Button variant="soft" size="sm" className="mt-3 w-full" onClick={() => { setMes(hoje); setAberto(false); }}>Ir para o mês atual</Button>
      </PopoverContent>
    </Popover>
  );
}

function Sidebar({ dados, user, onNav }: { dados: Dados; user: User; onNav?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const recarregar = useRecarregar(); const nav = useNavigate();
  const escuro = dados.prefs.tema === "dark"; const instalar = useInstalar();
  return (
    <div className="flex h-full flex-col gap-1 bg-sidebar-grad px-3 pb-4 pt-5 text-side-text">
      <div className="mb-3 flex flex-col items-center gap-1 px-1 text-center"><Logo className="size-14" /><div className="text-xl font-black leading-tight">Finanças<br />Familiar PRO</div><div className="text-[11px] text-side-muted">KRF Tecnologia &amp; Serviços</div></div>
      <div className="px-2 pb-1 pt-2 text-[11px] font-extrabold uppercase tracking-widest text-side-muted">Mês em análise</div>
      <MesSelect dados={dados} variante="side" />
      <nav className="mt-1 flex-1 overflow-y-auto">
        {NAV.map((s) => (
          <div key={s.secao}>
            <div className="px-3 pb-1 pt-4 text-[11px] font-extrabold uppercase tracking-widest text-side-muted">{s.secao}</div>
            {s.itens.map((i) => {
              const ativo = path === i.to;
              return (
                <Link key={i.to} to={i.to} onClick={onNav}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${ativo ? "border-l-4 border-primary2 bg-side-active font-bold" : "hover:bg-on-dark/10"}`}>
                  <span>{i.e}</span>{i.n}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-on-dark/15 bg-on-dark/5 p-3 text-xs font-semibold">💡<span>Planejamento hoje, tranquilidade amanhã!</span></div>
      {instalar && <button className="flex items-center justify-center gap-2 rounded-lg bg-primary2 py-2 text-sm font-bold text-on-dark" onClick={instalar}><Download className="size-4" /> Instalar app</button>}
      <button className="flex items-center justify-center gap-2 rounded-lg border border-on-dark/20 bg-on-dark/10 py-2 text-sm font-semibold hover:bg-on-dark/20"
        onClick={async () => { await salvarPrefs(user.id, { tema: escuro ? "light" : "dark" }); await recarregar(); }}>
        {escuro ? <Sun className="size-4" /> : <Moon className="size-4" />}{escuro ? "Tema claro" : "Tema escuro"}
      </button>
      <button className="flex items-center justify-center gap-2 rounded-lg py-2 text-xs text-side-muted hover:text-side-text"
        onClick={async () => { await supabase.auth.signOut(); nav({ to: "/entrar" }); }}>
        <LogOut className="size-3.5" /> Sair ({user.email})
      </button>
    </div>
  );
}

function Interno({ user, titulo, emoji, sub, comMes, children }: { user: User } & ShellProps) {
  const dados = useDados(user.id); const mes = useMes(); const rec = useRecarregar(); const [aberto, setAberto] = useState(false);
  useEffect(() => { document.documentElement.classList.toggle("dark", dados.prefs.tema === "dark"); }, [dados.prefs.tema]);
  const ctx: Ctx = { user, dados, mes, recarregar: rec };
  return (
    <AppCtx.Provider value={ctx}>
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 md:block"><Sidebar dados={dados} user={user} /></aside>
        <main className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:p-7 md:pb-7">
          {/* Mobile: compact sticky app bar */}
          <div className="sticky top-0 z-30 flex items-center gap-3 bg-header-grad px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-on-dark shadow-soft md:hidden">
            <span className="text-2xl">{emoji}</span>
            <h1 className="min-w-0 flex-1 truncate text-lg font-black">{titulo}</h1>
            {comMes && <MesSelect dados={dados} variante="header" />}
          </div>
          <header className="relative mb-5 hidden flex-wrap items-center gap-5 overflow-hidden rounded-2xl bg-header-grad px-6 py-6 text-on-dark shadow-soft md:flex">
            <div aria-hidden className="pointer-events-none absolute bottom-0 right-56 hidden items-end gap-2 opacity-25 lg:flex">
              {[28, 40, 54, 70, 88].map((h) => <span key={h} className="w-7 rounded-t-md bg-on-dark" style={{ height: h }} />)}
            </div>
            <div className="relative text-5xl">{emoji}</div>
            <div className="relative min-w-0 flex-1 pl-2">
              <h1 className="text-2xl font-black md:text-3xl">{titulo}</h1>
              <p className="text-sm text-on-dark-muted">{typeof sub === "function" ? sub(ctx) : sub}</p>
            </div>
            {comMes && <div className="relative"><MesSelect dados={dados} variante="header" /></div>}
          </header>
          <div className="px-4 pt-4 md:hidden"><p className="mb-1 text-xs text-muted-foreground">{typeof sub === "function" ? sub(ctx) : sub}</p></div>
          <div className="grid gap-4 p-4 md:gap-5 md:p-0">{typeof children === "function" ? children(ctx) : children}</div>
          <footer className="mt-8 hidden items-center gap-6 rounded-xl bg-side1 px-5 py-2.5 text-xs text-side-text md:flex">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-good" />Dados sincronizados na nuvem</span>
            <span className="font-semibold">Finanças Familiar PRO</span>
            <span className="ml-auto italic">Cuidando do seu dinheiro, construindo seus sonhos! ♡</span>
          </footer>
        </main>
        <TabBar onMais={() => setAberto(true)} />
        <Sheet open={aberto} onOpenChange={setAberto}>
          <SheetContent side="left" className="w-72 border-none p-0"><SheetTitle className="sr-only">Menu</SheetTitle><Sidebar dados={dados} user={user} onNav={() => setAberto(false)} /></SheetContent>
        </Sheet>
      </div>
    </AppCtx.Provider>
  );
}

const TABS = [{ to: "/", e: Home, n: "Início" }, { to: "/lancamentos", e: ShoppingCart, n: "Despesas" }, { to: "/reservas", e: Target, n: "Metas" }, { to: "/analises", e: ChartPie, n: "Análises" }] as const;
function TabBar({ onMais }: { onMais: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const item = "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition-colors active:scale-95";
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {TABS.map((t) => { const on = path === t.to; const I = t.e;
        return <Link key={t.to} to={t.to} className={`${item} ${on ? "text-primary" : "text-muted-foreground"}`}><I className="size-6" strokeWidth={on ? 2.5 : 2} />{t.n}</Link>; })}
      <button onClick={onMais} className={`${item} text-muted-foreground`}><Menu className="size-6" />Mais</button>
    </nav>
  );
}

type ShellProps = { titulo: string; emoji: string; sub?: ReactNode | ((c: Ctx) => ReactNode); comMes?: boolean; children: ReactNode | ((c: Ctx) => ReactNode) };
const Carregando = () => <div className="grid min-h-screen place-items-center text-muted-foreground">Carregando seu orçamento…</div>;

export function AppShell(props: ShellProps) {
  const { user, loading } = useAuth(); const nav = useNavigate();
  useEffect(() => { if (!loading && !user) nav({ to: "/entrar" }); }, [loading, user, nav]);
  if (!user) return <Carregando />;
  return <Suspense fallback={<Carregando />}><Interno user={user} {...props} comMes={props.comMes ?? true} /></Suspense>;
}
