import { http } from "../../interfaces/http";
import { FundWalletInput, FundWalletOutput } from "./types";

export class FundWalletService {
  async handle(input: FundWalletInput): Promise<FundWalletOutput> {
    const { walletAddress } = input;

    // Fund wallet
    const { data: fundWalletResult } = await http.post(`/api/fund-wallet`, {
      wallet_address: walletAddress,
    });

    return fundWalletResult;
  }
}

const fundWalletService = new FundWalletService();

export { fundWalletService };
