import {
  queryOptions,
  useQuery,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";

import { getBalanceService } from "../services/get-balance";
import {
  GetBalanceInput,
  GetBalanceOutput,
} from "../services/get-balance/types";

type UseCaseInput = GetBalanceInput;
type UseCaseResult = GetBalanceOutput;

export const getBalance = (input: UseCaseInput) =>
  queryOptions<UseCaseResult, Error>({
    queryKey: ["get-balance", input.walletAddress],
    queryFn: () => getBalanceService.handle(input),
  });

export const useGetBalance = (
  input: UseCaseInput,
  options?: Omit<UseQueryOptions<UseCaseResult, Error>, "queryKey" | "queryFn">
): UseQueryResult<UseCaseResult, Error> => {
  return useQuery({
    ...getBalance(input),
    ...options,
  });
};
