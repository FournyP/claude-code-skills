# Web3 Frontend Architecture Reference

This document provides detailed architectural guidance for the web3-frontend-builder skill.

## Folder Structure Details

### `/src/components`

Organize React components by feature or domain:

```
components/
├── ui/              # shadcn/ui base components
├── layout/          # Layout components (Header, Footer, Sidebar)
├── wallet/          # Wallet-specific components
└── [feature]/       # Feature-specific components
```

**Page-specific components**: Create subdirectories for complex pages:
```
components/
└── dashboard/
    ├── stats-card.tsx
    ├── transaction-list.tsx
    └── chart.tsx
```

### `/src/contexts`

Two core contexts are provided:

1. **AuthContext** (`auth-context.tsx`):
   - Manages wallet connection state
   - Provides `user` object with address and chainId
   - Handles routing based on auth state
   - Use `useAuth()` hook to access

2. **WalletProviderContext** (`wallet-provider-context.tsx`):
   - Provides raw EIP-1193 wallet provider
   - Use `useWallet()` hook to access
   - Used for direct contract interactions

### `/src/pages`

One component per route. Keep pages thin - move complex logic to components or queries.

```tsx
// pages/dashboard.tsx
import { DashboardStats } from "@/components/dashboard/stats-card";

export default function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <DashboardStats />
    </div>
  );
}
```

### `/src/queries`

Organize blockchain interactions and data fetching:

```
queries/
├── index.ts         # Exports all queries
├── balance.ts       # Balance-related queries
├── token.ts         # Token queries (ERC20, etc.)
└── contracts.ts     # Contract-specific queries
```

**Pattern for queries**:
```tsx
// queries/balance.ts
import { ethers } from "ethers";
import type { Eip1193Provider } from "ethers";

export async function getBalance(
  wallet: Eip1193Provider,
  address: string
): Promise<string> {
  const provider = new ethers.BrowserProvider(wallet);
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
}
```

### `/src/abis`

Store contract ABIs as TypeScript constants:

```tsx
// abis/my-contract.ts
export const MY_CONTRACT_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
] as const;

export const MY_CONTRACT_ADDRESS = "0x...";
```

For large ABIs, use JSON files and import:
```tsx
import MyContractABI from "./my-contract.json";
```

### `/src/lib`

Utility functions and helpers:
- `utils.ts`: Already includes `cn()` for className merging
- Add wallet formatters, date helpers, etc.

### `/src/types`

TypeScript type definitions:
- API response types
- Contract types
- Domain models

## Reown AppKit Configuration

Configure in `App.tsx`:

```tsx
createAppKit({
  adapters: [new EthersAdapter()],
  networks: [mainnet, polygon, ...],  // Configure your chains
  metadata: {
    name: "Your App Name",
    description: "Your App Description",
    url: "https://yourapp.com",
    icons: ["/logo.png"],
  },
  projectId,  // From VITE_APP_KIT_PROJECT_ID
  features: {
    send: false,        // Disable send feature
    swaps: false,       // Disable swaps
    email: false,       // Disable email login
    onramp: false,      // Disable onramp
    socials: false,     // Disable social logins
    analytics: false,   // Disable analytics
    connectMethodsOrder: ["wallet"],  // Only wallet connections
  },
});
```

## Multi-Chain Configuration

To support multiple chains dynamically:

1. **Define chains** in a config file:
```tsx
// configs/chains.ts
import { mainnet, polygon, arbitrum } from "@reown/appkit/networks";

const chainIds = import.meta.env.VITE_CHAIN_IDS.split(",").map(Number);

export const configuredNetworks = [mainnet, polygon, arbitrum].filter(
  (network) => chainIds.includes(network.chainId)
);
```

2. **Use in AppKit**:
```tsx
import { configuredNetworks } from "@/configs/chains";

createAppKit({
  networks: configuredNetworks,
  // ...
});
```

## Environment Variables

Required:
- `VITE_APP_KIT_PROJECT_ID`: Reown AppKit project ID
- `VITE_CHAIN_IDS`: Comma-separated chain IDs (e.g., "1,137")

Optional:
- `VITE_ENVIRONMENT`: development/staging/production
- Chain-specific RPC URLs: `VITE_CHAINS_{CHAIN_ID}_RPC_URL`

## Styling Conventions

- Use Tailwind utility classes
- Prefer shadcn/ui components over custom implementations
- Use `cn()` from `@/lib/utils` for conditional classes:

```tsx
<div className={cn("base-class", isActive && "active-class")} />
```

## Adding New Pages

1. Create page component in `/src/pages/`
2. Add route in `App.tsx`:
```tsx
<Route path="/new-page" element={<NewPage />} />
```

3. (Optional) Add to navigation/layout

## Contract Interactions

Example pattern using ethers.js:

```tsx
import { ethers } from "ethers";
import { useWallet } from "@/contexts/wallet-provider-context";
import { MY_CONTRACT_ABI, MY_CONTRACT_ADDRESS } from "@/abis/my-contract";

export function useMyContract() {
  const { wallet } = useWallet();

  const transfer = async (to: string, amount: string) => {
    if (!wallet) throw new Error("Wallet not connected");
    
    const provider = new ethers.BrowserProvider(wallet);
    const signer = await provider.getSigner();
    const contract = new ethers.Contract(
      MY_CONTRACT_ADDRESS,
      MY_CONTRACT_ABI,
      signer
    );
    
    const tx = await contract.transfer(to, ethers.parseEther(amount));
    return await tx.wait();
  };

  return { transfer };
}
```

## Best Practices

1. **Separate concerns**: Keep blockchain logic in `/queries`, UI in `/components`
2. **Type safety**: Define TypeScript types for all contract interactions
3. **Error handling**: Always wrap wallet interactions in try/catch
4. **Loading states**: Show loading UI during blockchain operations
5. **Transaction feedback**: Use toasts (sonner) for transaction status
6. **Chain awareness**: Check user is on correct chain before interactions
