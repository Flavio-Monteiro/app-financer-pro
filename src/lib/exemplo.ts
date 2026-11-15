import { supabase } from "@/integrations/supabase/client";
import { addMeses, hojeISO, mesAtual } from "./finance";
import { inserirMuitos, limparTudo, salvarPrefs } from "./dados";

function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/** Mesmos dados de demonstração do app original (exemplo.py). Substitui os dados atuais. */
export async function carregarExemplo(userId: string) {
  await limparTudo(userId);
  const r = rng(7); const m0 = mesAtual(); const hoje = new Date();
  await inserirMuitos("rendas", [{ nome: "Salário", valor: 4200 }, { nome: "Renda do cônjuge", valor: 2300 }]);
  await inserirMuitos("fixas", ([["Aluguel", "Moradia", "Essencial", 1300], ["Escola", "Educação", "Essencial", 650], ["Internet", "Contas da casa", "Essencial", 110],
    ["Energia", "Contas da casa", "Essencial", 210], ["Plano de saúde", "Saúde", "Essencial", 480], ["Streaming", "Lazer", "Não Essencial", 55]] as const)
    .map(([item, categoria, classificacao, valor]) => ({ item, categoria, classificacao, valor, inicio: addMeses(m0, -6), fim: null, obs: "" })));
  await inserirMuitos("parcelados", ([["Geladeira", "Moradia", 289.9, -3, 10], ["Celular", "Telefonia", 150, -8, 12], ["Tênis", "Vestuário", 80, -1, 3]] as const)
    .map(([item, categoria, valor, k, total]) => ({ item, categoria, classificacao: categoria === "Moradia" ? "Essencial" : "Não Essencial", valor, primeira: addMeses(m0, k), total })));
  const gastos = [["Supermercado", "Alimentação", "Essencial", 90, 260], ["Padaria", "Alimentação", "Essencial", 12, 40], ["Farmácia", "Saúde", "Essencial", 25, 90],
    ["Combustível", "Transporte", "Essencial", 80, 200], ["Delivery", "Alimentação", "Não Essencial", 35, 85], ["Cinema", "Lazer", "Não Essencial", 40, 90],
    ["Loja online", "E-commerce", "Não Essencial", 30, 180], ["Salão", "Beleza", "Não Essencial", 40, 120]] as const;
  const lanc = [];
  for (let k = -5; k <= 0; k++) {
    const m = addMeses(m0, k); const ultimo = k === 0 ? hoje.getDate() : 28; const n = k ? 22 : Math.max(4, Math.floor(hoje.getDate() / 2));
    for (let i = 0; i < n; i++) {
      const [descricao, categoria, classificacao, a, b] = gastos[Math.floor(r() * gastos.length)];
      const dia = 1 + Math.floor(r() * ultimo);
      lanc.push({ data: `${m}-${String(dia).padStart(2, "0")}`, descricao, categoria, classificacao, bloco: "Variável", valor: Math.round((a + r() * (b - a)) * 100) / 100, obs: "" });
    }
  }
  await inserirMuitos("lancamentos", lanc);
  await salvarPrefs(userId, { teto_variaveis: 2200, var_projetado: 2000, fat_projetado: 0, teto_comprometimento: 0.3 });
  const metas = [["Reserva de emergência", 15000, null, 400, 0.105, "#2563eb", "🛟", 3200], ["Viagem de férias", 6000, addMeses(m0, 12), 350, 0, "#ea580c", "✈️", 800],
    ["Troca do carro", 30000, addMeses(m0, 36), 600, 0.11, "#16a34a", "🚗", 5000]] as const;
  for (const [nome, alvo, prazo, aporte, taxa, cor, icone, inicial] of metas) {
    const { data, error } = await supabase.from("metas").insert({ nome, alvo, prazo, aporte, taxa, cor, icone, inicial, criada: hojeISO() }).select("id").single();
    if (error) throw error;
    await inserirMuitos("movimentos", [-3, -2, -1].map((k) => ({ meta_id: data.id, data: `${addMeses(m0, k)}-05`, tipo: "Depósito", valor: aporte, obs: "Aporte do mês" })));
  }
  await inserirMuitos("dividas", [{ descricao: "Rotativo do cartão", saldo: 1200, taxa: 0.12, pagamento: 300 }, { descricao: "Empréstimo pessoal", saldo: 4000, taxa: 0.035, pagamento: 280 }]);
  await inserirMuitos("notas", [{ titulo: "Combinados da família", fixada: true, conteudo: "<h3>👪 Combinados</h3><ul><li>Delivery só 1x por semana</li><li>Toda parcela que acabar vai para a reserva</li></ul>" }]);
}
