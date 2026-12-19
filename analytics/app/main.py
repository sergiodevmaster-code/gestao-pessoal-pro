"""Serviço de analytics do GestãoPessoal PRO (FastAPI)."""
from fastapi import FastAPI
from pydantic import BaseModel

from .insights import compute_insights

app = FastAPI(title="GestãoPessoal PRO Analytics", version="1.0.0")


class Transaction(BaseModel):
    type: str
    description: str = ""
    category: str
    amount: float
    date: str


class InsightsRequest(BaseModel):
    month: str
    transactions: list[Transaction]


@app.get("/health")
def health():
    return {"status": "ok", "service": "gestao-pessoal-pro-analytics"}


@app.post("/insights")
def insights(payload: InsightsRequest):
    return compute_insights([t.model_dump() for t in payload.transactions], payload.month)
