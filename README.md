# Soroban Smart Wallet POC

A monorepo proof of concept demonstrating WebAuthn-enabled Smart Wallets on the Stellar/Soroban blockchain.

## Overview

This project showcases how to build a smart wallet that uses passkeys (WebAuthn) for authentication and transaction signing, eliminating the need for traditional private key management.

## Structure

- `apps/backend` - Express.js backend server handling WebAuthn flows and Soroban interactions
- `apps/web` - React frontend application for wallet management
- `contracts/` - Soroban smart contracts (Factory and Smart Wallet)

## Prerequisites

### For Node.js Apps
- Node.js 24 LTS or higher
- npm 10.x or higher

### For Smart Contracts
- Rust (install via [rustup](https://rustup.rs/))
- Stellar CLI [stellar-cli](https://developers.stellar.org/docs/tools/cli/install-cli)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Build Smart Contracts

```bash
cd contracts
make build
```

### 3. Configure Environment

Copy the example environment file in the backend:
```bash
cp apps/backend/.env.example apps/backend/.env
```

Then update the values with your Stellar testnet configuration.

### 4. Run Development Servers

Run the backend server:
```bash
npm run dev:backend
```

Run the web application (in a separate terminal):
```bash
npm run dev:web
```

## Build

Build all applications:
```bash
npm run build
```

Build individual applications:
```bash
npm run build:backend
npm run build:web
```

## License

MIT
