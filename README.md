# Mercado Online

Mercado online com listagem de produtos, carrinho, finalização de compra e histórico.

## Tecnologias

| Camada   | Tecnologia                                      |
| -------- | ----------------------------------------------- |
| Frontend | Next.js 14, React 18, TypeScript, MUI 5, Redux Toolkit |
| API      | Node.js, TypeScript, Express 5                  |
| Banco    | PostgreSQL 16, acessado com Sequelize 6         |
| Testes   | Vitest e Supertest                              |
| Ambiente | Docker e Docker Compose                         |

## Como rodar

Na raiz do repositório:

```bash
docker compose up --build
```

| Serviço  | Endereço                |
| -------- | ----------------------- |
| Tela     | <http://localhost:3000> |
| API      | <http://localhost:3333> |
| Banco    | `localhost:5432`        |

Não é necessário rodar `npm install` nem criar o banco à mão. Na subida, a API
cria as tabelas, garante a constraint de estoque e, se a tabela de produtos
estiver vazia, insere 12 produtos de exemplo com estoques diferentes — dois
deles esgotados (`Café 500g` e `Biscoito Recheado`), para dar para testar a
regra de produto indisponível.

Para conferir rapidamente se subiu:

```bash
curl http://localhost:3333/products
```

## Como rodar os testes

Os testes rodam contra um Postgres de verdade, em um banco separado
(`mercado_test`), levantado por um profile próprio do Compose:

```bash
docker compose --profile test run --rm test
```

Para rodar fora do Docker é preciso ter um Postgres acessível e apontar
`TEST_DATABASE_URL` para um banco cujo nome termine em `_test`:

```bash
cd backend
TEST_DATABASE_URL=postgres://mercado:mercado@localhost:5432/mercado_test npm test
```

O helper de testes apaga todas as tabelas antes de cada caso, então ele se
recusa a rodar em um banco cujo nome não termine em `_test`. É uma trava
proposital: sem ela, um `DATABASE_URL` apontado para o banco de
desenvolvimento perderia os dados.

Também há uma verificação de tipos que cobre código e testes:

```bash
cd backend && npm run typecheck
```

### O que os testes cobrem

- compra com sucesso, que registra a compra e baixa o estoque;
- compra recusada por falta de estoque, que não altera nada no banco;
- dados inválidos: carrinho vazio, quantidade zero, quantidade negativa, corpo
  mal formado e produto inexistente;
- soma em centavos sem erro de arredondamento;
- o mesmo produto repetido no carrinho, que vira um único item;
- duas compras simultâneas da última unidade: uma passa, a outra recebe 409;
- a constraint do banco, que recusa deixar o estoque negativo.

## Rotas da API

Valores em dinheiro são sempre inteiros, em centavos (`2990` = R$ 29,90).

### `GET /products`

Lista os produtos.

| Query      | Tipo   | Padrão | Descrição                        |
| ---------- | ------ | ------ | -------------------------------- |
| `search`   | string | —      | Filtra por nome, sem diferenciar maiúsculas |
| `page`     | number | `1`    | Página                           |
| `pageSize` | number | `50`   | Itens por página, no máximo 100  |

Parâmetro inválido — `page` que não é número, `pageSize` acima de 100 —
responde `400` dizendo qual parâmetro está errado.

```json
[
  { "id": 1, "name": "Arroz 5kg", "category": "graos", "priceCents": 2990, "stock": 12, "available": true },
  { "id": 3, "name": "Café 500g", "category": "matinais", "priceCents": 1850, "stock": 0, "available": false }
]
```

### `POST /checkout`

Finaliza a compra. Recebe apenas os ids e as quantidades: preço e total são
lidos do banco, nunca do corpo da requisição.

```json
{ "items": [{ "productId": 1, "quantity": 2 }] }
```

`201 Created`:

```json
{
  "id": 1,
  "createdAt": "2026-12-09T12:00:00.000Z",
  "totalCents": 5980,
  "items": [
    {
      "productId": 1,
      "name": "Arroz 5kg",
      "quantity": 2,
      "unitPriceCents": 2990,
      "subtotalCents": 5980
    }
  ]
}
```

`400 Bad Request` — carrinho vazio, quantidade não positiva, corpo inválido ou
produto inexistente:

