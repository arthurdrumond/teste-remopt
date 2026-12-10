# Mercado Online

Um pequeno mercado online: você vê os produtos, monta um carrinho, finaliza a
compra e depois consulta o histórico. Por trás disso tem uma API em Express,
um banco Postgres e um frontend em Next.js, e tudo sobe com um único comando.

Escrevi este README pensando em quem vai avaliar o projeto: primeiro como
rodar, depois como a API funciona e, no fim, as decisões que tomei e por quê.

## Tecnologias

| Camada   | Tecnologia                                             |
| -------- | ------------------------------------------------------ |
| Frontend | Next.js 14, React 18, TypeScript, MUI 5, Redux Toolkit |
| API      | Node.js, TypeScript, Express 5                         |
| Banco    | PostgreSQL 16, acessado com Sequelize 6                |
| Testes   | Vitest e Supertest                                     |
| Ambiente | Docker e Docker Compose                                |

## Pré-requisitos

- Docker com Compose V2 (sintaxe `docker compose ...`, incluída no Docker
  Desktop recente e em qualquer distribuição com o plugin `docker-compose-plugin`).
- As portas `3000`, `3333` e `5432` livres no host. Se alguma estiver ocupada,
  dá para trocar sem editar nada: veja
  [Se alguma porta estiver ocupada](#se-alguma-porta-estiver-ocupada).

## Como rodar

Na raiz do repositório:

```bash
docker compose up --build
```

Quando terminar de subir:

| O quê | Onde                    |
| ----- | ----------------------- |
| Tela  | <http://localhost:3000> |
| API   | <http://localhost:3333> |
| Banco | `localhost:5432`        |

Você não precisa instalar nada além do Docker nem criar o banco. Na primeira
subida a API cria as tabelas e cadastra 12 produtos de exemplo, com estoques
variados. Dois deles já vêm esgotados (`Café 500g` e `Biscoito Recheado`), para
dar para ver na tela como fica um produto indisponível.

Para começar do zero (apagando o volume com os dados):

```bash
docker compose down -v
```

Se quiser só confirmar que a API está no ar:

```bash
curl http://localhost:3333/products
```

### Se alguma porta estiver ocupada

As portas 3000, 3333 e 5432 são só o padrão. Dá para trocar qualquer uma na
hora de subir:

```bash
WEB_PORT=3001 API_PORT=3334 DB_PORT=5433 docker compose up --build
```

A tela passa a chamar a API na porta que você escolher em `API_PORT`.

### Rodando a API fora do Docker

Com o banco no ar (`docker compose up db`):

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Se você trocou o `DB_PORT`, ajuste a porta no `.env`.

## Telas

### Lista de produtos

<img width="1904" height="887" alt="Screenshot from 2026-12-10 10-31-18" src="https://github.com/user-attachments/assets/9b6664f2-43cd-433f-bb38-d0004d1b287f" />

### Histórico de compras

<img width="1904" height="887" alt="Screenshot from 2026-12-10 10-31-26" src="https://github.com/user-attachments/assets/7fbbfb50-b4dc-460e-b7aa-bcd707580ad4" />


## Como rodar os testes

```bash
docker compose --profile test run --rm test
```

Esse comando sobe um Postgres separado, só para os testes, e roda a suíte
contra ele. Seus dados do banco principal não são tocados.

### O que os testes cobrem

A suíte tem 25 testes em três arquivos (`checkout`, `products`, `purchases`):

- uma compra que dá certo, registra a compra e baixa o estoque;
- uma compra recusada por falta de estoque, que não deixa nenhum rastro no
  banco;
- dados inválidos: carrinho vazio, quantidade zero ou negativa, corpo mal
  formado, JSON quebrado e produto que não existe;
- a soma em centavos sem erro de arredondamento (`0,10 + 0,20 = 0,30`);
- o mesmo produto repetido no carrinho, que vira um item só;
- duas pessoas comprando a última unidade ao mesmo tempo: uma consegue, a
  outra recebe 409;
- a trava do banco que impede estoque negativo;
- o histórico mantendo o preço e o nome do produto da hora da compra, mesmo
  que o produto mude depois;
- a busca tratando `%` e `_` como texto, e os limites da paginação.

## Verificação de tipos e lint

A partir da raiz do repositório:

```bash
(cd backend && npm run typecheck)
(cd frontend && npm run typecheck && npm run lint)
```

## Estrutura do repositório

```
backend/
  src/
    routes/       products, checkout, purchases
    models/       Product, Purchase, PurchaseItem
    db/           constraint CHECK (stock >= 0)
    config/       conexão com o Postgres
    categories.ts lista fechada de categorias
    seed.ts       produtos iniciais (só se o banco estiver vazio)
    errors.ts     AppError + middleware de erros em app.ts
    app.ts        Express, rotas, 404 e tratamento de erros
    server.ts     sync() + seed + escuta na porta
  tests/          checkout, products, purchases, helpers
frontend/
  src/
    pages/        index (loja) e purchases (histórico)
    store/        cartSlice + CartPersistence (localStorage)
    hooks/        useCart
    components/   ProductGrid, ProductCard, CartPanel, Navbar, CategoryIcon
    lib/          api, types e formatação de dinheiro
    theme.ts      paleta MUI
docker-compose.yml
```

## Rotas da API

Todo valor em dinheiro é um número inteiro em centavos: `2990` quer dizer
R$ 29,90.

### `GET /products`

Lista os produtos.

| Parâmetro  | Tipo   | Padrão | Para que serve                               |
| ---------- | ------ | ------ | -------------------------------------------- |
| `search`   | string | —      | Filtra pelo nome, sem ligar para maiúsculas  |
| `page`     | number | `1`    | Página                                       |
| `pageSize` | number | `50`   | Itens por página, no máximo 100              |

Se algum parâmetro vier errado, como uma `page` que não é número ou um
`pageSize` acima de 100, a API responde `400` dizendo qual foi o problema.

```json
[
  { "id": 1, "name": "Arroz 5kg", "category": "graos", "priceCents": 2990, "stock": 12, "available": true },
  { "id": 3, "name": "Café 500g", "category": "matinais", "priceCents": 1850, "stock": 0, "available": false }
]
```

### `POST /checkout`

Finaliza a compra. O corpo leva só o id e a quantidade de cada produto. O
preço e o total quem calcula é o servidor, a partir do banco.

```json
{ "items": [{ "productId": 1, "quantity": 2 }] }
```

Deu certo, `201 Created`:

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

Dados inválidos, `400 Bad Request`. A mensagem diz o que está errado:

```json
{ "error": "Dados inválidos: A quantidade deve ser maior que zero" }
```

Faltou estoque, `409 Conflict`. A resposta diz qual produto faltou e quanto
tinha disponível:

```json
{
  "error": "Estoque insuficiente para \"Café 500g\"",
  "productId": 3,
  "requested": 2,
  "available": 1
}
```

### `GET /purchases`

O histórico de compras, da mais recente para a mais antiga. Preço e nome de
cada item são os da hora da compra, não os atuais.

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

### Rotas desconhecidas

Qualquer outra rota responde `404` com `{ "error": "Rota não encontrada" }`.

## Decisões e por quê

### A compra

**Dinheiro sempre em centavos.** Preço, subtotal e total são inteiros do banco
até a tela. Como não existe número quebrado em lugar nenhum do caminho, não
tem como aparecer erro de arredondamento. Só na hora de exibir é que os
centavos viram reais.

**Quem define o preço é o servidor.** O checkout só recebe ids e quantidades.
Se o frontend mandasse o preço, bastaria editar a requisição para pagar menos.

**A compra guarda o que foi comprado.** Cada item salva o preço pago e o nome
do produto naquele momento. Se o produto mudar de preço ou de nome depois, o
histórico continua mostrando o que a pessoa de fato comprou.

**Tudo ou nada.** O checkout inteiro roda dentro de uma transação gerenciada
pelo Sequelize: se o código chega ao fim, ela confirma; se algo dá erro no
caminho, ela desfaz tudo. Além disso, eu confiro o carrinho inteiro antes de
escrever qualquer coisa. O rollback fica como rede de segurança, não como o
mecanismo principal.

**Duas compras ao mesmo tempo.** Esse foi o ponto em que mais pensei. Quando
uma compra começa, ela trava as linhas dos produtos do carrinho
(`SELECT ... FOR UPDATE`) até terminar. Assim, uma segunda compra do mesmo
produto espera a primeira acabar e já enxerga o estoque atualizado. Faço
isso numa consulta só, ordenada por id. A consulta única evita ir ao banco uma
vez por item. A ordem fixa evita um deadlock: sem ela, um carrinho com os
produtos 1 e 2 e outro com 2 e 1 poderiam ficar esperando um pelo outro para
sempre.

**Uma trava no próprio banco.** A tabela de produtos tem
`CHECK (stock >= 0)`. As validações do Sequelize só valem dentro da aplicação
e são puladas por um `UPDATE` direto. Com a regra no banco, estoque negativo
fica impossível, venha a escrita de onde vier.

**Produto repetido no carrinho.** Se o mesmo produto aparece duas vezes na
requisição, as quantidades são somadas antes de chegar ao banco. A compra fica
com um item por produto, e o estoque é conferido contra o total.

### O código do backend

- Erros tratados num lugar só. As rotas só lançam um `AppError` com o status
  e a mensagem, e um middleware transforma isso em resposta. O Express 5 já
  encaminha os erros das rotas assíncronas para esse middleware, então não
  precisei de `try/catch` em cada rota.
- `sync()` em vez de migrações. O enunciado permite um script de
  inicialização, e o `sync()` faz o `docker compose up` funcionar sem nenhum
  passo extra. Mas ele tem uma limitação que senti na prática: cria as tabelas
  que faltam, mas não altera as que já existem. Quando adicionei colunas novas,
  precisei ajustar meu banco de desenvolvimento à mão. Num projeto de verdade,
  isso pediria migrações versionadas.
- Testes contra um Postgres de verdade. O que mais importa testar aqui é
  "a compra recusada não mudou nada no banco" e "duas compras não vendem a mesma
  unidade". Com o banco simulado, nenhum dos dois testes provaria nada, porque a
  trava de linha e o `CHECK` só existem no Postgres.
- Categorias fixas. Cada produto tem uma categoria de uma lista fechada
  (grãos, bebidas, matinais, padaria e mercearia), validada pelo modelo. É isso
  que a tela usa para escolher o ícone do card. Tentar adivinhar o ícone pelo
  nome quebraria no primeiro produto novo.

### O frontend

- Carrinho no Redux Toolkit. As regras do carrinho, como não passar do
  estoque e somar um produto que já está lá, ficam nos reducers, que são funções
  puras e fáceis de testar. Os componentes não falam com o Redux diretamente:
  usam um hook `useCart()`. O store é criado uma vez por instância do app, para
  o servidor do Next.js nunca misturar o carrinho de duas pessoas.
- O carrinho sobrevive a um recarregamento. Ele é salvo no `localStorage`. A
  leitura só acontece depois que a página carrega no navegador, porque o
  servidor não tem acesso ao `localStorage` e as duas versões da página ficariam
  diferentes.
- O carrinho acompanha o estoque. Toda vez que a lista de produtos é
  recarregada, inclusive depois de uma compra recusada, o carrinho atualiza os
  produtos e reduz o que tiver passado do estoque. Assim ninguém fica preso a um
  limite antigo.
- A busca ignora respostas atrasadas. Se você digita rápido, a resposta de uma
  busca antiga pode chegar depois da nova. A tela descarta essas respostas
  velhas para não mostrar a lista errada.
- O endereço da API é o de quem abre a tela. Quem chama a API é o navegador,
  não o container do frontend. Por isso a tela aponta para
  `http://localhost:3333`, e não para o nome do serviço dentro da rede do Docker.

## Próximos passos

- **Paginação na tela.** A API já aceita `page` e `pageSize`, mas não devolve o
  total de produtos, e a tela não tem paginador.
- **Cadastro e edição de produtos**, a tela de administração opcional.
- **Migrações versionadas** no lugar do `sync()`.
- **Testes no frontend.**

## Uso de IA

Usei IA (Claude Code) como apoio em ambos backend e frontend.

A primeira foi revisão. Pedi uma leitura crítica da API que eu já tinha
escrito, e ela apontou o risco de deadlock ao travar os produtos na ordem em
que o cliente mandava, as consultas repetidas para cada item, o caso do mesmo
produto aparecendo duas vezes no carrinho e a troca do `try/catch` manual pela
transação gerenciada. Conferi cada ponto antes de aplicar. O deadlock e o
produto repetido viraram testes, e foi assim que validei a correção do problema apontado.

Numa segunda revisão, a IA me ajudou a achar um problema no histórico: o preço
já ficava gravado na compra, mas o nome vinha do produto atual, então renomear
um produto mudava compras antigas. Passei a gravar o nome junto com o preço e
escrevi um teste que renomeia o produto depois da compra.

A segunda situação foi escrever a parte mais repetitiva: boa parte dos casos de
teste e este README. Validei os testes rodando a suíte contra o Postgres do
Compose e, em alguns pontos, quebrando o código de propósito para ver o teste
falhar. Pedi a estrutura inicial deste README e realizei modificações que achei pertinentes. Por fim, a IA me auxiliou a realizar o web design da página, baseando-se nos fluxos de usuário que forneci de contexto

O que eu não deleguei foram as rotas e a parte de Docker. Os três roteadores
da API, o `Dockerfile` e o `docker-compose.yml` fui eu que escrevi; a IA só
passou por eles depois, nas revisões. As decisões de modelagem e a estratégia
de concorrência também são decisões minhas.
