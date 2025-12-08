/**
 * User creation data (without auto-generated fields)
 */
export interface CreateUserData {
  email: string;
  walletContractAddress?: string | null;
}

/**
 * User update data (all fields optional)
 */
export interface UpdateUserData {
  email?: string;
  walletContractAddress?: string | null;
}
