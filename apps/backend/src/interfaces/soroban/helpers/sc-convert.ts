import {
  Address,
  nativeToScVal,
  scValToBigInt,
  StrKey,
  xdr,
  XdrLargeInt,
} from "@stellar/stellar-sdk";
import Big from "big.js";

import { SorobanEntryAddress } from "../types";

export const ScConvert = {
  // ==========================================================================
  // To ScVal Converters
  // ==========================================================================

  accountIdToScVal: (accountId: string): xdr.ScVal => {
    return new Address(accountId).toScVal();
  },

  addressToScVal: (value: string): xdr.ScVal => {
    return Address.fromString(value).toScVal();
  },

  bufferToScVal: (value: Buffer): xdr.ScVal => {
    return nativeToScVal(value, { type: "bytes" });
  },

  hexPublicKeyToScVal: (hexPublicKey: string): xdr.ScVal => {
    if (hexPublicKey.length % 2 !== 0) throw new Error("Invalid hex string");

    const publicKeyBuffer = Uint8Array.from(
      hexPublicKey.match(/.{1,2}/g)!.map((b) => parseInt(b, 16))
    );

    if (publicKeyBuffer.length !== 65) {
      throw new Error("Invalid public key length, expected 65 bytes");
    }

    return nativeToScVal(publicKeyBuffer, { type: "bytes" });
  },

  stringToScVal: (value: string): xdr.ScVal => {
    return new XdrLargeInt("i128", value).toScVal();
  },

  // ==========================================================================
  // From ScVal Converters
  // ==========================================================================

  scValToBigInt: (scVal: xdr.ScVal): bigint => {
    return scValToBigInt(scVal);
  },

  scValToFormatString(scVal: xdr.ScVal): string {
    const biVal: bigint = this.scValToBigInt(scVal).valueOf();
    const strVal = Big(biVal.toString()).div(1e7).toString();

    if (biVal > 0 && strVal.indexOf(".") !== -1) {
      const convVal = strVal.split(".");
      return `${convVal[0]}.${convVal[1].padEnd(7, "0")}`;
    } else if (biVal > 0 && strVal.indexOf(".") === -1) {
      return Big(this.scValToBigInt(scVal).valueOf().toString())
        .div(1e7)
        .toString();
    }

    return biVal.toString();
  },

  // ==========================================================================
  // String Utilities
  // ==========================================================================

  stringToPaddedString(value: string): string {
    const floatVal = parseFloat(value);
    const intVal = Math.round(floatVal * 1e7);
    return intVal.toString();
  },

  // ==========================================================================
  // Address Utilities
  // ==========================================================================

  accountId: (scAddress: xdr.ScAddress): string => {
    return StrKey.encodeEd25519PublicKey(scAddress.accountId().ed25519());
  },

  contractId: (scAddress: xdr.ScAddress): string => {
    // Necessary rule disabled due to Stellar release candidate package version
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    return Address.contract(scAddress.contractId()).toString();
  },

  sorobanEntryAddressFromScAddress: (
    scAddress: xdr.ScAddress
  ): SorobanEntryAddress => {
    switch (scAddress.switch()) {
      case xdr.ScAddressType.scAddressTypeAccount():
        return {
          id: StrKey.encodeEd25519PublicKey(scAddress.accountId().ed25519()),
          type: xdr.ScAddressType.scAddressTypeAccount(),
          scAddress,
        };
      case xdr.ScAddressType.scAddressTypeContract():
        return {
          // Necessary rule disabled due to Stellar release candidate package version
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          id: Address.contract(scAddress.contractId()).toString(),
          type: xdr.ScAddressType.scAddressTypeContract(),
          scAddress,
        };
      default:
        throw new Error("Invalid address type");
    }
  },
};
