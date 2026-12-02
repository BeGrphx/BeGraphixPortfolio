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

const COLORS = ["#f2f2f2", "#a3a3a3", "#737373", "#525252", "#404040", "#262626"];

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-white/40">{hint}</p> : null}
    </div>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:p-5">
      <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.16em] text-white/70">
        {title}
      </h2>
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
    <div className="mx-auto max-w-7xl px-4 py-10 text-white sm:px-6 md:px-10 md:py-14">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/50">
            Be Graphix Insights
          </p>
          <h1 className="mt-2 font-display text-3xl md:text-4xl">
            Stats du site
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">
            Visiteurs, provenance, pages, vidéos, engagement. Données first-party
            stockées sur ton R2 (anonymes).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[7, 14, 30].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setDays(value)}
              className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-[0.14em] ${
                days === value
                  ? "bg-white text-black"
                  : "border border-white/15 text-white/70 hover:text-white"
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
          <p className="mt-2 text-amber-100/70">
            Sur Vercel → Environment Variables (Production), ajoute depuis ton
            `.env.local` : `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`,
            `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` puis Redeploy.
          </p>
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
            />
            <StatCard label="Pages vues" value={data.totals.pageViews} />
            <StatCard
              label="Temps moyen"
              value={`${data.totals.avgEngagementSec}s`}
              hint="engagement réel (onglet visible)"
            />
            <StatCard
              label="Plays vidéo"
              value={data.totals.videoPlays}
              hint={`${data.totals.projectClicks} clics projets`}
            />
          </div>

          {!hasTraffic ? (
            <Panel title="En attente de trafic">
              <p className="text-sm text-white/55">
                Le dashboard est prêt. Dès que des visiteurs passent sur le site,
                les graphiques se remplissent automatiquement. Navigue un peu
                toi-même pour générer les premières données.
              </p>
            </Panel>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Visiteurs & pages / jour">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.series}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="day" stroke="#737373" fontSize={11} />
                      <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: "#111",
                          border: "1px solid #333",
                          borderRadius: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="visitors"
                        name="Visiteurs"
                        stroke="#f5f5f5"
                        fill="rgba(245,245,245,0.18)"
                      />
                      <Area
                        type="monotone"
                        dataKey="pageViews"
                        name="Pages vues"
                        stroke="#a3a3a3"
                        fill="rgba(163,163,163,0.12)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel title="D’où viennent les gens">
                {data.topReferrers.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topReferrers} layout="vertical">
                        <CartesianGrid stroke="rgba(255,255,255,0.08)" />
                        <XAxis type="number" stroke="#737373" fontSize={11} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          stroke="#737373"
                          fontSize={11}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#111",
                            border: "1px solid #333",
                            borderRadius: 12,
                          }}
                        />
                        <Bar dataKey="value" name="Visites" fill="#e5e5e5" radius={6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Pas encore de referrers" />
                )}
              </Panel>

              <Panel title="Pays">
                {data.topCountries.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topCountries}>
                        <CartesianGrid stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="name" stroke="#737373" fontSize={11} />
                        <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            background: "#111",
                            border: "1px solid #333",
                            borderRadius: 12,
                          }}
                        />
                        <Bar dataKey="value" fill="#d4d4d4" radius={6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Pays disponibles après trafic prod Vercel" />
                )}
              </Panel>

              <Panel title="Appareils">
                {devicePie.length ? (
                  <div className="h-64">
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
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "#111",
                            border: "1px solid #333",
                            borderRadius: 12,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Pas encore de devices" />
                )}
              </Panel>

              <Panel title="Pages les plus vues">
                <ul className="space-y-2">
                  {data.topPages.map((page) => (
                    <li
                      key={page.name}
                      className="flex items-center justify-between gap-3 border-b border-white/5 py-2 text-sm"
                    >
                      <span className="truncate text-white/80">{page.name}</span>
                      <span className="text-white/50">{page.value}</span>
                    </li>
                  ))}
                </ul>
              </Panel>

              <Panel title="Vidéos jouées">
                {data.topVideos.length ? (
                  <ul className="space-y-2">
                    {data.topVideos.map((video) => (
                      <li
                        key={video.name}
                        className="flex items-center justify-between gap-3 border-b border-white/5 py-2 text-sm"
                      >
                        <span className="truncate text-white/80">{video.name}</span>
                        <span className="text-white/50">{video.value}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState label="Aucun play vidéo encore" />
                )}
              </Panel>

              <Panel title="Filtres utilisés">
                {data.topFilters.length ? (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.topFilters}>
                        <CartesianGrid stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="name" stroke="#737373" fontSize={11} />
                        <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            background: "#111",
                            border: "1px solid #333",
                            borderRadius: 12,
                          }}
                        />
                        <Bar dataKey="value" fill="#f5f5f5" radius={6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState label="Aucun filtre encore" />
                )}
              </Panel>

              <Panel title="Langues">
                <ul className="space-y-2">
                  {data.locales.map((locale) => (
                    <li
                      key={locale.name}
                      className="flex items-center justify-between gap-3 border-b border-white/5 py-2 text-sm"
                    >
                      <span className="uppercase text-white/80">{locale.name}</span>
                      <span className="text-white/50">{locale.value}</span>
                    </li>
                  ))}
                </ul>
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
