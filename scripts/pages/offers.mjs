// Special offers. Same object shape as LANDING_PAGES in ../site-data.mjs, plus:
//   prices  - the rows of the pricing table (instead of the standard services)
//   widget  - "weight" adds the Starting Weight slider after the first section
//   cta     - the button used at the top and bottom of the page. `ask` is passed to the home page form as the subject.
//   note    - small print shown under the pricing table
// Every number here comes from Connor's offer terms. Change them here and the page, slider and search info follow.
import { BUSINESS, PHOTO } from "../site-data.mjs";

export const WEIGHT_OFFER = {
  name: "New Year 8-Week Weight Loss Transformation",
  weeks: 8, percentPerWeek: 1, sessions: 24, minSessions: 22,
  price: 3000, cashBack: 1000, cashBackDays: 5, bonusLessons: 10,
  noticeHours: 12, habitLogging: 80, checkIns: 8, weighWindowHours: 2, trendLimit: 2.5, bmiFloor: 18.5,
  spotsLeft: 2, // shown in the strip at the top of every page and on the offer page; change it here and in the promo line of public/index.html
  slider: { min: 140, max: 400, start: 210 },
};
const O = WEIGHT_OFFER, usd = (n) => "$" + n.toLocaleString("en-US");
const text = `sms:${BUSINESS.phoneE164}?&body=${encodeURIComponent("Hi Connor, I'm interested in the 8-Week Weight Loss Transformation.")}`;

