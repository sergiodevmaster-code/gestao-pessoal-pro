"""Cálculo de insights financeiros do GestãoPessoal PRO (lógica pura, testável)."""
from collections import defaultdict
from statistics import mean


def _month(date: str) -> str:
    return date[:7]


def compute_insights(transactions: list[dict], month: str) -> dict:
    """Recebe transações e o mês de referência (AAAA-MM) e devolve insights."""
    income = sum(t["amount"] for t in transactions
                 if t["type"] == "receita" and _month(t["date"]) == month)
    expenses = sum(t["amount"] for t in transactions
                   if t["type"] == "despesa" and _month(t["date"]) == month)
    savings = income - expenses
    savings_rate = round(savings / income * 100, 2) if income else 0.0

    by_category: dict[str, float] = defaultdict(float)
    for t in transactions:
        if t["type"] == "despesa" and _month(t["date"]) == month:
            by_category[t["category"]] += t["amount"]
    top = None
    if by_category:
        category, total = max(by_category.items(), key=lambda kv: kv[1])
        top = {"category": category, "total": round(total, 2)}

    # Previsão: média móvel das despesas dos últimos 3 meses com dados,
    # com leve tendência (último mês pesa mais).
    monthly: dict[str, float] = defaultdict(float)
    for t in transactions:
        if t["type"] == "despesa":
            monthly[_month(t["date"])] += t["amount"]
    last_months = [monthly[m] for m in sorted(monthly)[-3:]]
    if len(last_months) >= 2:
        weights = list(range(1, len(last_months) + 1))
        forecast = sum(v * w for v, w in zip(last_months, weights)) / sum(weights)
    elif last_months:
        forecast = mean(last_months)
    else:
        forecast = 0.0

    alerts: list[str] = []
    if income and savings_rate < 10:
        alerts.append("Sua taxa de economia está abaixo de 10%. Revise as maiores despesas do mês.")
    if top and expenses and top["total"] / expenses > 0.4:
        alerts.append(
            f"A categoria {top['category']} concentra mais de 40% das suas despesas. "
            "Vale definir um orçamento para ela."
        )
    if savings_rate >= 20:
        alerts.append("Excelente: você economizou 20% ou mais da renda neste mês.")
    if not alerts:
        alerts.append("Finanças sob controle neste mês. Continue registrando suas transações.")

    score = max(0, min(100, round(50 + savings_rate)))
    return {
        "source": "analytics-python",
        "forecastNextMonthExpenses": round(forecast, 2),
        "savingsRate": savings_rate,
        "topExpenseCategory": top,
        "score": score,
        "alerts": alerts,
    }
