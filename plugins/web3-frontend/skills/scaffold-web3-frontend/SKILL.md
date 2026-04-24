---
name: scaffold-web3-frontend
description: Create production-ready React + TypeScript + Vite frontends for Web3 applications with wallet integration (Reown AppKit), blockchain interactions (ethers.js), and modern UI (Tailwind CSS + shadcn/ui). Use when creating a new blockchain-enabled frontend from scratch, especially for multi-chain DeFi applications, NFT platforms, DAO interfaces, or any dApp requiring wallet authentication and smart contract interactions. Includes auth context, wallet provider, organized folder structure (pages, components, queries, ABIs), Docker deployment, and SIWE (Sign-In with Ethereum) patterns.
---

# Scaffold Web3 Frontend

Create production-ready Web3 frontends with wallet integration, blockchain queries, and modern UI.

## Quick Start

To scaffold a new Web3 frontend:

1. Copy the template to target directory:
```bash
cp -r assets/template/* /path/to/new-project/
```

2. Install dependencies:
```bash
cd /path/to/new-project
npm install
```

3. Configure environment:
```bash
cp .env.example .env.local
# Edit .env.local with your Reown AppKit Project ID
```

4. Customize the app:
- Update metadata in `src/App.tsx`
- Configure chains in `src/App.tsx`
- Add your pages in `src/pages/`
- Add contract ABIs in `src/abis/`

5. Run development server:
```bash
npm run dev
```

## Tech Stack

The template includes:

- **React 19** + **TypeScript**
- **Vite 7** - Fast builds and HMR
- **Tailwind CSS 4** - Utility-first styling
- **shadcn/ui** - High-quality React components
- **Reown AppKit** - Multi-wallet connection (WalletConnect)
- **ethers.js v6** - Blockchain interactions
- **React Router v7** - Client-side routing
- **Sonner** - Toast notifications

## Template Structure

```
template/
├── src/
│   ├── components/
│   │   └── ui/           # shadcn/ui components (Button, Card, Sonner)
│   ├── contexts/
│   │   ├── auth-context.tsx           # Auth state management
│   │   └── wallet-provider-context.tsx # Wallet provider access
│   ├── pages/
│   │   └── home.tsx      # Example home page
│   ├── queries/          # Blockchain queries/interactions
│   ├── abis/             # Contract ABIs
│   ├── lib/              # Utilities (cn helper)
│   ├── types/            # TypeScript types
│   ├── index.css         # Tailwind + theme config
│   ├── App.tsx           # App setup + routing
│   └── main.tsx          # Entry point
├── public/               # Static assets
├── Dockerfile            # Production deployment
├── nginx.conf            # Nginx config for SPA
├── package.json
├── vite.config.ts
├── tsconfig.json
├── components.json       # shadcn/ui config
└── .env.example
```

## Core Contexts

### AuthContext

Manages wallet connection state and provides user info:

```tsx
import { useAuth } from "@/contexts/auth-context";

function MyComponent() {
  const { user, signOut } = useAuth();
  
  if (!user) return <div>Not connected</div>;
  
  return (
    <div>
      <p>Address: {user.address}</p>
      <p>Chain: {user.chainId}</p>
      <button onClick={signOut}>Disconnect</button>
    </div>
  );
}
```

### WalletProviderContext

Provides raw EIP-1193 wallet provider for contract interactions:

```tsx
import { useWallet } from "@/contexts/wallet-provider-context";
import { ethers } from "ethers";

function useBalance() {
  const { wallet } = useWallet();
  
  async function getBalance(address: string) {
    if (!wallet) return;
    const provider = new ethers.BrowserProvider(wallet);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  }
  
  return { getBalance };
}
```

## Configuration

### Reown AppKit Setup

Get a project ID from https://cloud.reown.com/ and add to `.env.local`:

```env
VITE_APP_KIT_PROJECT_ID=your_project_id_here
```

Configure in `src/App.tsx`:

