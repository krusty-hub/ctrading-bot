import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, LogOut, Shield, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Subscription {
  tier: number;
  predictions_used: number;
  predictions_limit: number;
  status: string;
}

const Header = () => {
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkUser();

    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchUserData(session.user.id);
        } else {
          setSubscription(null);
          setIsAdmin(false);
        }
      }
    );

    return () => authSubscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      await fetchUserData(user.id);
    }
  };

  const fetchUserData = async (userId: string) => {
    try {
      const [{ data: subData }, { data: roleData }] = await Promise.all([
        supabase
          .from("subscriptions")
          .select("tier, predictions_used, predictions_limit, status")
          .eq("user_id", userId)
          .single(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .single(),
      ]);

      if (subData) setSubscription(subData);
      if (roleData) setIsAdmin(roleData.role === "admin");
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Signed out",
      description: "You've been successfully signed out.",
    });
    navigate("/auth");
  };

  const getTierLabel = (tier: number) => {
    switch (tier) {
      case 0: return "Free";
      case 1: return "Tier 1";
      case 2: return "Tier 2";
      case 3: return "Tier 3";
      default: return "Free";
    }
  };

  const getPredictionsRemaining = () => {
    if (!subscription) return 0;
    if (subscription.tier === 3) return "∞";
    return Math.max(0, subscription.predictions_limit - subscription.predictions_used);
  };

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Trade AI Bot</h1>
          </div>

          <div className="flex items-center gap-4">
            {user && subscription && (
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  {getTierLabel(subscription.tier)}
                </Badge>
                <Badge variant={subscription.predictions_used >= subscription.predictions_limit && subscription.tier !== 3 ? "destructive" : "default"}>
                  {getPredictionsRemaining()} predictions left
                </Badge>
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin")}
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Admin
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <Button onClick={() => navigate("/auth")}>
                Sign In
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
