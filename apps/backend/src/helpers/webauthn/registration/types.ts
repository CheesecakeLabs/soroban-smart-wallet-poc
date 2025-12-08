import { Passkey } from "../../../entities/passkey.entity";

export interface IWebAuthnRegistration {
  generateOptions(
    input: WebAuthnRegistrationGenerateOptionsInput
  ): Promise<string>;
  complete(
    input: WebAuthnRegistrationCompleteInput
  ): Promise<WebAuthnRegistrationCompleteResult>;
}

export type WebAuthnRegistrationGenerateOptionsInput = {
  userIdentifier: string;
  userPasskeys: Passkey[];
  device?: string;
};

export type WebAuthnRegistrationCompleteInput = {
  userIdentifier: string;
  userPasskeys: Passkey[];
  registrationResponseJSON: string;
};
export type WebAuthnRegistrationCompleteResult =
  | { newPasskey: Omit<Passkey, "userId" | "createdAt" | "updatedAt"> }
  | false;
