import type {
  Base64URLString,
  CredentialDeviceType,
} from "@simplewebauthn/server";

/**
 * Passkey entity structure matching SQLite schema
 *
 * SQLite table: passkeys
 * - credentialId: VARCHAR(255) PRIMARY KEY
 * - credentialPublicKey: BLOB NOT NULL
 * - credentialHexPublicKey: VARCHAR NOT NULL
 * - webauthnUserId: VARCHAR(255) NOT NULL
 * - counter: INTEGER NOT NULL
 * - label: VARCHAR NOT NULL
 * - deviceType: VARCHAR(32) NOT NULL
 * - backedUp: BOOLEAN NOT NULL
 * - transports: VARCHAR(255) NULL (CSV string: "ble,cable,hybrid,internal,nfc,smart-card,usb")
 * - user_id: VARCHAR(36) NOT NULL (Foreign Key to users.userId, CASCADE DELETE)
 * - createdAt: DATETIME DEFAULT CURRENT_TIMESTAMP
 * - updatedAt: DATETIME DEFAULT CURRENT_TIMESTAMP
 *
 * Index: IDX_passkeys_webauthnUserId_user on (webauthnUserId, user_id)
 */
export interface Passkey {
  /** Primary key - Base64URL encoded credential ID */
  credentialId: Base64URLString;

  /** Public key stored as BLOB (Buffer in Node.js) */
  credentialPublicKey: Buffer | Uint8Array;

  /** Hex representation of the public key */
  credentialHexPublicKey: string;

  /** WebAuthn user ID (Base64URL encoded) */
  webauthnUserId: Base64URLString;

  /** Signature counter for replay attack prevention */
  counter: number;

  /** Human-readable label for the passkey */
  label: string;

  /** Device type: "singleDevice" or "multiDevice" */
  deviceType: CredentialDeviceType;

  /** Whether the credential is backed up */
  backedUp: boolean;

  /**
   * Transport methods as CSV string
   * Example: "ble,cable,hybrid,internal,nfc,smart-card,usb"
   */
  transports?: string | null;

  /** Foreign key reference to users.userId */
  userId: string;

  /** Timestamp when the record was created */
  createdAt: Date | string;

  /** Timestamp when the record was last updated */
  updatedAt: Date | string;
}