```json
{ "error": "Produto com id 99 não encontrado" }
```

`409 Conflict` — estoque insuficiente. A resposta diz qual produto faltou:

```json
{
  "error": "Estoque insuficiente para \"Café 500g\"",
  "productId": 3,
  "requested": 2,
  "available": 1
}
```

### `GET /purchases`

Histórico de compras, da mais recente para a mais antiga. `unitPriceCents` é o
preço no momento da compra, não o preço atual do produto.

```json
[
  {
    "id": 1,
    "createdAt": "2026-12-09T12:00:00.000Z",
    "totalCents": 5980,
    "items": [
      {
        "productId": 1,
        "name": "Arroz 5kg",
        "quantity": 2,
        "unitPriceCents": 2990,
        "subtotalCents": 5980
      }
    ]
  }
]
```

Qualquer outra rota responde `404` com `{ "error": "Rota não encontrada" }`.

## Decisões

**Dinheiro em centavos, como inteiro.** Preço, subtotal e total são `INTEGER`
no banco e `number` inteiro na API. Não existe float em nenhum ponto do
caminho, então `0,10 + 0,20` dá exatamente `0,30`. A formatação para reais fica
com quem exibe.

**O preço vem do banco.** O checkout recebe só `productId` e `quantity`. O
preço unitário é lido do produto dentro da transação, e o total é somado no
servidor. O cliente não consegue influenciar o valor da compra.

**Preço e nome gravados no item da compra.** `purchase_items` guarda o preço
pago (`unit_price_cents`) e o nome do produto no momento da compra
(`product_name`). Mudar o preço ou renomear um produto depois não reescreve o
histórico: a compra mostra o que foi de fato comprado.

**Tudo ou nada com transação gerenciada.** O checkout roda dentro de
`sequelize.transaction(async (t) => ...)`, que faz commit quando o callback
resolve e rollback quando ele lança. Não existe caminho de saída que deixe uma
compra parcial: qualquer erro, inclusive os de validação, desfaz tudo.

**Estoque sob concorrência.** Os produtos do carrinho são travados em uma única
consulta `SELECT ... FOR UPDATE`, ordenada por id. Travar em uma consulta só
evita o N+1 de uma consulta por item, e ordenar por id garante que duas compras
com os mesmos produtos peguem os locks na mesma ordem — sem isso, dois
carrinhos com os produtos 1 e 2 em ordens opostas podem se bloquear em
deadlock. Com as linhas travadas até o commit, o estoque lido na validação é o
mesmo que será decrementado.

**Validar tudo antes de escrever.** O carrinho inteiro é conferido antes do
primeiro `UPDATE`. O rollback continua lá como garantia, mas não é ele que
sustenta a regra de tudo ou nada no caminho normal.

**Constraint no banco como última linha de defesa.** `products` tem
`CHECK (stock >= 0)`. Os validadores do Sequelize rodam na aplicação e são
ignorados por `decrement()` e por qualquer `UPDATE` cru, então a constraint é o
que torna o estoque negativo impossível de fato. Ela é criada na subida, de
forma idempotente.

**Produto repetido no carrinho.** As quantidades do mesmo `productId` são
somadas na validação do corpo, antes de chegar ao banco. A compra fica com um
item por produto, e a conferência de estoque considera o total pedido.

**Erros em um lugar só.** As rotas lançam `AppError(status, mensagem)` e o
middleware de erro do Express traduz para a resposta. O Express 5 encaminha
promises rejeitadas dos handlers para esse middleware, então não existe
`try/catch` por rota nem wrapper de `async`.

**`sequelize.sync()` em vez de migrações.** Para um projeto deste tamanho, o
enunciado permite script de inicialização, e `sync()` deixa o `docker compose
up` funcionar sem passo extra. A limitação é real e consciente: `sync()` cria
tabelas que faltam, mas não altera tabelas existentes. Com o volume do Postgres
já criado, uma mudança de modelo não se propaga — em produção isso precisaria
de migrações versionadas.

**Testes contra Postgres de verdade.** O ponto central dos testes é "não
alterou nada no banco" e "duas compras simultâneas não vendem a mesma unidade".
Com o banco mockado, nenhuma das duas afirmações significaria nada: `FOR UPDATE`
e a constraint `CHECK` só existem no Postgres.

