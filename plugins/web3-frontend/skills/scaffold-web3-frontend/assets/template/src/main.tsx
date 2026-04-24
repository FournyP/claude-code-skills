import "./index.css";
import App from "./App.tsx";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner.tsx";
import { WalletProvider } from "./contexts/wallet-provider-context.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <WalletProvider>
        <Toaster />
        <App />
      </WalletProvider>
    </BrowserRouter>
  </StrictMode>,
);
