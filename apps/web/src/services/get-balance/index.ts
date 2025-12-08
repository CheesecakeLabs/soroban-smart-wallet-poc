import { http } from "../../interfaces/http";
import { GetBalanceInput, GetBalanceOutput } from "./types";

export class GetBalanceService {
  async handle(input: GetBalanceInput): Promise<GetBalanceOutput> {
    const { walletAddress } = input;

    // Get balance
    const { data: getBalanceResult } = await http.get(
      `/api/get-balance/${walletAddress}`
    );

    return getBalanceResult;
  }
}

const getBalanceService = new GetBalanceService();

export { getBalanceService };
