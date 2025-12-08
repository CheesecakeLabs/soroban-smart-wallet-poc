import { Request, Response } from "express";

import { getUserWithPasskeysByEmail } from "../helpers/get-user-with-passkeys";
import WebAuthnAuthentication from "../helpers/webauthn/authentication";
import { IWebAuthnAuthentication } from "../helpers/webauthn/authentication/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class SignInOptionsEndpoint {
  private webauthnAuthenticationHelper: IWebAuthnAuthentication;
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;

  constructor(
    webauthnAuthenticationHelper?: IWebAuthnAuthentication,
    userRepository?: UserRepository,
    passkeyRepository?: PasskeyRepository
  ) {
    this.webauthnAuthenticationHelper =
      webauthnAuthenticationHelper || new WebAuthnAuthentication();
    this.userRepository = userRepository || new UserRepository();
    this.passkeyRepository = passkeyRepository || new PasskeyRepository();
  }

  async executeHttp(request: Request, response: Response) {
    console.log("🔑 Creating sign in options for email:", request.params.email);

    const { email } = request.params;
    const result = await this.handle({ email });

    console.log("🔑 Sign in options created:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string }) {
    const { email } = payload;

    const userWithPasskeys = await getUserWithPasskeysByEmail(
      email,
      this.userRepository,
      this.passkeyRepository
    );
    if (userWithPasskeys.passkeys.length === 0) {
      throw new Error("User has no passkeys");
    }

    const optionsJSON = await this.webauthnAuthenticationHelper.generateOptions(
      {
        type: "standard",
        user: userWithPasskeys,
      }
    );

    return {
      options_json: optionsJSON,
    };
  }
}
