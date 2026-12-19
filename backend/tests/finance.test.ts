import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetProgress, expensesByCategory, fallbackInsights, summarize, toCsv, type Transaction } from "../src/finance.js";

const txs: Transaction[] = [
  { id: "1", type: "receita", description: "Salário", category: "Salário", amount: 8000, date: "2026-12-05" },
  { id: "2", type: "despesa", description: "Aluguel", category: "Moradia", amount: 2000, date: "2026-12-10" },
  { id: "3", type: "despesa", description: "Mercado", category: "Alimentação", amount: 1000, date: "2026-12-08" },
  { id: "4", type: "despesa", description: "Mercado", category: "Alimentação", amount: 900, date: "2026-11-08" },
];

test("summarize calcula receitas, despesas, economia e saldo", () => {
  const s = summarize(txs, "2026-12");
  assert.equal(s.income, 8000);
  assert.equal(s.expenses, 3000);
  assert.equal(s.savings, 5000);
  assert.equal(s.savingsRate, 62.5);
  assert.equal(s.balance, 4100);
});

test("expensesByCategory agrupa e ordena", () => {
  const cats = expensesByCategory(txs, "2026-12");
  assert.deepEqual(cats, [
    { category: "Moradia", total: 2000 },
    { category: "Alimentação", total: 1000 },
  ]);
});

test("budgetProgress sinaliza orçamento estourado", () => {
  const [b] = budgetProgress([{ id: "b1", category: "Moradia", limit: 1500 }], txs, "2026-12");
  assert.equal(b.used, 2000);
  assert.equal(b.status, "estourado");
});

test("fallbackInsights gera previsão e score", () => {
  const i = fallbackInsights(txs, "2026-12");
  assert.equal(i.source, "fallback-node");
  assert.ok(i.forecastNextMonthExpenses > 0);
  assert.ok(i.score >= 0 && i.score <= 100);
});

test("toCsv exporta com cabeçalho em português", () => {
  const csv = toCsv(txs);
  assert.ok(csv.startsWith("data;tipo;descricao;categoria;valor"));
  assert.ok(csv.includes("8000,00"));
});
