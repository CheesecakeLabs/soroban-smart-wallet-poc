import { UserWithPasskeys } from "../../entities/user.entity";
import { PasskeyRepository } from "../../repositories/passkey/passkey.repository";
import { UserRepository } from "../../repositories/user/user.repository";

export async function getUserWithPasskeysByEmail(
  email: string,
  userRepository: UserRepository,
  passkeyRepository: PasskeyRepository
): Promise<UserWithPasskeys> {
  const user = await userRepository.readUserByEmail(email);
  if (!user) {
    throw new Error("User not found");
  }
  const passkeys = await passkeyRepository.listPasskeysByUser(user.userId);
  return { ...user, passkeys };
}

export async function getUserWithPasskeysByWalletAddress(
  walletAddress: string,
  userRepository: UserRepository,
  passkeyRepository: PasskeyRepository
): Promise<UserWithPasskeys> {
  const user = await userRepository.readUserByWalletAddress(walletAddress);
  if (!user) {
    throw new Error("User not found");
  }
  const passkeys = await passkeyRepository.listPasskeysByUser(user.userId);
  return { ...user, passkeys };
}
