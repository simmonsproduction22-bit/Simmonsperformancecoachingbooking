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
  price: 3000, cashBack: 1000, credit: 1200,
  slider: { min: 140, max: 340, start: 210 },
};
const O = WEIGHT_OFFER, usd = (n) => "$" + n.toLocaleString("en-US");
const text = `sms:${BUSINESS.phoneE164}?&body=${encodeURIComponent("Hi Connor, I'm interested in the 8-Week Weight Loss Transformation.")}`;

export const OFFER_PAGES = [
  {
    slug: "8-week-weight-loss-transformation",
    navLabel: "8-Week Weight Loss Transformation",
    title: "New Year 8-Week Weight Loss Transformation in Dallas | Simmons Performance Coaching",
    description: `8 weeks, ${O.sessions} private sessions, a roadmap and weekly verified weigh-ins with Connor Simmons in Dallas. Hit your goal and get ${usd(O.cashBack)} cash back.`,
    eyebrow: "New Year offer · Downtown Dallas",
    h1: ["New Year 8-Week Weight Loss", "Transformation"],
    lede: `The goal is ${O.percentPerWeek}% of your starting body weight each week for ${O.weeks} weeks. You get ${O.sessions} private sessions, a roadmap, and a verified weigh-in every week. Hit the goal and get ${usd(O.cashBack)} back.`,
    photo: PHOTO.mitts2,
    gallery: [PHOTO.floor, PHOTO.drill, PHOTO.team],
    serviceType: "8-week private weight loss coaching program",
    area: ["Downtown Dallas, TX"],
    widget: "weight",
    cta: { label: "Claim Your Spot", href: "/#book", ask: "8-Week Weight Loss Transformation", textHref: text },
    prices: [
      [O.name, `${O.sessions} private sessions over ${O.weeks} weeks, your roadmap, and weekly verified weigh-ins. Paid upfront.`, usd(O.price)],
      ["Hit your goal: cash back", `Paid back to you when you reach the goal within the fair-play terms.`, usd(O.cashBack)],
      ["Or: continuation credit", "Take a larger credit toward more training with Connor instead of the cash.", usd(O.credit)],
    ],
    note: "Results depend on your effort and are not guaranteed. This is coaching, not medical advice. Talk to your doctor before you start a weight loss program.",
    sections: [
      { h2: "How it works", list: [
        ["Set your target", `Your goal is ${O.percentPerWeek}% of your starting body weight per week. Over ${O.weeks} weeks that is ${O.percentPerWeek * O.weeks}% in total.`],
        [`Train ${O.sessions} times`, `${O.sessions} private, 1-on-1 sessions with Connor across the ${O.weeks} weeks.`],
        ["Follow your roadmap", "A plan for the full 8 weeks, built around your starting point."],
        ["Weigh in every week", "A verified weigh-in each week, so you always know where you stand."],
        ["Hit the goal, get paid back", `Reach your goal weight and choose ${usd(O.cashBack)} cash back or a ${usd(O.credit)} continuation credit.`],
      ] },
      { h2: "What you pay and what you get back", p: [
        `The program is ${usd(O.price)}, paid upfront. That covers all ${O.sessions} private sessions, your roadmap, and the weekly verified weigh-ins.`,
        `When you hit your goal, you choose your reward: ${usd(O.cashBack)} cash back, or a ${usd(O.credit)} credit toward continuing your training with Connor.`,
      ] },
      { h2: "Fair-play terms", p: [
        "The reward is for doing it the right way. To qualify:",
      ], list: [
        ["Show up", `Attend at least ${O.minSessions} of the ${O.sessions} sessions. That is about 90% attendance.`],
        ["Stay at a healthy weight", "Your goal weight has to stay at or above a healthy BMI. Connor confirms your target with you before you start."],
        ["No extreme water cutting", "The weight has to come off the right way. Dehydrating to make a weigh-in does not count."],
        ["Verified weigh-ins", "Your starting weight, weekly weights, and final weight are all taken at verified weigh-ins."],
      ] },
      { h2: "Where and when", p: [
        "Sessions are 1-on-1 with Connor at Fortis MMA, 301 Texas St in Downtown Dallas. Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
        "You do not have to fight or spar. Training is built around strength and conditioning, and padwork can be added if you want it. Read more about <a href=\"/strength-conditioning-coach-dallas/\">strength and conditioning coaching</a>.",
      ] },
    ],
    faq: ["Do I have to fight", "Do I need any", "What hours"],
    extraFaq: [
      ["How much is the 8-Week Weight Loss Transformation?", `${usd(O.price)}, paid upfront. It includes ${O.sessions} private sessions, your roadmap, and weekly verified weigh-ins.`],
      ["What is the weight loss goal?", `${O.percentPerWeek}% of your starting body weight per week for ${O.weeks} weeks, which is ${O.percentPerWeek * O.weeks}% in total. For example, at a starting weight of ${O.slider.start} lb the goal is ${(O.slider.start * O.percentPerWeek / 100).toFixed(1)} lb per week and ${(O.slider.start * O.percentPerWeek * O.weeks / 100).toFixed(1)} lb over the 8 weeks.`],
      ["What do I get if I hit the goal?", `${usd(O.cashBack)} cash back, or a ${usd(O.credit)} credit toward continuing your training. You choose.`],
      ["Where are the sessions held?", "At Fortis MMA, 301 Texas St in Downtown Dallas, 1-on-1 with Connor."],
      ["What are the fair-play terms?", `Attend at least ${O.minSessions} of the ${O.sessions} sessions (about 90% attendance), keep your goal weight at or above a healthy BMI, and no extreme water cutting. All weigh-ins are verified.`],
    ],
  },
];
