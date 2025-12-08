import { useState } from "react";

import { useCreateWallet } from "./queries/use-create-wallet";
import { useFundWallet } from "./queries/use-fund-wallet";
import { useGetBalance } from "./queries/use-get-balance";
import { useRecoverWallet } from "./queries/use-recover-wallet";
import { useSignIn } from "./queries/use-sign-in";
import { useTransfer } from "./queries/use-transfer";
import { useAuthStore } from "./store";

type AuthMode = "create" | "signin" | "recover";

function App() {
  const [email, setEmail] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("create");
  const [toAddress, setToAddress] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const {
    walletAddress,
    email: storedEmail,
    isAuthenticated,
    setAuth,
    signOut,
  } = useAuthStore();

  const { mutate: createWallet, isPending: isCreating } = useCreateWallet({
    onSuccess: (data) => {
      setAuth(data.walletAddress, email);
      setEmail("");
    },
    onError: (error: any) => {
      const message = error.response?.data?.error || error.message;
      alert(`Error: ${message}`);
    },
  });

  const { mutate: signIn, isPending: isSigningIn } = useSignIn({
    onSuccess: (data) => {
      setAuth(data.walletAddress, email);
      setEmail("");
    },
    onError: (error: any) => {
      const message = error.response?.data?.error || error.message;
      alert(`Error: ${message}`);
    },
  });

  const { mutate: recoverWallet, isPending: isRecovering } = useRecoverWallet({
    onSuccess: (data) => {
      setAuth(data.walletAddress, email);
      setEmail("");
    },
    onError: (error: any) => {
      const message = error.response?.data?.error || error.message;
      alert(`Error: ${message}`);
    },
  });

  const { mutate: fundWallet, isPending: isFunding } = useFundWallet({
    onSuccess: (data) => {
      alert(`Wallet funded! Transaction: ${data.transactionHash}`);
      refetchBalance();
    },
    onError: (error: any) => {
      const message = error.response?.data?.error || error.message;
      alert(`Error: ${message}`);
    },
  });

  const {
    data: balanceData,
    isLoading: isLoadingBalance,
    refetch: refetchBalance,
  } = useGetBalance(
    { walletAddress: walletAddress ?? "" },
    { enabled: isAuthenticated && !!walletAddress }
  );

  const xlmBalance =
    balanceData?.balances.find((b) => b.asset === "XLM")?.amount ?? 0;
  const hasBalance = xlmBalance > 0;

  const { mutate: transfer, isPending: isTransferring } = useTransfer({
    onSuccess: (data) => {
      alert(`Transfer successful! Transaction: ${data.transactionHash}`);
      setToAddress("");
      setTransferAmount("");
      refetchBalance();
    },
    onError: (error: any) => {
      const message = error.response?.data?.error || error.message;
      alert(`Error: ${message}`);
    },
  });

  const isPending = isCreating || isSigningIn || isRecovering;

  const handleFundWallet = () => {
    if (!walletAddress) return;
    fundWallet({ walletAddress });
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress || !toAddress.trim() || !transferAmount) return;
    transfer({
      fromWalletAddress: walletAddress,
      toWalletAddress: toAddress.trim(),
      amount: Number(transferAmount),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    if (authMode === "create") {
      createWallet({ email });
    } else if (authMode === "signin") {
      signIn({ email });
    } else {
      recoverWallet({ email });
    }
  };

  const handleSignOut = () => {
    signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Soroban Smart Wallet POC
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            A proof of concept for Soroban Smart Wallets
          </p>

          {isAuthenticated ? (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-800">Welcome</h2>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                    Connected
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                      />
                    </svg>
                    Sign Out
                  </button>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Email</p>
                  <p className="text-sm text-gray-800">{storedEmail}</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Wallet Address</p>
                  <a
                    href={`https://stellar.expert/explorer/testnet/contract/${walletAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-sm text-indigo-600 hover:text-indigo-800 hover:underline break-all inline-flex items-center gap-1"
                  >
                    {walletAddress}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 flex-shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Balance</p>
                  {isLoadingBalance ? (
                    <div className="flex items-center gap-2">
                      <svg
                        className="animate-spin h-4 w-4 text-gray-400"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span className="text-sm text-gray-400">Loading...</span>
                    </div>
                  ) : (
                    <p className="text-lg font-semibold text-gray-800">
                      {xlmBalance} XLM
                    </p>
                  )}
                </div>
              </div>

              {/* Transfer Form */}
              {hasBalance && (
                <form
                  onSubmit={handleTransfer}
                  className="mb-6 p-4 bg-indigo-50 rounded-lg"
                >
                  <h3 className="text-lg font-medium text-gray-800 mb-4">
                    Transfer XLM
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="toAddress"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        To Address
                      </label>
                      <input
                        type="text"
                        id="toAddress"
                        value={toAddress}
                        onChange={(e) => setToAddress(e.target.value)}
                        placeholder="G... or C..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
                        disabled={isTransferring}
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="amount"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Amount (XLM)
                      </label>
                      <input
                        type="number"
                        id="amount"
                        value={transferAmount}
                        onChange={(e) => setTransferAmount(e.target.value)}
                        placeholder="0.00"
                        step="0.01"
                        min="0.01"
                        max={xlmBalance}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
                        disabled={isTransferring}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isTransferring}
                      className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                    >
                      {isTransferring ? (
                        <>
                          <svg
                            className="animate-spin h-5 w-5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          Transferring...
                        </>
                      ) : (
                        <>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                            />
                          </svg>
                          Send
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              <button
                onClick={handleFundWallet}
                disabled={isFunding || isLoadingBalance || xlmBalance > 0}
                className="w-full bg-emerald-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {isFunding ? (
                  <>
                    <svg
                      className="animate-spin h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Funding Wallet...
                  </>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    Fund Wallet
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-lg p-6">
              {/* Tab Navigation */}
              <div className="flex mb-6 border-b border-gray-200">
                <button
                  type="button"
                  onClick={() => setAuthMode("create")}
                  className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                    authMode === "create"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  Create Wallet
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("signin")}
                  className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                    authMode === "signin"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("recover")}
                  className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                    authMode === "recover"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  Recover
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
                    disabled={isPending}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      {authMode === "create"
                        ? "Creating Wallet..."
                        : authMode === "signin"
                        ? "Signing In..."
                        : "Recovering..."}
                    </>
                  ) : authMode === "create" ? (
                    "Create Wallet"
                  ) : authMode === "signin" ? (
                    "Sign In"
                  ) : (
                    "Recover Wallet"
                  )}
                </button>
              </form>

              <p className="mt-4 text-center text-sm text-gray-500">
                {authMode === "create" ? (
                  <>
                    Already have a wallet?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode("signin")}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Sign in
                    </button>
                  </>
                ) : authMode === "signin" ? (
                  <>
                    Don&apos;t have a wallet?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode("create")}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Create one
                    </button>
                  </>
                ) : (
                  <>
                    Remember your passkey?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode("signin")}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
