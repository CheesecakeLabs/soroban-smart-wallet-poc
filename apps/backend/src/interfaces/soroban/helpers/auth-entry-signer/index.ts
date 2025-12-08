import { authorizeEntry, hash, Keypair, xdr } from "@stellar/stellar-sdk";
import base64url from "base64url";
import { Buffer } from "buffer";

import {
  AuthorizeEntryWithKeypairInput,
  AuthorizeEntryWithWebAuthnInput,
  GenerateWebAuthnChallengeInput,
  IAuthEntrySignerHelper,
} from "./types";

export class AuthEntrySignerHelper implements IAuthEntrySignerHelper {
  /**
   * Generates a WebAuthn challenge for the given authorization entry.
   *
   * @param input - The input containing entry options.
   * @param input.entryOptions.unsignedEntry - The unsigned authorization entry.
   * @param input.entryOptions.validUntilLedgerSeq - The ledger sequence until which the signature is valid.
   * @param input.entryOptions.networkPassphrase - The network passphrase.
   * @returns A Promise that resolves to the WebAuthn challenge as a base64url string.
   * @throws An error if the challenge cannot be generated.
   */
  public async generateWebAuthnChallenge(
    input: GenerateWebAuthnChallengeInput
  ): Promise<string> {
    const {
      entryOptions: { unsignedEntry, validUntilLedgerSeq, networkPassphrase },
    } = input;

    const addressCredentials = unsignedEntry.credentials().address();

    const preimage = xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
      new xdr.HashIdPreimageSorobanAuthorization({
        networkId: hash(Buffer.from(networkPassphrase)),
        nonce: addressCredentials.nonce(),
        signatureExpirationLedger: validUntilLedgerSeq,
        invocation: unsignedEntry.rootInvocation(),
      })
    );
    const payload = hash(preimage.toXDR());

    return base64url(payload);
  }

  /**
   * Authorizes the given authorization entry with the given WebAuthn options.
   *
   * @param input - The input containing WebAuthn options and entry options.
   * @param input.webAuthnOptions - The options from WebAuthn startAuthentication response.
   * @param input.entryOptions.unsignedEntry - The unsigned authorization entry.
   * @param input.entryOptions.validUntilLedgerSeq - The ledger sequence until which the signature is valid.
   * @param input.entryOptions.networkPassphrase - The network passphrase.
   * @returns A Promise that resolves to the authorized Soroban authorization entry.
   * @throws An error if the entry cannot be authorized.
   */
  public async authorizeEntryWithWebAuthn(
    input: AuthorizeEntryWithWebAuthnInput
  ): Promise<xdr.SorobanAuthorizationEntry> {
    const {
      webAuthnOptions: { clientDataJSON, authenticatorData, signature },
      entryOptions: { unsignedEntry: entry, validUntilLedgerSeq },
    } = input;

    const addressCredentials = entry.credentials().address();

    addressCredentials.signature(
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("authenticator_data"),
          val: xdr.ScVal.scvBytes(Buffer.from(authenticatorData)),
        }),
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("client_data_json"),
          val: xdr.ScVal.scvBytes(Buffer.from(clientDataJSON)),
        }),
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("signature"),
          val: xdr.ScVal.scvBytes(Buffer.from(signature)),
        }),
      ])
    );
    addressCredentials.signatureExpirationLedger(validUntilLedgerSeq);

    return entry;
  }

  /**
   * Authorizes an entry using a keypair.
   *
   * @param input - The input containing keypair options and entry options.
   * @param input.keypairOptions.secret - The secret key for the keypair.
   * @param input.entryOptions.unsignedEntry - The unsigned authorization entry.
   * @param input.entryOptions.validUntilLedgerSeq - The ledger sequence until which the signature is valid.
   * @param input.entryOptions.networkPassphrase - The network passphrase.
   * @returns A Promise that resolves to the signed Soroban authorization entry.
   * @throws An error if the authorization process fails.
   */

  public async authorizeEntryWithKeypair(
    input: AuthorizeEntryWithKeypairInput
  ): Promise<xdr.SorobanAuthorizationEntry> {
    const {
      keypairOptions: { secret },
      entryOptions: { unsignedEntry, validUntilLedgerSeq, networkPassphrase },
    } = input;
    const keypair = Keypair.fromSecret(secret);

    const entry = await authorizeEntry(
      unsignedEntry,
      keypair,
      validUntilLedgerSeq,
      networkPassphrase
    );

    return entry;
  }
}
