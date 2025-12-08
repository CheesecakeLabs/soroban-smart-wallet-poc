import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import { getUserWithPasskeysByWalletAddress } from "../helpers/get-user-with-passkeys";
import WebAuthnAuthentication from "../helpers/webauthn/authentication";
import { IWebAuthnAuthentication } from "../helpers/webauthn/authentication/types";
import SorobanService from "../interfaces/soroban";
import { ContractSigner, ISorobanService } from "../interfaces/soroban/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class TransferEndpoint {
  private sorobanService: ISorobanService;
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;
  private webauthnAuthenticationHelper: IWebAuthnAuthentication;

  private nativeTokenContractId: string;

  constructor(
    sorobanService?: ISorobanService,
    userRepository?: UserRepository,
    passkeyRepository?: PasskeyRepository,
    webauthnAuthenticationHelper?: IWebAuthnAuthentication
  ) {
    this.sorobanService = sorobanService || new SorobanService();
    this.userRepository = userRepository || new UserRepository();
    this.passkeyRepository = passkeyRepository || new PasskeyRepository();
    this.webauthnAuthenticationHelper =
      webauthnAuthenticationHelper || new WebAuthnAuthentication();

    this.nativeTokenContractId = getValueFromEnv("NATIVE_TOKEN_CONTRACT_ID");
  }

  async executeHttp(request: Request, response: Response) {
    console.log(
      `🔑 Transferring tokens from wallet address: ${request.body.from_wallet_address} to wallet address: ${request.body.to_wallet_address} with amount: ${request.body.amount}`
    );

    const {
      from_wallet_address,
      to_wallet_address,
      amount,
      authentication_response_json,
    } = request.body;
    const result = await this.handle({
      fromWalletAddress: from_wallet_address,
      toWalletAddress: to_wallet_address,
      amount: Number(amount),
      authenticationResponseJSON: authentication_response_json,
    });

    console.log("🔑 Transfer completed:", result);
    return response.status(200).json(result);
  }

  async handle(payload: {
    fromWalletAddress: string;
    toWalletAddress: string;
    amount: number;
    authenticationResponseJSON: string;
  }) {
    const {
      fromWalletAddress,
      toWalletAddress: _toWalletAddress,
      amount: _amount,
      authenticationResponseJSON,
    } = payload;

    const user = await getUserWithPasskeysByWalletAddress(
      fromWalletAddress,
      this.userRepository,
      this.passkeyRepository
    );
    if (user.passkeys.length === 0) {
      throw new Error("User has no passkeys");
    }

    // Verify auth/challenge
    const verifyAuth = await this.webauthnAuthenticationHelper.complete({
      type: "raw",
      user,
      authenticationResponseJSON,
    });
    if (!verifyAuth) {
      throw new Error("Unable to complete passkey authentication");
    }

    const { customMetadata } = verifyAuth;
    if (!customMetadata || customMetadata.type !== "soroban") {
      throw new Error("Unable to find Soroban custom metadata");
    }

    // Build contract signer
    const passkeySigner: ContractSigner = {
      addressId: user.walletContractAddress!,
      methodOptions: {
        method: "webauthn",
        options: {
          clientDataJSON: verifyAuth.clientDataJSON,
          authenticatorData: verifyAuth.authenticatorData,
          signature: verifyAuth.compactSignature,
        },
      },
    };

    // Sign auth entries
    const tx = await this.sorobanService.signAuthEntries({
      contractId: this.nativeTokenContractId,
      tx: customMetadata.tx,
      simulationResponse: customMetadata.simulationResponse,
      signers: [passkeySigner],
    });

    // Simulate transaction
    await this.sorobanService.simulateTransaction(tx);

    // Prepare transaction
    const preparedTx = await this.sorobanService.prepareTransaction(tx);

    // Sign transaction with source account
    const signedTx = await this.sorobanService.signTransactionWithSourceAccount(
      preparedTx
    );

    // Send transaction
    const sentTx = await this.sorobanService.sendTransaction(signedTx);

    return {
      transactionHash: sentTx.txHash,
    };
  }
}
