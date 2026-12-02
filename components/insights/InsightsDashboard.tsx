"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type NamedValue = { name: string; value: number };

type SummaryResponse = {
  ok: boolean;
  days: number;
  generatedAt: string;
  totals: {
    events: number;
    visitors: number;
    sessions: number;
    pageViews: number;
    avgEngagementSec: number;
    videoPlays: number;
    projectClicks: number;
  };
  series: { day: string; pageViews: number; visitors: number }[];
  topPages: NamedValue[];
  topReferrers: NamedValue[];
  topCountries: NamedValue[];
  devices: NamedValue[];
  locales: NamedValue[];
  topVideos: NamedValue[];
  topFilters: NamedValue[];
  topEvents: NamedValue[];
};

const CHART = {
  visitors: "#38bdf8",
  pageViews: "#fbbf24",
  referrers: "#34d399",
  countries: "#fb7185",
  filters: "#22d3ee",
  grid: "rgba(255,255,255,0.08)",
  axis: "#8a8a8a",
  tooltipBg: "#0f1218",
  tooltipBorder: "#2a3344",
};

const PIE_COLORS = [
  "#38bdf8",
  "#fbbf24",
  "#34d399",
  "#fb7185",
  "#22d3ee",
  "#f97316",
  "#a3e635",
  "#e879f9",
];

const STAT_ACCENTS = [
  "from-sky-500/25 via-sky-500/5 to-transparent border-sky-400/25",
  "from-amber-400/25 via-amber-400/5 to-transparent border-amber-300/25",
  "from-emerald-400/25 via-emerald-400/5 to-transparent border-emerald-300/25",
  "from-rose-400/25 via-rose-400/5 to-transparent border-rose-300/25",
];

function tooltipStyle() {
  return {
    background: CHART.tooltipBg,
    border: `1px solid ${CHART.tooltipBorder}`,
    borderRadius: 12,
    color: "#f5f5f5",
  };
}

function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent: string;
}) {
  return (
    <div
      className={`rounded-2xl border bg-gradient-to-br p-4 ${accent}`}
    >
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/55">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-white/45">{hint}</p> : null}
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-4 md:p-5">
      <div className="mb-4">
        <h2 className="text-sm font-medium uppercase tracking-[0.16em] text-white/80">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-xs text-white/40">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex h-48 items-center justify-center text-sm text-white/40">
      {label}
    </div>
  );
}