**Tipagem dos includes.** O histórico descreve o resultado do eager loading em
um único tipo, em vez de usar `any` em cada acesso de propriedade.

**Carrinho no Redux Toolkit.** O carrinho é um slice (`src/store/cartSlice.ts`)
e as regras dele — quantidade nunca acima do estoque, produto repetido somado
ao item existente — ficam nos reducers, que são funções puras e fáceis de
testar isoladamente. Total e contagem de itens são seletores memoizados, então
a barra de navegação e o painel do carrinho leem o mesmo valor em vez de cada
um recalcular. Os componentes não falam com o Redux diretamente: usam o hook
`useCart()`, que esconde `dispatch` e seletores. O store é criado uma vez por
instância do app, e não como singleton de módulo, para que o servidor do
Next.js nunca compartilhe estado entre requisições.

**Carrinho salvo no navegador.** O carrinho é gravado no `localStorage` e
sobrevive a um recarregamento da página. A leitura só acontece depois que a
página monta no navegador: o servidor sempre renderiza o carrinho vazio, e
ler antes disso faria o HTML do servidor e o do navegador divergirem.

**Carrinho sincronizado com o estoque.** Toda vez que a lista de produtos é
recarregada — depois de uma compra, inclusive uma recusada por falta de
estoque — o carrinho troca os produtos guardados pelos atuais e reduz as
quantidades que passaram do estoque. Assim o limite do carrinho nunca fica
preso a um estoque antigo.

**A URL da API é fixada no build.** O navegador é quem chama a API, então
`NEXT_PUBLIC_API_URL` aponta para `http://localhost:3333`, o endereço visto
da máquina de quem abre a tela, e não para o nome do serviço dentro da rede
do Docker.

**Categoria como lista fechada.** Cada produto tem uma `category` entre
`graos`, `bebidas`, `matinais`, `padaria` e `mercearia`, validada pelo modelo.
A tela usa a categoria para escolher o ícone do card, em vez de tentar
adivinhar pelo nome — adivinhar quebraria com qualquer produto novo. A lista
fica em `backend/src/categories.ts`; o rótulo em português e o ícone de cada
uma ficam no frontend, que é quem os exibe.

## O que ficou faltando

- **Paginação na tela.** `GET /products` aceita `page` e `pageSize`, mas
  devolve só o array, sem o total de registros, e a tela ainda não tem
  paginador.
- **Cadastro e edição de produtos**, a tela de administração opcional.
- **Migrações versionadas**, no lugar do `sync()`.
- **Testes de frontend.**

Com mais tempo, a ordem seria: testes de frontend, paginação completa,
migrações e, por último, a tela de administração.

## Uso de IA

Usei IA (Claude) como apoio em duas frentes.

A primeira foi revisão: pedi uma leitura crítica da API já escrita, o que
levantou o risco de deadlock ao travar as linhas na ordem em que o cliente
mandou, o N+1 de uma consulta por item, o caso do mesmo produto repetido no
carrinho e a troca do `try/catch` manual pela transação gerenciada. Cada ponto
eu conferi antes de aplicar — o de deadlock e o de produto repetido viraram
testes, que é como me convenci de que o problema era real e de que a correção
resolve.

Numa segunda revisão, a IA também me ajudou a encontrar um problema no
histórico: o preço já era gravado no item da compra, mas o nome era lido do
produto atual, então renomear um produto alterava compras antigas. Passei a
gravar o nome junto com o preço e cobri o caso com um teste que renomeia o
produto depois da compra.

A segunda foi escrever código repetitivo: a maior parte dos casos de teste e
este README. Os testes eu validei rodando a suíte contra o Postgres do Compose
e, em pontos específicos, quebrando o código de propósito para ver o teste
falhar — um teste que passa sem nunca ter falhado não prova nada.

O que não delegei: as rotas e a parte de Docker. Os três roteadores da API, o
`Dockerfile` e o `docker-compose.yml` fui eu que escrevi — a IA passou por eles
depois, na revisão descrita acima. Também são minhas as decisões de modelagem e
a estratégia de concorrência, descritas com o raciocínio que levou a cada uma, e
sei explicar por que cada alternativa foi descartada.
