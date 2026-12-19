export type TransactionType = "receita" | "despesa";

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  category: string;
  amount: number; // em reais (R$), sempre positivo
  date: string; // AAAA-MM-DD
}

export interface Budget { id: string; category: string; limit: number }
export interface Goal { id: string; name: string; target: number; current: number; deadline: string }

export const CATEGORIES = [
  "Salário", "Freelance", "Investimentos", "Moradia", "Alimentação",
  "Transporte", "Saúde", "Lazer", "Educação", "Assinaturas", "Outros",
] as const;

const round2 = (n: number) => Math.round(n * 100) / 100;
export const monthOf = (date: string) => date.slice(0, 7);

export function summarize(transactions: Transaction[], month: string) {
  const inMonth = transactions.filter((t) => monthOf(t.date) === month);
  const income = round2(inMonth.filter((t) => t.type === "receita").reduce((s, t) => s + t.amount, 0));
  const expenses = round2(inMonth.filter((t) => t.type === "despesa").reduce((s, t) => s + t.amount, 0));
  const balance = round2(transactions.reduce((s, t) => s + (t.type === "receita" ? t.amount : -t.amount), 0));
  const savings = round2(income - expenses);
  const savingsRate = income > 0 ? round2((savings / income) * 100) : 0;
  return { month, income, expenses, savings, savingsRate, balance, count: inMonth.length };
}

export function expensesByCategory(transactions: Transaction[], month: string) {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === "despesa" && monthOf(t.date) === month) {
      map.set(t.category, round2((map.get(t.category) ?? 0) + t.amount));
    }
  }
  return [...map.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

export function monthlySeries(transactions: Transaction[], endMonth: string, months = 6) {
  const [y, m] = endMonth.split("-").map(Number);
  const series = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const key = d.toISOString().slice(0, 7);
    const s = summarize(transactions, key);
    series.push({ month: key, income: s.income, expenses: s.expenses, savings: s.savings });
  }
  return series;
}

export function budgetProgress(budgets: Budget[], transactions: Transaction[], month: string) {
  const spent = new Map(expensesByCategory(transactions, month).map((c) => [c.category, c.total]));
  return budgets.map((b) => {
    const used = spent.get(b.category) ?? 0;
    const percent = b.limit > 0 ? round2((used / b.limit) * 100) : 0;
    return { ...b, used, remaining: round2(b.limit - used), percent, status: percent >= 100 ? "estourado" : percent >= 80 ? "atenção" : "ok" };
  });
}

export function goalProgress(goals: Goal[]) {
  return goals.map((g) => ({
    ...g,
    percent: g.target > 0 ? Math.min(100, round2((g.current / g.target) * 100)) : 0,
    remaining: round2(Math.max(0, g.target - g.current)),
  }));
}

/** Previsão simples usada como fallback quando o serviço Python está offline. */
export function fallbackInsights(transactions: Transaction[], month: string) {
  const series = monthlySeries(transactions, month, 3);
  const avgExpenses = series.length ? round2(series.reduce((s, x) => s + x.expenses, 0) / series.length) : 0;
  const current = summarize(transactions, month);
  const top = expensesByCategory(transactions, month)[0] ?? null;
  return {
    source: "fallback-node",
    forecastNextMonthExpenses: avgExpenses,
    savingsRate: current.savingsRate,
    topExpenseCategory: top,
    score: Math.max(0, Math.min(100, Math.round(50 + current.savingsRate))),
    alerts: current.savingsRate < 10
      ? ["Sua taxa de economia do mês está abaixo de 10%. Revise as maiores despesas."]
      : ["Bom ritmo: você está economizando uma parte saudável da renda."],
  };
}

export function toCsv(transactions: Transaction[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = transactions
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [t.date, t.type, esc(t.description), esc(t.category), t.amount.toFixed(2).replace(".", ",")].join(";"));
  return ["data;tipo;descricao;categoria;valor", ...rows].join("\n");
}