function RankList({
  items,
  valueLabel,
  accent,
}: {
  items: NamedValue[];
  valueLabel: string;
  accent: string;
}) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-white/85">{item.name}</span>
            <span className="shrink-0 tabular-nums text-white/55">
              {item.value}{" "}
              <span className="text-[10px] uppercase tracking-wide text-white/35">
                {valueLabel}
              </span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(8, (item.value / max) * 100)}%`,
                background: accent,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function InsightsDashboard() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [storageMessage, setStorageMessage] = useState<string | null>(null);
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/health", { cache: "no-store" })
      .then((response) => response.json())
      .then((json: { storage?: string; message?: string }) => {
        setStorageOk(json.storage === "r2");
        setStorageMessage(json.message ?? null);
      })
      .catch(() => {
        setStorageOk(false);
        setStorageMessage("Impossible de verifier le stockage analytics.");
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/analytics/summary?days=${days}`, { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          throw new Error("Non autorisé — reconnecte-toi (Basic Auth).");
        }
        if (!response.ok) throw new Error("Impossible de charger les stats.");
        return (await response.json()) as SummaryResponse;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [days]);

  const hasTraffic = (data?.totals.pageViews ?? 0) > 0;
  const devicePie = useMemo(() => data?.devices ?? [], [data]);

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 text-white sm:px-6 md:px-10 md:py-14">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.18),transparent_60%)]"
      />

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-sky-300/80">
            Be Graphix Insights
          </p>
          <h1 className="mt-2 font-display text-3xl md:text-4xl">
            Stats du site
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">
            Pays, appareils et sources = visiteurs uniques. Pages les plus vues =
            nombre de pages vues.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[7, 14, 30].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setDays(value)}
              className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-[0.14em] transition ${
                days === value
                  ? "bg-sky-300 text-black"
                  : "border border-white/15 text-white/70 hover:border-sky-300/40 hover:text-white"
              }`}
            >
              {value}j
            </button>
          ))}
        </div>
      </div>

      {!storageOk && storageMessage ? (
        <div className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <p className="font-medium">Stockage stats non configure</p>
          <p className="mt-1 text-amber-100/80">{storageMessage}</p>
        </div>
      ) : null}

      {loading ? (
        <p className="text-white/50">Chargement…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : data ? (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Visiteurs"
              value={data.totals.visitors}
              hint={`${data.totals.sessions} sessions`}
              accent={STAT_ACCENTS[0]}
            />
            <StatCard
              label="Pages vues"
              value={data.totals.pageViews}
              hint="toutes pages confondues"
              accent={STAT_ACCENTS[1]}
            />
            <StatCard
              label="Temps moyen"
              value={`${data.totals.avgEngagementSec}s`}
              hint="engagement réel (onglet visible)"
              accent={STAT_ACCENTS[2]}
            />
            <StatCard
              label="Plays vidéo"
              value={data.totals.videoPlays}
              hint={`${data.totals.projectClicks} clics projets`}
              accent={STAT_ACCENTS[3]}
            />
          </div>

          {!hasTraffic ? (
            <Panel title="En attente de trafic">
              <p className="text-sm text-white/55">
                Le dashboard est prêt. Dès que des visiteurs passent sur le site,
                les graphiques se remplissent automatiquement.
              </p>
            </Panel>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel
                title="Visiteurs & pages / jour"
                subtitle="Courbe bleue = visiteurs · jaune = pages vues"
              >
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.series}>
                      <defs>
                        <linearGradient id="fillVisitors" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={CHART.visitors} stopOpacity={0.45} />
                          <stop offset="100%" stopColor={CHART.visitors} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="fillPages" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={CHART.pageViews} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={CHART.pageViews} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={CHART.grid} />
                      <XAxis dataKey="day" stroke={CHART.axis} fontSize={11} />
                      <YAxis stroke={CHART.axis} fontSize={11} allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle()} />
                      <Area
                        type="monotone"
                        dataKey="visitors"
                        name="Visiteurs"
                        stroke={CHART.visitors}
                        fill="url(#fillVisitors)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="pageViews"
                        name="Pages vues"
                        stroke={CHART.pageViews}
                        fill="url(#fillPages)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel
                title="D’où viennent les gens"
                subtitle="Visiteurs uniques (1ère arrivée de la session)"
              >
                {data.topReferrers.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topReferrers} layout="vertical">
                        <CartesianGrid stroke={CHART.grid} />
                        <XAxis type="number" stroke={CHART.axis} fontSize={11} allowDecimals={false} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          stroke={CHART.axis}
                          fontSize={11}
                        />
                        <Tooltip contentStyle={tooltipStyle()} />
                        <Bar
                          dataKey="value"
                          name="Visiteurs"
                          fill={CHART.referrers}
                          radius={6}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Pas encore de referrers" />
                )}
              </Panel>

              <Panel title="Pays" subtitle="Visiteurs uniques">
                {data.topCountries.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topCountries}>
                        <CartesianGrid stroke={CHART.grid} />
                        <XAxis dataKey="name" stroke={CHART.axis} fontSize={11} />
                        <YAxis stroke={CHART.axis} fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={tooltipStyle()} />
                        <Bar dataKey="value" name="Visiteurs" radius={6}>
                          {data.topCountries.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={PIE_COLORS[index % PIE_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Pays disponibles après trafic prod Vercel" />
                )}
              </Panel>

              <Panel title="Appareils" subtitle="Visiteurs uniques">
                {devicePie.length ? (
                  <div className="relative h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={devicePie}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={3}
                        >
                          {devicePie.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={PIE_COLORS[index % PIE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle()} />
                      </PieChart>
                    </ResponsiveContainer>
                    <ul className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-3 text-xs text-white/70">
                      {devicePie.map((entry, index) => (
                        <li key={entry.name} className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              background: PIE_COLORS[index % PIE_COLORS.length],
                            }}
                          />
                          {entry.name} · {entry.value}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <EmptyState label="Pas encore de devices" />
                )}
              </Panel>

              <Panel title="Pages les plus vues" subtitle="Nombre de pages vues">
                {data.topPages.length ? (
                  <RankList
                    items={data.topPages}
                    valueLabel="vues"
                    accent={CHART.pageViews}
                  />
                ) : (
                  <EmptyState label="Pas encore de pages" />
                )}
              </Panel>

              <Panel title="Vidéos jouées" subtitle="Nombre de plays">
                {data.topVideos.length ? (
                  <RankList
                    items={data.topVideos}
                    valueLabel="plays"
                    accent={CHART.countries}
                  />
                ) : (
                  <EmptyState label="Aucun play vidéo encore" />
                )}
              </Panel>

              <Panel title="Filtres utilisés" subtitle="Nombre d’utilisations">
                {data.topFilters.length ? (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topFilters}>
                        <CartesianGrid stroke={CHART.grid} />
                        <XAxis dataKey="name" stroke={CHART.axis} fontSize={11} />
                        <YAxis stroke={CHART.axis} fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={tooltipStyle()} />
                        <Bar dataKey="value" fill={CHART.filters} radius={6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Aucun filtre encore" />
                )}
              </Panel>

              <Panel title="Langues" subtitle="Visiteurs uniques">
                {data.locales.length ? (
                  <RankList
                    items={data.locales}
                    valueLabel="visiteurs"
                    accent={CHART.visitors}
                  />
                ) : (
                  <EmptyState label="Pas encore de langues" />
                )}
              </Panel>
            </div>
          )}

          <p className="mt-6 text-xs text-white/35">
            Généré le {new Date(data.generatedAt).toLocaleString("fr-FR")} ·
            fenêtre {data.days} jours · {data.totals.events} events bruts
          </p>
        </>
      ) : null}
    </div>
  );
}
