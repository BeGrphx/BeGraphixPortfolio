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
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#122033_0%,#080808_55%)]">
      <InsightsDashboard />
    </div>
  );
}
