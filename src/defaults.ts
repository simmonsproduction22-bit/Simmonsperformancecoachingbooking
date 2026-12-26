// What the site is set up with. The very first coach account (Connor's) is filled in with this
// automatically, so the live site starts out matching the demo. Everything stays editable in Settings.

export const STARTER_PACKAGES: [name: string, description: string, lessons: number, priceCents: number,
  kind: "private" | "group", minPeople: number, maxPeople: number, sortOrder: number, firstTimeOnly?: boolean][] = [
  ["12-Lesson Pack", "Twelve private lessons.", 12, 120000, "private", 1, 1, 30],
  ["8-Lesson Pack", "Eight private lessons.", 8, 88000, "private", 1, 1, 20],
  ["Single Lesson", "One 60-minute private lesson.", 1, 12500, "private", 1, 1, 10],
  ["Intro Lesson", "Your first private lesson with Connor: a 30-minute 1-on-1 session.", 1, 5000, "private", 1, 1, 5, true],
  ["Small Group Lesson", "Bring your crew: one lesson for a group of 3 or more. Price is per person.", 1, 5000, "group", 3, 10, 40],
];

export const FIRST_COACH_SETUP = {
  person_name: "Connor Simmons",
  headline: "Best hour of your day.",
  bio: "I've competed in over 200 grappling matches, fought professional Muay Thai in Thailand, and hold a 3-1 MMA record. I still compete at 145 lb, coach at Fortis MMA in Downtown Dallas, and train at Iron MMA in Richardson.",
  location: "Dallas, TX",
  venues: "Fortis MMA (Downtown Dallas) · Iron MMA (Richardson) · In-home training",
  credentials: "3-1 MMA record · 200+ grappling matches · Pro Muay Thai in Thailand · Coach at Fortis MMA (Dallas)",
  contact_email: "Connor@SimmonsPerformanceCoaching.com",
  contact_phone: "(469) 307-6899",
  zelle_handle: "4693076899",
  cashapp_tag: "$ConnorSPC",
  venmo_handle: "ConnorSPC",
  timezone: "America/Chicago",
  cancel_window_hours: 12,
  min_notice_hours: 12,
  // Weekly hours, coach's local time (minutes after midnight). Mon–Fri 5 AM–8 PM, Sat 6 AM–8 PM, closed Sunday.
  availability: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start: 300, end: 1200 })).concat([{ weekday: 6, start: 360, end: 1200 }]),
};
