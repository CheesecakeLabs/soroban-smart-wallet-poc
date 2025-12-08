import { Keypair, xdr } from "@stellar/stellar-sdk";
import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import { getUserWithPasskeysByEmail } from "../helpers/get-user-with-passkeys";
import WebAuthnRegistration from "../helpers/webauthn/registration";
import { IWebAuthnRegistration } from "../helpers/webauthn/registration/types";
import SorobanService from "../interfaces/soroban";
import { ScConvert } from "../interfaces/soroban/helpers/sc-convert";
import { ContractSigner, ISorobanService } from "../interfaces/soroban/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class RecoverWalletEndpoint {
  private sorobanService: ISorobanService;
  private webauthnRegistrationHelper: IWebAuthnRegistration;
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;

  private recoveryWalletKeypair: Keypair;

  constructor(
    sorobanService?: ISorobanService,
    webauthnRegistrationHelper?: IWebAuthnRegistration,
    userRepository?: UserRepository,
    passkeyRepository?: PasskeyRepository
  ) {
    this.sorobanService = sorobanService || new SorobanService();
    this.webauthnRegistrationHelper =
      webauthnRegistrationHelper || new WebAuthnRegistration();
    this.userRepository = userRepository || new UserRepository();
    this.passkeyRepository = passkeyRepository || new PasskeyRepository();

    this.recoveryWalletKeypair = Keypair.fromSecret(
      getValueFromEnv("RECOVERY_WALLET_SECRET_KEY")
    );
  }

  async executeHttp(request: Request, response: Response) {
    console.log("🔑 Recovering wallet for email:", request.body.email);

    const { email, registration_response_json } = request.body;
    const result = await this.handle({
      email,
      registrationResponseJSON: registration_response_json,
    });

    console.log("🔑 Wallet recovered:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string; registrationResponseJSON: string }) {
    const { email, registrationResponseJSON } = payload;

    const user = await getUserWithPasskeysByEmail(
      email,
      this.userRepository,
      this.passkeyRepository
    );
    if (!user || !user.walletContractAddress) {
      throw new Error("User not found or wallet contract address not set");
    }

    // Check auth challenge resolution
    const challengeResult = await this.webauthnRegistrationHelper.complete({
      userIdentifier: email,
      userPasskeys: user.passkeys,
      registrationResponseJSON,
    });
    if (!challengeResult)
      throw new Error("Unable to complete passkey registration");

    const newPasskey = challengeResult.newPasskey;
    await this.passkeyRepository.createPasskey({
      userId: user.userId,
      ...newPasskey,
    });

    const method = "rotate_signer";
    const args: xdr.ScVal[] = [
      // New signer public key
      ScConvert.hexPublicKeyToScVal(newPasskey.credentialHexPublicKey),
    ];

    // Instantiate the signers for the transaction
    const signers: ContractSigner[] = [
      {
        addressId: this.recoveryWalletKeypair.publicKey(),
        methodOptions: {
          method: "keypair",
          options: {
            secret: this.recoveryWalletKeypair.secret(),
          },
        },
      },
    ];

    // Simulate contract operation
    const { tx } = await this.sorobanService.simulateContractOperation({
      contractId: user.walletContractAddress,
      method,
      args,
      signers,
    });

    // Prepare transaction
    const preparedTx = await this.sorobanService.prepareTransaction(tx);

    // Sign transaction with source account
    const signedTx = await this.sorobanService.signTransactionWithSourceAccount(
      preparedTx
    );

    // Send transaction
    const sentTx = await this.sorobanService.sendTransaction(signedTx);

    return {
      walletAddress: user.walletContractAddress,
      transactionHash: sentTx.txHash,
    };
  }
}
