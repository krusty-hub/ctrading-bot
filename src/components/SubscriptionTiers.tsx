import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";

interface TierCardProps {
  tier: number;
  name: string;
  price: string;
  predictions: string;
  features: string[];
  isPopular?: boolean;
  onSubscribe: (tier: number) => void;
}

const TierCard = ({ tier, name, price, predictions, features, isPopular, onSubscribe }: TierCardProps) => (
  <Card className={`p-6 relative ${isPopular ? 'border-primary border-2' : ''}`}>
    {isPopular && (
      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
        Most Popular
      </Badge>
    )}
    <div className="text-center mb-6">
      <h3 className="text-2xl font-bold text-foreground mb-2">{name}</h3>
      <div className="text-4xl font-bold text-primary mb-2">${price}</div>
      <p className="text-muted-foreground">per month in USDT/USDC</p>
    </div>
    
    <div className="mb-6">
      <p className="text-center text-lg font-semibold text-foreground mb-4">
        {predictions}
      </p>
      <ul className="space-y-3">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start gap-2">
            <Check className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
    
    <Button 
      className="w-full" 
      variant={isPopular ? "default" : "outline"}
      onClick={() => onSubscribe(tier)}
    >
      Subscribe Now
    </Button>
  </Card>
);

interface SubscriptionTiersProps {
  onSubscribe: (tier: number) => void;
}

const SubscriptionTiers = ({ onSubscribe }: SubscriptionTiersProps) => {
  const tiers = [
    {
      tier: 1,
      name: "Starter",
      price: "15",
      predictions: "250 Trade Setups",
      features: [
        "250 AI-powered predictions per month",
        "Live market data",
        "Basic technical analysis",
        "Entry, TP & SL prices",
        "Email support"
      ]
    },
    {
      tier: 2,
      name: "Professional",
      price: "30",
      predictions: "600 Trade Setups",
      features: [
        "600 AI-powered predictions per month",
        "Live market data with faster refresh",
        "Advanced technical analysis",
        "Entry, TP & SL prices",
        "News sentiment analysis",
        "Priority email support"
      ],
      isPopular: true
    },
    {
      tier: 3,
      name: "Elite",
      price: "50",
      predictions: "Unlimited Setups",
      features: [
        "Unlimited AI-powered predictions",
        "Real-time market data",
        "Premium technical analysis",
        "Entry, TP & SL prices",
        "Advanced news sentiment analysis",
        "Early trade alerts",
        "Premium analytics dashboard",
        "24/7 priority support"
      ]
    }
  ];

  return (
    <div className="py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-foreground mb-3">
          Choose Your Plan
        </h2>
        <p className="text-muted-foreground">
          Upgrade to get more predictions and premium features
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {tiers.map((tier) => (
          <TierCard key={tier.tier} {...tier} onSubscribe={onSubscribe} />
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="text-sm text-muted-foreground">
          All payments are processed securely via crypto (USDT/USDC)
        </p>
      </div>
    </div>
  );
};

export default SubscriptionTiers;
