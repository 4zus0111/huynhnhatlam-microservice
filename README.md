# Boarding House Management System

A Spring Boot microservices and Next.js project for managing boarding-house rooms, tenants, and rental contracts.

## Services

- Room Service: `http://localhost:8081`
- Tenant Service: `http://localhost:8082`
- Contract Service: `http://localhost:8083`
- Next.js dashboard: `http://localhost:3000`
- RabbitMQ Management: `http://localhost:15672`

See [Labs 1–4 guide](docs/LABS_01_04.md) for setup, database configuration, API routes, the synchronous contract flow, RabbitMQ topology, and Postman steps. Import [the Postman collection](docs/postman/bhms-labs.postman_collection.json) to exercise the flow.

The React dashboard reads these API URLs by default. They can be changed with `NEXT_PUBLIC_ROOM_API_URL`, `NEXT_PUBLIC_TENANT_API_URL`, and `NEXT_PUBLIC_CONTRACT_API_URL`.

## Frontend

```bash
cd frontend
npm ci
npm run dev
```

## Build backend services

Run each command from its service directory:

```bash
bash mvnw -B -DskipTests package
```

The local database and RabbitMQ compose file is `infra/docker-compose.lab.yml`. Never commit `infra/.env`; use `infra/.env.example` as a template.
