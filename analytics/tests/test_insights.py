import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.insights import compute_insights

TXS = [
    {"type": "receita", "category": "Salário", "amount": 8000, "date": "2026-12-05"},
    {"type": "despesa", "category": "Moradia", "amount": 2000, "date": "2026-12-10"},
    {"type": "despesa", "category": "Alimentação", "amount": 1000, "date": "2026-12-08"},
    {"type": "despesa", "category": "Moradia", "amount": 2000, "date": "2026-11-10"},
]


def test_savings_rate_and_top_category():
    result = compute_insights(TXS, "2026-12")
    assert result["source"] == "analytics-python"
    assert result["savingsRate"] == 62.5
    assert result["topExpenseCategory"] == {"category": "Moradia", "total": 2000}


def test_forecast_uses_recent_months():
    result = compute_insights(TXS, "2026-12")
    # nov: 2000, dez: 3000 -> média ponderada (1*2000 + 2*3000) / 3
    assert result["forecastNextMonthExpenses"] == 2666.67


def test_alert_when_savings_low():
    txs = [
        {"type": "receita", "category": "Salário", "amount": 3000, "date": "2026-12-05"},
        {"type": "despesa", "category": "Moradia", "amount": 2900, "date": "2026-12-10"},
    ]
    result = compute_insights(txs, "2026-12")
    assert any("abaixo de 10%" in a for a in result["alerts"])
    assert 0 <= result["score"] <= 100