```tsx
import { createAppKit } from "@reown/appkit/react";
import { EthersAdapter } from "@reown/appkit-adapter-ethers";
import { mainnet, polygon } from "@reown/appkit/networks";

createAppKit({
  adapters: [new EthersAdapter()],
  networks: [mainnet, polygon],
  metadata: {
    name: "Your App Name",
    description: "Your App Description",
    url: "https://yourapp.com",
    icons: ["/logo.png"],
  },
  projectId: import.meta.env.VITE_APP_KIT_PROJECT_ID,
  features: {
    connectMethodsOrder: ["wallet"],
    send: false,
    swaps: false,
    email: false,
    onramp: false,
  },
});
```

### Multi-Chain Support

Add chains from `@reown/appkit/networks`:

```tsx
import { mainnet, polygon, arbitrum, optimism } from "@reown/appkit/networks";

createAppKit({
  networks: [mainnet, polygon, arbitrum, optimism],
  // ...
});
```

## Adding Features

### New Page

1. Create page component:
```tsx
// src/pages/dashboard.tsx
export default function DashboardPage() {
  return <div>Dashboard</div>;
}
```

2. Add route in `src/App.tsx`:
```tsx
<Route path="/dashboard" element={<DashboardPage />} />
```

### Contract Integration

1. Add ABI:
```tsx
// src/abis/my-contract.ts
export const MY_CONTRACT_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
] as const;

export const MY_CONTRACT_ADDRESS = "0x...";
```

2. Create query:
```tsx
// src/queries/my-contract.ts
import { ethers } from "ethers";
import { MY_CONTRACT_ABI, MY_CONTRACT_ADDRESS } from "@/abis/my-contract";

export async function getTokenBalance(
  wallet: Eip1193Provider,
  address: string
): Promise<string> {
  const provider = new ethers.BrowserProvider(wallet);
  const contract = new ethers.Contract(
    MY_CONTRACT_ADDRESS,
    MY_CONTRACT_ABI,
    provider
  );
  const balance = await contract.balanceOf(address);
  return ethers.formatEther(balance);
}
```

3. Use in component:
```tsx
import { useWallet } from "@/contexts/wallet-provider-context";
import { getTokenBalance } from "@/queries/my-contract";

function TokenBalance() {
  const { wallet } = useWallet();
  const [balance, setBalance] = useState<string>();
  
  useEffect(() => {
    if (wallet) {
      getTokenBalance(wallet, address).then(setBalance);
    }
  }, [wallet]);
  
  return <div>Balance: {balance}</div>;
}
```

### shadcn/ui Components

Add components using the shadcn CLI:

```bash
npx shadcn@latest add button
npx shadcn@latest add dialog
npx shadcn@latest add table
```

Components are added to `src/components/ui/` and automatically configured.

## Production Deployment

### Docker Build

```bash
docker build -t my-web3-app \
  --build-arg VITE_ENVIRONMENT=production \
  --build-arg VITE_APP_KIT_PROJECT_ID=your_project_id \
  --build-arg VITE_CHAIN_IDS=1,137 \
  .
```

### Docker Run

```bash
docker run -p 80:80 my-web3-app
```

The Dockerfile uses multi-stage builds:
1. Build stage: Installs deps, builds with Vite
2. Runtime stage: Serves with nginx

## Architecture Details

For in-depth information about folder organization, multi-chain patterns, contract interaction patterns, and best practices, see [references/architecture.md](references/architecture.md).

## Customization Checklist

When creating a new project:

- [ ] Update app metadata in `src/App.tsx` (name, description, URL, icons)
- [ ] Configure supported chains in `src/App.tsx`
- [ ] Set Reown AppKit Project ID in `.env.local`
- [ ] Update `index.html` title and favicon
- [ ] Customize theme colors in `src/index.css`
- [ ] Add your contract ABIs to `src/abis/`
- [ ] Remove example components/pages as needed
- [ ] Update README.md with your project details
