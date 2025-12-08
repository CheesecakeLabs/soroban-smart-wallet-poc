import type { Base64URLString } from "@simplewebauthn/server";

import { getDatabase } from "../../config/database";
import type { Passkey } from "../../entities/passkey.entity";
import type { CreatePasskeyData, UpdatePasskeyData } from "./types";

export class PasskeyRepository {
  private db = getDatabase();

  /**
   * Create a new passkey
   */
  async createPasskey(data: CreatePasskeyData): Promise<Passkey> {
    const now = new Date().toISOString();
    const publicKeyBuffer = Buffer.from(data.credentialPublicKey);

    this.db
      .prepare(
        `INSERT INTO passkeys (
          credentialId, credentialPublicKey, credentialHexPublicKey,
          webauthnUserId, counter, label, deviceType, backedUp,
          transports, user_id, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.credentialId,
        publicKeyBuffer,
        data.credentialHexPublicKey,
        data.webauthnUserId,
        data.counter,
        data.label,
        data.deviceType,
        data.backedUp ? 1 : 0,
        data.transports || null,
        data.userId,
        now,
        now
      );

    const passkey = await this.readPasskey(data.credentialId);
    if (!passkey) {
      throw new Error("Failed to create passkey");
    }
    return passkey;
  }

  /**
   * Read a passkey by credential ID
   */
  async readPasskey(credentialId: Base64URLString): Promise<Passkey> {
    const row = this.db
      .prepare("SELECT * FROM passkeys WHERE credentialId = ?")
      .get(credentialId) as any;

    if (!row) {
      throw new Error(`Passkey not found for credential ID: ${credentialId}`);
    }

    return {
      credentialId: row.credentialId,
      credentialPublicKey: row.credentialPublicKey as Buffer,
      credentialHexPublicKey: row.credentialHexPublicKey,
      webauthnUserId: row.webauthnUserId,
      counter: row.counter,
      label: row.label,
      deviceType: row.deviceType,
      backedUp: row.backedUp === 1,
      transports: row.transports,
      userId: row.user_id,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * List passkeys by user ID
   */
  async listPasskeysByUser(userId: string): Promise<Passkey[]> {
    const rows = this.db
      .prepare(
        "SELECT * FROM passkeys WHERE user_id = ? ORDER BY createdAt DESC"
      )
      .all(userId) as any[];

    return rows.map((row) => ({
      credentialId: row.credentialId,
      credentialPublicKey: row.credentialPublicKey as Buffer,
      credentialHexPublicKey: row.credentialHexPublicKey,
      webauthnUserId: row.webauthnUserId,
      counter: row.counter,
      label: row.label,
      deviceType: row.deviceType,
      backedUp: row.backedUp === 1,
      transports: row.transports,
      userId: row.user_id,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  /**
   * Update a passkey
   */
  async updatePasskey(
    credentialId: Base64URLString,
    data: UpdatePasskeyData
  ): Promise<Passkey> {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.counter !== undefined) {
      updates.push("counter = ?");
      values.push(data.counter);
    }

    if (data.label !== undefined) {
      updates.push("label = ?");
      values.push(data.label);
    }

    if (data.backedUp !== undefined) {
      updates.push("backedUp = ?");
      values.push(data.backedUp ? 1 : 0);
    }

    if (data.transports !== undefined) {
      updates.push("transports = ?");
      values.push(data.transports);
    }

    if (updates.length === 0) {
      return this.readPasskey(credentialId);
    }

    updates.push("updatedAt = ?");
    values.push(new Date().toISOString());
    values.push(credentialId);

    this.db
      .prepare(
        `UPDATE passkeys SET ${updates.join(", ")} WHERE credentialId = ?`
      )
      .run(...values);

    return this.readPasskey(credentialId);
  }

  /**
   * Delete a passkey
   */
  async deletePasskey(credentialId: Base64URLString): Promise<boolean> {
    const result = this.db
      .prepare("DELETE FROM passkeys WHERE credentialId = ?")
      .run(credentialId);

    return result.changes > 0;
  }

  /**
   * Delete multiple passkeys by credential IDs
   */
  async deletePasskeys(credentialIds: Base64URLString[]): Promise<number> {
    if (credentialIds.length === 0) {
      return 0;
    }

    const placeholders = credentialIds.map(() => "?").join(",");
    const result = this.db
      .prepare(`DELETE FROM passkeys WHERE credentialId IN (${placeholders})`)
      .run(...credentialIds);

    return result.changes;
  }

  /**
   * Find passkey by webauthnUserId
   */
  async findPasskeyByWebauthnUserId(
    webauthnUserId: Base64URLString
  ): Promise<Passkey | null> {
    const row = this.db
      .prepare("SELECT * FROM passkeys WHERE webauthnUserId = ?")
      .get(webauthnUserId) as any;

    if (!row) {
      return null;
    }

    return {
      credentialId: row.credentialId,
      credentialPublicKey: row.credentialPublicKey as Buffer,
      credentialHexPublicKey: row.credentialHexPublicKey,
      webauthnUserId: row.webauthnUserId,
      counter: row.counter,
      label: row.label,
      deviceType: row.deviceType,
      backedUp: row.backedUp === 1,
      transports: row.transports,
      userId: row.user_id,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
