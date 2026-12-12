// What the site is set up with. The very first coach account (Connor's) is filled in with this
// automatically, so the live site starts out matching the demo. Everything stays editable in Settings.

export const STARTER_PACKAGES: [name: string, description: string, lessons: number, priceCents: number,
  kind: "private" | "group", minPeople: number, maxPeople: number, sortOrder: number, firstTimeOnly?: boolean][] = [
  ["12-Lesson Pack", "Twelve private lessons at $100 each. Best value.", 12, 120000, "private", 1, 1, 30],
  ["8-Lesson Pack", "Eight private lessons at $110 each.", 8, 88000, "private", 1, 1, 20],
  ["Single Lesson", "One 60-minute private lesson.", 1, 12500, "private", 1, 1, 10],
  ["Intro Lesson", "Your first 60-minute private lesson with Connor. New clients only.", 1, 5000, "private", 1, 1, 5, true],
  ["Small Group Lesson", "Bring your crew: one lesson for a group of 3 or more. Price is per person.", 1, 5000, "group", 3, 10, 40],
];

export const FIRST_COACH_SETUP = {
  person_name: "Connor Simmons",
  headline: "You don't have to be a fighter to train like one.",
  bio: "I've competed in over 200 grappling matches, fought professional Muay Thai in Thailand, and hold a 3-1 MMA record. I still compete at 146 lb, coach at Fortis MMA in Downtown Dallas, and train at Iron MMA in Richardson.",
  location: "Dallas, TX",
  venues: "Fortis MMA (Downtown Dallas) · Iron MMA (Richardson) · In-home training",
  credentials: "3-1 MMA record · 200+ grappling matches · Pro Muay Thai in Thailand · Coach at Fortis MMA (Dallas)",
  contact_email: "Connor@SimmonsPerformanceCoaching.com",
  contact_phone: "(469) 307-6899",
  zelle_handle: "4693076899",
  cashapp_tag: "$ConnorSimmons2022",
  timezone: "America/Chicago",
  cancel_window_hours: 12,
  min_notice_hours: 12,
  // Weekly hours, coach's local time (minutes after midnight). Mon–Fri 3–8 PM, Sat 9 AM–2 PM.
  availability: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start: 900, end: 1200 })).concat([{ weekday: 6, start: 540, end: 840 }]),
};
