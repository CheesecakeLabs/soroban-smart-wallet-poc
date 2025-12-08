import { Request, Response } from "express";

import WebAuthnRegistration from "../helpers/webauthn/registration";
import { IWebAuthnRegistration } from "../helpers/webauthn/registration/types";
import { UserRepository } from "../repositories/user/user.repository";

export class CreateWalletOptionsEndpoint {
  private userRepository: UserRepository;
  private webauthnRegistrationHelper: IWebAuthnRegistration;

  constructor(
    userRepository?: UserRepository,
    webauthnRegistrationHelper?: IWebAuthnRegistration
  ) {
    this.userRepository = userRepository || new UserRepository();
    this.webauthnRegistrationHelper =
      webauthnRegistrationHelper || new WebAuthnRegistration();
  }

  async executeHttp(request: Request, response: Response) {
    console.log("🔑 Creating wallet options for email:", request.params.email);

    const { email } = request.params;
    const result = await this.handle({ email });

    console.log("🔑 Wallet options generated:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string }) {
    const { email } = payload;

    const user = await this.userRepository.readUserByEmail(email);
    if (user) {
      throw new Error("User already exists");
    }

    const optionsJSON = await this.webauthnRegistrationHelper.generateOptions({
      userIdentifier: email,
      userPasskeys: [],
    });

    return {
      options_json: optionsJSON,
    };
  }
}
