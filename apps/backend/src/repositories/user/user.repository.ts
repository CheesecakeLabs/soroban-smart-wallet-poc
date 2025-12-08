import { randomUUID } from "crypto";

import { getDatabase } from "../../config/database";
import type { User } from "../../entities/user.entity";
import type { CreateUserData, UpdateUserData } from "./types";

export class UserRepository {
  private db = getDatabase();

  /**
   * Create a new user
   */
  async createUser(data: CreateUserData): Promise<User> {
    const userId = randomUUID();
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO users (userId, email, walletContractAddress, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(userId, data.email, data.walletContractAddress || null, now, now);

    const user = await this.readUser(userId);
    if (!user) {
      throw new Error("Failed to create user");
    }
    return user;
  }

  /**
   * Read a user by ID
   */
  async readUser(userId: string): Promise<User | null> {
    const row = this.db
      .prepare("SELECT * FROM users WHERE userId = ?")
      .get(userId) as any;

    if (!row) {
      return null;
    }

    return {
      userId: row.userId,
      email: row.email,
      walletContractAddress: row.walletContractAddress,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Read a user by email
   */
  async readUserByEmail(email: string): Promise<User | null> {
    const row = this.db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email) as any;

    if (!row) {
      return null;
    }

    return {
      userId: row.userId,
      email: row.email,
      walletContractAddress: row.walletContractAddress,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Read a user by wallet contract address
   */
  async readUserByWalletAddress(
    walletContractAddress: string
  ): Promise<User | null> {
    const row = this.db
      .prepare("SELECT * FROM users WHERE walletContractAddress = ?")
      .get(walletContractAddress) as any;

    if (!row) {
      return null;
    }

    return {
      userId: row.userId,
      email: row.email,
      walletContractAddress: row.walletContractAddress,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Update a user
   */
  async updateUser(userId: string, data: UpdateUserData): Promise<User | null> {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.email !== undefined) {
      updates.push("email = ?");
      values.push(data.email);
    }

    if (data.walletContractAddress !== undefined) {
      updates.push("walletContractAddress = ?");
      values.push(data.walletContractAddress);
    }

    if (updates.length === 0) {
      return this.readUser(userId);
    }

    updates.push("updatedAt = ?");
    values.push(new Date().toISOString());
    values.push(userId);

    this.db
      .prepare(`UPDATE users SET ${updates.join(", ")} WHERE userId = ?`)
      .run(...values);

    return this.readUser(userId);
  }

  /**
   * Delete a user
   */
  async deleteUser(userId: string): Promise<boolean> {
    const result = this.db
      .prepare("DELETE FROM users WHERE userId = ?")
      .run(userId);

    return result.changes > 0;
  }

  /**
   * List all users
   */
  async listUsers(): Promise<User[]> {
    const rows = this.db
      .prepare("SELECT * FROM users ORDER BY createdAt DESC")
      .all() as any[];

    return rows.map((row) => ({
      userId: row.userId,
      email: row.email,
      walletContractAddress: row.walletContractAddress,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }
}
