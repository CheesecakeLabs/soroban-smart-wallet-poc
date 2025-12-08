import {
  AuthenticationExtensionsClientInputs,
  AuthenticatorTransportFuture,
  Base64URLString,
} from "@simplewebauthn/server";

import { Passkey } from "../../../entities/passkey.entity";
import { User } from "../../../entities/user.entity";
import { WebauthnChallengeStoreState } from "../../../interfaces/webauthn-challenge/types";

export interface IWebAuthnAuthentication {
  generateOptions(
    input: WebAuthnAuthenticationGenerateOptionsInput
  ): Promise<string>;
  complete(
    input: WebAuthnAuthenticationCompleteInput
  ): Promise<WebAuthnAuthenticationCompleteResult>;
}

type AuthenticationHandleType = "raw" | "standard";

export type WebAuthnAuthenticationOptions = {
  rpID: string;
  allowCredentials?: {
    id: Base64URLString;
    transports?: AuthenticatorTransportFuture[];
  }[];
  challenge?: string | Uint8Array<ArrayBuffer>;
  timeout?: number;
  userVerification?: "required" | "preferred" | "discouraged";
  extensions?: AuthenticationExtensionsClientInputs;
};

export type UserWithPasskeys = User & {
  passkeys: Passkey[];
};

export type WebAuthnAuthenticationGenerateOptionsInput = {
  type: AuthenticationHandleType;
  user: UserWithPasskeys;
  customChallenge?: string | Uint8Array<ArrayBufferLike>;
  customMetadata?: WebauthnChallengeStoreState["metadata"];
};

export type WebAuthnAuthenticationCompleteInput = {
  type: AuthenticationHandleType;
  user: UserWithPasskeys;
  authenticationResponseJSON: string;
};
export type WebAuthnAuthenticationCompleteResult =
  | {
      passkey: Passkey;
      clientDataJSON: Buffer;
      authenticatorData: Buffer;
      compactSignature: Buffer;
      customMetadata?: WebauthnChallengeStoreState["metadata"];
    }
  | false;
