import { Request, Response } from "express";

import { getValueFromEnv } from "../config/env-utils";
import SorobanService from "../interfaces/soroban";
import { ScConvert } from "../interfaces/soroban/helpers/sc-convert";
import { ISorobanService } from "../interfaces/soroban/types";

export class GetBalanceEndpoint {
  private sorobanService: ISorobanService;

  private nativeTokenContractId: string;

  constructor(sorobanService?: ISorobanService) {
    this.sorobanService = sorobanService || new SorobanService();

    this.nativeTokenContractId = getValueFromEnv("NATIVE_TOKEN_CONTRACT_ID");
  }

  async executeHttp(request: Request, response: Response) {
    console.log(
      "🔑 Getting balance for wallet address:",
      request.params.wallet_address
    );
    const result = await this.handle({
      walletAddress: request.params.wallet_address,
    });
    console.log("🔑 Balance:", result);
    return response.status(200).json(result);
  }

  async handle(payload: { walletAddress: string }) {
    const { walletAddress } = payload;

    const { simulationResponse } =
      await this.sorobanService.simulateContractOperation({
        contractId: this.nativeTokenContractId,
        method: "balance",
        args: [ScConvert.accountIdToScVal(walletAddress)],
      });

    const amount = Number(
      ScConvert.scValToFormatString(simulationResponse.result!.retval)
    );

    return {
      balances: [
        {
          asset: "XLM",
          amount,
        },
      ],
    };
  }
}
