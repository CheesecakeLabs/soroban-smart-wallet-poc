export type GetBalanceInput = {
  walletAddress: string;
};

export type GetBalanceOutput = {
  balances: {
    asset: string;
    amount: number;
  }[];
};
