import { hash, Keypair, StrKey, xdr } from "@stellar/stellar-sdk";
import { Address } from "@stellar/stellar-sdk";
import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import WebAuthnRegistration from "../helpers/webauthn/registration";
import { IWebAuthnRegistration } from "../helpers/webauthn/registration/types";
import SorobanService from "../interfaces/soroban";
import { ScConvert } from "../interfaces/soroban/helpers/sc-convert";
import { ISorobanService } from "../interfaces/soroban/types";
import { PasskeyRepository } from "../repositories/passkey/passkey.repository";
import { UserRepository } from "../repositories/user/user.repository";

export class CreateWalletEndpoint {
  private sorobanService: ISorobanService;
  private webauthnRegistrationHelper: IWebAuthnRegistration;
  private userRepository: UserRepository;
  private passkeyRepository: PasskeyRepository;

  private factoryContractId: string;
  private networkPassphrase: string;
  private recoveryWalletPublicKey: string;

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

    this.factoryContractId = getValueFromEnv("WALLET_FACTORY_CONTRACT_ID");
    this.networkPassphrase = getValueFromEnv("STELLAR_NETWORK_PASSPHRASE");
    this.recoveryWalletPublicKey = Keypair.fromPublicKey(
      getValueFromEnv("RECOVERY_WALLET_PUBLIC_KEY")
    ).publicKey();
  }

  async executeHttp(request: Request, response: Response) {
    console.log("🔑 Creating wallet for email:", request.body.email);

    const { email, registration_response_json } = request.body;
    const result = await this.handle({
      email,
      registrationResponseJSON: registration_response_json,
    });

    console.log("🔑 Wallet created:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { email: string; registrationResponseJSON: string }) {
    const { email, registrationResponseJSON } = payload;

    const user = await this.userRepository.readUserByEmail(email);
    if (user) {
      throw new Error("User already exists");
    }

    // Check auth challenge resolution
    const challengeResult = await this.webauthnRegistrationHelper.complete({
      userIdentifier: email,
      userPasskeys: [],
      registrationResponseJSON,
    });
    if (!challengeResult)
      throw new Error("Unable to complete passkey registration");

    const newUser = await this.userRepository.createUser({
      email,
      walletContractAddress: null,
    });

    const newPasskey = challengeResult.newPasskey;
    await this.passkeyRepository.createPasskey({
      userId: newUser.userId,
      ...newPasskey,
    });

    // Use user identifier as salt for deterministic address derivation
    // This must match the salt used in computeWalletAddress
    const saltBytes = new Uint8Array(32);
    const identifierBytes = new TextEncoder().encode(
      email.toLowerCase().trim()
    );
    saltBytes.set(
      identifierBytes.slice(0, Math.min(32, identifierBytes.length))
    );

    // Hash the salt bytes just like in computeWalletAddress
    const hashedSalt = hash(Buffer.from(saltBytes));

    // Compute the expected wallet address
    const expectedAddress = this.computeWalletAddress(email);

    const method = "deploy";
    const args: xdr.ScVal[] = [
      ScConvert.bufferToScVal(hashedSalt),
      // Recovery wallet public key
      ScConvert.addressToScVal(this.recoveryWalletPublicKey),
      // User passkey public key
      ScConvert.hexPublicKeyToScVal(newPasskey.credentialHexPublicKey),
    ];

    // Simulate contract operation
    const { tx } = await this.sorobanService.simulateContractOperation({
      contractId: this.factoryContractId,
      method,
      args,
    });

    // Prepare transaction
    const preparedTx = await this.sorobanService.prepareTransaction(tx);

    // Sign transaction with source account
    const signedTx = await this.sorobanService.signTransactionWithSourceAccount(
      preparedTx
    );

    // Send transaction
    const sentTx = await this.sorobanService.sendTransaction(signedTx);

    // Update user with wallet contract address
    await this.userRepository.updateUser(newUser.userId, {
      walletContractAddress: expectedAddress,
    });

    return {
      walletAddress: expectedAddress,
      transactionHash: sentTx.txHash,
    };
  }

  private computeWalletAddress(identifier: string) {
    // Use user identifier as salt (truncated/padded to 32 bytes)
    const saltBytes = new Uint8Array(32);
    const identifierBytes = new TextEncoder().encode(
      identifier.toLowerCase().trim()
    );
    saltBytes.set(
      identifierBytes.slice(0, Math.min(32, identifierBytes.length))
    );

    // Use the exact hashIdPreimage technique from SEP smart wallet
    // https://github.com/stellar/sep-smart-wallet/blob/main/src/services/SorobanService.ts#L263-L281

    const preimage = xdr.HashIdPreimage.envelopeTypeContractId(
      new xdr.HashIdPreimageContractId({
        networkId: hash(Buffer.from(this.networkPassphrase, "utf8")),
        contractIdPreimage:
          xdr.ContractIdPreimage.contractIdPreimageFromAddress(
            new xdr.ContractIdPreimageFromAddress({
              address: Address.fromString(this.factoryContractId).toScAddress(),
              salt: hash(Buffer.from(saltBytes)),
            })
          ),
      })
    );

    return StrKey.encodeContract(hash(preimage.toXDR()));
  }
}
