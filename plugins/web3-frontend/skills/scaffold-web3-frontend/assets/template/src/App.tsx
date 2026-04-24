import React from "react";
import HomePage from "./pages/home";
import { createAppKit } from "@reown/appkit/react";
import { AuthProvider } from "./contexts/auth-context";
import { Route, Routes } from "react-router-dom";
import { EthersAdapter } from "@reown/appkit-adapter-ethers";
import { mainnet, polygon } from "@reown/appkit/networks";

const projectId = import.meta.env.VITE_APP_KIT_PROJECT_ID;

const metadata = {
  name: "Web3 App",
  description: "Web3 Application",
  url: "https://reown.com/appkit",
  icons: ["/vite.svg"],
};

function App() {
  React.useMemo(() => {
    createAppKit({
      adapters: [new EthersAdapter()],
      networks: [mainnet, polygon],
      metadata,
      projectId,
      features: {
        send: false,
        swaps: false,
        email: false,
        onramp: false,
        socials: false,
        analytics: false,
        connectMethodsOrder: ["wallet"],
      },
    });
  }, []);

  return (
    <AuthProvider>
      <div className="flex flex-col min-h-screen">
        <Routes>
          <Route path="/" element={<HomePage />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
