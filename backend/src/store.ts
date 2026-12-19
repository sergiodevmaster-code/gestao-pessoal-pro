import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Budget, Goal, Transaction } from "./finance.js";

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  password?: string;
}

export interface Db { transactions: Transaction[]; budgets: Budget[]; goals: Goal[]; profile?: UserProfile }

const dataFile = process.env.DATA_FILE
  ?? join(dirname(fileURLToPath(import.meta.url)), "..", "data", "db.json");

let counter = 1000;
export const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function seed(): Db {
  // Datas relativas ao mês atual: o dashboard já nasce populado em qualquer época.
  const now = new Date();
  const day = (offsetMonths: number, d: number) => {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offsetMonths, Math.min(d, 28)));
    return dt.toISOString().slice(0, 10);
  };
  const tx = (type: Transaction["type"], description: string, category: string, amount: number, date: string): Transaction =>
    ({ id: newId(), type, description, category, amount, date });

  const transactions: Transaction[] = [];
  for (const m of [-2, -1, 0]) {
    transactions.push(
      tx("receita", "Salário mensal", "Salário", 8500, day(m, 5)),
      tx("despesa", "Aluguel + condomínio", "Moradia", 2100, day(m, 10)),
      tx("despesa", "Mercado do mês", "Alimentação", 1180 + m * -40, day(m, 8)),
      tx("despesa", "Combustível e pedágio", "Transporte", 460, day(m, 15)),
      tx("despesa", "Plano de saúde", "Saúde", 389.9, day(m, 12)),
      tx("despesa", "Streaming e música", "Assinaturas", 74.8, day(m, 20)),
      tx("despesa", "Restaurante com a família", "Lazer", 320 + (m + 2) * 35, day(m, 18)),
    );
  }
  transactions.push(
    tx("receita", "Projeto freelance: landing page", "Freelance", 2400, day(0, 14)),
    tx("receita", "Dividendos de fundos", "Investimentos", 312.45, day(-1, 22)),
    tx("despesa", "Curso de TypeScript avançado", "Educação", 497, day(0, 3)),
    tx("despesa", "Farmácia", "Saúde", 148.6, day(0, 16)),
    tx("despesa", "Energia elétrica", "Moradia", 286.3, day(0, 11)),
    tx("despesa", "Internet fibra", "Moradia", 119.9, day(0, 11)),
  );

  return {
    transactions,
    budgets: [
      { id: newId(), category: "Moradia", limit: 2600 },
      { id: newId(), category: "Alimentação", limit: 1400 },
      { id: newId(), category: "Transporte", limit: 600 },
      { id: newId(), category: "Lazer", limit: 500 },
      { id: newId(), category: "Assinaturas", limit: 150 },
    ],
    goals: [
      { id: newId(), name: "Reserva de emergência", target: 30000, current: 12450, deadline: day(8, 1) },
      { id: newId(), name: "Viagem para o Nordeste", target: 8000, current: 3260, deadline: day(5, 15) },
      { id: newId(), name: "Notebook novo", target: 6500, current: 5100, deadline: day(2, 20) },
    ],
    profile: {
      name: "Sergio Henrique",
      email: process.env.DEMO_EMAIL ?? "demo@gestao.pro",
      avatar: "",
    },
  };
}

export function getProfile(db: Db): UserProfile {
  return {
    name: db.profile?.name || "Sergio Henrique",
    email: db.profile?.email || process.env.DEMO_EMAIL || "demo@gestao.pro",
    avatar: db.profile?.avatar ?? "",
    password: db.profile?.password,
  };
}

export function loadDb(): Db {
  if (!existsSync(dataFile)) {
    const db = seed();
    saveDb(db);
    return db;
  }
  return JSON.parse(readFileSync(dataFile, "utf-8")) as Db;
}

export function saveDb(db: Db): void {
  mkdirSync(dirname(dataFile), { recursive: true });
  writeFileSync(dataFile, JSON.stringify(db, null, 2), "utf-8");
}
