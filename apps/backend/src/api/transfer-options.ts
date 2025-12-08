import { xdr } from "@stellar/stellar-sdk";
import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import { getUserWithPasskeysByWalletAddress } from "../helpers/get-user-with-passkeys";
import WebAuthnAuthentication from "../helpers/webauthn/authentication";
import { IWebAuthnAuthentication } from "../helpers/webauthn/authentication/types";
import SorobanService from "../interfaces/soroban";
import { ScConvert } from "../interfaces/soroban/helpers/sc-convert";
import { ISorobanService } from "../interfaces/soroban/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class TransferOptionsEndpoint {
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;
  private webauthnAuthenticationHelper: IWebAuthnAuthentication;
  private sorobanService: ISorobanService;

  private nativeTokenContractId: string;

  constructor(
    userRepository?: UserRepository,
    passkeyRepository?: PasskeyRepository,
    webauthnAuthenticationHelper?: IWebAuthnAuthentication,
    sorobanService?: ISorobanService
  ) {
    this.userRepository = userRepository || new UserRepository();
    this.passkeyRepository = passkeyRepository || new PasskeyRepository();
    this.webauthnAuthenticationHelper =
      webauthnAuthenticationHelper || new WebAuthnAuthentication();
    this.sorobanService = sorobanService || new SorobanService();

    this.nativeTokenContractId = getValueFromEnv("NATIVE_TOKEN_CONTRACT_ID");
  }

  async executeHttp(request: Request, response: Response) {
    console.log(
      `🔑 Creating transfer options for from wallet address: ${request.query.from_wallet_address} to wallet address: ${request.query.to_wallet_address} with amount: ${request.query.amount}`
    );

    const { from_wallet_address, to_wallet_address, amount } = request.query;
    const result = await this.handle({
      fromWalletAddress: from_wallet_address as string,
      toWalletAddress: to_wallet_address as string,
      amount: Number(amount),
    });

    console.log("🔑 Transfer options generated:", result);
    return response.status(200).json(result);
  }

  async handle(payload: {
    fromWalletAddress: string;
    toWalletAddress: string;
    amount: number;
  }) {
    const { fromWalletAddress, toWalletAddress, amount } = payload;

    const user = await getUserWithPasskeysByWalletAddress(
      fromWalletAddress,
      this.userRepository,
      this.passkeyRepository
    );
    if (user.passkeys.length === 0) {
      throw new Error("User has no passkeys");
    }

    const method = "transfer";
    const args: xdr.ScVal[] = [
      // Source account
      ScConvert.accountIdToScVal(fromWalletAddress),
      // Destination account
      ScConvert.accountIdToScVal(toWalletAddress),
      // Amount
      ScConvert.stringToScVal(
        ScConvert.stringToPaddedString(amount.toString())
      ),
    ];

    const { tx, simulationResponse } =
      await this.sorobanService.simulateContractOperation({
        contractId: this.nativeTokenContractId,
        method,
        args,
      });

    // Generate challenge
    const challenge = await this.sorobanService.generateWebAuthnChallenge({
      contractId: this.nativeTokenContractId,
      simulationResponse,
      signer: {
        addressId: user.walletContractAddress!,
      },
    });

    // Generate options based on custom challenge (tx simulation)
    const options = await this.webauthnAuthenticationHelper.generateOptions({
      type: "raw",
      user,
      customChallenge: challenge,
      customMetadata: {
        type: "soroban",
        tx: tx,
        simulationResponse: simulationResponse,
      },
    });
    if (!options) {
      throw new Error("Unable to generate transfer options");
    }

    return {
      options_json: options,
    };
  }
}
