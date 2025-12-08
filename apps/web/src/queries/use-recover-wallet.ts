import { useMutation, UseMutationOptions } from "@tanstack/react-query";

import { recoverWalletService } from "../services/recover-wallet";
import { RecoverWalletInput } from "../services/recover-wallet/types";

type UseCaseInput = RecoverWalletInput;
type UseCaseResult = Awaited<ReturnType<typeof recoverWalletService.handle>>;

export const useRecoverWallet = (
  options?: UseMutationOptions<UseCaseResult, Error, UseCaseInput>
) => {
  return useMutation<UseCaseResult, Error, UseCaseInput>({
    mutationKey: ["recover-wallet"],
    mutationFn: async (input) => recoverWalletService.handle(input),
    ...options,
  });
};
