import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const raw = JSON.parse(
  readFileSync(resolve("data/raw/portwatch_hormuz_2026.json"), "utf8")
);
const pts = raw.points;
const weekly = [];
for (let i = 0; i < pts.length; i += 7) {
  const chunk = pts.slice(i, i + 7);
  const avg = (key) =>
    Number(
      (chunk.reduce((s, p) => s + (p[key] ?? 0), 0) / chunk.length).toFixed(1)
    );
  weekly.push({
    date: chunk[0].date,
    endDate: chunk[chunk.length - 1].date,
    avgTotal: avg("n_total"),
    avgTanker: avg("n_tanker"),
    avgContainer: avg("n_container"),
  });
}

const pivot = pts.filter((p) => p.date >= "2026-02-22" && p.date <= "2026-03-08");

const out = `// Generated verbatim from data/raw/portwatch_hormuz_2026.json
// Source: UN Global Platform; IMF PortWatch (https://portwatch.imf.org/)

export interface PortWatchWeeklyPoint {
  date: string;
  endDate: string;
  avgTotal: number;
  avgTanker: number;
  avgContainer: number;
}

export interface PortWatchDailyPoint {
  date: string;
  n_total: number;
  n_tanker: number;
  n_container: number;
  n_dry_bulk: number;
}

export const PORTWATCH_META = {
  source: "UN Global Platform; IMF PortWatch (portwatch.imf.org)",
  fetchedAt: ${JSON.stringify(raw.fetched_at)},
  chokepoint: "Strait of Hormuz",
  dailyRecordCount: ${raw.count},
  dateRange: ${JSON.stringify(`${pts[0].date} to ${pts[pts.length - 1].date}`)},
} as const;

export const PORTWATCH_WEEKLY: PortWatchWeeklyPoint[] = ${JSON.stringify(weekly, null, 2)};

export const PORTWATCH_PIVOT_DAILY: PortWatchDailyPoint[] = ${JSON.stringify(pivot, null, 2)};
`;

writeFileSync(resolve("src/portwatch-data.ts"), out, "utf8");
console.log(`Wrote src/portwatch-data.ts (${weekly.length} weeks, ${pivot.length} pivot days)`);
