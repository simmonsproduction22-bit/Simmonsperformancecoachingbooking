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
  // OWNER TO CONFIRM before filling in: Fortis MMA's own site gives 75204. Once set, the ZIP shows in the footer
  // address ("Fortis MMA, 301 Texas St, Dallas, TX 75204") and as postalCode in the search info on every page.
  postalCode: "",
  // The map pin for 301 Texas St (the Fortis MMA building, from OpenStreetMap).
  geo: { latitude: 32.78692, longitude: -96.78619 },
  // OWNER TO SUPPLY: the Google Business Profile's Maps link (Share > Copy link on the profile). Used as hasMap.
  mapsUrl: "",
  // OWNER TO SUPPLY: full profile addresses, for example "https://www.instagram.com/<handle>/". Each one that is
  // filled in is added to sameAs in the search info and to the row of profile links in the footer of every page.
  social: { instagram: "", linkedin: "", facebook: "", youtube: "", tiktok: "" },
  areas: ["Downtown Dallas, TX", "Richardson, TX"],
  // Matches the Google Business Profile. 5:00 to 8:00 AM on weekdays is the priority morning block at Fortis MMA.
  hours: {
    spec: [
      { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "05:00", closes: "20:00" },
      { days: ["Saturday"], opens: "06:00", closes: "20:00" },
    ],
    text: "Monday to Friday, 5:00 AM to 8:00 PM. Saturday, 6:00 AM to 8:00 PM. Closed Sunday",
    short: "Mon to Fri 5 AM to 8 PM · Sat 6 AM to 8 PM · Sun closed",
  },
  cancelWindow: "12-hour cancellation window",
  googleReviews: "https://g.page/r/CeX-iZJrM7IqEAI/review",
  bio: "Connor Simmons holds a 3-1 amateur MMA record, has competed in more than 200 grappling matches, and has fought professional Muay Thai in Thailand. He coaches everyone from complete beginners to competitive athletes, including former NFL and UFC athletes.",
  disciplines: ["MMA", "Boxing", "Muay Thai and striking", "Grappling", "Strength and conditioning"],
};

// The four training tracks. Nobody has to do full MMA: each track stands on its own.
export const TRACKS = [
  ["Strength & Conditioning", "General fitness, weight loss, and strength training. No fighting required."],
  ["Striking", "Private boxing, Muay Thai, and kickboxing: fundamentals, padwork, footwork, and conditioning."],
  ["Grappling", "Private Jiu-Jitsu (BJJ) and wrestling: technique, takedowns, escapes, and ground control."],
  ["Full MMA", "Striking, grappling, and conditioning combined into one private program."],
];

// Every service, with its verified price. `price` is a number, a [low, high] range, or null when there is no
// listed price. Corporate wellness is always quoted, so it never has one.
export const SERVICES = [
  { name: "30-Minute Intro Lesson", price: 50, note: "new clients only", text: "A 30-minute 1-on-1 session with Connor for new clients." },
  { name: "Single Private Lesson", price: 125, note: "one 60-minute lesson", text: "One 60-minute private session." },
  { name: "Private Lesson Packages", price: [100, 115], unit: "lesson", note: "per 60-minute lesson", text: "60-minute private sessions. 4 lessons $460, 8 lessons $880, 12 lessons $1,200." },
  { name: "Small Group Training (3+ people)", price: 50, unit: "person", note: "per person", text: "Three or more people training together. Priced per person." },
  { name: "In-Office / In-Home Training", price: null, quote: "Ask Connor", text: "Private training at your office or home in Downtown Dallas or Richardson." },
  { name: "Corporate Wellness & Team Events", price: null, quote: "Custom quote", text: "Sessions for teams, in your office or at the gym. Every event is quoted to fit the group." },
];

