import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const { user, signOut } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8">
      <h1 className="text-4xl font-bold mb-8">Welcome to Web3 App</h1>
      
      {user ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-lg">Connected: {user.address}</p>
          <p className="text-sm text-muted-foreground">Chain ID: {user.chainId}</p>
          <Button onClick={signOut}>Disconnect</Button>
        </div>
      ) : (
        <div>
          <appkit-button />
        </div>
      )}
    </div>
  );
}
