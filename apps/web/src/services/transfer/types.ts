export type TransferInput = {
  fromWalletAddress: string;
  toWalletAddress: string;
  amount: number;
};

export type TransferOutput = {
  transactionHash: string;
};