export const OFFER_PAGES = [
  {
    slug: "8-week-weight-loss-transformation",
    navLabel: "8-Week Weight Loss Transformation",
    title: "8-Week Weight Loss Transformation in Dallas | Simmons Performance Coaching",
    description: `8 weeks, ${O.sessions} private sessions, a roadmap and ${O.checkIns} weekly check-ins with Connor Simmons in Dallas. Hit your goal and get ${usd(O.cashBack)} cash back.`,
    eyebrow: `New Year offer · ${O.spotsLeft} spots remaining`,
    h1: ["New Year 8-Week Weight Loss", "Transformation"],
    lede: `The goal is ${O.percentPerWeek}% of your starting body weight each week for ${O.weeks} weeks. You get ${O.sessions} private sessions, a roadmap, and ${O.checkIns} weekly check-ins. Hit the goal and get ${usd(O.cashBack)} back.`,
    photo: PHOTO.mitts2,
    gallery: [PHOTO.floor, PHOTO.drill, PHOTO.team],
    gallery2: [PHOTO.mitts, PHOTO.striking, PHOTO.fight],
    serviceType: "8-week private weight loss coaching program",
    area: ["Downtown Dallas, TX"],
    widget: "weight",
    cta: { label: "Claim Your Spot", href: "/#book", ask: "8-Week Weight Loss Transformation", textHref: text },
    prices: [
      [O.name, `${O.sessions} private sessions over ${O.weeks} weeks, your roadmap, and ${O.checkIns} weekly check-ins with verified weigh-ins. Paid upfront.`, usd(O.price)],
      ["Hit your goal: cash back", `Paid within ${O.cashBackDays} business days of your final verified weigh-in, when you meet the fair-play terms.`, usd(O.cashBack)],
      ["Or: keep training", `Another ${O.bonusLessons} private lessons to continue your journey, instead of the cash.`, `${O.bonusLessons} lessons`],
    ],
    note: "This is coaching, not medical advice. Results depend on your effort and are not guaranteed. Talk to your doctor before you start a weight loss program.",
    sections: [
      { h2: "How it works", list: [
        ["Set your target", `Your goal is ${O.percentPerWeek}% of your starting body weight per week. Over ${O.weeks} weeks that is ${O.percentPerWeek * O.weeks}% in total.`],
        [`Train ${O.sessions} times`, `${O.sessions} private, 1-on-1 sessions with Connor across the ${O.weeks} weeks.`],
        ["Follow your roadmap", `A plan for the full ${O.weeks} weeks, built around your starting point, with daily habits to log.`],
        ["Check in every week", `${O.checkIns} weekly check-ins, each with a verified weigh-in, so you always know where you stand.`],
        ["Hit the goal, get paid back", `Reach your goal weight and choose ${usd(O.cashBack)} cash back or another ${O.bonusLessons} lessons to continue your journey.`],
      ] },
      { h2: "What you pay and what you get back", p: [
        `The program is ${usd(O.price)}, paid upfront. That covers all ${O.sessions} private sessions, your roadmap, and the ${O.checkIns} weekly check-ins with verified weigh-ins.`,
        `When you hit your goal within the fair-play terms, you choose your reward: ${usd(O.cashBack)} cash back, paid within ${O.cashBackDays} business days, or another ${O.bonusLessons} private lessons to continue your journey.`,
      ] },
      { h2: "Fair-play terms", p: [
        "The reward is for doing it the right way. To qualify, you need all of these:",
      ], list: [
        ["Attendance", `Attend at least ${O.minSessions} of the ${O.sessions} sessions.`],
        [`${O.noticeHours}-hour notice`, `Give at least ${O.noticeHours} hours of notice to move a session.`],
        ["Habit logging", `Complete at least ${O.habitLogging}% of your habit logging.`],
        ["Weekly check-ins", `Complete all ${O.checkIns} weekly check-ins.`],
        ["Same scale, same time", `Every weigh-in is on the same scale, inside the same ${O.weighWindowHours}-hour morning window.`],
        [`${O.trendLimit}% rolling trend rule`, `Your weigh-ins have to follow your rolling trend within ${O.trendLimit}%. A sudden drop from cutting water does not count.`],
        ["Healthy weight floor", `Your goal weight cannot put you under a BMI of ${O.bmiFloor}. Connor confirms your target with you before you start.`],
      ] },
      { h2: "Where and when", p: [
        "Sessions are 1-on-1 with Connor at Fortis MMA, 301 Texas St in Downtown Dallas. Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
        "You do not have to fight or spar. Training is built around strength and conditioning, and padwork can be added if you want it. Read more about <a href=\"/strength-conditioning-coach-dallas/\">strength and conditioning coaching</a>.",
      ] },
    ],
    faq: ["Do I have to fight", "Do I need any", "What hours"],
    extraFaq: [
      ["How much is the 8-Week Weight Loss Transformation?", `${usd(O.price)}, paid upfront. It includes ${O.sessions} private sessions, your roadmap, and ${O.checkIns} weekly check-ins with verified weigh-ins.`],
      ["What is the weight loss goal?", `${O.percentPerWeek}% of your starting body weight per week for ${O.weeks} weeks, which is ${O.percentPerWeek * O.weeks}% in total. For example, at a starting weight of ${O.slider.start} lb the goal is ${(O.slider.start * O.percentPerWeek / 100).toFixed(1)} lb per week and ${(O.slider.start * O.percentPerWeek * O.weeks / 100).toFixed(1)} lb over the ${O.weeks} weeks.`],
      ["What do I get if I hit the goal?", `${usd(O.cashBack)} cash back, paid within ${O.cashBackDays} business days, or another ${O.bonusLessons} private lessons to continue your journey. You choose.`],
      ["What are the fair-play terms?", `Attend at least ${O.minSessions} of the ${O.sessions} sessions, give ${O.noticeHours} hours of notice to move a session, complete at least ${O.habitLogging}% of your habit logging and all ${O.checkIns} weekly check-ins, weigh in on the same scale inside the same ${O.weighWindowHours}-hour morning window, stay within the ${O.trendLimit}% rolling trend rule, and keep your goal weight at or above a BMI of ${O.bmiFloor}.`],
      ["Where are the sessions held?", "At Fortis MMA, 301 Texas St in Downtown Dallas, 1-on-1 with Connor."],
    ],
  },
];
