# 🛡️ Iris Guard — Gestão de Risco de Alagamentos e Deslizamentos

Repositório dedicado ao CRUD da 4ª entrega do Projeto de Banco de Dados (UNICAP — Sistemas para Internet), construído sobre o banco do **Iris Guard**, sistema de monitoramento e alerta de risco climático para o **Recife**.

A aplicação conecta um front-end em JavaScript ao banco do grupo no **Supabase**, permitindo cadastrar, consultar, editar e excluir bairros, células de risco e abrigos, usando de verdade as relações e restrições do banco.

🌐 **Acesse o projeto:** [Iris Guard CRUD](https://david-lp0705.github.io/iris-guard-crud/)

---

## 📊 Funcionalidades Desenvolvidas

O projeto conta com três áreas, uma para cada entidade do CRUD:

### 1. Bairros
- **Cadastro:** nome do bairro e RPA (Região Político-Administrativa, de 1 a 6).
- **Listagem:** todos os bairros em ordem alfabética.
- **Edição e exclusão:** alteração de dados e remoção, protegida pelas chaves estrangeiras do banco.

### 2. Células Geográficas
- **Cadastro:** bairro (select carregado do banco), coordenadas, classe de risco, impermeabilização, declividade e fator geográfico (FG).
- **Listagem com JOIN:** exibe o **nome do bairro**, e não o ID.
- **Restrições aplicadas:** coordenadas únicas, faixas válidas para cada indicador e classe de risco limitada a baixo, médio, alto ou crítico.

### 3. Abrigos
- **Cadastro:** bairro (select carregado do banco), nome, endereço, coordenadas e capacidade.
- **Listagem com JOIN:** exibe o **nome do bairro** de cada abrigo.
- **Restrição aplicada:** capacidade sempre maior que zero.

---

## 🗄️ Relacionamentos do Banco

```
BAIRRO (1) ──< CELULA_GEOGRAFICA (N)
BAIRRO (1) ──< ABRIGO (N)
```

Tanto `celula_geografica` quanto `abrigo` possuem chave estrangeira `id_bairro` para `bairro`.

---

## ⚠️ Tratamento de Restrições

Quando uma operação viola uma regra do banco, a aplicação mostra uma mensagem clara em vez de quebrar:

| Situação | Restrição | Mensagem ao usuário |
|---|---|---|
| Excluir um bairro que possui células ou abrigos | Chave estrangeira | Existem registros dependentes deste bairro |
| Deixar um campo obrigatório vazio | NOT NULL | O campo é obrigatório |
| Repetir nome de bairro ou coordenadas de célula | UNIQUE | Já existe um registro com esse valor |
| RPA fora de 1–6, FG fora de 0–1, etc. | CHECK | Valor fora do permitido pelo banco |

---

## 🛠️ Tecnologias

- **JavaScript** (puro, sem framework)
- **HTML e CSS**
- **Supabase** (PostgreSQL) com a biblioteca oficial `@supabase/supabase-js`

---

## 📁 Estrutura do Projeto

```
iris-guard-crud/
├── index.html   # estrutura da página
├── style.css    # estilos (tema escuro/claro)
├── app.js       # lógica do CRUD e conexão com o Supabase
└── README.md
```

---

## ▶️ Como Rodar

1. Clone o repositório ou baixe os arquivos (`index.html`, `style.css` e `app.js` devem ficar na mesma pasta).
2. Abra o arquivo no navegador (ou use a extensão **Live Server** do VS Code).
3. O app já se conecta ao banco do grupo no Supabase.

> Se o projeto do Supabase estiver pausado por inatividade, reative-o no painel antes de usar.

---

## 👥 Integrantes

| Integrante | Entidade |
|---|---|
| David Lucas | Bairros |
| Vinicius Moura | Células Geográficas |
| Rafael Silva | Abrigos |

**Disciplina:** Banco de Dados — UNICAP | Sistemas para Internet
