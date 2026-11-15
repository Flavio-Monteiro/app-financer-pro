import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/nova-senha")({
  head: () => ({ meta: [{ title: "Nova senha — Orçamento Familiar Pro" }, { name: "description", content: "Crie uma nova senha de acesso." },
    { property: "og:title", content: "Nova senha — Orçamento Familiar Pro" }, { property: "og:description", content: "Crie uma nova senha de acesso." }] }),
  component: NovaSenha,
});

function NovaSenha() {
  const [senha, setSenha] = useState(""); const nav = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center bg-sidebar-grad p-4">
      <form className="grid w-full max-w-sm gap-3 rounded-2xl bg-card p-7 shadow-soft" onSubmit={async (e) => {
        e.preventDefault(); const { error } = await supabase.auth.updateUser({ password: senha });
        if (error) toast.error(error.message); else { toast.success("Senha alterada!"); nav({ to: "/" }); }
      }}>
        <h1 className="text-xl font-black">Criar nova senha</h1>
        <Label htmlFor="s">Nova senha</Label><Input id="s" type="password" minLength={6} required value={senha} onChange={(e) => setSenha(e.target.value)} />
        <Button variant="hero" type="submit">Salvar senha</Button>
      </form>
    </div>
  );
}
