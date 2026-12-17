import { Activity, CheckCircle2, Gauge, Rocket } from 'lucide-react';

export default function SummaryStrip({ summary }) {
  const cards = [
    {
      label: 'Tracked Releases',
      value: summary?.totalReleases ?? 0,
      sub: `${summary?.shipped ?? 0} shipped to target env`,
      icon: Rocket,
    },
    {
      label: 'Ready to Ship',
      value: summary?.readyToShip ?? 0,
      sub: 'Passed all release gates',
      icon: CheckCircle2,
    },
    {
      label: 'Mean Readiness',
      value: `${summary?.averageReadiness ?? 0}%`,
      sub: 'Weighted across checklists',
      icon: Gauge,
    },
    {
      label: 'Active Incidents',
      value: summary?.activeIncidents ?? 0,
      sub: `${summary?.halted ?? 0} deployment(s) halted`,
      icon: Activity,
    },
  ];

  return (
    <section className="summary-grid" aria-label="Release readiness summary">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div className="metric-card" key={card.label}>
            <div className="metric-head">
              <div className="metric-label">{card.label}</div>
              <Icon size={16} color="#64748b" />
            </div>
            <div className="metric-value">{card.value}</div>
            <div className="metric-sub">{card.sub}</div>
          </div>
        );
      })}
    </section>
  );
}
