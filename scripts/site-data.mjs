// Facts and copy the build uses for the pre-rendered home page, the search info (JSON-LD), /llms.txt and
// the four local landing pages. Only verified facts go here: no reviews, ratings or prices that aren't real.

export const BUSINESS = {
  name: "Simmons Performance Coaching",
  coach: "Connor Simmons",
  email: "Connor@SimmonsPerformanceCoaching.com",
  phone: "(469) 307-6899",
  phoneE164: "+14693076899",
  gym: "Fortis MMA",
  street: "301 Texas St",
  city: "Dallas",
  region: "TX",
  areas: ["Downtown Dallas, TX", "Richardson, TX"],
  hours: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "06:00", closes: "20:00", text: "Monday to Saturday, 6:00 AM to 8:00 PM" },
  cancelWindow: "12-hour cancellation window",
  googleReviews: "https://g.page/r/CeX-iZJrM7IqEAI/review",
  bio: "Connor Simmons holds a 3-1 amateur MMA record, has competed in more than 200 grappling matches, and has fought professional Muay Thai in Thailand. He coaches everyone from complete beginners to competitive athletes, including former NFL and UFC athletes.",
  disciplines: ["MMA", "Boxing", "Muay Thai and striking", "Grappling", "Strength and conditioning"],
};

// Every service, with its verified price. Corporate wellness is always quoted, so it has no price.
export const SERVICES = [
  { name: "Intro Private Lesson", price: 50, note: "new clients", text: "A first 60-minute 1-on-1 lesson with Connor for new clients." },
  { name: "In-Gym Private Training", price: 125, note: "single lesson", text: "A 60-minute private lesson at Fortis MMA in Downtown Dallas." },
  { name: "8-Lesson Pack", price: 880, note: "$110 per lesson", text: "Eight 60-minute private lessons." },
  { name: "12-Lesson Pack", price: 1200, note: "$100 per lesson", text: "Twelve 60-minute private lessons." },
  { name: "Small Group Training (3+ people)", price: 50, perPerson: true, note: "per person", text: "One lesson for a group of three or more. Priced per person." },
  { name: "In-Home / In-Office On-Site Training", price: 150, from: true, note: "per session", text: "Private training at your office or home in Downtown Dallas or Richardson." },
  { name: "Corporate Wellness & Team Events", price: null, note: "custom quote", text: "Striking and fitness sessions for teams, in your office or at the gym. Every event is quoted to fit the group." },
];

// What the public coach API returns for the home page today. The build draws the home page from this so
// search engines get the full page without running any script; the live page then loads the real data on top.
// Keep it matching Settings in the dashboard (and src/defaults.ts) so nothing shifts when the page loads.
export const HOME_SNAPSHOT = {
  coach: {
    slug: "connor-simmons",
    name: BUSINESS.name,
    personName: BUSINESS.coach,
    headline: "Private MMA, striking, and grappling coaching in Dallas.",
    bio: "I've competed in over 200 grappling matches, fought professional Muay Thai in Thailand, and hold a 3-1 MMA record. I still compete at 146 lb, coach at Fortis MMA in Downtown Dallas, and train at Iron MMA in Richardson.",
    location: "Dallas, TX",
    timezone: "America/Chicago",
    lessonMinutes: 60,
    cancelWindowHours: 12,
    minNoticeHours: 12,
    maxDaysAhead: 45,
    payment: { zelle: "4693076899", cashapp: "$ConnorSPC", note: "", card: false },
    contactEmail: BUSINESS.email,
    contactPhone: BUSINESS.phone,
    credentials: "3-1 MMA record · 200+ grappling matches · Pro Muay Thai in Thailand · Coach at Fortis MMA (Dallas)",
    venues: "Fortis MMA (Downtown Dallas) · Iron MMA (Richardson) · In-home training",
  },
  packages: [
    { id: 5, name: "Intro Lesson", description: "Your first 60-minute private lesson with Connor.", lessonCount: 1, priceCents: 5000, expiresDays: 0, active: true, sortOrder: 5, kind: "private", minPeople: 1, maxPeople: 1, isOffer: false, firstTimeOnly: true },
  ],
  offer: null,
  paymentsReady: true,
};

// The 60-minute session, as shown on the home page.
const SESSION_STEPS = [
  ["Warm-up (5 min)", "Jump rope and mobility to get moving."],
  ["Stance and footwork (10 to 15 min)", "Balance, movement, and clean fundamentals."],
  ["Technical padwork (20 min)", "Clean combinations, defense, and real mechanics."],
  ["Strength, conditioning and application (20 min)", "Strength and conditioning work, high-intensity padwork, or controlled sparring and grappling based on your goals."],
];

