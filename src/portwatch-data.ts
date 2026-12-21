// Generated verbatim from data/raw/portwatch_hormuz_2026.json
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
  fetchedAt: "2026-12-21T00:11:32.781093+00:00",
  chokepoint: "Strait of Hormuz",
  dailyRecordCount: 347,
  dateRange: "2026-01-01 to 2026-12-13",
} as const;

export const PORTWATCH_WEEKLY: PortWatchWeeklyPoint[] = [
  {
    "date": "2026-01-01",
    "endDate": "2026-01-07",
    "avgTotal": 58.7,
    "avgTanker": 30,
    "avgContainer": 12.7
  },
  {
    "date": "2026-01-08",
    "endDate": "2026-01-14",
    "avgTotal": 61.3,
    "avgTanker": 33.7,
    "avgContainer": 9.6
  },
  {
    "date": "2026-01-15",
    "endDate": "2026-01-21",
    "avgTotal": 54.1,
    "avgTanker": 28.3,
    "avgContainer": 10
  },
  {
    "date": "2026-01-22",
    "endDate": "2026-01-28",
    "avgTotal": 54.3,
    "avgTanker": 28.7,
    "avgContainer": 9.4
  },
  {
    "date": "2026-01-29",
    "endDate": "2026-02-04",
    "avgTotal": 62.6,
    "avgTanker": 33.3,
    "avgContainer": 11.3
  },
  {
    "date": "2026-02-05",
    "endDate": "2026-02-11",
    "avgTotal": 64,
    "avgTanker": 37.6,
    "avgContainer": 8.7
  },
  {
    "date": "2026-02-12",
    "endDate": "2026-02-18",
    "avgTotal": 82,
    "avgTanker": 44.3,
    "avgContainer": 14.4
  },
  {
    "date": "2026-02-19",
    "endDate": "2026-02-25",
    "avgTotal": 104.9,
    "avgTanker": 59,
    "avgContainer": 20
  },
  {
    "date": "2026-02-26",
    "endDate": "2026-03-04",
    "avgTotal": 34,
    "avgTanker": 17.9,
    "avgContainer": 4.1
  },
  {
    "date": "2026-03-05",
    "endDate": "2026-03-11",
    "avgTotal": 2.3,
    "avgTanker": 0.6,
    "avgContainer": 0.1
  },
  {
    "date": "2026-03-12",
    "endDate": "2026-03-18",
    "avgTotal": 2,
    "avgTanker": 0.4,
    "avgContainer": 0.6
  },
  {
    "date": "2026-03-19",
    "endDate": "2026-03-25",
    "avgTotal": 1.9,
    "avgTanker": 1,
    "avgContainer": 0
  },
  {
    "date": "2026-03-26",
    "endDate": "2026-04-01",
    "avgTotal": 5,
    "avgTanker": 1.3,
    "avgContainer": 0.4
  },
  {
    "date": "2026-04-02",
    "endDate": "2026-04-08",
    "avgTotal": 4.3,
    "avgTanker": 1.6,
    "avgContainer": 0.3
  },
  {
    "date": "2026-04-09",
    "endDate": "2026-04-15",
    "avgTotal": 7,
    "avgTanker": 3.1,
    "avgContainer": 0.7
  },
  {
    "date": "2026-04-16",
    "endDate": "2026-04-22",
    "avgTotal": 6.4,
    "avgTanker": 3.4,
    "avgContainer": 1.1
  },
  {
    "date": "2026-04-23",
    "endDate": "2026-04-29",
    "avgTotal": 10.3,
    "avgTanker": 4.7,
    "avgContainer": 0.7
  },
  {
    "date": "2026-04-30",
    "endDate": "2026-05-06",
    "avgTotal": 4.6,
    "avgTanker": 1.6,
    "avgContainer": 0.6
  },
  {
    "date": "2026-05-07",
    "endDate": "2026-05-13",
    "avgTotal": 3.1,
    "avgTanker": 1.4,
    "avgContainer": 0.1
  },
  {
    "date": "2026-05-14",
    "endDate": "2026-05-20",
    "avgTotal": 5.7,
    "avgTanker": 2.1,
    "avgContainer": 0.7
  },
  {
    "date": "2026-05-21",
    "endDate": "2026-05-27",
    "avgTotal": 3.9,
    "avgTanker": 1.1,
    "avgContainer": 0.1
  },
  {
    "date": "2026-05-28",
    "endDate": "2026-06-03",
    "avgTotal": 4.9,
    "avgTanker": 1,
    "avgContainer": 0.3
  },
  {
    "date": "2026-06-04",
    "endDate": "2026-06-10",
    "avgTotal": 3.3,
    "avgTanker": 0.6,
    "avgContainer": 0.3
  },
  {
    "date": "2026-06-11",
    "endDate": "2026-06-17",
    "avgTotal": 4,
    "avgTanker": 1.1,
    "avgContainer": 0.4
  },
  {
    "date": "2026-06-18",
    "endDate": "2026-06-24",
    "avgTotal": 22.3,
    "avgTanker": 10,
    "avgContainer": 2
  },
  {
    "date": "2026-06-25",
    "endDate": "2026-07-01",
    "avgTotal": 26.9,
    "avgTanker": 13,
    "avgContainer": 3.1
  },
  {
    "date": "2026-07-02",
    "endDate": "2026-07-08",
    "avgTotal": 23.1,
    "avgTanker": 12.9,
    "avgContainer": 2.1
  },
  {
    "date": "2026-07-09",
    "endDate": "2026-07-15",
    "avgTotal": 7.7,
    "avgTanker": 3,
    "avgContainer": 1
  },
  {
    "date": "2026-07-16",
    "endDate": "2026-07-22",
    "avgTotal": 4.9,
    "avgTanker": 1.4,
    "avgContainer": 0.6
  },
  {
    "date": "2026-07-23",
    "endDate": "2026-07-29",
    "avgTotal": 3.6,
    "avgTanker": 0.9,
    "avgContainer": 0
  },
  {
    "date": "2026-07-30",
    "endDate": "2026-08-05",
    "avgTotal": 5.4,
    "avgTanker": 1.9,
    "avgContainer": 0.6
  },
  {
    "date": "2026-08-06",
    "endDate": "2026-08-12",
    "avgTotal": 5.3,
    "avgTanker": 1.6,
    "avgContainer": 0.4
  },
  {
    "date": "2026-08-13",
    "endDate": "2026-08-19",
    "avgTotal": 4.4,
    "avgTanker": 2.4,
    "avgContainer": 0
  },
  {
    "date": "2026-08-20",
    "endDate": "2026-08-26",
    "avgTotal": 4.4,
    "avgTanker": 2,
    "avgContainer": 0.3
  },
  {
    "date": "2026-08-27",
    "endDate": "2026-09-02",
    "avgTotal": 4,
    "avgTanker": 1.1,
    "avgContainer": 0.1
  },
  {
    "date": "2026-09-03",
    "endDate": "2026-09-09",
    "avgTotal": 3.7,
    "avgTanker": 1,
    "avgContainer": 0.3
  },
  {
    "date": "2026-09-10",
    "endDate": "2026-09-16",
    "avgTotal": 4,
    "avgTanker": 1,
    "avgContainer": 0.3
  },
  {
    "date": "2026-09-17",
    "endDate": "2026-09-23",
    "avgTotal": 3.7,
    "avgTanker": 0.7,
    "avgContainer": 0.4
  },
  {
    "date": "2026-09-24",
    "endDate": "2026-09-30",
    "avgTotal": 3.1,
    "avgTanker": 1.9,
    "avgContainer": 0.3
  },
  {
    "date": "2026-10-01",
    "endDate": "2026-10-07",
    "avgTotal": 3.9,
    "avgTanker": 0.4,
    "avgContainer": 0.1
  },
  {
    "date": "2026-10-08",
    "endDate": "2026-10-14",
    "avgTotal": 3.7,
    "avgTanker": 0.1,
    "avgContainer": 0.4
  },
  {
    "date": "2026-10-15",
    "endDate": "2026-10-21",
    "avgTotal": 3.3,
    "avgTanker": 0.9,
    "avgContainer": 0.3
  },
  {
    "date": "2026-10-22",
    "endDate": "2026-10-28",
    "avgTotal": 3.6,
    "avgTanker": 1.1,
    "avgContainer": 0.4
  },
  {
    "date": "2026-10-29",
    "endDate": "2026-11-04",
    "avgTotal": 4.3,
    "avgTanker": 1.3,
    "avgContainer": 0.3
  },
  {
    "date": "2026-11-05",
    "endDate": "2026-11-11",
    "avgTotal": 3.9,
    "avgTanker": 0.9,
    "avgContainer": 0.3
  },
  {
    "date": "2026-11-12",
    "endDate": "2026-11-18",
    "avgTotal": 1.7,
    "avgTanker": 0.1,
    "avgContainer": 0.3
  },
  {
    "date": "2026-11-19",
    "endDate": "2026-11-25",
    "avgTotal": 2,
    "avgTanker": 0.4,
    "avgContainer": 0.1
  },
  {
    "date": "2026-11-26",
    "endDate": "2026-12-02",
    "avgTotal": 2.7,
    "avgTanker": 0.4,
    "avgContainer": 0.3
  },
  {
    "date": "2026-12-03",
    "endDate": "2026-12-09",
    "avgTotal": 4.4,
    "avgTanker": 1.9,
    "avgContainer": 0.6
  },
  {
    "date": "2026-12-10",
    "endDate": "2026-12-13",
    "avgTotal": 1.3,
    "avgTanker": 0.3,
    "avgContainer": 0.3
  }
];

