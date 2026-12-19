<div align="center">

<img src="docs/images/banner.png" alt="GestãoPessoal PRO. Cada real, sob controle" width="100%" />

# GestãoPessoal PRO

**Sistema de gestão financeira pessoal, simples e pronto para uso local.**

Receitas, despesas, orçamentos, metas e insights inteligentes, em português, com valores em R$.

<img src="https://skillicons.dev/icons?i=react,ts,vite,nodejs,express,python,fastapi,docker,git,github&perline=10" alt="React, TypeScript, Vite, Node.js, Express, Python, FastAPI, Docker, Git e GitHub" />

![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-2563eb?style=for-the-badge)
![Status](https://img.shields.io/badge/status-pronto_para_uso_local-0ea5e9?style=for-the-badge)

</div>

## 📸 Prévia

### Página de login

<img src="docs/images/login.png" alt="Página de login do GestãoPessoal PRO" width="100%" />

### Dashboard

<img src="docs/images/dashboard.png" alt="Dashboard do GestãoPessoal PRO com saldo, receitas, despesas, economia, gráfico e insights" width="100%" />

## ✨ Funcionalidades

- 🔐 **Login demo** pronto para testar (credenciais abaixo)
- 📊 **Dashboard** com saldo atual, receitas, despesas e economia do mês
- 📈 **Gráfico** de receitas x despesas dos últimos 6 meses (SVG/CSS, sem biblioteca pesada)
- 🧾 **CRUD completo de transações**: receita/despesa, categoria, data e descrição, com **busca e filtros** por tipo, categoria e mês
- 🏷️ **Categorias** prontas: Salário, Freelance, Investimentos, Moradia, Alimentação, Transporte, Saúde, Lazer, Educação, Assinaturas e Outros
- 🎯 **Orçamentos por categoria** com barra de progresso e status (ok / atenção / estourado)
- 🏆 **Metas financeiras** com progresso, prazo e aporte rápido ("guardar valor")
- 🤖 **Insights e previsão** calculados pelo serviço **Python (FastAPI)**: score de saúde financeira, previsão de despesas do próximo mês, maior categoria de gasto e alertas, com **fallback automático** na API Node se o Python estiver offline
- ⬇️ **Exportação CSV** das transações (abre direto no Excel, com `;` e vírgula decimal)
- 🌱 **Dados de exemplo realistas** em PT-BR, gerados automaticamente na primeira execução (sempre no mês atual, para o dashboard já nascer populado)
- 🌙 **Interface dark** em azul e cinza chumbo, responsiva

## 🛠️ Stack tecnológica

| Camada | Tecnologia | Papel |
|---|---|---|
| Frontend | **React 18 + TypeScript + Vite** | Interface (dashboard, transações, orçamentos, metas) |
| API principal | **Node.js 20+ + Express + TypeScript** | Autenticação demo, CRUD, dashboard, CSV, fallback de insights |
| Analytics | **Python 3.11+ + FastAPI** | Insights, score e previsão de despesas |
| Persistência | **Arquivo JSON local** (`backend/data/db.json`) | Simples para uso local; estrutura pronta para migrar para PostgreSQL |
| Servidor e infraestrutura | **Docker + Docker Compose** | **Base do servidor**: os três serviços rodam em contêineres Docker, orquestrados pelo Docker Compose com um comando |
| Testes | **node:test** (Node) e **pytest** (Python) | Lógica financeira e cálculo de insights |

## 🏗️ Arquitetura

O **Docker é a base do servidor** do GestãoPessoal PRO. Frontend, API Node e analytics Python rodam em contêineres separados, conectados pela rede interna do Docker Compose, com volume persistente para os dados. É o caminho recomendado para rodar o sistema, sem instalar Node ou Python na máquina.

<img src="docs/images/arquitetura.png" alt="Diagrama de arquitetura do GestãoPessoal PRO" width="100%" />

```mermaid
flowchart LR
    A[Frontend React<br/>porta 5173] -->|HTTP/JSON| B[API Node + Express<br/>porta 3333]
    B -->|POST /insights| C[Analytics Python + FastAPI<br/>porta 8001]
    B --> D[(backend/data/db.json)]
    B -.->|fallback se o Python cair| B
```

O frontend fala **apenas** com a API Node. A API pede os insights ao serviço Python com timeout de 2,5s; se ele não responder, calcula uma previsão simples localmente. O sistema nunca quebra por causa do analytics.

## 📁 Estrutura do projeto

```
gestao-pessoal-pro/
├── frontend/                  # Interface React + TypeScript (Vite)
│   ├── src/
│   │   ├── App.tsx            # Telas: login, dashboard, transações, orçamentos e metas
│   │   ├── styles.css         # Tema dark azul/cinza chumbo, responsivo
│   │   └── lib/api.ts         # Cliente HTTP tipado da API
│   ├── Dockerfile             # Build Vite + Nginx
│   └── package.json
├── backend/                   # API principal Node.js + Express + TypeScript
│   ├── src/
│   │   ├── index.ts           # Rotas, autenticação demo e integração com o Python
│   │   ├── finance.ts         # Lógica financeira pura (resumos, orçamentos, CSV)
│   │   └── store.ts           # Persistência em JSON + dados de exemplo (seed)
│   ├── tests/                 # Testes da lógica financeira (node:test)
│   └── Dockerfile
├── analytics/                 # Serviço de insights em Python + FastAPI
│   ├── app/
│   │   ├── main.py            # Endpoints /health e /insights
│   │   └── insights.py        # Cálculo de score, previsão e alertas (testável)
│   ├── tests/                 # Testes com pytest
│   ├── requirements.txt
│   └── Dockerfile
├── docs/images/               # Banner, login, dashboard e diagrama de arquitetura
├── scripts/gerar-imagens.py   # Regera as imagens do README (Pillow)
├── docker-compose.yml         # Sobe frontend + API + analytics
├── .env.example               # Variáveis de ambiente (valores demo)
└── README.md                  # Este arquivo
```

## 🚀 Como rodar

### Opção 1: Docker (recomendado)

Pré-requisito: [Docker](https://www.docker.com/) com Docker Compose.

```bash
git clone https://github.com/sergiodevmaster-code/gestao-pessoal-pro.git
cd gestao-pessoal-pro
docker compose up --build
```

Depois abra **http://localhost:5173** e entre com as credenciais demo abaixo.

Para parar: `Ctrl+C` e, em outro terminal, `docker compose down`. Os dados ficam salvos no volume `gestao-data`.

### Opção 2: manual, sem Docker

Pré-requisitos: **Node.js 20+** e **Python 3.11+**. São três terminais:

**Terminal 1: Analytics (Python):**

```bash
cd analytics
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --port 8001
```

**Terminal 2: API (Node):**

```bash
cd backend
npm install
npm run dev
```

**Terminal 3: Frontend (React):**

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**.

> O sistema funciona mesmo sem o terminal 1: sem o serviço Python, os insights usam o cálculo de fallback da própria API (o selo no dashboard mostra "fallback local" em vez de "Python").

### 🔑 Credenciais demo

| Campo | Valor |
|---|---|
| E-mail | `demo@gestao.pro` |
| Senha | `demo123` |

A tela de login já vem preenchida com elas. São credenciais **apenas para uso local/demo**. Troque via variáveis de ambiente antes de qualquer uso real.

## ⚙️ Variáveis de ambiente

Copie `.env.example` para `.env` na raiz (Docker) se quiser personalizar:

| Variável | Padrão | Descrição |
|---|---|---|
| `JWT_SECRET` | `segredo-demo-troque-em-producao` | Segredo que assina o token de sessão (**troque em produção**) |
| `DEMO_EMAIL` | `demo@gestao.pro` | E-mail do usuário demo |
| `DEMO_PASSWORD` | `demo123` | Senha do usuário demo |
| `VITE_API_URL` | `http://localhost:3333` | URL da API vista pelo navegador (build do frontend) |
| `PORT` | `3333` | Porta da API Node |
| `ANALYTICS_URL` | `http://localhost:8001` | URL do serviço Python (no Docker: `http://analytics:8001`) |
| `DATA_FILE` | `backend/data/db.json` | Arquivo de persistência local |

## 🔌 Endpoints da API

Base: `http://localhost:3333`. Todos exigem `Authorization: Bearer <token>`, exceto `/health` e `/auth/login`.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Saúde da API |
| POST | `/auth/login` | Login demo, retorna o token |
| GET | `/dashboard?month=AAAA-MM` | Resumo do mês, categorias, série de 6 meses, orçamentos, metas e recentes |
| GET | `/categories` | Lista de categorias |
| GET | `/transactions?search=&type=&category=&month=` | Lista com busca e filtros |
| POST | `/transactions` | Cria transação |
| PUT | `/transactions/:id` | Edita transação |
| DELETE | `/transactions/:id` | Exclui transação |
| GET / POST | `/budgets` | Lista (com progresso) / define orçamento por categoria |
| DELETE | `/budgets/:id` | Exclui orçamento |
| GET / POST | `/goals` | Lista (com progresso) / cria meta |
| PUT / DELETE | `/goals/:id` | Edita (ex.: aportar valor) / exclui meta |
| GET | `/insights?month=AAAA-MM` | Insights do Python, ou fallback local |
| GET | `/export.csv` | Download das transações em CSV |

Serviço Python (base `http://localhost:8001`): `GET /health` e `POST /insights` com `{ "month": "AAAA-MM", "transactions": [...] }`.

## 🧪 Testes

```bash
# Lógica financeira (Node)
cd backend && npm test

# Insights (Python)
cd analytics
pip install -r requirements-dev.txt
python -m pytest tests -q

# Build de produção do frontend
cd frontend && npm run build
```

## 💾 Persistência e próximos passos técnicos

Os dados ficam em `backend/data/db.json`, criado automaticamente com dados de exemplo na primeira execução. Para recomeçar do zero, apague esse arquivo e reinicie a API. A camada de acesso está isolada em `backend/src/store.ts`, então trocar o JSON por **PostgreSQL** (ex.: com Prisma) não exige mexer nas rotas nem na lógica financeira.

## 🗺️ Roadmap

- [ ] Usuários reais com cadastro e senha com hash (bcrypt) + PostgreSQL
- [ ] Transações recorrentes (aluguel, assinaturas) e lembretes de vencimento
- [ ] Importação de extrato OFX/CSV do banco
- [ ] Relatórios mensais em PDF
- [ ] App mobile (React Native) consumindo a mesma API
- [ ] Deploy: frontend e API na AWS (ECS/App Runner) com CI/CD

## 👤 Autor e créditos

**GestãoPessoal PRO** é um projeto de autoria de **Sergio Henrique**, Desenvolvedor Full Stack Sênior, de Goiânia/GO.

Todos os créditos pelo conceito, arquitetura, código, interface e documentação deste projeto são de Sergio Henrique.

[LinkedIn](https://www.linkedin.com/in/sergiodevmaster) · [GitHub](https://github.com/sergiodevmaster-code)

## 📄 Licença

Este projeto está licenciado sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