// What the public coach API returns for the home page today. The build draws the home page from this so
// search engines get the full page without running any script; the live page then loads the real data on top.
// Keep it matching Settings in the dashboard (and src/defaults.ts) so nothing shifts when the page loads.
export const HOME_SNAPSHOT = {
  coach: {
    slug: "connor-simmons",
    name: BUSINESS.name,
    personName: BUSINESS.coach,
    headline: "Best hour of your day.",
    bio: "I've competed in over 200 grappling matches, fought professional Muay Thai in Thailand, and hold a 3-1 MMA record. I still compete at 145 lb, coach at Fortis MMA in Downtown Dallas, and train at Iron MMA in Richardson.",
    location: "Dallas, TX",
    timezone: "America/Chicago",
    lessonMinutes: 60,
    cancelWindowHours: 12,
    minNoticeHours: 12,
    maxDaysAhead: 45,
    payment: { zelle: "4693076899", cashapp: "$ConnorSPC", venmo: "ConnorSPC", note: "", card: false },
    contactEmail: BUSINESS.email,
    contactPhone: BUSINESS.phone,
    credentials: "3-1 MMA record · 200+ grappling matches · Pro Muay Thai in Thailand · Coach at Fortis MMA (Dallas)",
    venues: "Fortis MMA (Downtown Dallas) · Iron MMA (Richardson) · In-home training",
  },
  packages: [
    { id: 5, name: "Intro Lesson", description: "Your first private lesson with Connor: a 30-minute 1-on-1 session.", lessonCount: 1, priceCents: 5000, expiresDays: 0, active: true, sortOrder: 5, kind: "private", minPeople: 1, maxPeople: 1, isOffer: false, firstTimeOnly: true },
  ],
  offer: null,
  paymentsReady: true,
};

// An example 60-minute session, as shown on the home page.
export const SESSION_STEPS = [
  ["Warm-up (5 min)", "Mobility and movement to get going."],
  ["Fundamentals (10 to 15 min)", "Stance, footwork, and clean basics."],
  ["Technique (20 min)", "Padwork, drilling, or lifting, depending on your track."],
  ["Conditioning (20 min)", "Strength and conditioning work to finish."],
];
export const SESSION_NOTE = "This is an example. Every session is customized around whether you're training strength, striking, grappling, or MMA.";

// The coaching and training photos in /public: [file, what it shows, focal point kept in view when cropped].
export const PHOTO = {
  mitts: ["/coach-mitts.jpg", "Connor Simmons holding focus mitts for a private lesson", "50% 20%"],
  mitts2: ["/coach-mitts-2.jpg", "Connor Simmons ready with focus mitts", "50% 18%"],
  drill: ["/train-athletes.jpg", "A partner striking drill with a coach watching", "38% 45%"],
  striking: ["/train-padwork.jpg", "Two fighters trading strikes beside the heavy bags", "52% 45%"],
  team: ["/train-team.jpg", "Connor Simmons with training partners", "50% 45%"],
  floor: ["/corporate.jpg", "Heavy bags on the training floor at Fortis MMA", "50% 50%"],
  cage: ["/hero.jpg", "Clinch work against the cage during an MMA fight", "68% 45%"],
  fight: ["/groups.jpg", "Connor Simmons competing in an MMA fight", "50% 30%"],
};

/**
 * The four local pages linked from the footer. `faq` lists questions from the home page FAQ by their first words,
 * so answers stay identical everywhere. Each section is { h2, p?: [..], list?: [[title, text]..] }.
 * `photo` is the hero photo; `gallery` is the row of photos shown after the first section.
 * `tracks` lists the boxes already ticked on the page's inquiry form: "Strength & Conditioning", "Striking", "Grappling" or "MMA".
 */
