import { useMutation, UseMutationOptions } from "@tanstack/react-query";

import { createWalletService } from "../services/create-wallet";
import { CreateWalletInput } from "../services/create-wallet/types";

type UseCaseInput = CreateWalletInput;
type UseCaseResult = Awaited<ReturnType<typeof createWalletService.handle>>;

export const useCreateWallet = (
  options?: UseMutationOptions<UseCaseResult, Error, UseCaseInput>
) => {
  return useMutation<UseCaseResult, Error, UseCaseInput>({
    mutationKey: ["create-wallet"],
    mutationFn: async (input) => createWalletService.handle(input),
    ...options,
  });
};
