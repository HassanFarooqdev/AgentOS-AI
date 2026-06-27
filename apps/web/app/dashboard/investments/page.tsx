"use client";

import ComingSoon from "@/components/ComingSoon";
import { IconCoins } from "@/components/icons";

export default function InvestmentsPage() {
  return (
    <ComingSoon
      icon={<IconCoins width={26} height={26} />}
      title="Investments"
      tagline="Portfolio analysis, risk score, diversification & market news."
      phase="Phase 2"
      features={[
        "Connect stocks, ETFs, crypto & funds (Finnhub + CoinGecko).",
        "Live portfolio valuation and allocation breakdown.",
        "Risk score and diversification analysis.",
        "Market-news digest relevant to your holdings.",
        "Rebalancing suggestions from the Investment agent.",
        "Net-worth integration with the Finance agent.",
      ]}
    />
  );
}
