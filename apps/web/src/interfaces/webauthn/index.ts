import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";

import {
  IWebAuthnService,
  WebAuthnAuthenticateWithPasskeyInput,
  WebAuthnAuthenticateWithPasskeyResult,
  WebAuthnCreatePasskeyInput,
  WebAuthnCreatePasskeyResult,
} from "./types";

export class WebAuthnService implements IWebAuthnService {
  private webAuthnClient: {
    startRegistration: typeof startRegistration;
    startAuthentication: typeof startAuthentication;
  };

  constructor(webAuthn?: {
    startRegistration: typeof startRegistration;
    startAuthentication: typeof startAuthentication;
  }) {
    this.webAuthnClient = webAuthn || {
      startRegistration,
      startAuthentication,
    };
  }

  /**
   * Checks if the browser supports WebAuthn.
   * If the browser does not support WebAuthn, an error is thrown.
   */
  checkAvailability(): void {
    if (!browserSupportsWebAuthn()) {
      throw new Error("WebAuthn not supported");
    }
  }

  /**
   * Initiates the passkey registration flow using WebAuthn.
   * The {@link WebAuthnCreatePasskeyInput} is used to construct the `PublicKeyCredentialCreationOptions` object
   * which will be passed to the `startRegistration` method.
   *
   * @param input The options which will be used to construct the `PublicKeyCredentialCreationOptions` object.
   *
   * @returns A promise that resolves with the raw response from the registration flow and the credentialId.
   * If the registration fails, the promise will be rejected with an error.
   */
  async createPasskey(
    input: WebAuthnCreatePasskeyInput
  ): Promise<WebAuthnCreatePasskeyResult> {
    this.checkAvailability();

    const rawResponse = await this.webAuthnClient.startRegistration({
      optionsJSON: input.optionsJSON,
    });

    const result = {
      rawResponse,
      credentialId: rawResponse.id,
    };

    return result;
  }

  /**
   * Authenticates a user using a WebAuthn passkey.
   * The {@link WebAuthnAuthenticateWithPasskeyInput} provides the necessary options for the authentication process.
   *
   * @param input The options which will be used to construct the `PublicKeyCredentialRequestOptions` object.
   *
   * @returns A promise that resolves with the raw response and authentication details.
   * If the authentication fails, the promise will be rejected with an error.
   */
  async authenticateWithPasskey(
    input: WebAuthnAuthenticateWithPasskeyInput
  ): Promise<WebAuthnAuthenticateWithPasskeyResult> {
    this.checkAvailability();

    const rawResponse = await startAuthentication({
      optionsJSON: input.optionsJSON,
    });

    const result = {
      rawResponse,
      clientDataJSON: rawResponse.response.clientDataJSON,
      authenticatorData: rawResponse.response.authenticatorData,
      signature: rawResponse.response.signature,
    };

    return result;
  }
}

const webauthnService = new WebAuthnService();

export { webauthnService };
