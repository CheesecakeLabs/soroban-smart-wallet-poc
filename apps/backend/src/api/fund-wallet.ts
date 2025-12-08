import { Keypair, xdr } from "@stellar/stellar-sdk";
import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import SorobanService from "../interfaces/soroban";
import { ScConvert } from "../interfaces/soroban/helpers/sc-convert";
import { ContractSigner, ISorobanService } from "../interfaces/soroban/types";

export class FundWalletEndpoint {
  private sorobanService: ISorobanService;

  private opexWalletKeypair: Keypair;
  private nativeTokenContractId: string;

  constructor(sorobanService?: ISorobanService) {
    this.sorobanService = sorobanService || new SorobanService();

    this.opexWalletKeypair = Keypair.fromSecret(
      getValueFromEnv("OPEX_WALLET_SECRET_KEY")
    );
    this.nativeTokenContractId = getValueFromEnv("NATIVE_TOKEN_CONTRACT_ID");
  }

  async executeHttp(request: Request, response: Response) {
    console.log(
      "🔑 Funding wallet for wallet address:",
      request.body.wallet_address
    );

    const { wallet_address } = request.body;
    const result = await this.handle({
      walletAddress: wallet_address,
      amount: 10, // 10 XLM,
    });

    console.log("🔑 Wallet funded:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { walletAddress: string; amount: number }) {
    const { walletAddress, amount } = payload;

    const method = "transfer";
    const args: xdr.ScVal[] = [
      // Source account
      ScConvert.accountIdToScVal(this.opexWalletKeypair.publicKey()),
      // Destination account
      ScConvert.accountIdToScVal(walletAddress),
      // Amount
      ScConvert.stringToScVal(
        ScConvert.stringToPaddedString(amount.toString())
      ),
    ];

    // Instantiate the signers for the transaction
    const signers: ContractSigner[] = [
      {
        addressId: this.opexWalletKeypair.publicKey(),
        methodOptions: {
          method: "keypair",
          options: {
            secret: this.opexWalletKeypair.secret(),
          },
        },
      },
    ];

    const { tx } = await this.sorobanService.simulateContractOperation({
      contractId: this.nativeTokenContractId,
      method,
      args,
      signers,
    });
    const preparedTx = await this.sorobanService.prepareTransaction(tx);
    const signedTx = await this.sorobanService.signTransactionWithSourceAccount(
      preparedTx
    );
    const sentTx = await this.sorobanService.sendTransaction(signedTx);

    return {
      transactionHash: sentTx.txHash,
    };
  }
}
