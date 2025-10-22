import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, AlertCircle } from "lucide-react";

interface TradingSignalProps {
  asset: string;
  signal: "BUY" | "SELL" | "HOLD";
  confidence: number;
  strategies: string[];
  timeframe: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
}

const TradingSignal = ({ asset, signal, confidence, strategies, timeframe, riskLevel }: TradingSignalProps) => {
  const signalColors = {
    BUY: "text-success",
    SELL: "text-destructive",
    HOLD: "text-chart-neutral"
  };

  const riskColors = {
    LOW: "bg-success/20 text-success",
    MEDIUM: "bg-chart-neutral/20 text-chart-neutral",
    HIGH: "bg-destructive/20 text-destructive"
  };

  const SignalIcon = signal === "BUY" ? TrendingUp : signal === "SELL" ? TrendingDown : AlertCircle;

  return (
    <Card className="p-6 bg-card border-border hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <SignalIcon className={`w-8 h-8 ${signalColors[signal]}`} />
          <div>
            <h3 className="text-xl font-bold text-foreground">{asset}</h3>
            <p className="text-sm text-muted-foreground">{timeframe}</p>
          </div>
        </div>
        <Badge className={riskColors[riskLevel]}>{riskLevel} RISK</Badge>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-2xl font-bold ${signalColors[signal]}`}>{signal}</span>
            <span className="text-lg font-semibold text-foreground">{confidence}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-500 ${
                signal === "BUY" ? "bg-success" : signal === "SELL" ? "bg-destructive" : "bg-chart-neutral"
              }`}
              style={{ width: `${confidence}%` }}
            />
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground mb-2">Active Strategies</p>
          <div className="flex flex-wrap gap-2">
            {strategies.map((strategy, idx) => (
              <Badge key={idx} variant="outline" className="text-xs">
                {strategy}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default TradingSignal;