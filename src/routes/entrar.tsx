import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/app/Logo";

export const Route = createFileRoute("/entrar")({
  head: () => ({ meta: [
    { title: "Entrar — Orçamento Familiar Pro" },
    { name: "description", content: "Acesse o orçamento da sua família de qualquer lugar." },
    { property: "og:title", content: "Entrar — Orçamento Familiar Pro" },
    { property: "og:description", content: "Acesse o orçamento da sua família de qualquer lugar." },
  ] }),
  component: Entrar,
});

function Entrar() {
  const { user } = useAuth(); const nav = useNavigate();
  const [modo, setModo] = useState<"entrar" | "criar" | "esqueci">("entrar");
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState(""); const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (user) nav({ to: "/" }); }, [user, nav]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault(); setOcupado(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      } else if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) toast.success("Conta criada! Confira seu e-mail para confirmar o cadastro.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nova-senha` });
        if (error) throw error;
        toast.success("Enviamos um link para criar uma nova senha.");
      }
    } catch (err) { toast.error((err as Error).message); } finally { setOcupado(false); }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-sidebar-grad p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-7 shadow-soft">
        <div className="mb-6 flex items-center gap-3"><Logo className="size-12" />
          <div><div className="text-xl font-black leading-tight">Orçamento Familiar</div><div className="text-sm text-muted-foreground">o dinheiro da família, organizado</div></div></div>
        <form onSubmit={enviar} className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {modo !== "esqueci" && <div className="grid gap-1.5"><Label htmlFor="senha">Senha</Label><Input id="senha" type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} /></div>}
          <Button variant="hero" type="submit" disabled={ocupado}>{modo === "entrar" ? "Entrar" : modo === "criar" ? "Criar conta" : "Enviar link"}</Button>
        </form>
        {modo !== "esqueci" && <>
          <div className="my-4 text-center text-xs text-muted-foreground">ou</div>
          <Button variant="soft" className="w-full" onClick={async () => {
            const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
            if (r.error) toast.error(String(r.error.message ?? r.error));
          }}>Continuar com Google</Button>
        </>}
        <div className="mt-5 flex justify-between text-sm">
          {modo === "entrar" ? <button className="text-primary" onClick={() => setModo("criar")}>Criar conta</button> : <button className="text-primary" onClick={() => setModo("entrar")}>Já tenho conta</button>}
          {modo === "entrar" && <button className="text-muted-foreground" onClick={() => setModo("esqueci")}>Esqueci a senha</button>}
        </div>
      </div>
    </div>
  );
}
