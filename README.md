# Inventory (Node.js)

Demo de inventario. Migrado de SQLite en memoria a **PostgreSQL**, `PORT=80` por defecto, y configurado para Elastic Beanstalk / EC2.

## Requisitos
- Node 18+
- PostgreSQL 13+ (o Amazon RDS)
- Variables de entorno en `.env`

## Variables de entorno
PORT=80
PGHOST=<host>
PGPORT=5432
PGDATABASE=inventory
PGUSER=<usuario>
PGPASSWORD=<password>


## Instalación
```bash
npm install
node server.js
Endpoints
GET /api/products

GET /api/products/:id

POST /api/products

PUT /api/products/:id

DELETE /api/products/:id

GET /api/stats

yaml


---
