import "express-async-errors";

import cors from "cors";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";

import { CreateWalletEndpoint } from "./api/create-wallet";
import { CreateWalletOptionsEndpoint } from "./api/create-wallet-options";
import { FundWalletEndpoint } from "./api/fund-wallet";
import { GetBalanceEndpoint } from "./api/get-balance";
import { RecoverWalletEndpoint } from "./api/recover-wallet";
import { RecoverWalletOptionsEndpoint } from "./api/recover-wallet-options";
import { SignInEndpoint } from "./api/sign-in";
import { SignInOptionsEndpoint } from "./api/sign-in-options";
import { TransferEndpoint } from "./api/transfer";
import { TransferOptionsEndpoint } from "./api/transfer-options";
import {
  closeDatabase,
  getDatabase,
  initializeDatabase,
  runMigrations,
} from "./config/database";
import WebAuthnAuthentication from "./helpers/webauthn/authentication";
import WebAuthnRegistration from "./helpers/webauthn/registration";
import SorobanService from "./interfaces/soroban";
import { WebAuthnChallengeService } from "./interfaces/webauthn-challenge";
import { PasskeyRepository } from "./repositories/passkey/passkey.repository";
import { UserRepository } from "./repositories/user/user.repository";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize database and run migrations
try {
  initializeDatabase();
  getDatabase(); // Establish connection
  runMigrations(); // Run pending migrations
  console.log("✅ Database connection initialized");
} catch (error) {
  console.error("❌ Error initializing database:", error);
  process.exit(1);
}

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Repositories
const userRepository = new UserRepository();
const passkeyRepository = new PasskeyRepository();

// Interfaces
const webauthnChallengeService = new WebAuthnChallengeService();
const sorobanService = new SorobanService();

// Helpers
const webauthnRegistrationHelper = new WebAuthnRegistration(
  passkeyRepository,
  webauthnChallengeService
);
const webauthnAuthenticationHelper = new WebAuthnAuthentication(
  passkeyRepository,
  webauthnChallengeService
);

// Create wallet endpoints
app.get(
  "/api/create-wallet-options/:email",
  async (req: Request, res: Response) => {
    const createWalletOptionsEndpoint = new CreateWalletOptionsEndpoint(
      userRepository,
      webauthnRegistrationHelper
    );
    await createWalletOptionsEndpoint.executeHttp(req, res);
  }
);
app.post("/api/create-wallet", async (req: Request, res: Response) => {
  const createWalletEndpoint = new CreateWalletEndpoint(
    sorobanService,
    webauthnRegistrationHelper,
    userRepository,
    passkeyRepository
  );
  await createWalletEndpoint.executeHttp(req, res);
});

// Sign in endpoints
app.get("/api/sign-in-options/:email", async (req: Request, res: Response) => {
  const signInOptionsEndpoint = new SignInOptionsEndpoint(
    webauthnAuthenticationHelper,
    userRepository,
    passkeyRepository
  );
  await signInOptionsEndpoint.executeHttp(req, res);
});
app.post("/api/sign-in", async (req: Request, res: Response) => {
  const signInEndpoint = new SignInEndpoint(
    webauthnAuthenticationHelper,
    userRepository,
    passkeyRepository
  );
  await signInEndpoint.executeHttp(req, res);
});

// Fund wallet endpoints
app.post("/api/fund-wallet", async (req: Request, res: Response) => {
  const fundWalletEndpoint = new FundWalletEndpoint(sorobanService);
  await fundWalletEndpoint.executeHttp(req, res);
});

// Get balance endpoints
app.get(
  "/api/get-balance/:wallet_address",
  async (req: Request, res: Response) => {
    const getBalanceEndpoint = new GetBalanceEndpoint(sorobanService);
    await getBalanceEndpoint.executeHttp(req, res);
  }
);

// Transfer endpoints
app.get("/api/transfer-options", async (req: Request, res: Response) => {
  const transferOptionsEndpoint = new TransferOptionsEndpoint(
    userRepository,
    passkeyRepository,
    webauthnAuthenticationHelper,
    sorobanService
  );
  await transferOptionsEndpoint.executeHttp(req, res);
});
app.post("/api/transfer", async (req: Request, res: Response) => {
  const transferEndpoint = new TransferEndpoint(
    sorobanService,
    userRepository,
    passkeyRepository,
    webauthnAuthenticationHelper
  );
  await transferEndpoint.executeHttp(req, res);
});

// Recover wallet endpoints
app.get(
  "/api/recover-wallet-options/:email",
  async (req: Request, res: Response) => {
    const recoverWalletOptionsEndpoint = new RecoverWalletOptionsEndpoint(
      userRepository,
      passkeyRepository,
      webauthnRegistrationHelper
    );
    await recoverWalletOptionsEndpoint.executeHttp(req, res);
  }
);
app.post("/api/recover-wallet", async (req: Request, res: Response) => {
  const recoverWalletEndpoint = new RecoverWalletEndpoint(
    sorobanService,
    webauthnRegistrationHelper,
    userRepository,
    passkeyRepository
  );
  await recoverWalletEndpoint.executeHttp(req, res);
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error("❌ Error:", err.message);
  res.status(400).json({ error: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down gracefully...");
  closeDatabase();
  process.exit(0);
});
