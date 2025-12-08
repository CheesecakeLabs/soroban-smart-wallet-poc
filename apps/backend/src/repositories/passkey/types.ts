import type {
  Base64URLString,
  CredentialDeviceType,
} from "@simplewebauthn/server";

/**
 * Passkey creation data (without auto-generated fields)
 */
export interface CreatePasskeyData {
  credentialId: Base64URLString;
  credentialPublicKey: Buffer | Uint8Array;
  credentialHexPublicKey: string;
  webauthnUserId: Base64URLString;
  counter: number;
  label: string;
  deviceType: CredentialDeviceType;
  backedUp: boolean;
  transports?: string | null;
  userId: string;
}

/**
 * Passkey update data (all fields optional except credentialId for identification)
 */
export interface UpdatePasskeyData {
  counter?: number;
  label?: string;
  backedUp?: boolean;
  transports?: string | null;
}
