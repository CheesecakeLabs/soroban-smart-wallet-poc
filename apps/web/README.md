# Web Application

React frontend application for the Soroban Smart Wallet POC.

## Features

- ⚡️ Vite for fast development and building
- ⚛️ React 19
- 🎨 Tailwind CSS for styling
- 🔐 WebAuthn/Passkey integration
- 💰 Wallet balance display and transfers

## Development

```bash
npm run dev
```

The application will start on `http://localhost:5173`.

## Build

```bash
npm run build
```

The built files will be in the `dist` directory.

## Preview Production Build

```bash
npm run preview
```

## Environment Variables

Create a `.env` file if you need to customize the backend URL:

```env
VITE_API_URL=http://localhost:3000
```

## Usage

1. **Create Wallet**: Enter your email and register a passkey
2. **Sign In**: Use your passkey to authenticate
3. **Fund Wallet**: Add testnet XLM to your wallet
4. **Transfer**: Send XLM to other addresses using passkey signing
