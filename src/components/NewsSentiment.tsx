import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Newspaper, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface NewsItem {
  title: string;
  sentiment: "BULLISH" | "BEARISH" | "NEUTRAL";
  impact: "HIGH" | "MEDIUM" | "LOW";
  time: string;
}

interface NewsSentimentProps {
  news: NewsItem[];
}

const NewsSentiment = ({ news }: NewsSentimentProps) => {
  const sentimentConfig = {
    BULLISH: { color: "text-success", bg: "bg-success/20", icon: TrendingUp },
    BEARISH: { color: "text-destructive", bg: "bg-destructive/20", icon: TrendingDown },
    NEUTRAL: { color: "text-chart-neutral", bg: "bg-chart-neutral/20", icon: Minus }
  };

  const impactColors = {
    HIGH: "bg-destructive/20 text-destructive",
    MEDIUM: "bg-chart-neutral/20 text-chart-neutral",
    LOW: "bg-success/20 text-success"
  };

  return (
    <Card className="p-6 bg-card border-border">
      <div className="flex items-center gap-2 mb-6">
        <Newspaper className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Market Sentiment Analysis</h3>
      </div>

      <div className="space-y-4">
        {news.map((item, idx) => {
          const config = sentimentConfig[item.sentiment];
          const SentimentIcon = config.icon;
          
          return (
            <div key={idx} className="p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-full ${config.bg}`}>
                  <SentimentIcon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground mb-2">{item.title}</p>
                  <div className="flex items-center gap-2">
                    <Badge className={impactColors[item.impact]} variant="outline">
                      {item.impact}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default NewsSentiment;