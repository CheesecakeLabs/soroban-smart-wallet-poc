# Smart Contracts

Soroban smart contracts for the Smart Wallet POC.

## Structure

- `factory/` - Factory contract for deploying new smart wallets
- `smart-wallet/` - WebAuthn-enabled smart wallet contract

## Prerequisites

- Rust (install via [rustup](https://rustup.rs/))
- Stellar CLI [stellar-cli](https://developers.stellar.org/docs/tools/cli/install-cli)

## Build

Build all contracts:

```bash
make build
```

Or build individually:

```bash
cd factory && make build
cd smart-wallet && make build
```

The compiled WASM files will be in `target/wasm32v1-none/release/`.

## Contracts Overview

### Factory Contract

Deploys new smart wallet instances with deterministic addresses based on a salt.

**Methods:**
- `deploy(salt, recovery_key, passkey_public_key)` - Deploy a new smart wallet

### Smart Wallet Contract

A smart contract wallet that supports WebAuthn signatures for authentication.

**Features:**
- WebAuthn/Passkey signature verification
- Recovery key support
- Token transfers via `__check_auth`

## Deployment

Deploy to testnet using Soroban CLI:

```bash
# Deploy factory contract
soroban contract deploy \
  --wasm target/wasm32v1-none/release/factory.wasm \
  --network testnet \
  --source <YOUR_SECRET_KEY>
```

## Testing

Run contract tests:

```bash
cargo test
```
