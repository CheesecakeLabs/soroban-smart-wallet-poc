# Database Setup

This backend uses SQLite with TypeORM for database management.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run migrations to create the database schema:
```bash
npm run migration:run
```

This will create a `database.sqlite` file in the backend directory (or use the path specified in `DATABASE_PATH` environment variable).

## Database Schema

### Users Table
- `userId` (UUID, Primary Key)
- `email` (VARCHAR 255)
- `walletContractAddress` (VARCHAR 255, nullable)
- `createdAt` (DATETIME)
- `updatedAt` (DATETIME)

### Passkeys Table
- `credentialId` (VARCHAR 255, Primary Key)
- `credentialPublicKey` (BLOB)
- `credentialHexPublicKey` (VARCHAR)
- `webauthnUserId` (VARCHAR 255)
- `counter` (INTEGER)
- `label` (VARCHAR)
- `deviceType` (VARCHAR 32)
- `backedUp` (BOOLEAN)
- `transports` (VARCHAR 255, nullable)
- `user_id` (VARCHAR 36, Foreign Key to users.userId)
- `createdAt` (DATETIME)
- `updatedAt` (DATETIME)

## Migrations

### Run Migrations
```bash
npm run migration:run
```

### Revert Last Migration
```bash
npm run migration:revert
```

### Show Migration Status
```bash
npm run migration:show
```

## Repositories

### UserRepository

Class-based repository for user operations:

- `createUser(data: { email: string; walletContractAddress?: string }): Promise<User>`
- `readUser(userId: string): Promise<User | null>`
- `readUserByEmail(email: string): Promise<User | null>`
- `readUserByWalletAddress(walletContractAddress: string): Promise<User | null>`
- `updateUser(userId: string, data: Partial<{ email: string; walletContractAddress: string }>): Promise<User | null>`
- `deleteUser(userId: string): Promise<boolean>`
- `listUsers(): Promise<User[]>`

### PasskeyRepository

Class-based repository for passkey operations:

- `createPasskey(data: {...}): Promise<Passkey>`
- `readPasskey(credentialId: Base64URLString): Promise<Passkey | null>`
- `listPasskeysByUser(userId: string): Promise<Passkey[]>`
- `updatePasskey(credentialId: Base64URLString, data: Partial<{...}>): Promise<Passkey | null>`
- `deletePasskey(credentialId: Base64URLString): Promise<boolean>`
- `findPasskeyByWebauthnUserId(webauthnUserId: Base64URLString): Promise<Passkey | null>`

## Usage Example

```typescript
import { AppDataSource } from "./config/database";
import { UserRepository } from "./repositories/user.repository";
import { PasskeyRepository } from "./repositories/passkey.repository";

// Initialize database connection
await AppDataSource.initialize();

// Create repositories
const userRepo = new UserRepository(AppDataSource);
const passkeyRepo = new PasskeyRepository(AppDataSource);

// Create a user
const user = await userRepo.createUser({
  email: "user@example.com",
  walletContractAddress: "0x123..."
});

// Create a passkey
const passkey = await passkeyRepo.createPasskey({
  credentialId: "...",
  credentialPublicKey: Buffer.from([...]),
  webauthnUserId: "...",
  counter: 0,
  label: "My Device",
  deviceType: "singleDevice",
  backedUp: false,
  userId: user.userId
});

// List passkeys for a user
const passkeys = await passkeyRepo.listPasskeysByUser(user.userId);
```

## Environment Variables

- `DATABASE_PATH`: Path to the SQLite database file (default: `./database.sqlite`)
- `NODE_ENV`: Set to `development` to enable SQL query logging

