import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  CATEGORIES, budgetProgress, expensesByCategory, fallbackInsights, goalProgress,
  monthlySeries, summarize, toCsv, type Transaction,
} from "./finance.js";
import { getProfile, loadDb, newId, saveDb } from "./store.js";

const PORT = Number(process.env.PORT ?? 3333);
const ANALYTICS_URL = process.env.ANALYTICS_URL ?? "http://localhost:8001";
const JWT_SECRET = process.env.JWT_SECRET ?? "segredo-demo-troque-em-producao";
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "demo@gestao.pro";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo123";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// --- Autenticação demo (token assinado com HMAC, sem dependências extras) ---
function signToken(email: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: email, exp: Date.now() + 8 * 3600_000 })).toString("base64url");
  const sig = createHmac("sha256", JWT_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function auth(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return res.status(401).json({ error: "Token ausente. Faça login." });
  const expected = createHmac("sha256", JWT_SECRET).update(payload).digest("base64url");
  const ok = sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) return res.status(401).json({ error: "Token inválido." });
  const data = JSON.parse(Buffer.from(payload, "base64url").toString());
  if (data.exp < Date.now()) return res.status(401).json({ error: "Sessão expirada. Faça login novamente." });
  next();
}

const currentMonth = () => new Date().toISOString().slice(0, 7);
const monthParam = (req: Request) => String(req.query.month ?? currentMonth());

app.get("/health", (_req, res) => res.json({ status: "ok", service: "gestao-pessoal-pro-api" }));

app.post("/auth/login", (req, res) => {
  const { email, password } = req.body ?? {};
  const db = loadDb();
  const profile = getProfile(db);
  const expectedPassword = profile.password ?? DEMO_PASSWORD;
  if (email !== profile.email || password !== expectedPassword) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }
  res.json({
    token: signToken(profile.email),
    user: { name: profile.name, email: profile.email, avatar: profile.avatar },
  });
});

app.use(auth);

app.get("/profile", (_req, res) => {
  const db = loadDb();
  const { name, email, avatar } = getProfile(db);
  res.json({ profile: { name, email, avatar } });
});

app.put("/profile", (req, res) => {
  const db = loadDb();
  const current = getProfile(db);
  const name = String(req.body?.name ?? current.name).trim();
  const email = String(req.body?.email ?? current.email).trim();
  const avatar = typeof req.body?.avatar === "string" ? req.body.avatar : current.avatar;

  if (!name) return res.status(400).json({ error: "Nome é obrigatório." });
  if (!email || !email.includes("@")) return res.status(400).json({ error: "E-mail inválido." });

  db.profile = { ...current, name, email, avatar };
  saveDb(db);
  res.json({ profile: { name: db.profile.name, email: db.profile.email, avatar: db.profile.avatar } });
});

app.put("/auth/password", (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? "");
  const newPassword = String(req.body?.newPassword ?? "");
  const db = loadDb();
  const profile = getProfile(db);
  const expectedPassword = profile.password ?? DEMO_PASSWORD;

  if (currentPassword !== expectedPassword) {
    return res.status(400).json({ error: "A senha atual está incorreta." });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: "A nova senha deve ter pelo menos 6 caracteres." });
  }

  db.profile = { ...profile, password: newPassword };
  saveDb(db);
  res.json({ ok: true });
});

app.get("/dashboard", (req, res) => {
  const db = loadDb();
  const month = monthParam(req);
  res.json({
    summary: summarize(db.transactions, month),
    byCategory: expensesByCategory(db.transactions, month),
    series: monthlySeries(db.transactions, month, 6),
    budgets: budgetProgress(db.budgets, db.transactions, month),
    goals: goalProgress(db.goals),
    recent: db.transactions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
  });
});

app.get("/categories", (_req, res) => res.json({ categories: CATEGORIES }));

app.get("/transactions", (req, res) => {
  const db = loadDb();
  const { search = "", type = "", category = "", month = "" } = req.query as Record<string, string>;
  const list = db.transactions
    .filter((t) => !type || t.type === type)
    .filter((t) => !category || t.category === category)
    .filter((t) => !month || t.date.startsWith(month))
    .filter((t) => !search || t.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));
  res.json({ transactions: list });
});

