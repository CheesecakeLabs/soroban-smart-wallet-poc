import { useMutation, UseMutationOptions } from "@tanstack/react-query";

import { signInService } from "../services/sign-in";
import { SignInInput } from "../services/sign-in/types";

type UseCaseInput = SignInInput;
type UseCaseResult = Awaited<ReturnType<typeof signInService.handle>>;

export const useSignIn = (
  options?: UseMutationOptions<UseCaseResult, Error, UseCaseInput>
) => {
  return useMutation<UseCaseResult, Error, UseCaseInput>({
    mutationKey: ["sign-in"],
    mutationFn: async (input) => signInService.handle(input),
    ...options,
  });
};
