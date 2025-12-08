import { Passkey } from "./passkey.entity";

/**
 * User entity structure matching SQLite schema
 *
 * SQLite table: users
 * - userId: VARCHAR(36) PRIMARY KEY
 * - email: VARCHAR(255) NOT NULL
 * - walletContractAddress: VARCHAR(255) NULL
 * - createdAt: DATETIME DEFAULT CURRENT_TIMESTAMP
 * - updatedAt: DATETIME DEFAULT CURRENT_TIMESTAMP
 */
export interface User {
  /** Primary key - UUID string (36 characters) */
  userId: string;

  /** User email address */
  email: string;

  /** Wallet contract address */
  walletContractAddress?: string | null;

  /** Timestamp when the record was created */
  createdAt: Date | string;

  /** Timestamp when the record was last updated */
  updatedAt: Date | string;
}

export type UserWithPasskeys = User & {
  passkeys: Passkey[];
};
