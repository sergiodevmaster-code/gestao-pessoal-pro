import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandLogo } from "./components/BrandLogo";
import {
  IconArrowRight,
  IconBudgets,
  IconCamera,
  IconChevronDown,
  IconDashboard,
  IconDownload,
  IconGoals,
  IconHelpCircle,
  IconLock,
  IconLogout,
  IconPlus,
  IconSettings,
  IconTransactions,
  IconTrendingUp,
  IconUser,
} from "./components/Icons";
import {
  api,
  brl,
  clearToken,
  formatDate,
  hasToken,
  setToken,
  type Budget,
  type Dashboard,
  type Goal,
  type Insights,
  type Transaction,
  type UserProfile,
} from "./lib/api";

type View = "dashboard" | "transacoes" | "orcamentos" | "metas" | "configuracoes";

const thisMonth = () => new Date().toISOString().slice(0, 7);
const monthLabel = (m: string) =>
  new Date(`${m}-02T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

const NAV_ITEMS: { id: View; label: string; Icon: typeof IconDashboard }[] = [
  { id: "dashboard", label: "Dashboard", Icon: IconDashboard },
  { id: "transacoes", label: "Transações", Icon: IconTransactions },
  { id: "orcamentos", label: "Orçamentos", Icon: IconBudgets },
  { id: "metas", label: "Metas", Icon: IconGoals },
  { id: "configuracoes", label: "Configurações", Icon: IconSettings },
];

const VIEW_TITLES: Record<View, string> = {
  dashboard: "Visão geral",
  transacoes: "Transações",
  orcamentos: "Orçamentos",
  metas: "Metas financeiras",
  configuracoes: "Configurações e Suporte",
};

export default function App() {
  const [logged, setLogged] = useState(hasToken());
  const [view, setView] = useState<View>("dashboard");
  const [month, setMonth] = useState(thisMonth());
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    name: "Sergio Henrique",
    email: "demo@gestao.pro",
    avatar: "",
  });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [d, i, p] = await Promise.all([
        api.dashboard(month),
        api.insights(month),
        api.profile(),
      ]);
      setDash(d);
      setInsights(i);
      setProfile(p.profile);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar dados.");
    }
  }, [month]);

  useEffect(() => {
    if (logged) void load();
  }, [logged, load]);

  if (!logged) return <Login onLogin={() => setLogged(true)} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <BrandLogo variant="horizontal" />

        <nav aria-label="Navegação principal">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${view === id ? "active" : ""}`}
              onClick={() => setView(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className={`profile-pill ${view === "configuracoes" ? "active" : ""}`}
            onClick={() => setView("configuracoes")}
            title="Abrir configurações do perfil"
          >
            <Avatar name={profile.name} avatar={profile.avatar} />
            <div className="profile-meta">
              <span className="profile-name">{profile.name}</span>
              <span className="profile-email">{profile.email}</span>
            </div>
          </button>

          <button
            type="button"
            className="nav-item"
            onClick={() => {
              clearToken();
              setLogged(false);
            }}
          >
            <IconLogout />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <h1>{VIEW_TITLES[view]}</h1>
            <p className="topbar-subtitle">Suas finanças de {monthLabel(month)}, em um só lugar.</p>
          </div>
          <div className="month-picker">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Mês de referência"
            />
          </div>
        </header>

        {error && <div className="alert error">{error}</div>}

        {!dash && !error && (
          <div className="cards" aria-busy="true" aria-label="Carregando painel">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        )}

        {dash && view === "dashboard" && <DashboardView dash={dash} insights={insights} go={setView} />}
        {dash && view === "transacoes" && <TransactionsView month={month} reload={load} />}
        {dash && view === "orcamentos" && <BudgetsView budgets={dash.budgets} reload={load} />}
        {dash && view === "metas" && <GoalsView goals={dash.goals} reload={load} />}
        {dash && view === "configuracoes" && (
          <SettingsView profile={profile} onProfileUpdated={setProfile} />
        )}
      </main>
    </div>
  );
}

function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("demo@gestao.pro");
  const [password, setPassword] = useState("demo123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.login(email, password);
      setToken(r.token);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <BrandLogo variant="vertical" />
        <label>
          E-mail
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Senha
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        {error && <div className="alert error">{error}</div>}
        <button className="primary" type="submit" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
        <p className="muted small" style={{ margin: 0 }}>
          Acesso demo preenchido: <b className="tabular">demo@gestao.pro</b> / <b className="tabular">demo123</b>
        </p>
      </form>
    </div>
  );
}

