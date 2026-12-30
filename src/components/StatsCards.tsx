
import {
  Layers3,
  CheckCircle2,
  XCircle,
  ShieldQuestion,
} from "lucide-react";

import type { ValidationSummary } from "../types";

interface StatsCardsProps {
  summary: ValidationSummary;
}

function StatsCards({ summary }: StatsCardsProps) {
  const cards = [
    {
      title: "Total checked",
      value: summary.total,
      icon: Layers3,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50",
    },
    {
      title: "Valid",
      value: summary.valid,
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
    },
    {
      title: "Invalid",
      value: summary.invalid,
      icon: XCircle,
      iconColor: "text-red-600",
      iconBg: "bg-red-50",
    },
    {
      title: "Unverified",
      value: summary.unverified,
      icon: ShieldQuestion,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50",
    },
  ];

  return (
    <section
      aria-label="Validation statistics"
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <div className={`rounded-lg p-2 ${card.iconBg}`}>
                <Icon size={19} className={card.iconColor} />
              </div>
            </div>

            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              {card.value.toLocaleString("en-IN")}
            </p>
          </div>
        );
      })}
    </section>
  );
}

export default StatsCards;
