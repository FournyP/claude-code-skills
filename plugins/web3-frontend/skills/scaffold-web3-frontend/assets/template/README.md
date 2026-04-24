# Web3 Frontend Template

A React + TypeScript + Vite frontend template for Web3 applications with wallet integration.

## Features

- ⚛️ React 19 + TypeScript
- ⚡ Vite 7 for fast builds
- 🎨 Tailwind CSS 4 + shadcn/ui components
- 👛 Reown AppKit for wallet connection
- 🔗 Ethers.js v6 for blockchain interactions
- 🎭 Context-based auth and wallet provider
- 📁 Organized folder structure

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and configure:
   ```bash
   cp .env.example .env.local
   ```

3. Get a Reown AppKit Project ID from https://cloud.reown.com/ and add it to `.env.local`

4. Run development server:
   ```bash
   npm run dev
   ```

## Project Structure

```
src/
├── components/       # React components
│   └── ui/          # shadcn/ui components
├── contexts/        # React contexts (auth, wallet)
├── pages/           # Page components
├── queries/         # Blockchain queries and interactions
├── abis/            # Contract ABIs
├── lib/             # Utility functions
└── types/           # TypeScript type definitions
```

## Building for Production

```bash
npm run build
```

## Docker Deployment

```bash
docker build -t web3-app \
  --build-arg VITE_ENVIRONMENT=production \
  --build-arg VITE_APP_KIT_PROJECT_ID=your_project_id \
  --build-arg VITE_CHAIN_IDS=1,137 \
  .

docker run -p 80:80 web3-app
```
