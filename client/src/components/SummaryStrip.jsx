export default function SummaryStrip({ summary }) {
  const cards = [
    {
      label: 'Tracked Releases',
      value: summary?.totalReleases ?? 0,
      sub: `${summary?.shipped ?? 0} already shipped`,
    },
    {
      label: 'Ready to Ship',
      value: summary?.readyToShip ?? 0,
      sub: 'Passed all release gates',
    },
    {
      label: 'Average Readiness',
      value: `${summary?.averageReadiness ?? 0}%`,
      sub: 'Across active checklists',
    },
    {
      label: 'Active Incidents',
      value: summary?.activeIncidents ?? 0,
      sub: `${summary?.halted ?? 0} release(s) halted`,
    },
  ];

  return (
    <section className="summary-grid" aria-label="Release readiness summary">
      {cards.map((card) => (
        <div className="metric-card" key={card.label}>
          <div className="metric-label">{card.label}</div>
          <div className="metric-value">{card.value}</div>
          <div className="metric-sub">{card.sub}</div>
        </div>
      ))}
    </section>
  );
}
