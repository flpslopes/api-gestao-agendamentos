# 🗓️ AgendaCore API — Agendamentos sem Conflito, sem Framework

API REST completa de gestão de agendamentos construída **só com o Node.js puro** (`node:http`), sem nenhuma dependência externa. O coração do projeto é a **detecção de conflito de horário**: o mesmo recurso (sala, equipamento, quadra...) nunca pode ser reservado duas vezes ao mesmo tempo.

> Projeto pessoal de estudo para praticar APIs REST, autenticação e testes automatizados.

## ✨ Funcionalidades

- 🔐 Autenticação por token `Bearer` (configurável via `API_TOKEN`)
- 📋 CRUD completo de agendamentos (`POST/GET/PUT/DELETE`)
- 🚫 Detecção de sobreposição de horários por recurso → `409 Conflict`
- ✅ Validação de campos e datas com mensagens claras → `400`
- 🔍 Filtros por `?recurso=` e `?responsavel=`
- ❤️ Endpoint `/health` público
- 🧪 Testes de integração com `node:test` + `fetch` (sem bibliotecas)

## 🛠️ Tecnologias

Node.js 18+ (módulos nativos `node:http`, `node:test`, `node:assert`) · arquitetura em camadas: regras de negócio separadas do servidor HTTP

## ▶️ Como rodar

```bash
npm start            # http://localhost:3000  (token padrão: demo-token)
API_TOKEN=segredo PORT=8080 npm start
```

Exemplo:

```bash
curl -X POST http://localhost:3000/agendamentos \
  -H "Authorization: Bearer demo-token" -H "Content-Type: application/json" \
  -d '{"titulo":"Reunião de equipe","recurso":"sala-01","responsavel":"Felipe",
       "inicio":"2027-01-10T10:00:00Z","fim":"2027-01-10T11:00:00Z"}'
```

## 🧪 Testes

```bash
npm test
```

## 📁 Estrutura

```
api-gestao-agendamentos/
├── src/
│   ├── server.js         # HTTP, rotas e autenticação
│   └── agendamentos.js   # validação, conflitos e repositório em memória
└── tests/api.test.js     # testes de integração ponta a ponta
```

## 🗺️ Ideias futuras

- Persistência em SQLite/PostgreSQL
- Autenticação JWT com usuários e papéis
- Recorrência de agendamentos e notificações