function DashboardView({
  dash,
  insights,
  go,
}: {
  dash: Dashboard;
  insights: Insights | null;
  go: (v: View) => void;
}) {
  const s = dash.summary;
  const max = Math.max(1, ...dash.series.flatMap((x) => [x.income, x.expenses]));

  return (
    <>
      <section className="cards">
        <Card index={0} label="Saldo atual" value={brl(s.balance)} hint="Todas as transações" />
        <Card
          index={1}
          label="Receitas do mês"
          value={brl(s.income)}
          hint={`${s.count} movimentações no mês`}
          tone="good"
        />
        <Card
          index={2}
          label="Despesas do mês"
          value={brl(s.expenses)}
          hint={dash.byCategory[0] ? `Maior: ${dash.byCategory[0].category}` : "Sem despesas"}
          tone="bad"
        />
        <Card
          index={3}
          label="Economia do mês"
          value={brl(s.savings)}
          hint={`${s.savingsRate}% da renda`}
          tone={s.savings >= 0 ? "good" : "bad"}
        />
      </section>

      <section className="grid-2">
        <div className="panel">
          <div className="panel-head">
            <h2>Receitas x despesas (6 meses)</h2>
            <div className="chart-legend">
              <span>
                <i className="dot income" /> Receitas
              </span>
              <span>
                <i className="dot expense" /> Despesas
              </span>
            </div>
          </div>

          <div className="chart" role="img" aria-label="Gráfico de barras de receitas e despesas dos últimos seis meses">
            {dash.series.map((x) => (
              <div className="chart-col" key={x.month}>
                <div className="chart-tooltip">
                  +{brl(x.income)} · −{brl(x.expenses)}
                </div>
                <div className="bars">
                  <div
                    className="bar income"
                    style={{ height: `${Math.max(4, (x.income / max) * 100)}%` }}
                  />
                  <div
                    className="bar expense"
                    style={{ height: `${Math.max(4, (x.expenses / max) * 100)}%` }}
                  />
                </div>
                <span className="tabular">
                  {new Date(`${x.month}-02T12:00:00`).toLocaleDateString("pt-BR", { month: "short" })}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <IconTrendingUp style={{ color: "var(--sky)" }} /> Insights inteligentes
            </h2>
            {insights && (
              <span className="badge">
                {insights.source === "analytics-python" ? "Analista IA" : "fallback local"}
              </span>
            )}
          </div>

          {insights ? (
            <>
              <div className="score-box">
                <ScoreRing score={insights.score} />
                <div className="insight-metrics">
                  <p>
                    <strong style={{ color: "var(--text)" }}>Score de saúde financeira</strong>
                  </p>
                  <p>
                    Previsão próximo mês:{" "}
                    <b className="tabular" style={{ color: "var(--text)" }}>
                      {brl(insights.forecastNextMonthExpenses)}
                    </b>
                  </p>
                  {insights.topExpenseCategory && (
                    <p>
                      Maior gasto:{" "}
                      <b style={{ color: "var(--text)" }}>{insights.topExpenseCategory.category}</b>{" "}
                      <span className="tabular">({brl(insights.topExpenseCategory.total)})</span>
                    </p>
                  )}
                </div>
              </div>
              {insights.alerts.map((a) => (
                <div className="alert" key={a}>
                  {a}
                </div>
              ))}
            </>
          ) : (
            <p className="muted small">Calculando insights…</p>
          )}
        </div>
      </section>

      <section className="grid-2">
        <div className="panel">
          <div className="panel-head">
            <h2>Despesas por categoria</h2>
            <button type="button" className="ghost sm" onClick={() => go("orcamentos")}>
              Ver orçamentos <IconArrowRight />
            </button>
          </div>

          {dash.byCategory.length === 0 ? (
            <p className="muted small">Nenhuma despesa registrada neste mês.</p>
          ) : (
            <div className="list">
              {dash.byCategory.map((c) => (
                <div className="row" key={c.category}>
                  <span style={{ minWidth: 110, fontSize: "0.9rem" }}>{c.category}</span>
                  <div className="progress">
                    <div style={{ width: `${(c.total / (dash.byCategory[0]?.total || 1)) * 100}%` }} />
                  </div>
                  <span className="row-amount">{brl(c.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Movimentações recentes</h2>
            <button type="button" className="ghost sm" onClick={() => go("transacoes")}>
              Ver todas <IconArrowRight />
            </button>
          </div>

          {dash.recent.length === 0 ? (
            <p className="muted small">Nenhuma movimentação recente.</p>
          ) : (
            <div className="list">
              {dash.recent.map((t) => (
                <div className="row" key={t.id}>
                  <div className="row-main">
                    <span className="row-title">{t.description}</span>
                    <span className="row-meta">
                      {t.category} · {formatDate(t.date)}
                    </span>
                  </div>
                  <span className={`row-amount ${t.type === "receita" ? "good" : "bad"}`}>
                    {t.type === "receita" ? "+" : "−"} {brl(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function ScoreRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 27;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  const stroke = clamped >= 70 ? "var(--good)" : clamped >= 45 ? "var(--warn)" : "var(--bad)";

  return (
    <div className="score-ring" aria-label={`Score ${clamped} de 100`}>
      <svg width="68" height="68" viewBox="0 0 68 68">
        <circle cx="34" cy="34" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 450ms var(--ease-out)" }}
        />
      </svg>
      <span className="score-ring-value">{clamped}</span>
    </div>
  );
}

function Card({
  index,
  label,
  value,
  hint,
  tone,
}: {
  index: number;
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <article className="card" style={{ "--stagger": index } as CSSProperties}>
      <span className="card-label">{label}</span>
      <strong className={tone}>{value}</strong>
      <small className="muted tabular">{hint}</small>
    </article>
  );
}

function TransactionsView({ month, reload }: { month: string; reload: () => Promise<void> }) {
  const [list, setList] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    type: "despesa" as Transaction["type"],
    description: "",
    category: "Alimentação",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [error, setError] = useState("");

  const loadList = useCallback(async () => {
    const r = await api.transactions({ search, type, category, month });
    setList(r.transactions);
  }, [search, type, category, month]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    api
      .categories()
      .then((r) => setCategories(r.categories))
      .catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...form, amount: Number(form.amount.replace(",", ".")) };
    try {
      if (editing) await api.updateTransaction(editing.id, body);
      else await api.createTransaction(body);
      setEditing(null);
      setForm({ ...form, description: "", amount: "" });
      setError("");
      await Promise.all([loadList(), reload()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    }
  }

  const total = useMemo(
    () => list.reduce((s, t) => s + (t.type === "receita" ? t.amount : -t.amount), 0),
    [list]
  );

  return (
    <>
      <form className="panel form-grid" onSubmit={submit}>
        <h2>{editing ? "Editar transação" : "Nova transação"}</h2>
        <label>
          Tipo
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as Transaction["type"] })}
          >
            <option value="despesa">Despesa</option>
            <option value="receita">Receita</option>
          </select>
        </label>
        <label>
          Descrição
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Ex.: Mercado da semana"
            required
          />
        </label>
        <label>
          Categoria
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Valor (R$)
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder="150,00"
            required
          />
        </label>
        <label>
          Data
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
        </label>
        <div className="actions">
          <button className="primary" type="submit">
            {editing ? "Salvar alterações" : (
              <>
                <IconPlus /> Adicionar
              </>
            )}
          </button>
          {editing && (
            <button type="button" className="ghost outline" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          )}
        </div>
        {error && <div className="alert error">{error}</div>}
      </form>

      <section className="panel">
        <div className="filters">
          <input placeholder="Buscar descrição…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Receitas e despesas</option>
            <option value="receita">Só receitas</option>
            <option value="despesa">Só despesas</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button type="button" className="ghost outline" onClick={() => void api.exportCsv()}>
            <IconDownload /> Exportar CSV
          </button>
        </div>

        <p className="muted small tabular" style={{ margin: 0 }}>
          {list.length} transações · saldo do filtro:{" "}
          <b className={total >= 0 ? "good" : "bad"}>{brl(total)}</b>
        </p>

        <div className="list">
          {list.map((t) => (
            <div className="row" key={t.id}>
              <div className="row-main">
                <span className="row-title">{t.description}</span>
                <span className="row-meta">
                  {t.category} · {formatDate(t.date)}
                </span>
              </div>
              <span className={`row-amount ${t.type === "receita" ? "good" : "bad"}`}>
                {t.type === "receita" ? "+" : "−"} {brl(t.amount)}
              </span>
              <span className="row-actions">
                <button
                  type="button"
                  className="ghost sm"
                  onClick={() => {
                    setEditing(t);
                    setForm({
                      type: t.type,
                      description: t.description,
                      category: t.category,
                      amount: String(t.amount),
                      date: t.date,
                    });
                  }}
                >
                  Editar
                </button>
                {confirmDeleteId === t.id ? (
                  <>
                    <button
                      type="button"
                      className="ghost sm danger"
                      onClick={async () => {
                        await api.deleteTransaction(t.id);
                        setConfirmDeleteId(null);
                        await Promise.all([loadList(), reload()]);
                      }}
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      className="ghost sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ghost sm danger"
                    onClick={() => setConfirmDeleteId(t.id)}
                  >
                    Excluir
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
        {list.length === 0 && (
          <p className="muted small" style={{ margin: 0 }}>
            Nenhuma transação encontrada com esses filtros.
          </p>
        )}
      </section>
    </>
  );
}

function BudgetsView({ budgets, reload }: { budgets: Budget[]; reload: () => Promise<void> }) {
  const [category, setCategory] = useState("Alimentação");
  const [limit, setLimit] = useState("");
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    api
      .categories()
      .then((r) => setCategories(r.categories))
      .catch(() => {});
  }, []);

  return (
    <>
      <form
        className="panel form-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          await api.createBudget(category, Number(limit.replace(",", ".")));
          setLimit("");
          await reload();
        }}
      >
        <h2>Definir orçamento mensal</h2>
        <label>
          Categoria
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Limite (R$)
          <input
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            inputMode="decimal"
            placeholder="800,00"
            required
          />
        </label>
        <div className="actions">
          <button className="primary" type="submit">
            Salvar orçamento
          </button>
        </div>
      </form>

      <section className="panel">
        {budgets.map((b) => (
          <div className="budget-item" key={b.id}>
            <div className="budget-head">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <b>{b.category}</b>
                <span className={`badge ${b.status}`}>{b.status}</span>
              </span>
              <span className="row-actions tabular small">
                <span className="muted">
                  {brl(b.used)} de {brl(b.limit)} · restam {brl(b.remaining)}
                </span>
                <button
                  type="button"
                  className="ghost sm danger"
                  onClick={async () => {
                    await api.deleteBudget(b.id);
                    await reload();
                  }}
                >
                  Excluir
                </button>
              </span>
            </div>
            <div className="progress big">
              <div
                className={b.percent >= 100 ? "over" : b.percent >= 80 ? "warn" : ""}
                style={{ width: `${Math.min(100, b.percent)}%` }}
              />
            </div>
            <small className="muted tabular">{b.percent}% do limite utilizado</small>
          </div>
        ))}
        {budgets.length === 0 && (
          <p className="muted small" style={{ margin: 0 }}>
            Nenhum orçamento definido ainda.
          </p>
        )}
      </section>
    </>
  );
}

function GoalsView({ goals, reload }: { goals: Goal[]; reload: () => Promise<void> }) {
  const [form, setForm] = useState({ name: "", target: "", current: "", deadline: "" });
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositValue, setDepositValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <>
      <form
        className="panel form-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          await api.createGoal({
            name: form.name,
            target: Number(form.target.replace(",", ".")),
            current: Number(form.current.replace(",", ".") || 0),
            deadline: form.deadline,
          });
          setForm({ name: "", target: "", current: "", deadline: "" });
          await reload();
        }}
      >
        <h2>Nova meta</h2>
        <label>
          Nome
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ex.: Reserva de emergência"
            required
          />
        </label>
        <label>
          Valor alvo (R$)
          <input
            value={form.target}
            onChange={(e) => setForm({ ...form, target: e.target.value })}
            inputMode="decimal"
            required
          />
        </label>
        <label>
          Já guardado (R$)
          <input
            value={form.current}
            onChange={(e) => setForm({ ...form, current: e.target.value })}
            inputMode="decimal"
          />
        </label>
        <label>
          Prazo
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            required
          />
        </label>
        <div className="actions">
          <button className="primary" type="submit">
            <IconPlus /> Criar meta
          </button>
        </div>
      </form>

      <section className="cards">
        {goals.map((g, index) => (
          <article
            className="card goal"
            key={g.id}
            style={{ "--stagger": index } as CSSProperties}
          >
            <span className="card-label" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <IconGoals width={15} height={15} style={{ color: "var(--sky)" }} /> {g.name}
            </span>
            <strong>
              {brl(g.current)} <small>de {brl(g.target)}</small>
            </strong>
            <div className="progress big">
              <div style={{ width: `${Math.min(100, g.percent)}%` }} />
            </div>
            <small className="muted tabular">
              {g.percent}% concluído · faltam {brl(g.remaining)} · prazo {formatDate(g.deadline)}
            </small>

            {depositGoalId === g.id ? (
              <form
                className="inline-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const val = Number(depositValue.replace(",", "."));
                  if (val > 0) {
                    await api.updateGoal(g.id, { current: g.current + val });
                    setDepositGoalId(null);
                    setDepositValue("");
                    await reload();
                  }
                }}
              >
                <input
                  value={depositValue}
                  onChange={(e) => setDepositValue(e.target.value)}
                  inputMode="decimal"
                  placeholder="Valor (R$)"
                  autoFocus
                  required
                />
                <button type="submit" className="primary" style={{ padding: "6px 11px", fontSize: "0.8rem" }}>
                  Salvar
                </button>
                <button
                  type="button"
                  className="ghost sm"
                  onClick={() => {
                    setDepositGoalId(null);
                    setDepositValue("");
                  }}
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <div className="actions" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="ghost outline sm"
                  onClick={() => {
                    setDepositGoalId(g.id);
                    setDepositValue("");
                  }}
                >
                  <IconPlus width={14} height={14} /> Guardar valor
                </button>

                {confirmDeleteId === g.id ? (
                  <>
                    <button
                      type="button"
                      className="ghost sm danger"
                      onClick={async () => {
                        await api.deleteGoal(g.id);
                        setConfirmDeleteId(null);
                        await reload();
                      }}
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      className="ghost sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ghost sm danger"
                    onClick={() => setConfirmDeleteId(g.id)}
                  >
                    Excluir
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

function Avatar({
  name,
  avatar,
  size = "sm",
}: {
  name: string;
  avatar: string;
  size?: "sm" | "lg";
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "GP";

  return (
    <span className={`avatar ${size === "lg" ? "avatar--lg" : ""}`}>
      {avatar ? <img src={avatar} alt={`Foto de ${name}`} /> : initials}
    </span>
  );
}

function resizeAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagem inválido."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Falha ao processar imagem."));
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: "1. Como cadastro uma nova receita ou despesa?",
    a: "Acesse o menu Transações na barra lateral, escolha o tipo (Despesa ou Receita), preencha descrição, categoria, valor em reais e data, e clique em Adicionar. Os valores são refletidos imediatamente no Dashboard.",
  },
  {
    q: "2. Como funcionam os orçamentos mensais por categoria?",
    a: "Na aba Orçamentos, defina um limite mensal para qualquer categoria de despesa. O sistema calcula automaticamente quanto já foi gasto no mês selecionado e sinaliza o status como ok, atenção (80% ou mais) ou estourado (100% ou mais).",
  },
  {
    q: "3. Como criar e acompanhar metas financeiras?",
    a: "Em Metas, informe o nome do objetivo, o valor alvo, quanto já possui guardado e o prazo desejado. Você pode registrar novos aportes a qualquer momento clicando em '+ Guardar valor' diretamente no card da meta.",
  },
  {
    q: "4. O que significa o Score de Saúde Financeira?",
    a: "É um indicador de 0 a 100 calculado a partir da sua taxa de economia mensal, equilíbrio entre receitas e despesas e concentração de gastos. Quanto maior o score, mais saudável está o seu fluxo financeiro.",
  },
  {
    q: "5. Como funciona a previsão de despesas e o Analista IA?",
    a: "O serviço Analista IA analisa seu histórico recente de transações para projetar os gastos do próximo mês e gerar alertas preventivos. Se o serviço analítico estiver offline, a API utiliza automaticamente o cálculo local de fallback.",
  },
  {
    q: "6. Como filtrar transações por mês, tipo ou categoria?",
    a: "No topo de qualquer tela há o seletor de Mês de referência. Dentro de Transações, você também pode combinar a busca por descrição com os filtros de tipo (receita/despesa) e categoria.",
  },
  {
    q: "7. Como exporto minhas transações para o Excel?",
    a: "Na tela Transações, clique em 'Exportar CSV'. O arquivo é gerado no formato compatível com o Excel em português (separado por ponto e vírgula e com vírgula decimal).",
  },
  {
    q: "8. Onde meus dados ficam salvos?",
    a: "Todos os lançamentos, orçamentos, metas e informações do seu perfil ficam armazenados localmente no arquivo backend/data/db.json, garantindo funcionamento rápido e offline.",
  },
  {
    q: "9. Como altero meu nome, foto de perfil ou senha?",
    a: "Nesta mesma tela de Configurações, utilize a seção 'Perfil do usuário' para atualizar nome, e-mail e foto, ou a seção 'Segurança e senha' para definir uma nova senha de acesso.",
  },
  {
    q: "10. Posso usar o Gestão Pessoal PRO no celular?",
    a: "Sim. A interface é responsiva e adapta a barra lateral, os gráficos, as tabelas e os formulários automaticamente para telas menores sem perda de funcionalidades.",
  },
];

function SettingsView({
  profile,
  onProfileUpdated,
}: {
  profile: UserProfile;
  onProfileUpdated: (p: UserProfile) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
    setAvatar(profile.avatar);
  }, [profile]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeAvatarFile(file);
      setAvatar(resized);
      setProfileMsg(null);
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao carregar imagem.",
      });
    }
  }

  async function submitProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const r = await api.updateProfile({ name, email, avatar });
      onProfileUpdated(r.profile);
      setProfileMsg({ type: "success", text: "Perfil atualizado com sucesso." });
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao salvar perfil.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "A confirmação da nova senha não confere." });
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg({ type: "success", text: "Senha alterada com sucesso." });
    } catch (err) {
      setPasswordMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao alterar senha.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="settings-stack">
      <div className="grid-2">
        <form className="panel" onSubmit={submitProfile}>
          <div className="panel-head">
            <h2 style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <IconUser style={{ color: "var(--sky)" }} /> Perfil do usuário
            </h2>
          </div>

          <div className="avatar-upload">
            <Avatar name={name || "Usuário"} avatar={avatar} size="lg" />
            <div className="actions">
              <label className="ghost outline sm" style={{ cursor: "pointer", margin: 0 }}>
                <IconCamera /> Escolher foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  style={{ display: "none" }}
                />
              </label>
              {avatar && (
                <button
                  type="button"
                  className="ghost sm danger"
                  onClick={() => setAvatar("")}
                >
                  Remover foto
                </button>
              )}
            </div>
          </div>

          <label>
            Nome completo
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              required
            />
          </label>

          <label>
            E-mail de acesso
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              required
            />
          </label>

          {profileMsg && (
            <div className={`alert ${profileMsg.type === "error" ? "error" : "success"}`}>
              {profileMsg.text}
            </div>
          )}

          <div className="actions">
            <button type="submit" className="primary" disabled={savingProfile}>
              {savingProfile ? "Salvando…" : "Salvar perfil"}
            </button>
          </div>
        </form>

        <form className="panel" onSubmit={submitPassword}>
          <div className="panel-head">
            <h2 style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <IconLock style={{ color: "var(--sky)" }} /> Segurança e senha
            </h2>
          </div>

          <label>
            Senha atual
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          <label>
            Nova senha (mín. 6 caracteres)
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </label>

          <label>
            Confirmar nova senha
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </label>

          {passwordMsg && (
            <div className={`alert ${passwordMsg.type === "error" ? "error" : "success"}`}>
              {passwordMsg.text}
            </div>
          )}

          <div className="actions">
            <button type="submit" className="primary" disabled={savingPassword}>
              {savingPassword ? "Alterando…" : "Alterar senha"}
            </button>
          </div>
        </form>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <IconHelpCircle style={{ color: "var(--sky)" }} /> FAQ de Suporte
          </h2>
          <span className="badge">10 perguntas frequentes</span>
        </div>

        <div className="faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div className="faq-item" key={item.q} data-open={isOpen}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <span>{item.q}</span>
                  <IconChevronDown className="faq-chevron" />
                </button>
                {isOpen && <p className="faq-answer">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
