import { Request, Response } from "express";

import { getUserWithPasskeysByEmail } from "../helpers/get-user-with-passkeys";
import WebAuthnAuthentication from "../helpers/webauthn/authentication";
import { IWebAuthnAuthentication } from "../helpers/webauthn/authentication/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class SignInEndpoint {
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
    console.log("🔑 Signing in for email:", request.body.email);

    const { email, authentication_response_json } = request.body;
    const result = await this.handle({
      email,
      authenticationResponseJSON: authentication_response_json,
    });

    console.log("🔑 Signed in:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string; authenticationResponseJSON: string }) {
    const { email, authenticationResponseJSON } = payload;

    const userWithPasskeys = await getUserWithPasskeysByEmail(
      email,
      this.userRepository,
      this.passkeyRepository
    );
    if (userWithPasskeys.passkeys.length === 0) {
      throw new Error("User has no passkeys");
    }

    // Check auth challenge resolution
    const challengeResult = await this.webauthnAuthenticationHelper.complete({
      type: "standard",
      user: userWithPasskeys,
      authenticationResponseJSON,
    });
    if (!challengeResult)
      throw new Error("Unable to complete passkey authentication");

    return {
      walletAddress: userWithPasskeys.walletContractAddress,
    };
  }
}
