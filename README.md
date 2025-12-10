# 🛒 E-Commerce Dashboard

Sistema completo de gestão para e-commerce desenvolvido com Next.js 14, React 18, TypeScript e Firebase.

![Dashboard Preview](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Firebase](https://img.shields.io/badge/Firebase-10-orange?style=flat-square&logo=firebase)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38B2AC?style=flat-square&logo=tailwind-css)

## ✨ Funcionalidades

### 🔐 Autenticação & Permissões
- Login e registro de usuários
- 3 níveis de acesso: **Admin**, **Gerente**, **Vendedor**
- Proteção de rotas por permissão
- Sessão persistente

### 📦 Gestão de Produtos
- CRUD completo
- Controle de estoque
- Status (Ativo/Inativo/Sem Estoque)
- Venda rápida com 1 clique
- Filtros e busca

### 👥 Gestão de Clientes
- CRUD completo
- Histórico de pedidos
- Cálculo automático de métricas
- Ranking de melhores clientes

### 🛒 Gestão de Pedidos
- Criação de pedidos com múltiplos produtos
- Atualização automática de estoque
- Alteração de status
- Múltiplas formas de pagamento

### 📊 Dashboard & Relatórios
- Visão geral em tempo real
- Gráficos interativos (Recharts)
- Métricas de vendas
- Top produtos e clientes

## 🚀 Tecnologias

- **Frontend:** Next.js 14, React 18, TypeScript
- **Estilização:** Tailwind CSS
- **Database:** Firebase Firestore
- **Gráficos:** Recharts
- **Ícones:** Lucide React

## 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/ecommerce-dashboard.git

# Entre na pasta
cd ecommerce-dashboard

# Instale as dependências
npm install

# Rode o projeto
npm run dev
```

Acesse: http://localhost:3000

## 🔧 Configuração Firebase

O projeto já vem configurado com Firebase. Para usar seu próprio projeto:

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com)
2. Ative o Firestore Database
3. Atualize as credenciais em `src/lib/firebase.ts`

## 👤 Primeiro Acesso

1. Acesse a página de login
2. Clique em "Criar conta"
3. Cadastre-se (primeiro usuário será Vendedor)
4. Para criar Admin, use a página de Configurações

## 📱 Screenshots

### Dashboard
- Cards de métricas
- Gráfico de vendas por período
- Top produtos e clientes

### Produtos
- Tabela com filtros
- Modal de venda rápida
- Indicadores de estoque

### Clientes
- Lista com ranking
- Histórico de compras
- Métricas individuais

## 📄 Licença

Este projeto está sob a licença MIT.

---

Desenvolvido com 💜 
