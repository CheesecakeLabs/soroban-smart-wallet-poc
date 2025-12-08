import {
  Address,
  Contract,
  FeeBumpTransaction,
  Keypair,
  Operation,
  rpc,
  Transaction,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";

import { getValueFromEnv } from "../../config/env-utils";
import { ERRORS } from "./errors";
import { AuthEntrySignerHelper } from "./helpers/auth-entry-signer";
import { ScConvert } from "./helpers/sc-convert";
import {
  ContractSigner,
  GenerateWebAuthnChallenge,
  ISorobanService,
  SignAuthEntries,
  SignAuthEntry,
  SimulateContractOperation,
  SimulationResult,
} from "./types";

export default class SorobanService implements ISorobanService {
  public rpcClient: rpc.Server;
  public networkPassphrase: string;
  public timeoutInSeconds: number;
  public fee: string;
  public sourceAccountKeypair: Keypair;

  constructor(sourceAccount?: { publicKey?: string; secretKey?: string }) {
    const sorobanRpcUrl = getValueFromEnv("STELLAR_RPC_URL");
    const networkPassphrase = getValueFromEnv("STELLAR_NETWORK_PASSPHRASE");
    const maxFee = getValueFromEnv("STELLAR_MAX_FEE");
    const opexWalletSecretKey = getValueFromEnv("OPEX_WALLET_SECRET_KEY");

    this.rpcClient = new rpc.Server(sorobanRpcUrl, {
      allowHttp: sorobanRpcUrl.startsWith("http://"),
      timeout: 30000, // 30 seconds
    });
    this.networkPassphrase = networkPassphrase;
    this.timeoutInSeconds = 60;
    this.fee = maxFee;

    let sourceAccountKeypair: Keypair | undefined;

    if (sourceAccount?.publicKey)
      sourceAccountKeypair = Keypair.fromPublicKey(sourceAccount.publicKey);
    if (sourceAccount?.secretKey)
      sourceAccountKeypair = Keypair.fromSecret(sourceAccount.secretKey);
    if (!sourceAccount)
      sourceAccountKeypair = Keypair.fromSecret(opexWalletSecretKey);

    if (!sourceAccountKeypair) {
      throw new Error("Source account keypair is not set");
    }
    this.sourceAccountKeypair = sourceAccountKeypair;
  }

  /**
   * Signs an authorization entry for a Soroban contract.
   *
   * @param contractId - The ID of the Soroban contract.
   * @param entry - The authorization entry to sign.
   * @param signer - The signer of the entry.
   * @returns A Promise that resolves to the signed Soroban authorization entry.
   * @throws An error if the signer is not authorized to sign the entry or if there is an error authorizing the entry.
   */
  public async signAuthEntry({
    contractId,
    entry,
    signer,
  }: SignAuthEntry): Promise<xdr.SorobanAuthorizationEntry> {
    // Generate the auth entry options
    const generateAuthEntryOptions = await this.generateAuthEntryOptions({
      contractId,
      entry,
      signer,
    });

    // no-op if it's source account auth
    if (!generateAuthEntryOptions.validUntilLedgerSeq) return entry;

    try {
      switch (signer.methodOptions.method) {
        case "webauthn":
          return await new AuthEntrySignerHelper().authorizeEntryWithWebAuthn({
            entryOptions: {
              unsignedEntry: generateAuthEntryOptions.entry,
              validUntilLedgerSeq: generateAuthEntryOptions.validUntilLedgerSeq,
              networkPassphrase: this.networkPassphrase,
            },
            webAuthnOptions: signer.methodOptions.options,
          });
        case "keypair":
          return await new AuthEntrySignerHelper().authorizeEntryWithKeypair({
            entryOptions: {
              unsignedEntry: generateAuthEntryOptions.entry,
              validUntilLedgerSeq: generateAuthEntryOptions.validUntilLedgerSeq,
              networkPassphrase: this.networkPassphrase,
            },
            keypairOptions: signer.methodOptions.options,
          });
        default:
          throw new Error(ERRORS.INVALID_SIGNER_METHOD);
      }
    } catch (error) {
      console.error(
        `❌ Error signing auth entry: ${error}. Entry: ${entry.toXDR()}`
      );
      throw new Error(ERRORS.UNABLE_TO_AUTHORIZE_ENTRY);
    }
  }

  /**
   * Signs all authorization entries for a Soroban contract.
   *
   * @param contractId - The ID of the Soroban contract.
   * @param tx - The transaction that will be updated with the signed entries.
   * @param simulationResponse - The simulation response containing the authorization entries.
   * @param signers - The signers that will sign the entries.
   * @returns A Promise that resolves to the signed Soroban transaction.
   */
  public async signAuthEntries({
    contractId,
    tx,
    simulationResponse,
    signers,
  }: SignAuthEntries): Promise<Transaction> {
    const authEntries: xdr.SorobanAuthorizationEntry[] =
      simulationResponse.result?.auth ?? [];
    const signedEntries: xdr.SorobanAuthorizationEntry[] = [];

    // Create a Map to index signers by their addressId
    const signerMap = new Map<string, ContractSigner>();
    for (const signer of signers) {
      signerMap.set(signer.addressId, signer);
    }

    for (const entry of authEntries) {
      // no-op if it's source account auth
      if (
        entry.credentials().switch().value !==
        xdr.SorobanCredentialsType.sorobanCredentialsAddress().value
      )
        continue;

      const entryAddress = ScConvert.sorobanEntryAddressFromScAddress(
        entry.credentials().address().address()
      );
      const signer = signerMap.get(entryAddress.id);

      if (signer) {
        signedEntries.push(
          await this.signAuthEntry({
            entry,
            signer,
            contractId,
          })
        );
      }
    }

    // Soroban transaction can only have 1 operation
    const rawInvokeHostFunctionOp = tx
      .operations[0] as Operation.InvokeHostFunction;
    const clonedTx = TransactionBuilder.cloneFrom(tx)
      .clearOperations()
      .addOperation(
        Operation.invokeHostFunction({
          ...rawInvokeHostFunctionOp,
          auth: signedEntries,
        })
      )
      .build();

    return clonedTx;
  }

  /**
   * Simulates a Soroban contract method.
   * @param contractId - The ID of the Soroban contract.
   * @param simulationResponse - The simulation response containing the authorization entries.
   * @param signer - The signer of the contract call.
   * @returns The transaction and simulation result.
   */
  public async generateWebAuthnChallenge({
    contractId,
    simulationResponse,
    signer,
  }: GenerateWebAuthnChallenge): Promise<string> {
    const authEntries: xdr.SorobanAuthorizationEntry[] =
      simulationResponse.result?.auth ?? [];

    // Check if the signer address is in the auth entries
    const validAuthEntry = authEntries.find((entry) => {
      const entryAddress = ScConvert.sorobanEntryAddressFromScAddress(
        entry.credentials().address().address()
      );
      return entryAddress.id === signer.addressId; // user.contractAddress
    });

    if (!validAuthEntry) {
      throw new Error(ERRORS.INVALID_SIGNER_ADDRESS);
    }

    // Generate the auth entry options
    const generateAuthEntryOptions = await this.generateAuthEntryOptions({
      contractId,
      entry: validAuthEntry,
      signer,
    });

    if (!generateAuthEntryOptions.validUntilLedgerSeq) {
      throw new Error(ERRORS.INVALID_VALID_UNTIL_LEDGER_SEQ);
    }

    // Generate the webauthn challenge
    const challenge =
      await new AuthEntrySignerHelper().generateWebAuthnChallenge({
        entryOptions: {
          unsignedEntry: generateAuthEntryOptions.entry,
          validUntilLedgerSeq: generateAuthEntryOptions.validUntilLedgerSeq,
          networkPassphrase: this.networkPassphrase,
        },
      });

    return challenge;
  }

  private async generateAuthEntryOptions({
    contractId,
    entry,
    signer,
  }: Pick<SignAuthEntry, "contractId" | "entry"> & {
    signer: { addressId: string };
  }): Promise<{
    entry: xdr.SorobanAuthorizationEntry;
    validUntilLedgerSeq?: number;
  }> {
    // Ensure the signer is authorized to sign the entry
    const entryAddress = ScConvert.sorobanEntryAddressFromScAddress(
      entry.credentials().address().address()
    );
    if (signer.addressId !== entryAddress.id) {
      throw new Error(`${ERRORS.INVALID_SIGNER}: ${signer.addressId}`);
    }

    // Construct the ledger key
    const ledgerKey: xdr.LedgerKey = xdr.LedgerKey.contractData(
      new xdr.LedgerKeyContractData({
        contract: new Address(contractId).toScAddress(),
        key: xdr.ScVal.scvLedgerKeyContractInstance(),
        durability: xdr.ContractDataDurability.persistent(),
      })
    );

    // Fetch the current contract ledger seq
    let validUntilLedgerSeq = 0;
    const entryRes = await this.rpcClient.getLedgerEntries(ledgerKey);
    if (entryRes.entries && entryRes.entries.length) {
      // set auth entry to expire when contract data expires, but could any number of blocks in the future
      validUntilLedgerSeq = entryRes.entries[0].liveUntilLedgerSeq || 0;
    } else {
      throw new Error(ERRORS.CANNOT_FETCH_LEDGER_ENTRY);
    }

    // If validUntilLedgerSeq still 0, set auth entry to expire in 10000 blocks
    if (!validUntilLedgerSeq) {
      validUntilLedgerSeq =
        (await this.rpcClient.getLatestLedger()).sequence + 10000;
    }

    return { entry, validUntilLedgerSeq };
  }

  /**
   * Simulates a Soroban contract method.
   * @param contractId - The ID of the Soroban contract.
   * @param method - The method to call.
   * @param args - The arguments for the contract call.
   * @param signers - (Optional) Signers for the contract call.
   * @returns The transaction and simulation result.
   */
  public async simulateContractOperation({
    contractId,
    method,
    args,
    signers,
  }: SimulateContractOperation): Promise<SimulationResult> {
    // Fetch source account
    const sourceAcc = await this.rpcClient.getAccount(
      this.sourceAccountKeypair.publicKey()
    );

    // Initialize the contract
    const tokenContract = new Contract(contractId);
    const contractCallOp = tokenContract.call(method, ...args);
    contractCallOp.sourceAccount(
      xdr.MuxedAccount.keyTypeEd25519(this.sourceAccountKeypair.rawPublicKey())
    );

    // Build the transaction
    let tx = new TransactionBuilder(sourceAcc, { fee: this.fee })
      .addOperation(contractCallOp)
      .setTimeout(this.timeoutInSeconds)
      .setNetworkPassphrase(this.networkPassphrase)
      .build();

    let simulationResponse = await this.simulateTransaction(tx);

    // Add signed auth entries if signers are provided
    if (signers && signers.length > 0) {
      tx = await this.signAuthEntries({
        contractId,
        tx,
        simulationResponse,
        signers,
      });

      // Simulate again after signing
      simulationResponse = await this.simulateTransaction(tx);
    }

    return {
      tx,
      simulationResponse,
    };
  }

  /**
   * Simulates a transaction using the Stellar network.
   * @param tx - The transaction to simulate.
   * @returns A Promise that resolves to the simulation result.
   * @throws {Error} If the simulation fails.
   */
  public async simulateTransaction(
    tx: Transaction
  ): Promise<rpc.Api.SimulateTransactionSuccessResponse> {
    try {
      const simulationResponse = await this.rpcClient.simulateTransaction(tx);
      if (!rpc.Api.isSimulationSuccess(simulationResponse)) {
        throw new Error(ERRORS.TX_SIM_FAILED);
      }

      return simulationResponse;
    } catch (error) {
      console.error(
        `❌ Error simulating transaction: ${error}. XDR: ${tx.toXDR()}`
      );
      throw error;
    }
  }

  /**
   * Signs a transaction using the source account keypair.
   *
   * @param tx - The transaction to sign, which can be a Transaction object,
   * a FeeBumpTransaction object, or an XDR string representation of the transaction.
   * @returns A Promise that resolves to the signed Transaction or FeeBumpTransaction.
   */

  public async signTransactionWithSourceAccount(
    tx: Transaction | FeeBumpTransaction | string
  ): Promise<Transaction | FeeBumpTransaction> {
    if (typeof tx === "string") {
      tx = TransactionBuilder.fromXDR(tx, this.networkPassphrase);
    }
    tx.sign(this.sourceAccountKeypair);
    return tx;
  }

  /**
   * Prepares a transaction for submission to the Stellar network.
   * @param tx - The transaction to prepare.
   * @returns A Promise that resolves to the prepared transaction.
   */
  public async prepareTransaction(tx: Transaction): Promise<Transaction> {
    const preparedTx = await this.rpcClient.prepareTransaction(tx);
    return preparedTx;
  }

  /**
   * Sends a transaction to the Stellar network.
   * @param tx - The transaction to submit, either as a Transaction object, FeeBumpTransaction object, or an XDR string.
   * @returns A Promise that resolves to the transaction response from the network.
   * @throws If the transaction submission fails.
   */
  public async sendTransaction(
    tx: Transaction | FeeBumpTransaction | string
  ): Promise<rpc.Api.GetSuccessfulTransactionResponse> {
    if (typeof tx === "string") {
      tx = TransactionBuilder.fromXDR(tx, this.networkPassphrase);
    }

    // Send the transaction
    const sendResponse = await this.rpcClient.sendTransaction(tx);
    if (sendResponse.errorResult) {
      throw new Error(ERRORS.SUBMIT_TX_FAILED);
    }

    // Poll for transaction status
    let txResponse = await this.rpcClient.getTransaction(sendResponse.hash);
    while (txResponse.status === rpc.Api.GetTransactionStatus.NOT_FOUND) {
      txResponse = await this.rpcClient.getTransaction(sendResponse.hash);
    }

    // Check if transaction succeeded
    if (txResponse.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return txResponse;
    }

    throw new Error(ERRORS.SUBMIT_TX_FAILED);
  }
}
