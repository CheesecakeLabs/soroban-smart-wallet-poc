import crypto from "crypto";

import {
  IWebauthnChallengeService,
  WebauthnChallengeStoreState,
} from "./types";

/**
 * WebAuthn Challenge Service
 *
 * TODO: Replace in-memory Map with Redis for production use.
 * Current implementation uses an in-memory Map which:
 * - Does not persist across server restarts
 * - Does not work in distributed/multi-instance deployments
 * - Has no automatic expiration cleanup
 *
 * Redis would provide:
 * - Persistent storage across restarts
 * - Shared state across multiple server instances
 * - Built-in TTL/expiration support
 * - Better scalability for high-traffic scenarios
 */
export class WebAuthnChallengeService implements IWebauthnChallengeService {
  private store: Map<string, WebauthnChallengeStoreState>;

  constructor() {
    this.store = new Map();
  }

  createChallenge(): string {
    const challenge = crypto.randomBytes(32).toString("base64url");
    return challenge;
  }

  storeChallenge(
    identifier: string,
    challenge: string,
    ttlInSeconds?: number
  ): void {
    const ttlInMinutes = ttlInSeconds ? ttlInSeconds / 60 : 5;
    const expiresAt = Date.now() + ttlInMinutes * 60 * 1000;
    this.store.set(identifier, { challenge, expiresAt });
  }

  setMetadata(
    identifier: string,
    metadata: WebauthnChallengeStoreState["metadata"]
  ): void {
    const record = this.getChallenge(identifier);

    if (!record)
      throw Error(
        `${this.constructor.name}.setMetadata | Missing record for ${identifier}`
      );

    this.store.set(identifier, { ...record, metadata });
  }

  getChallenge(identifier: string): WebauthnChallengeStoreState | null {
    const record = this.store.get(identifier);

    if (!record) return null;

    if (record.expiresAt < Date.now()) {
      this.store.delete(identifier);
      return null;
    }

    return record;
  }

  deleteChallenge(identifier: string): void {
    this.store.delete(identifier);
  }
}
