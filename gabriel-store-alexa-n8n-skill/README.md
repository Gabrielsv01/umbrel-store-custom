# Alexa N8N Skill

Skill Alexa auto-hospedada (Express + ask-sdk) que recebe intents e repassa para um webhook do n8n.

## Estrutura

- `code/` código da aplicação + Dockerfile
- `docker-compose.yml` stack local
- `Makefile` comandos de build/run/push

## Configuração

Variáveis de ambiente:

- `PORT` (padrão: `3000`)
- `N8N_URL` (padrão: `http://10.0.0.214:5678/webhook/alexa-skill`)

## Rodar local (Node)

```bash
cd code
npm install
PORT=3000 N8N_URL='http://10.0.0.214:5678/webhook/alexa-skill' node index.js
```

## Rodar com Docker Compose

```bash
cd ~/umbrel/home/Documents/hermes-project/alexa-n8n-skill
make up
```

Ou:

```bash
docker compose up -d --build
```

Logs:

```bash
make logs
```

Parar:

```bash
make down
```

## Build / Push imagem

```bash
make build
make push VERSION=1.0.0
```

## Endpoint

- Skill: `POST /api/alexa`

## Modelo de interação (Alexa)

O arquivo `code/skill-model.json` é apenas um exemplo e não é lido pela aplicação.
Para usá-lo: Alexa Developer Console → Build → JSON Editor → cole o conteúdo, troque o
`invocationName` pelo nome da sua skill, salve e clique em **Build Model**.