import type { Metadata } from "next";
import { InsightsDashboard } from "@/components/insights/InsightsDashboard";

export const metadata: Metadata = {
  title: "Insights — Be Graphix",
  robots: {
    index: false,
    follow: false,
  },
};

export default function InsightsPage() {
  return (
    <div className="min-h-screen bg-[#080808]">
      <InsightsDashboard />
    </div>
  );
}