/**
 * The four local pages linked from the footer. `faq` lists questions from the home page FAQ by their first words,
 * so answers stay identical everywhere. Each section is { h2, p?: [..], list?: [[title, text]..] }.
 */
export const LANDING_PAGES = [
  {
    slug: "downtown-dallas-mma-boxing",
    navLabel: "Downtown Dallas MMA & Boxing",
    title: "Private MMA & Boxing Lessons in Downtown Dallas | Simmons Performance Coaching",
    description: "1-on-1 MMA and boxing coaching with Connor Simmons at Fortis MMA, 301 Texas St in Downtown Dallas. Beginners welcome. Monday to Saturday, 6 AM to 8 PM. Book a $50 intro lesson.",
    eyebrow: "Fortis MMA · 301 Texas St · Downtown Dallas",
    h1: ["Private MMA & Boxing in", "Downtown Dallas"],
    lede: "1-on-1 coaching with Connor Simmons at Fortis MMA, 301 Texas St. Learn real striking and grappling, get a hard workout, and fit it around your workday.",
    photo: ["/train-padwork.jpg", "Connor Simmons holding pads during a private lesson", "60% 40%"],
    serviceType: "Private MMA and boxing lessons",
    area: ["Downtown Dallas, TX"],
    services: ["Intro Private Lesson", "In-Gym Private Training", "8-Lesson Pack", "12-Lesson Pack", "Small Group Training (3+ people)"],
    sections: [
      { h2: "Train at Fortis MMA, 301 Texas St", p: [
        "Private lessons take place at Fortis MMA in Downtown Dallas. Every session is 60 minutes, 1-on-1 with Connor, and built around your level and your goals.",
        "Sessions run Monday through Saturday between 6:00 AM and 8:00 PM, with limited early-morning slots from 6 to 9 AM for people who train before work.",
        "Work downtown and can't get away from the office? Connor also brings private training to you. See <a href=\"/in-office-corporate-wellness-dallas/\">in-office training in Downtown Dallas</a>.",
      ] },
      { h2: "What a 60-minute lesson looks like", list: SESSION_STEPS },
      { h2: "What you can train", list: [
        ["MMA", "Striking and grappling put together, taught step by step."],
        ["Boxing", "Stance, footwork, clean combinations, and defense on the pads."],
        ["Muay Thai and striking", "Technique from a coach who has fought professional Muay Thai in Thailand."],
        ["Grappling", "Fundamentals and detail from a coach with more than 200 grappling matches."],
        ["Strength and conditioning", "Built into the session, so you leave having worked hard."],
      ] },
    ],
    faq: ["Do I need any", "Where do we train", "How much is an intro", "What should I bring", "What hours", "What is the cancellation"],
  },
  {
    slug: "richardson-private-mma-training",
    navLabel: "Richardson Private MMA Training",
    title: "Private MMA, Striking & Grappling Coaching in Richardson, TX | Simmons Performance Coaching",
    description: "Private MMA, striking and grappling coaching in Richardson, TX with Connor Simmons. 1-on-1 sessions for beginners through competitive athletes, plus in-home and in-office training. Book a $50 intro lesson.",
    eyebrow: "Private coaching · Richardson, TX",
    h1: ["Private MMA, Striking & Grappling Coaching in", "Richardson"],
    lede: "1-on-1 coaching with Connor Simmons for people who live or work in Richardson. Train in Richardson, at Fortis MMA in Downtown Dallas, or at your home or office.",
    photo: ["/train-athletes.jpg", "Connor Simmons working live striking with a training partner", "45% 30%"],
    serviceType: "Private MMA, striking and grappling coaching",
    area: ["Richardson, TX"],
    services: ["Intro Private Lesson", "In-Gym Private Training", "8-Lesson Pack", "12-Lesson Pack", "Small Group Training (3+ people)", "In-Home / In-Office On-Site Training"],
    sections: [
      { h2: "Private coaching for Richardson", p: [
        "Connor coaches private sessions in Richardson by appointment, and brings on-site training to homes and offices in Richardson starting at $150 per session.",
        "Prefer a full gym? In-gym private lessons are at Fortis MMA, 301 Texas St in Downtown Dallas. Sessions run Monday through Saturday, 6:00 AM to 8:00 PM.",
      ] },
      { h2: "Striking, grappling, or both", list: [
        ["Striking", "Boxing and Muay Thai fundamentals: stance, footwork, combinations, and defense."],
        ["Grappling", "Step-by-step technique from a coach with more than 200 grappling matches."],
        ["MMA", "Putting striking and grappling together at a pace that fits you."],
        ["Strength and conditioning", "A hard, full-body workout built into every session."],
      ] },
      { h2: "From first lesson to competition", p: [
        "Most private clients start as complete beginners. Connor also coaches competitive athletes, including former NFL and UFC athletes, so sessions scale with you as you improve.",
        "Training with friends, family, or coworkers? Small group lessons for three or more are $50 per person.",
      ] },
    ],
    faq: ["Do I need any", "Where do we train", "Can you come to my office", "How much is an intro", "What hours", "What is the cancellation"],
  },
  {
    slug: "in-office-corporate-wellness-dallas",
    navLabel: "In-Office Training & Corporate Wellness",
    title: "In-Office Private Training & Corporate Wellness in Downtown Dallas & Richardson | Simmons Performance Coaching",
    description: "In-office private MMA, boxing and fitness training in Downtown Dallas and Richardson, plus corporate wellness sessions and team events with Connor Simmons. On-site private training from $150.",
    eyebrow: "On-site training · Downtown Dallas & Richardson",
    h1: ["In-Office Private Training &", "Corporate Wellness"],
    lede: "Train right in your office. Connor Simmons brings private striking and fitness sessions to offices and homes in Downtown Dallas and Richardson, and runs wellness sessions and team events for companies.",
    photo: ["/corporate.jpg", "The training floor at Fortis MMA in Downtown Dallas", "50% 50%"],
    serviceType: "In-office private training and corporate wellness",
    area: ["Downtown Dallas, TX", "Richardson, TX"],
    services: ["In-Home / In-Office On-Site Training", "Small Group Training (3+ people)", "Corporate Wellness & Team Events", "Intro Private Lesson"],
    sections: [
      { h2: "Private training in your office", p: [
        "No commute and no gym bag to plan around. Connor comes to your office or home in Downtown Dallas or Richardson for a 60-minute private session built around your goals.",
        "On-site private training starts at $150 per session. Sessions are available Monday through Saturday, 6:00 AM to 8:00 PM.",
        "Not sure yet? Start with a $50 intro private lesson and decide from there.",
      ] },
      { h2: "Corporate wellness and team events", p: [
        "Striking and fitness sessions for your team, in your office or at Fortis MMA in Downtown Dallas. Sessions are beginner friendly: no experience is needed.",
        "Every corporate program and team event is quoted to fit your group size, schedule, and goals. <a href=\"/#corporate\">Request a quote</a> or text Connor at (469) 307-6899.",
      ] },
      { h2: "Train with a few coworkers", p: [
        "Small group lessons for three or more people are $50 per person. Tell Connor your group size and the days that work.",
      ] },
    ],
    faq: ["Can you come to my office", "Do I need any", "What should I bring", "What hours", "What is the cancellation"],
  },
  {
    slug: "beginner-mma-fitness-dallas",
    navLabel: "Beginner MMA, Boxing & Fitness",
    title: "Beginner Private MMA, Boxing & Fitness Coaching in Dallas | Simmons Performance Coaching",
    description: "Private MMA, boxing and fitness coaching for complete beginners in Dallas. No experience needed, gloves and wraps provided. Start with a $50 intro lesson with Connor Simmons.",
    eyebrow: "Zero experience needed · Dallas, TX",
    h1: ["Beginner Private MMA, Boxing &", "Fitness Coaching"],
    lede: "Never thrown a punch? Good. Most of Connor's private clients start as complete beginners. Learn real technique step by step and get a hard workout, 1-on-1, at your pace.",
    photo: ["/train-team.jpg", "Connor Simmons with training partners of every level", "50% 35%"],
    serviceType: "Beginner private MMA, boxing and fitness coaching",
    area: ["Downtown Dallas, TX", "Richardson, TX"],
    services: ["Intro Private Lesson", "In-Gym Private Training", "8-Lesson Pack", "12-Lesson Pack", "Small Group Training (3+ people)", "In-Home / In-Office On-Site Training"],
    sections: [
      { h2: "Built for your first day", p: [
        "Private lessons mean nothing is rushed. Every session is 1-on-1, so Connor sets the pace, intensity, and technique around you.",
        "Bring athletic clothes, water, and an open mind. Gloves and hand wraps are provided.",
      ] },
      { h2: "What happens in your $50 intro lesson", list: SESSION_STEPS },
      { h2: "Fitness you actually use", p: [
        "You learn real striking and grappling fundamentals while getting a full-body workout, with strength and conditioning built into the session.",
        "Train at Fortis MMA, 301 Texas St in Downtown Dallas, in Richardson, or right in your office or home. Sessions run Monday through Saturday, 6:00 AM to 8:00 PM.",
      ] },
      { h2: "After the intro", p: [
        "Keep going with single lessons at $125, an 8-lesson pack at $880, or a 12-lesson pack at $1,200. Reschedule or cancel at least 12 hours ahead and the lesson goes back on your balance.",
      ] },
    ],
    faq: ["Do I need any", "How much is an intro", "What should I bring", "Where do we train", "Do you train teens", "What is the cancellation"],
  },
];
