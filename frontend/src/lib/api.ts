const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}
export interface Transaction {
  id: string; type: "receita" | "despesa"; description: string;
  category: string; amount: number; date: string;
}
export interface Budget { id: string; category: string; limit: number; used: number; remaining: number; percent: number; status: string }
export interface Goal { id: string; name: string; target: number; current: number; deadline: string; percent: number; remaining: number }
export interface Dashboard {
  summary: { month: string; income: number; expenses: number; savings: number; savingsRate: number; balance: number; count: number };
  byCategory: { category: string; total: number }[];
  series: { month: string; income: number; expenses: number; savings: number }[];
  budgets: Budget[]; goals: Goal[]; recent: Transaction[];
}
export interface Insights {
  source: string; forecastNextMonthExpenses: number; savingsRate: number;
  topExpenseCategory: { category: string; total: number } | null; score: number; alerts: string[];
}

let token = localStorage.getItem("gpp-token") ?? "";
export const setToken = (t: string) => { token = t; localStorage.setItem("gpp-token", t); };
export const clearToken = () => { token = ""; localStorage.removeItem("gpp-token"); };
export const hasToken = () => Boolean(token);

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers ?? {}) },
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Erro ${res.status} ao falar com a API.`);
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    }),
  profile: () => request<{ profile: UserProfile }>("/profile"),
  updateProfile: (body: UserProfile) =>
    request<{ profile: UserProfile }>("/profile", { method: "PUT", body: JSON.stringify(body) }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>("/auth/password", {
      method: "PUT", body: JSON.stringify({ currentPassword, newPassword }),
    }),
  dashboard: (month: string) => request<Dashboard>(`/dashboard?month=${month}`),
  insights: (month: string) => request<Insights>(`/insights?month=${month}`),
  categories: () => request<{ categories: string[] }>("/categories"),
  transactions: (params: Record<string, string>) =>
    request<{ transactions: Transaction[] }>(`/transactions?${new URLSearchParams(params)}`),
  createTransaction: (body: Omit<Transaction, "id">) =>
    request("/transactions", { method: "POST", body: JSON.stringify(body) }),
  updateTransaction: (id: string, body: Omit<Transaction, "id">) =>
    request(`/transactions/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTransaction: (id: string) => request(`/transactions/${id}`, { method: "DELETE" }),
  createBudget: (category: string, limit: number) =>
    request("/budgets", { method: "POST", body: JSON.stringify({ category, limit }) }),
  deleteBudget: (id: string) => request(`/budgets/${id}`, { method: "DELETE" }),
  createGoal: (body: { name: string; target: number; current: number; deadline: string }) =>
    request("/goals", { method: "POST", body: JSON.stringify(body) }),
  updateGoal: (id: string, body: Partial<Goal>) =>
    request(`/goals/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteGoal: (id: string) => request(`/goals/${id}`, { method: "DELETE" }),
  exportCsv: async () => {
    const res = await fetch(`${API_URL}/export.csv`, { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "transacoes.csv"; a.click();
    URL.revokeObjectURL(url);
  },
};

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const formatDate = (iso: string) => iso.split("-").reverse().join("/");
