# 🍧 Sistema de Controle de Estoque — Pilhadão Açaí

Sistema web de gestão e controle de estoque desenvolvido como trabalho final da disciplina **COM10129 — Banco de Dados (2026/2)** da **Universidade Federal do Espírito Santo (UFES — CCENS / Departamento de Computação)**, sob orientação do **Prof. Antonio Almeida de Barros Junior**.

A aplicação gerencia o catálogo de produtos e insumos de uma açaiteria, categorias, fornecedores e endereços, cotações de compra (relacionamento N:M), controle de validade, alertas de estoque mínimo e histórico auditável de entradas e saídas.

---

## 🛠️ Tecnologias e Arquitetura

O sistema segue uma arquitetura web em camadas (`Apresentação → Controle/API → Persistência Relacional`):

* **Front-end:** HTML5, CSS3 (design responsivo) e JavaScript modular (`ES6+` com `fetch` API).
* **Back-end:** Node.js e Express (API REST com fluxo direto `Routes → Controllers → MySQL`), criptografia de senhas com `bcryptjs` e tratamento centralizado de exceções de integridade referencial.
* **Banco de Dados:** MySQL 8.0+ com motor transacional **InnoDB** (`db_trabalho`), composto por **7 tabelas normalizadas (3FN)**:
  * `categoria`
  * `produto`
  * `endereco`
  * `fornecedor`
  * `usuario`
  * `movimentacao`
  * `produto_fornecedor` (entidade associativa N:M)

---

## 📂 Estrutura do Repositório

```text
├── css/                  # Folha de estilos unificada (style.css)
├── imagens/              # Identidade visual do sistema
├── js/                   # Módulos front-end e integração com a API REST
├── src/
│   ├── config/           # Conexão pool com o MySQL (database.js)
│   ├── controllers/      # Regras de negócio, transações SQL e queries
│   ├── database/         # Rotinas de sincronização e hash de senhas
│   ├── middlewares/      # Tratamento de erros SQL (FK 1451, UNIQUE 1062)
│   ├── routes/           # Definição dos 29 endpoints REST
│   └── server.js         # Ponto de entrada do servidor Express
├── ddl.sql               # Script de criação do schema db_trabalho e das 7 tabelas
├── dml.sql               # Script de carga inicial (100 registros por tabela)
├── .env.example          # Modelo de variáveis de ambiente
├── package.json          # Dependências e scripts do projeto
└── *.html                # Interfaces web (login, index, produtos, categorias, fornecedores, usuarios)