function validateTransaction(body: Record<string, unknown>): string | null {
  if (!["receita", "despesa"].includes(String(body.type))) return "Tipo deve ser 'receita' ou 'despesa'.";
  if (!String(body.description ?? "").trim()) return "Descrição é obrigatória.";
  if (!String(body.category ?? "").trim()) return "Categoria é obrigatória.";
  if (!(Number(body.amount) > 0)) return "Valor deve ser maior que zero.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.date ?? ""))) return "Data deve estar no formato AAAA-MM-DD.";
  return null;
}

app.post("/transactions", (req, res) => {
  const error = validateTransaction(req.body ?? {});
  if (error) return res.status(400).json({ error });
  const db = loadDb();
  const tx: Transaction = {
    id: newId(), type: req.body.type, description: String(req.body.description).trim(),
    category: String(req.body.category), amount: Math.round(Number(req.body.amount) * 100) / 100,
    date: String(req.body.date),
  };
  db.transactions.push(tx);
  saveDb(db);
  res.status(201).json({ transaction: tx });
});

app.put("/transactions/:id", (req, res) => {
  const error = validateTransaction(req.body ?? {});
  if (error) return res.status(400).json({ error });
  const db = loadDb();
  const idx = db.transactions.findIndex((t) => t.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: "Transação não encontrada." });
  db.transactions[idx] = { ...db.transactions[idx], ...req.body, id: req.params.id, amount: Number(req.body.amount) };
  saveDb(db);
  res.json({ transaction: db.transactions[idx] });
});

app.delete("/transactions/:id", (req, res) => {
  const db = loadDb();
  const before = db.transactions.length;
  db.transactions = db.transactions.filter((t) => t.id !== req.params.id);
  if (db.transactions.length === before) return res.status(404).json({ error: "Transação não encontrada." });
  saveDb(db);
  res.status(204).send();
});

// --- Orçamentos e metas (CRUD) ---
app.get("/budgets", (req, res) => {
  const db = loadDb();
  res.json({ budgets: budgetProgress(db.budgets, db.transactions, monthParam(req)) });
});
app.post("/budgets", (req, res) => {
  const { category, limit } = req.body ?? {};
  if (!category || !(Number(limit) > 0)) return res.status(400).json({ error: "Informe categoria e limite maior que zero." });
  const db = loadDb();
  const existing = db.budgets.find((b) => b.category === category);
  if (existing) existing.limit = Number(limit);
  else db.budgets.push({ id: newId(), category, limit: Number(limit) });
  saveDb(db);
  res.status(201).json({ budgets: budgetProgress(db.budgets, db.transactions, currentMonth()) });
});
app.delete("/budgets/:id", (req, res) => {
  const db = loadDb();
  db.budgets = db.budgets.filter((b) => b.id !== req.params.id);
  saveDb(db);
  res.status(204).send();
});

app.get("/goals", (_req, res) => res.json({ goals: goalProgress(loadDb().goals) }));
app.post("/goals", (req, res) => {
  const { name, target, current = 0, deadline } = req.body ?? {};
  if (!name || !(Number(target) > 0) || !deadline) return res.status(400).json({ error: "Informe nome, valor alvo e prazo." });
  const db = loadDb();
  const goal = { id: newId(), name, target: Number(target), current: Number(current), deadline };
  db.goals.push(goal);
  saveDb(db);
  res.status(201).json({ goal });
});
app.put("/goals/:id", (req, res) => {
  const db = loadDb();
  const goal = db.goals.find((g) => g.id === req.params.id);
  if (!goal) return res.status(404).json({ error: "Meta não encontrada." });
  Object.assign(goal, req.body, { id: goal.id });
  goal.target = Number(goal.target); goal.current = Number(goal.current);
  saveDb(db);
  res.json({ goal });
});
app.delete("/goals/:id", (req, res) => {
  const db = loadDb();
  db.goals = db.goals.filter((g) => g.id !== req.params.id);
  saveDb(db);
  res.status(204).send();
});

// --- Insights: serviço Python, com fallback local se ele estiver offline ---
app.get("/insights", async (req, res) => {
  const db = loadDb();
  const month = monthParam(req);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const r = await fetch(`${ANALYTICS_URL}/insights`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, transactions: db.transactions }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`analytics respondeu ${r.status}`);
    res.json(await r.json());
  } catch {
    res.json(fallbackInsights(db.transactions, month));
  }
});

app.get("/export.csv", (_req, res) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=transacoes.csv");
  res.send("\uFEFF" + toCsv(loadDb().transactions));
});

app.listen(PORT, () => console.log(`GestãoPessoal PRO API em http://localhost:${PORT}`));
