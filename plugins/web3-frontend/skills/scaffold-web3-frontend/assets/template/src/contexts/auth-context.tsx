/* eslint-disable react-refresh/only-export-components */
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  useDisconnect,
  useAppKitAccount,
  useAppKitNetwork,
} from "@reown/appkit/react";

type UserData = {
  address: string;
  chainId: number;
};

type AuthContextType = {
  user: UserData | null;
  signOut: () => void;
};

export const AuthContext = React.createContext<AuthContextType>({
  user: null,
  signOut: () => {},
} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { address, isConnected, status } = useAppKitAccount();
  const { disconnect } = useDisconnect();
  const { chainId } = useAppKitNetwork();

  const user = React.useMemo<UserData | null>(() => {
    if (!isConnected || !address) return null;
    return {
      address,
      chainId: typeof chainId === "number" ? chainId : -1,
    };
  }, [address, chainId, isConnected]);

  const signOut = React.useCallback(() => {
    disconnect();
  }, [disconnect]);

  React.useEffect(() => {
    const isHomeRoute = location.pathname === "/";
    const isAuthReady = status !== "connecting" && status !== "reconnecting";

    if (!isAuthReady) return;

    // Add your navigation logic here based on authentication state
    // Example: redirect to login if not connected
  }, [navigate, location, isConnected, address, status]);

  return (
    <AuthContext.Provider value={{ user, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