export const LANDING_PAGES = [
  {
    slug: "downtown-dallas-mma-boxing",
    tracks: ["MMA"], // ticked on this page's inquiry form
    navLabel: "Downtown Dallas MMA & Boxing",
    title: "Private MMA & Boxing Lessons in Downtown Dallas | Simmons Performance Coaching",
    description: "1-on-1 MMA and boxing coaching with Connor Simmons at Fortis MMA, 301 Texas St in Downtown Dallas. Beginners welcome. Book a $50, 30-minute intro lesson.",
    eyebrow: "Fortis MMA · 301 Texas St · Downtown Dallas",
    h1: ["Private MMA & Boxing in", "Downtown Dallas"],
    lede: "1-on-1 coaching with Connor Simmons at Fortis MMA, 301 Texas St. Learn real striking and grappling, get a hard workout, and fit it around your workday.",
    photo: PHOTO.striking,
    gallery: [PHOTO.floor, PHOTO.mitts, PHOTO.drill],
    serviceType: "Private MMA and boxing lessons",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)"],
    sections: [
      { h2: "Train at Fortis MMA, 301 Texas St", p: [
        "Private lessons take place at Fortis MMA in Downtown Dallas. Regular sessions are 60 minutes, 1-on-1 with Connor, and built around your level and your goals. New clients start with a $50, 30-minute intro lesson.",
        "Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM. Weekday mornings from 5:00 to 8:00 AM are the priority block at Fortis MMA for people who train before work.",
        "Work downtown and can't get away from the office? Connor also brings private training to you. See <a href=\"/in-office-corporate-wellness-dallas/\">in-office training in Downtown Dallas</a>.",
      ] },
      { h2: "Example 60-minute session", p: [SESSION_NOTE], list: SESSION_STEPS },
      { h2: "What you can train", list: [
        ["MMA", "Striking and grappling put together, taught step by step."],
        ["Boxing", "Stance, footwork, clean combinations, and defense on the pads."],
        ["Muay Thai and striking", "Technique from a coach who has fought professional Muay Thai in Thailand."],
        ["Grappling", "Fundamentals and detail from a coach with more than 200 grappling matches."],
        ["Strength and conditioning", "General fitness, weight loss, and strength training on its own. No fighting required."],
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "Where do we train", "How much is the intro", "How much are private", "What hours"],
  },
  {
    slug: "richardson-private-mma-training",
    tracks: ["MMA"], // ticked on this page's inquiry form
    navLabel: "Richardson Private MMA Training",
    title: "Private MMA & Boxing Coach in Richardson, TX | Simmons Performance Coaching",
    description: "Private MMA, striking and grappling coaching in Richardson, TX with Connor Simmons. 1-on-1 sessions for every level, in-home or in-office. Book a $50 intro lesson.",
    eyebrow: "Private coaching · Richardson, TX",
    h1: ["Private MMA & Boxing Lessons in", "Richardson, TX"],
    lede: "1-on-1 coaching with Connor Simmons for people who live or work in Richardson. Train in Richardson, at Fortis MMA in Downtown Dallas, or at your home or office.",
    photo: PHOTO.drill,
    gallery: [PHOTO.cage, PHOTO.striking, PHOTO.mitts2],
    serviceType: "Private MMA, striking and grappling coaching",
    area: ["Richardson, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)", "In-Office / In-Home Training"],
    sections: [
      { h2: "Private coaching for Richardson", p: [
        "Connor coaches private sessions in Richardson by appointment, and brings on-site training to homes and offices in Richardson.",
        "Prefer a full gym? In-gym private lessons are at Fortis MMA, 301 Texas St in Downtown Dallas. Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
      ] },
      // No Richardson gym is named here on purpose: add one only once Connor confirms he may coach clients there.
      { h2: "Where in Richardson Connor coaches", p: [
        "Connor works with clients across Richardson: CityLine, Canyon Creek, the neighborhoods around UT Dallas, and the offices along the Telecom Corridor. Every session is private and set by appointment, so there is no class schedule to fit into.",
      ], list: [
        ["CityLine", "On-site sessions at your office or home for people who live or work in CityLine, before work, over lunch, or in the evening."],
        ["Canyon Creek", "In-home private lessons for adults, teens, and kids. A clear, safe space at home is all you need for padwork and conditioning."],
        ["UT Dallas area", "Private boxing, Muay Thai, and grappling lessons for students, faculty, and staff who want 1-on-1 coaching."],
        ["Telecom Corridor", "In-office sessions and small group training for coworkers, planned around your team's day."],
      ] },
      { h2: "How to set up a Richardson session", p: [
        "Tell Connor where in Richardson you are and which days work. He confirms the place and time with you before your first session, starting with the $50, 30-minute intro lesson.",
      ] },
      { h2: "Striking, grappling, or both", list: [
        ["Striking", "Boxing and Muay Thai fundamentals: stance, footwork, combinations, and defense."],
        ["Grappling", "Step-by-step technique from a coach with more than 200 grappling matches."],
        ["MMA", "Putting striking and grappling together at a pace that fits you."],
        ["Strength and conditioning", "General fitness, weight loss, and strength training. No fighting required."],
      ] },
      { h2: "From first lesson to competition", p: [
        "Most private clients start as complete beginners. Connor also coaches competitive athletes, including former NFL and UFC athletes, so sessions scale with you as you improve.",
        "Training with friends, family, or coworkers? Small group lessons for three or more are $50 per person.",
      ] },
    ],
    faq: ["Do I need any", "What can I train", "Where do we train", "Can you come to my office", "How much is the intro", "How much are private"],
  },
  {
    slug: "in-office-corporate-wellness-dallas",
    tracks: [], // ticked on this page's inquiry form
    navLabel: "In-Office & Corporate Wellness",
    title: "In-Office Training & Corporate Wellness in Dallas | Simmons Performance Coaching",
    description: "In-office private MMA, boxing and fitness training in Downtown Dallas and Richardson, plus corporate wellness sessions and team events with Connor Simmons.",
    eyebrow: "On-site training · Downtown Dallas & Richardson",
    h1: ["In-Office Private Training &", "Corporate Wellness"],
    lede: "Train right in your office. Connor Simmons brings private striking and fitness sessions to offices and homes in Downtown Dallas and Richardson, and runs wellness sessions and team events for companies.",
    photo: PHOTO.floor,
    gallery: [PHOTO.team, PHOTO.mitts, PHOTO.striking],
    serviceType: "In-office private training and corporate wellness",
    area: ["Downtown Dallas, TX", "Richardson, TX"],
    services: ["In-Office / In-Home Training", "Small Group Training (3+ people)", "Corporate Wellness & Team Events", "30-Minute Intro Lesson"],
    sections: [
      { h2: "Private training in your office", p: [
        "No commute and no gym bag to plan around. Connor comes to your office or home in Downtown Dallas or Richardson for a 60-minute private session built around your goals.",
        "Train strength and conditioning, striking, grappling, or MMA. Sessions are available Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
        "Not sure yet? Start with a $50, 30-minute intro lesson and decide from there.",
      ] },
      { h2: "Corporate wellness and team events", p: [
        "Striking and fitness sessions for your team, in your office or at Fortis MMA in Downtown Dallas. Sessions are beginner friendly: no experience is needed.",
        "Every corporate program and team event is quoted to fit your group size, schedule, and goals. <a href=\"/#corporate\">Request a quote</a> or text Connor at (469) 307-6899.",
      ] },
      { h2: "Train with a few coworkers", p: [
        "Small group lessons for three or more people are $50 per person. Tell Connor your group size and the days that work.",
      ] },
    ],
    faq: ["Can you come to my office", "Do I need any", "Do I have to fight", "What should I bring", "What hours", "What is the cancellation"],
  },
  {
    slug: "beginner-mma-fitness-dallas",
    tracks: ["MMA"], // ticked on this page's inquiry form
    navLabel: "Beginner MMA, Boxing & Fitness",
    title: "Beginner MMA, Boxing & Fitness Coaching in Dallas | Simmons Performance Coaching",
    description: "Private MMA, boxing and fitness coaching for complete beginners in Dallas. No experience needed, gloves and wraps provided. Start with a $50 intro lesson.",
    eyebrow: "Zero experience needed · Dallas, TX",
    h1: ["Beginner Private MMA, Boxing &", "Fitness Coaching"],
    lede: "Never thrown a punch? Good. Most of Connor's private clients start as complete beginners. Learn real technique step by step and get a hard workout, 1-on-1, at your pace.",
    photo: PHOTO.team,
    gallery: [PHOTO.mitts2, PHOTO.drill, PHOTO.floor],
    serviceType: "Beginner private MMA, boxing and fitness coaching",
    area: ["Downtown Dallas, TX", "Richardson, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)", "In-Office / In-Home Training"],
    sections: [
      { h2: "Built for your first day", p: [
        "Private lessons mean nothing is rushed. Every session is 1-on-1, so Connor sets the pace, intensity, and technique around you.",
        "Bring athletic clothes, water, and an open mind. Gloves and hand wraps are provided.",
      ] },
      { h2: "Your $50 intro, then regular sessions", p: [
        "Your intro lesson is a 30-minute 1-on-1 session with Connor, built around what you want to train. You don't have to fight or spar: strength and conditioning is a track of its own.",
        "After that, regular sessions are 60 minutes. " + SESSION_NOTE,
      ], list: SESSION_STEPS },
      { h2: "Fitness you actually use", p: [
        "You learn real striking and grappling fundamentals while getting a full-body workout, with strength and conditioning built into the session.",
        "Train at Fortis MMA, 301 Texas St in Downtown Dallas, in Richardson, or right in your office or home. Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
      ] },
      { h2: "After the intro", p: [
        "A single 60-minute private lesson is $125, and lesson packages are $100 to $115 per lesson, depending on the package. Reschedule or cancel at least 12 hours ahead and the lesson goes back on your balance.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "How much is the intro", "What should I bring", "Where do we train", "Do you train teens"],
  },
];
