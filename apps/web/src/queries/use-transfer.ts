import { useMutation, UseMutationOptions } from "@tanstack/react-query";

import { transferService } from "../services/transfer";
import { TransferInput } from "../services/transfer/types";

type UseCaseInput = TransferInput;
type UseCaseResult = Awaited<ReturnType<typeof transferService.handle>>;

export const useTransfer = (
  options?: UseMutationOptions<UseCaseResult, Error, UseCaseInput>
) => {
  return useMutation<UseCaseResult, Error, UseCaseInput>({
    mutationKey: ["transfer"],
    mutationFn: async (input) => transferService.handle(input),
    ...options,
  });
};
