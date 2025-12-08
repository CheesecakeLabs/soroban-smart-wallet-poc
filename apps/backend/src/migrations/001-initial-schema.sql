-- Migration: 001-initial-schema.sql
-- Creates users and passkeys tables

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  userId VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  walletContractAddress VARCHAR(255),
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create passkeys table
CREATE TABLE IF NOT EXISTS passkeys (
  credentialId VARCHAR(255) PRIMARY KEY,
  credentialPublicKey BLOB NOT NULL,
  credentialHexPublicKey VARCHAR NOT NULL,
  webauthnUserId VARCHAR(255) NOT NULL,
  counter INTEGER NOT NULL,
  label VARCHAR NOT NULL,
  deviceType VARCHAR(32) NOT NULL,
  backedUp BOOLEAN NOT NULL,
  transports VARCHAR(255),
  user_id VARCHAR(36) NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(userId) ON DELETE CASCADE
);

-- Create index on passkeys for webauthnUserId and user_id
CREATE INDEX IF NOT EXISTS IDX_passkeys_webauthnUserId_user 
ON passkeys(webauthnUserId, user_id);

