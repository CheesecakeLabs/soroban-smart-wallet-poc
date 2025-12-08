export type CreateWalletInput = {
  email: string;
};

export type CreateWalletOutput = {
  walletAddress: string;
  transactionHash: string;
};
