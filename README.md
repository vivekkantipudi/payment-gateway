# Payment Gateway Setup Instructions

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (if running locally without Docker)
- PostgreSQL 15+ (if running locally without Docker)

## Project Structure

```
payment-gateway/
├── backend/                  # Node.js + Express API
│   ├── src/                  # Application source code
│   ├── init.sql              # Database schema and seed data
│   ├── package.json          # Node dependencies
│   └── Dockerfile            # Backend container script
├── frontend/                 # React + Vite Dashboard app
│   ├── src/                  # React source code
│   ├── package.json          # Node dependencies
│   ├── nginx.conf            # Nginx config for static serving
│   └── Dockerfile            # Frontend container script
├── checkout-page/            # React + Vite Checkout app
│   ├── src/                  # React source code
│   ├── package.json          # Node dependencies
│   ├── nginx.conf            # Nginx config for static serving
│   └── Dockerfile            # Checkout container script
├── docker-compose.yml        # Docker Compose config
├── .env.example              # Example environment variables
└── README.md                 # This file
```

## Running the Application

1. **Clone the repository** (or use the provided folder).
2. **Rename or copy `.env.example` to `.env`** and configure any necessary values (defaults will work fine for testing).
3. **Start all services**:

```bash
docker-compose up -d --build
```

### Services Available

- **API Backend**: http://localhost:8000
- **Merchant Dashboard**: http://localhost:3000
- **Checkout Page**: http://localhost:3001
- **PostgreSQL Database**: Port 5432

### Test Credentials

A test merchant is automatically seeded into the database on startup:

- **Email**: `test@example.com`
- **Password**: Any password (not validated for Deliverable 1)
- **API Key**: `key_test_abc123`
- **API Secret**: `secret_test_xyz789`

## API Endpoints

### 1. Health Check
`GET /health`

### 2. Create Order
`POST /api/v1/orders`
*Requires `X-Api-Key` and `X-Api-Secret` headers.*

### 3. Get Order
`GET /api/v1/orders/:order_id`
*Requires `X-Api-Key` and `X-Api-Secret` headers.*

### 4. Create Payment
`POST /api/v1/payments`
*Requires `X-Api-Key` and `X-Api-Secret` headers.*

### 5. Get Payment
`GET /api/v1/payments/:payment_id`
*Requires `X-Api-Key` and `X-Api-Secret` headers.*

### 6. Test Merchant Retrieval (Evaluation endpoint)
`GET /api/v1/test/merchant`

## Architecture Overview

The system is designed with a microservices-style architecture using three separate containers orchestrated by Docker Compose:

1. **Backend API**: A Node.js Express server that interfaces with a PostgreSQL database. It validates requests, enforces authentication via API keys, generates unique IDs, stores financial data, and simulates payment processing using the defined probabilities.
2. **Dashboard Frontend**: A React Single Page Application (SPA) built with Vite, utilizing Nginx for static serving. It communicates securely with the Backend API, providing merchants with analytics, credentials viewing, and transaction history. 
3. **Checkout Frontend**: A distinct React SPA (simulating a hosted payment page) that customers interact with. It strictly uses public endpoints to securely capture payment details without exposing merchant secrets.

### Data Flow
- Standard operations (orders/status) flow safely between the merchant's system and the authenticated endpoints on the Backend API.
- Customer payment flows originate from the Checkout Frontend and are orchestrated via separate public/restricted endpoints on the exact same Backend API infrastructure, validating against correct orders.
- PostgreSQL manages transactional consistency and relational data rules globally.
