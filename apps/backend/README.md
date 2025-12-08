# Backend Server

Express.js backend server for the Soroban Smart Wallet POC.

## Features

- WebAuthn registration and authentication flows
- Soroban smart contract interactions
- Smart wallet deployment via factory contract
- Token transfers with passkey signing

## Development

```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `PORT` environment variable).

## Build

```bash
npm run build
```

## Environment Variables

Create a `.env` file in this directory with the following variables:

```env
# Server Configuration
PORT=3000

# WebAuthn Configuration
WEBAUTHN_RP_NAME="Soroban Smart Wallet POC"
WEBAUTHN_RP_ORIGIN="http://localhost:5173"

# Stellar/Soroban Configuration
STELLAR_RPC_URL="https://soroban-testnet.stellar.org"
STELLAR_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
STELLAR_MAX_FEE="10000000"

# Wallet Configuration
# Secret key for the operations wallet (funds transactions)
OPEX_WALLET_SECRET_KEY="S..."

# Secret key, its public key is used for the recovery wallet
RECOVERY_WALLET_SECRET_KEY="S..."

# Contract IDs (deployed on testnet)
WALLET_FACTORY_CONTRACT_ID="C..."
NATIVE_TOKEN_CONTRACT_ID="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
```

### Variable Descriptions

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `WEBAUTHN_RP_NAME` | Display name shown during passkey registration |
| `WEBAUTHN_RP_ORIGIN` | Origin URL for WebAuthn validation (must match frontend URL) |
| `STELLAR_RPC_URL` | Soroban RPC endpoint URL |
| `STELLAR_NETWORK_PASSPHRASE` | Stellar network passphrase |
| `STELLAR_MAX_FEE` | Maximum fee for transactions (in stroops) |
| `OPEX_WALLET_SECRET_KEY` | Secret key of the wallet that pays for transactions |
| `RECOVERY_WALLET_SECRET_KEY` | Secret key, its public key is set as recovery signer on new wallets |
| `WALLET_FACTORY_CONTRACT_ID` | Deployed factory contract address |
| `NATIVE_TOKEN_CONTRACT_ID` | Native XLM token contract (SAC) address |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/create-wallet-options/:email` | Get WebAuthn registration options |
| POST | `/api/create-wallet` | Complete wallet creation |
| GET | `/api/sign-in-options/:email` | Get WebAuthn authentication options |
| POST | `/api/sign-in` | Complete sign in |
| GET | `/api/balance` | Get wallet balance |
| POST | `/api/fund-wallet` | Fund wallet from operations wallet |
| GET | `/api/transfer-options` | Get transfer signing options |
| POST | `/api/transfer` | Execute transfer |

## Database

Uses SQLite for storing user and passkey data. The database file (`database.sqlite`) is created automatically on first run.

See `DATABASE.md` for schema details.
