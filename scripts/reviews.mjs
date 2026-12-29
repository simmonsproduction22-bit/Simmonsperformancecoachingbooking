// Reviews and the Google rating, shown on the home page and on every service, location and offer page.
//
// REAL REVIEWS ONLY, word for word, from a real client or colleague who agreed to be quoted. Never write one.
// To add a review, copy an object in REVIEWS and change the fields:
//   quote    the review text, exactly as written
//   name     who wrote it
//   role     who they are ("Private client", "Boxing Coach")
//   context  optional extra line ("Training since 2025")
//   source   where it was posted ("5.0 ★ Google Review")
//   stars    1 to 5
import { BUSINESS } from "./site-data.mjs";

export const GOOGLE = {
  rating: "5.0",
  // Number of reviews on the Google Business Profile. Leave null until Connor confirms the number:
  // the pages then say "5.0 on Google". Set it (for example 12) and they say "5.0 on Google (12 reviews)".
  count: null,
  profileUrl: BUSINESS.googleReviews.replace(/\/review$/, ""), // the profile itself
  reviewUrl: BUSINESS.googleReviews, // opens the "write a review" box
};

export const REVIEWS = [
  { quote: "Connor is The TRUTH! Simply put. I was Connor's boxing coach for his last MMA fight, and I can speak firsthand to the professionalism and attention to detail he brings. He was always ahead of schedule, prepared, and intentional about every session. He takes the technical side seriously, pays attention to the small details, and wants to understand the purpose behind what he's doing. As a coach myself, I respect the care and effort he puts into his craft, and I'd confidently recommend him to anyone looking for a dedicated, technically minded trainer. If your goal is to level up, look no further.",
    name: "Diarra Bryant-Harden", role: "Boxing Coach", context: "Connor's boxing coach for his last MMA fight", source: "5.0 ★ Google Review", stars: 5 },
];