export const PORTWATCH_PIVOT_DAILY: PortWatchDailyPoint[] = [
  {
    "date": "2026-02-22",
    "n_total": 126,
    "n_tanker": 69,
    "n_container": 31,
    "n_dry_bulk": 19
  },
  {
    "date": "2026-02-23",
    "n_total": 104,
    "n_tanker": 65,
    "n_container": 11,
    "n_dry_bulk": 14
  },
  {
    "date": "2026-02-24",
    "n_total": 93,
    "n_tanker": 49,
    "n_container": 15,
    "n_dry_bulk": 19
  },
  {
    "date": "2026-02-25",
    "n_total": 116,
    "n_tanker": 59,
    "n_container": 31,
    "n_dry_bulk": 17
  },
  {
    "date": "2026-02-26",
    "n_total": 89,
    "n_tanker": 45,
    "n_container": 15,
    "n_dry_bulk": 12
  },
  {
    "date": "2026-02-27",
    "n_total": 64,
    "n_tanker": 37,
    "n_container": 5,
    "n_dry_bulk": 15
  },
  {
    "date": "2026-02-28",
    "n_total": 57,
    "n_tanker": 36,
    "n_container": 5,
    "n_dry_bulk": 11
  },
  {
    "date": "2026-03-01",
    "n_total": 20,
    "n_tanker": 5,
    "n_container": 3,
    "n_dry_bulk": 9
  },
  {
    "date": "2026-03-02",
    "n_total": 4,
    "n_tanker": 1,
    "n_container": 0,
    "n_dry_bulk": 3
  },
  {
    "date": "2026-03-03",
    "n_total": 4,
    "n_tanker": 1,
    "n_container": 1,
    "n_dry_bulk": 2
  },
  {
    "date": "2026-03-04",
    "n_total": 0,
    "n_tanker": 0,
    "n_container": 0,
    "n_dry_bulk": 0
  },
  {
    "date": "2026-03-05",
    "n_total": 3,
    "n_tanker": 1,
    "n_container": 0,
    "n_dry_bulk": 1
  },
  {
    "date": "2026-03-06",
    "n_total": 2,
    "n_tanker": 0,
    "n_container": 0,
    "n_dry_bulk": 0
  },
  {
    "date": "2026-03-07",
    "n_total": 3,
    "n_tanker": 1,
    "n_container": 0,
    "n_dry_bulk": 2
  },
  {
    "date": "2026-03-08",
    "n_total": 2,
    "n_tanker": 0,
    "n_container": 0,
    "n_dry_bulk": 2
  }
];
