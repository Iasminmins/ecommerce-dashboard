# Dashboard E-commerce Fictício

Painel administrativo com vendas por período, produtos mais vendidos, ticket médio e clientes ativos.

## Stack
- **Backend**: C# ASP.NET Core 8 + Entity Framework (InMemory DB)
- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS + Recharts

## Como Executar

### 1. Backend (C#)
```bash
cd backend
dotnet restore
dotnet run
```
API rodará em: `http://localhost:5000`

Swagger UI: `http://localhost:5000/swagger`

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
App rodará em: `http://localhost:3000`

## APIs Disponíveis

| Endpoint | Descrição |
|----------|-----------|
| GET /api/dashboard/summary | Resumo geral (vendas, pedidos, ticket médio) |
| GET /api/dashboard/sales-by-period?months=6 | Vendas por período |
| GET /api/dashboard/top-products?top=10 | Produtos mais vendidos |
| GET /api/dashboard/active-customers?top=10 | Clientes mais ativos |

## Funcionalidades

✅ Cards de métricas com ícones  
✅ Gráfico de barras interativo (Recharts)  
✅ Tabelas com ordenação por colunas  
✅ Design responsivo  
✅ Loading states  
✅ Dados fictícios gerados automaticamente  
