import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";

interface PriceCardProps {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume: number;
}

const PriceCard = ({ symbol, name, price, change24h, volume }: PriceCardProps) => {
  const isPositive = change24h >= 0;
  
  return (
    <Card className="p-6 bg-card border-border hover:border-primary/50 transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold text-foreground">{symbol}</h3>
          <p className="text-sm text-muted-foreground">{name}</p>
        </div>
        {isPositive ? (
          <TrendingUp className="w-6 h-6 text-success" />
        ) : (
          <TrendingDown className="w-6 h-6 text-destructive" />
        )}
      </div>
      
      <div className="space-y-3">
        <div>
          <p className="text-3xl font-bold text-foreground">
            ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className={`text-sm font-medium ${isPositive ? 'text-success' : 'text-destructive'}`}>
            {isPositive ? '+' : ''}{change24h.toFixed(2)}%
          </p>
        </div>
        
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">24h Volume</p>
          <p className="text-sm font-medium text-foreground">
            ${(volume / 1e9).toFixed(2)}B
          </p>
        </div>
      </div>
    </Card>
  );
};

export default PriceCard;