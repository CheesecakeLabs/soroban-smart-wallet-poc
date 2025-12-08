import { useMutation, UseMutationOptions } from "@tanstack/react-query";

import { fundWalletService } from "../services/fund-wallet";
import { FundWalletInput } from "../services/fund-wallet/types";

type UseCaseInput = FundWalletInput;
type UseCaseResult = Awaited<ReturnType<typeof fundWalletService.handle>>;

export const useFundWallet = (
  options?: UseMutationOptions<UseCaseResult, Error, UseCaseInput>
) => {
  return useMutation<UseCaseResult, Error, UseCaseInput>({
    mutationKey: ["fund-wallet"],
    mutationFn: async (input) => fundWalletService.handle(input),
    ...options,
  });
};
