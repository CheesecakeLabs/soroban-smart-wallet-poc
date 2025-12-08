import { Request, Response } from "express";

import { getUserWithPasskeysByEmail } from "../helpers/get-user-with-passkeys";
import WebAuthnRegistration from "../helpers/webauthn/registration";
import { IWebAuthnRegistration } from "../helpers/webauthn/registration/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class RecoverWalletOptionsEndpoint {
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;
  private webauthnRegistrationHelper: IWebAuthnRegistration;

  constructor(
    userRepository?: UserRepository,
    passkeyRepository?: PasskeyRepository,
    webauthnRegistrationHelper?: IWebAuthnRegistration
  ) {
    this.userRepository = userRepository || new UserRepository();
    this.passkeyRepository = passkeyRepository || new PasskeyRepository();
    this.webauthnRegistrationHelper =
      webauthnRegistrationHelper || new WebAuthnRegistration();
  }

  async executeHttp(request: Request, response: Response) {
    console.log(
      "🔑 Recovering wallet options for email:",
      request.params.email
    );

    const { email } = request.params;
    const result = await this.handle({ email });

    console.log("🔑 Wallet options recovered:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string }) {
    const { email } = payload;

    const user = await getUserWithPasskeysByEmail(
      email,
      this.userRepository,
      this.passkeyRepository
    );
    if (!user || user.walletContractAddress === null) {
      throw new Error("User not found or wallet contract address not set");
    }

    const optionsJSON = await this.webauthnRegistrationHelper.generateOptions({
      userIdentifier: email,
      userPasskeys: user.passkeys,
    });

    return {
      options_json: optionsJSON,
    };
  }
}
