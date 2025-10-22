import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Calculator } from "lucide-react";

const RiskCalculator = () => {
  const [accountSize, setAccountSize] = useState("");
  const [riskPercent, setRiskPercent] = useState("2");
  const [entryPrice, setEntryPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");

  const calculateLotSize = () => {
    const account = parseFloat(accountSize);
    const risk = parseFloat(riskPercent);
    const entry = parseFloat(entryPrice);
    const stop = parseFloat(stopLoss);

    if (!account || !risk || !entry || !stop) return null;

    const riskAmount = (account * risk) / 100;
    const pipDifference = Math.abs(entry - stop);
    const lotSize = riskAmount / pipDifference;

    return {
      riskAmount: riskAmount.toFixed(2),
      lotSize: lotSize.toFixed(4),
      pipDifference: pipDifference.toFixed(5)
    };
  };

  const result = calculateLotSize();

  return (
    <Card className="p-6 bg-card border-border">
      <div className="flex items-center gap-2 mb-6">
        <Calculator className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Risk Management Calculator</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="accountSize" className="text-foreground">Account Size ($)</Label>
          <Input
            id="accountSize"
            type="number"
            value={accountSize}
            onChange={(e) => setAccountSize(e.target.value)}
            placeholder="10000"
            className="bg-background border-border text-foreground"
          />
        </div>

        <div>
          <Label htmlFor="riskPercent" className="text-foreground">Risk Per Trade (%)</Label>
          <Input
            id="riskPercent"
            type="number"
            value={riskPercent}
            onChange={(e) => setRiskPercent(e.target.value)}
            placeholder="2"
            className="bg-background border-border text-foreground"
          />
        </div>

        <div>
          <Label htmlFor="entryPrice" className="text-foreground">Entry Price</Label>
          <Input
            id="entryPrice"
            type="number"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            placeholder="50000"
            className="bg-background border-border text-foreground"
          />
        </div>

        <div>
          <Label htmlFor="stopLoss" className="text-foreground">Stop Loss Price</Label>
          <Input
            id="stopLoss"
            type="number"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            placeholder="49000"
            className="bg-background border-border text-foreground"
          />
        </div>

        {result && (
          <div className="mt-6 p-4 bg-muted rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Risk Amount:</span>
              <span className="font-bold text-foreground">${result.riskAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Position Size:</span>
              <span className="font-bold text-primary">{result.lotSize} lots</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Stop Distance:</span>
              <span className="font-bold text-foreground">${result.pipDifference}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default RiskCalculator;