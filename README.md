# Pede Aí

[![CI](https://github.com/dcamargoo/pede-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/dcamargoo/pede-ai/actions/workflows/ci.yml)

API REST para gerenciar pedidos de delivery de um único restaurante, desenvolvida com **Java 21** e **Spring Boot 4**, junto com uma interface web simples (HTML, CSS e JavaScript puro) para usar o sistema pelo navegador.

**Teste online:**

- [Site no Render](https://pede-ai-u4pm.onrender.com/) (interface web)
- [Swagger UI no Render](https://pede-ai-u4pm.onrender.com/swagger-ui.html) (documentação da API)

Não sabe por onde começar? Veja o [passo a passo de como usar o site](#como-usar-o-site-passo-a-passo).

> ⏳ O deploy usa o plano gratuito do Render. Se ninguém acessar por um tempo, a aplicação "dorme", e a primeira requisição pode levar cerca de 50 segundos para responder. Depois disso ela responde normalmente. O banco de dados gratuito também é apagado depois de 30 dias.

## Sobre o projeto

Restaurantes pequenos costumam receber pedidos por mensagem. O cardápio fica desatualizado, o total é calculado na mão e ninguém sabe em que etapa cada pedido está.

O **Pede Aí** resolve isso centralizando o cardápio e os pedidos em uma API:

- O **cliente** consulta o cardápio, faz pedidos e acompanha ou cancela cada um deles.
- O **restaurante** gerencia as categorias e os itens do cardápio, e avança o status de cada pedido até a entrega.

**Exemplo:** Marina pede 2 hambúrgueres (R$ 32,00 cada) e 1 refrigerante (R$ 7,00). A API calcula o total de **R$ 71,00** e cria o pedido com o status `RECEIVED`. Depois, o restaurante muda o status para `IN_PREPARATION`, `OUT_FOR_DELIVERY` e, por fim, `DELIVERED`.

## Funcionalidades

- Cadastro de clientes e login com JWT
- Permissões por papel: cliente (`CUSTOMER`) e restaurante (`RESTAURANT`)
- Categorias do cardápio (criar, editar, remover e listar)
- Itens do cardápio (criar, editar, remover, filtrar por categoria e disponibilidade, marcar como indisponível)
- Pedidos (criar, listar com filtro por status, consultar detalhes, cancelar e avançar o status)
- Interface web para o cliente (cardápio, carrinho, meus pedidos) e para o restaurante (painel de pedidos e gerenciamento do cardápio)
- Limite de tentativas de login (5 por minuto por IP)
- Respostas de erro padronizadas
- Versionamento do banco de dados com Flyway
- Testes unitários e de integração

## Principais regras de negócio

| Regra | Descrição |
|---|---|
| Total calculado pela API | O cliente envia apenas os itens e as quantidades. Os preços e o total sempre vêm da API. |
| Preço congelado no pedido | O preço do item é copiado para o pedido no momento da compra. Mudanças posteriores no cardápio não alteram pedidos antigos. |
| Fluxo de status | `RECEIVED → IN_PREPARATION → OUT_FOR_DELIVERY → DELIVERED`. Não é possível pular nem voltar etapas. |
| Cancelamento | Um pedido só pode ser cancelado enquanto estiver com o status `RECEIVED`. |
| Itens indisponíveis | Um item indisponível não pode entrar em um pedido novo. |
| Remoção segura | Um item que já foi pedido não pode ser removido (apenas marcado como indisponível), e uma categoria que ainda tem itens não pode ser removida. |
| Dados únicos | O email do usuário e o nome da categoria são únicos. |
| Pedido do próprio cliente | O cliente do pedido vem do token, nunca do JSON. Cada cliente só vê e cancela os próprios pedidos. |

## Tecnologias

| Categoria | Tecnologia |
|---|---|
| Linguagem | Java 21 |
| Framework | Spring Boot 4 (Web MVC, Data JPA, Validation, Security) |
| Segurança | Spring Security, JWT (jjwt), BCrypt e Bucket4j |
| Banco de dados | PostgreSQL 16 |
| Migrations | Flyway |
| Interface web | HTML, CSS e JavaScript puro (sem frameworks), servidos pelo próprio Spring |
| Build | Maven |
| Testes | JUnit 5, Mockito, AssertJ, MockMvc, Testcontainers |
| Documentação | springdoc-openapi (Swagger UI) |
| Cobertura | JaCoCo |
| Contêineres | Docker e Docker Compose |
| CI/CD | GitHub Actions |
| Deploy | Render |
| Outros | Lombok, SLF4J / Logback |

## Arquitetura

O projeto é um **monolito** organizado em **camadas**:

```
Controller  →  Service  →  Repository  →  PostgreSQL
(HTTP)         (regras de    (acesso aos
                negócio)      dados)
```

```
src/main/java/io/github/dcamargoo/pede_ai
├── config       configuração do Spring Security e do BCrypt
├── controller   endpoints REST
├── service      regras de negócio
├── repository   repositories do Spring Data JPA
├── entity       entidades JPA
├── dto          records de requisição e de resposta
├── enums        Role, OrderStatus
├── exception    exceções personalizadas e tratamento global de erros
└── security     filtro JWT, geração do token e limite de tentativas de login
```

A interface web fica na pasta `static`, e o Spring entrega esses arquivos sozinho:

```
src/main/resources/static
├── index.html            cardápio e carrinho (cliente)
├── login.html            entrar e criar conta
├── pedidos.html          meus pedidos (cliente)
├── painel.html           pedidos do restaurante
├── cardapio-admin.html   gerenciar categorias e itens (restaurante)
├── css/style.css         estilos de todas as páginas
└── js
    ├── api.js            chamadas à API e sessão (token)
    ├── ui.js             funções usadas em várias páginas (menu, datas, preços)
    ├── cardapio.js       lógica do cardápio e do carrinho
    ├── login.js          lógica do login e do cadastro
    ├── pedidos.js        lógica de "meus pedidos"
    ├── painel.js         lógica do painel do restaurante
    └── cardapio-admin.js lógica do gerenciamento do cardápio
```

### Algumas decisões

- **DTOs como records do Java:** as entidades nunca são devolvidas pela API. Assim, dados sensíveis, como a senha do usuário, nunca saem da aplicação.
- **Tratamento global de erros:** um único `@RestControllerAdvice` transforma cada exceção no mesmo formato de erro, com o status HTTP correto.
- **Flyway + `ddl-auto: validate`:** o Flyway cria e altera o banco por meio de scripts SQL versionados. O Hibernate apenas valida se as entidades batem com as tabelas.
- **Relacionamentos `LAZY`:** os dados relacionados só são carregados quando são necessários.
- **O `PATCH /orders/{id}/advance` não recebe o novo status:** a API move o pedido para a próxima etapa, então é impossível pular etapas.
- **Senhas com BCrypt:** o banco guarda apenas o hash da senha, nunca a senha original.
- **Autenticação stateless com JWT:** o servidor não guarda sessão. Cada requisição envia o token no header `Authorization: Bearer <token>`.
- **Pedido de outro cliente devolve 404, e não 403:** assim a API não revela que o pedido existe.
- **Limite de tentativas de login:** cada IP pode tentar o login 5 vezes por minuto. Depois disso, a API devolve 429, o que dificulta ataques de força bruta.
- **N+1 resolvido com `@EntityGraph`:** como os relacionamentos são `LAZY`, listar o cardápio fazia 1 consulta para os itens e mais 1 para cada categoria, e buscar um pedido fazia uma consulta para cada item. Com o `@EntityGraph`, o Hibernate traz tudo junto em 1 consulta só (verificado no log do SQL).
- **Paginação nas listas de pedidos:** `GET /orders` e `GET /orders/me` devolvem páginas de 20 itens por padrão, do pedido mais novo para o mais antigo. O tamanho máximo é 100 (um valor maior é reduzido para 100) e um campo de ordenação inexistente devolve 400. A resposta usa um `PageResponseDTO` próprio, para o formato da API não depender do `Page` do Spring.
- **Interface web servida pelo próprio Spring:** os arquivos HTML, CSS e JS ficam em `static/` e vão dentro do mesmo `.jar` da API. Assim o site e a API têm o mesmo endereço, não precisa configurar CORS e não existe um segundo deploy.
- **Carrinho no navegador:** o backend não tem carrinho. A lista de itens fica no `localStorage` do navegador e só vira pedido quando o cliente clica em "Finalizar pedido" (um único `POST /orders`).
- **Validação nos dois lados:** o navegador avisa na hora (por exemplo, senha curta), mas quem realmente protege o sistema é o backend, porque a API pode ser chamada sem passar pelo site.
- **Datas em UTC:** a aplicação sempre trabalha em UTC e o site converte para o horário de quem está vendo. Por isso, no banco, os horários aparecem 3 horas à frente do horário de Brasília.
- **Idempotência na criação de pedidos:** o `POST /orders` aceita o header opcional `Idempotency-Key` (ex.: um UUID gerado pelo cliente). Se a mesma chave chegar de novo, a API devolve o pedido que já foi criado em vez de criar outro, o que protege contra duplo clique e retentativas. A chave é única por cliente (constraint `UNIQUE` no banco). Se duas requisições com a mesma chave chegarem ao mesmo tempo, o banco barra a segunda e a API devolve 409.

## Como executar

### Pré-requisitos

- Docker e Docker Compose (para rodar a aplicação com um comando só)
- Java 21 e PostgreSQL 16 (só se você quiser rodar sem o Docker)

O Docker também é necessário para os testes de integração, porque eles usam o Testcontainers.

### 1. Clone o repositório

```bash
git clone https://github.com/dcamargoo/pede-ai.git
cd pede-ai
```

### 2. Crie o arquivo `.env`

A aplicação não tem mais usuário, senha nem chave padrão no código, então essas variáveis precisam existir. Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Depois abra o `.env` e troque os valores:

- `DB_USERNAME` e `DB_PASSWORD`: usuário e senha do PostgreSQL. No Docker, o banco é criado com esses valores.
- `JWT_SECRET`: a chave que assina os tokens. Ela precisa estar em Base64, e dá para gerar uma assim:

```bash
openssl rand -base64 32
```

O `.env` está no `.gitignore`, então ele não vai para o GitHub.

### 3. Rode com Docker

```bash
docker compose up --build
```

Esse comando sobe a API e o PostgreSQL juntos. O Flyway cria as tabelas automaticamente ao iniciar. Quando o log mostrar que o Spring iniciou, abra o site em `http://localhost:8080` (a API fica em `http://localhost:8080/api/v1`).

O banco começa **sem categorias e sem itens**, então o cardápio aparece vazio. O [passo a passo](#como-usar-o-site-passo-a-passo) mostra como cadastrá-los.

Para parar, use `docker compose down`. Os dados do banco ficam guardados em um volume, então continuam lá na próxima vez. Para apagar tudo e começar do zero:

```bash
docker compose down -v
```

Se você mudar o usuário ou a senha no `.env` depois da primeira vez, rode o comando acima também. O PostgreSQL só cria o usuário quando o volume está vazio.

### Rodando sem Docker

Se preferir rodar pela IDE ou pelo terminal, você precisa de um PostgreSQL 16 instalado e de um banco criado com os mesmos valores do `.env`:

```sql
CREATE USER seu_usuario WITH PASSWORD 'sua_senha';
CREATE DATABASE pedeai OWNER seu_usuario;
```

Depois defina as três variáveis (no terminal com `export`, ou na configuração de execução da IDE) e rode:

```bash
export DB_USERNAME=seu_usuario
export DB_PASSWORD=sua_senha
export JWT_SECRET=sua_chave_em_base64
./mvnw spring-boot:run
```

Por padrão ele conecta em `localhost:5432`. Para usar outro endereço, defina também a variável `DB_URL`.

### 4. Usuário do restaurante

O Flyway cria um usuário do restaurante para testes locais:

| Email | Senha |
|---|---|
| `restaurante@pedeai.com` | `restaurante123` |

Os clientes são criados pelo `POST /api/v1/users`.

> ⚠️ A senha acima serve **apenas para desenvolvimento**. Em produção, use um `JWT_SECRET` só seu e troque a senha do restaurante.

### 5. Ver o banco no pgAdmin (opcional)

O banco do Docker Compose fica acessível na sua máquina, só para você, na porta `5433` (a `5432` costuma estar ocupada por um PostgreSQL instalado no sistema). No pgAdmin, clique com o botão direito em **Servers → Register → Server** e preencha:

| Campo | Valor |
|---|---|
| Name (aba General) | `Pede Aí (local)` |
| Host name/address (aba Connection) | `localhost` |
| Port | `5433` |
| Maintenance database | `pedeai` |
| Username e Password | `DB_USERNAME` e `DB_PASSWORD` do seu `.env` |

Depois abra `pedeai → Schemas → public → Tables`, clique com o botão direito em uma tabela e escolha **View/Edit Data → All Rows**. As tabelas são `tb_user`, `tb_category`, `tb_menu_item`, `tb_order` e `tb_order_item`.

> O pgAdmin serve para **olhar** os dados. Para criar itens e pedidos, use o site, porque ele passa pelas validações da API. Não altere a coluna de senha de `tb_user` à mão: ela guarda um hash BCrypt.

## Como usar o site (passo a passo)

O site é a forma mais fácil de usar o sistema. Ele tem dois tipos de usuário, e cada um vê um menu diferente.

**Endereço:** `http://localhost:8080` (rodando local) ou [pede-ai-u4pm.onrender.com](https://pede-ai-u4pm.onrender.com/) (online; a primeira visita pode demorar uns 50 segundos, porque o plano gratuito "dorme").

| Página | Quem usa | Para que serve |
|---|---|---|
| `/index.html` (Cardápio) | Cliente e visitante | Ver os itens, filtrar por categoria e montar o carrinho |
| `/login.html` (Entrar) | Todos | Entrar na conta ou criar uma conta de cliente |
| `/pedidos.html` (Meus pedidos) | Cliente | Acompanhar, ver os itens e cancelar pedidos |
| `/painel.html` (Painel) | Restaurante | Ver todos os pedidos e avançar o status |
| `/cardapio-admin.html` (Gerenciar cardápio) | Restaurante | Criar, editar e excluir categorias e itens |

### Passo 1: o restaurante monta o cardápio

Faça isso primeiro, porque o banco novo não tem nenhum item.

1. Abra `/login.html`.
2. No formulário **Entrar**, use `restaurante@pedeai.com` e `restaurante123`.
3. Você cai no **Painel**. No menu do topo, clique em **Gerenciar cardápio**.
4. Em **Nova categoria**, digite um nome (por exemplo, `Lanches`) e clique em **Adicionar categoria**. Repita para as outras (por exemplo, `Bebidas`).
5. Em **Novo item**, preencha nome, descrição (opcional), preço e escolha a categoria. Clique em **Adicionar item**.
6. Para mudar um item, clique em **Editar**, altere o que quiser e clique em **Salvar alterações**.
7. Para tirar um item do ar sem apagá-lo, clique em **Marcar indisponível**. Ele continua aparecendo no cardápio, mas ninguém consegue pedi-lo.
8. Clique em **Sair** quando terminar.

### Passo 2: o cliente faz um pedido

1. Abra `/login.html`. No formulário **Criar conta de cliente**, digite nome, email e uma senha com pelo menos 8 caracteres e clique em **Cadastrar**. O site já te leva para o cardápio, logado.
2. Escolha uma categoria (ou deixe em **Todos**) e clique em **Adicionar** nos itens que quiser. Clicar de novo no mesmo item aumenta a quantidade.
3. No quadro **Seu pedido**, use **+** e **−** para ajustar as quantidades. O total é atualizado na hora.
4. Se quiser, escreva uma observação (por exemplo, `Sem cebola`).
5. Clique em **Finalizar pedido**. Uma mensagem verde mostra o número do pedido.
6. Abra **Meus pedidos** para acompanhar. Clique em **Ver itens** para ver o detalhe.
7. Enquanto o status for **Recebido**, aparece o botão **Cancelar**. Depois que o restaurante começa o preparo, não dá mais para cancelar.

> Quem não está logado consegue ver o cardápio e montar o carrinho. Ao clicar em **Finalizar pedido**, o site pede o login, e o carrinho continua lá depois.

### Passo 3: o restaurante atende o pedido

1. Entre como restaurante. O **Painel** lista todos os pedidos, do mais novo para o mais antigo, com o nome do cliente.
2. Use o filtro **Status** para ver só uma etapa, e **Atualizar** para buscar pedidos novos.
3. Clique em **Ver itens** para ver o que foi pedido e as observações.
4. Clique no botão do pedido para avançar uma etapa por vez:

| Status do pedido | Botão que aparece | Próximo status |
|---|---|---|
| Recebido | Iniciar preparo | Em preparo |
| Em preparo | Saiu para entrega | Saiu para entrega |
| Saiu para entrega | Marcar como entregue | Entregue |

Pedidos **Entregues** ou **Cancelados** não têm mais botão.

5. O cliente vê o status novo em **Meus pedidos** ao recarregar a página.

### Dúvidas comuns

| O que aconteceu | Por que e o que fazer |
|---|---|
| O cardápio está vazio | O banco novo não tem itens. Siga o **Passo 1**. |
| "Não é possível remover uma categoria que possui itens" | Exclua ou mude os itens dessa categoria antes. |
| Não consigo excluir um item | Se ele já foi pedido, use **Marcar indisponível**. |
| O site voltou para a tela de login sozinho | O token vale 2 horas. Entre de novo. |
| "Muitas tentativas" no login | O limite é de 5 tentativas por minuto. Espere um pouco. |
| A senha do cadastro foi recusada | A senha precisa ter pelo menos 8 caracteres. |
| O restaurante não vê o cardápio de compra | De propósito. O restaurante só usa o Painel e o Gerenciar cardápio. |
| O carrinho sumiu depois de sair da conta | O carrinho é apagado ao clicar em **Sair**. |

## Testes

```bash
./mvnw verify
```

Esse comando roda todos os testes e gera o relatório de cobertura em `target/site/jacoco/index.html`.

| Tipo | Quantidade | O que testa |
|---|---|---|
| Unitários | 51 | As regras de negócio da camada de service, usando Mockito para isolar os repositories (inclui o teste que sobe o contexto do Spring) |
| Integração | 44 | O fluxo completo (HTTP → segurança → controller → service → banco) com MockMvc e um PostgreSQL real rodando no Docker via Testcontainers, incluindo a entrega das páginas do site sem token |

**Cobertura:** 93% das linhas e 97% dos branches no projeto todo, e 100% das linhas e dos branches na camada de service.

Escolhi o Testcontainers em vez de um banco em memória (como o H2) para que os testes rodem no mesmo banco usado pela aplicação.

## CI/CD e deploy

O fluxo de entrega é automático:

```
Pull request → CI (build e testes) → merge na main → Render builda o Docker e publica
```

- **CI:** o workflow [`ci.yml`](.github/workflows/ci.yml) roda no GitHub Actions a cada pull request e a cada push na `main`. Ele instala o Java 21 e executa `./mvnw verify`, o mesmo comando que roda os testes localmente.
- **Deploy:** o Render usa o `Dockerfile` do projeto para construir a imagem e só publica a nova versão depois que o CI passa.
- **Configuração:** o código só conhece os **nomes** das variáveis de ambiente (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET`). Os valores ficam no `.env` (local) ou no painel do Render (produção), então nenhum segredo vai para o repositório.
- **Banco:** em produção, o PostgreSQL é um serviço separado do Render. O `docker-compose.yaml` serve apenas para rodar tudo na sua máquina.

## Documentação com Swagger

Com a aplicação rodando, a documentação interativa da API fica em:

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Especificação OpenAPI (JSON): `http://localhost:8080/v3/api-docs`

Nela dá para ver todos os endpoints, os campos de cada requisição, as respostas possíveis (incluindo os erros) e testar tudo pelo navegador, sem precisar do Postman.

### Testando rotas protegidas

1. Abra o `POST /auth/login`, clique em **Try it out** e faça login (por exemplo, com o usuário do restaurante).
2. Copie o valor de `token` da resposta.
3. Clique no botão **Authorize**, no topo da página, e cole **só o token**, sem escrever `Bearer`.
4. Pronto: as próximas requisições já vão com o token.

> ⚠️ O Swagger fica ligado no deploy de propósito, para qualquer pessoa conseguir testar o projeto. Em um sistema real, considere desligá-lo com `springdoc.swagger-ui.enabled=false` e `springdoc.api-docs.enabled=false`, para não expor a documentação da API publicamente.

## Endpoints da API

Caminho base: `/api/v1`

As rotas protegidas precisam do header `Authorization: Bearer <token>`. O token é obtido no `POST /auth/login`.

| Método | Rota | Descrição | Acesso |
|---|---|---|---|
| POST | `/users` | Cadastrar um cliente | Público |
| POST | `/auth/login` | Fazer login e receber o token | Público |
| GET | `/users/me` | Consultar o usuário logado | Logado |
| GET | `/users/{id}` | Consultar um usuário | Restaurante |
| GET | `/categories` | Listar as categorias | Público |
| POST | `/categories` | Criar uma categoria | Restaurante |
| PUT | `/categories/{id}` | Editar uma categoria | Restaurante |
| DELETE | `/categories/{id}` | Remover uma categoria | Restaurante |
| GET | `/menu-items?categoryId=&available=` | Listar os itens do cardápio (filtros opcionais) | Público |
| GET | `/menu-items/{id}` | Consultar um item do cardápio | Público |
| POST | `/menu-items` | Criar um item do cardápio | Restaurante |
| PUT | `/menu-items/{id}` | Editar um item do cardápio | Restaurante |
| PATCH | `/menu-items/{id}/availability` | Alterar a disponibilidade de um item | Restaurante |
| DELETE | `/menu-items/{id}` | Remover um item do cardápio | Restaurante |
| POST | `/orders` | Fazer um pedido | Cliente |
| GET | `/orders/me?page=&size=` | Listar os pedidos do cliente logado (paginado) | Cliente |
| GET | `/orders?status=&page=&size=` | Listar todos os pedidos (filtro por status opcional, paginado) | Restaurante |
| GET | `/orders/{id}` | Consultar os detalhes de um pedido | Logado (o cliente só vê os próprios) |
| PATCH | `/orders/{id}/cancel` | Cancelar um pedido | Cliente (só os próprios) |
| PATCH | `/orders/{id}/advance` | Avançar o pedido para o próximo status | Restaurante |

### Exemplo: fazendo login

`POST /api/v1/auth/login`

```json
{
  "email": "marina@email.com",
  "password": "senha123"
}
```

Resposta `200 OK`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

O token vale por 2 horas.

### Exemplo: fazendo um pedido

`POST /api/v1/orders`, com o header `Authorization: Bearer <token>` de um cliente:

```json
{
  "notes": "Sem cebola",
  "items": [
    { "menuItemId": 1, "quantity": 2 },
    { "menuItemId": 3, "quantity": 1 }
  ]
}
```

Resposta `201 Created`:

```json
{
  "id": 1,
  "customerId": 1,
  "status": "RECEIVED",
  "total": 71.00,
  "notes": "Sem cebola",
  "createdAt": "2026-10-19T16:57:42",
  "updatedAt": "2026-10-19T16:57:42",
  "items": [
    { "menuItemId": 1, "name": "Hambúrguer", "quantity": 2, "unitPrice": 32.00, "subtotal": 64.00 },
    { "menuItemId": 3, "name": "Refrigerante", "quantity": 1, "unitPrice": 7.00, "subtotal": 7.00 }
  ]
}
```

### Formato de erro

Todos os erros devolvem a mesma estrutura. A lista `fields` só aparece nos erros de validação.

```json
{
  "status": 400,
  "error": "Dados inválidos",
  "message": "Um ou mais campos estão inválidos",
  "path": "/api/v1/users",
  "timestamp": "2026-10-19T16:28:27",
  "fields": [
    { "field": "password", "message": "A senha deve ter no mínimo 8 caracteres" }
  ]
}
```

| Status | Quando acontece |
|---|---|
| 400 | Dados inválidos na requisição ou JSON malformado |
| 401 | Login inválido, ou token ausente, inválido ou expirado |
| 403 | O usuário está logado, mas o papel dele não tem permissão para a rota |
| 404 | Recurso não encontrado |
| 409 | Conflito com dados existentes (ex.: email já cadastrado) |
| 422 | Regra de negócio violada (ex.: cancelar um pedido que já está em preparo) |
| 429 | Mais de 5 tentativas de login por minuto vindas do mesmo IP |
| 500 | Erro inesperado (os detalhes ficam apenas no log, nunca na resposta) |

## Roadmap

- [x] Documentação (regras de negócio, casos de uso e contrato da API)
- [x] Funcionalidades principais (usuários, categorias, itens do cardápio e pedidos)
- [x] Tratamento global de erros, logs e migrations com Flyway
- [x] Testes unitários e de integração com relatório de cobertura
- [x] Autenticação e autorização com Spring Security e JWT
- [x] Limite de tentativas de login (rate limiting)
- [x] Desempenho: correção de N+1 e paginação
- [x] Documentação com Swagger / OpenAPI
- [x] Idempotência na criação de pedidos
- [x] Docker e Docker Compose
- [x] CI com GitHub Actions
- [x] Deploy no Render
- [x] Interface web (cliente e restaurante)

## Autor

**Daniel Rubio Camargo**, formado em Ciência da Computação pela Universidade Presbiteriana Mackenzie
