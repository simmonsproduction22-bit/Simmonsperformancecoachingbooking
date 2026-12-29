// Pages for people who live or work in the Dallas neighborhoods next to Downtown. Connor has no gym in these
// neighborhoods: in-gym lessons are at Fortis MMA, 301 Texas St in Downtown Dallas, and every page says so.
// No travel times, distances, routes or landmarks appear here on purpose. Same object shape as LANDING_PAGES.
import { PHOTO, SESSION_STEPS, SESSION_NOTE } from "../site-data.mjs";

export const AREA_PAGES = [
  {
    slug: "uptown-dallas-private-training",
    tracks: [],
    navLabel: "Private Training Near Uptown",
    title: "Private Training Near Uptown Dallas | Simmons Performance Coaching",
    description: "Private 1-on-1 coaching for people in Uptown Dallas, at Fortis MMA in Downtown Dallas, close to Uptown. Weekdays from 5 AM, Saturdays from 6 AM. $50 intro.",
    eyebrow: "Near Uptown · Fortis MMA · Downtown Dallas",
    h1: ["Private Training Near", "Uptown Dallas"],
    lede: "One focused hour with Connor Simmons, before work, after work, or on a Saturday. Lessons are at Fortis MMA in Downtown Dallas, close to Uptown.",
    photo: PHOTO.mitts,
    gallery: [PHOTO.floor, PHOTO.drill, PHOTO.team],
    serviceType: "Private 1-on-1 coaching near Uptown Dallas",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages"],
    sections: [
      { h2: "Where Uptown clients train", p: [
        "Connor does not have a gym in Uptown. In-gym lessons are at Fortis MMA, 301 Texas St in Downtown Dallas, which is close to Uptown.",
        "If you live or work in Uptown, you book a time, come downtown, and train 1-on-1 for the full session. There is no class to keep up with.",
      ] },
      { h2: "Fit one hour around your job", p: [
        "Lessons are open Monday to Friday from 5:00 AM to 8:00 PM, and Saturday from 6:00 AM to 8:00 PM. That leaves room on both sides of a normal workday.",
      ], list: [
        ["Before work", "Weekday slots start at 5:00 AM, so you can be done before your first meeting."],
        ["After work", "Evening sessions finish by 8:00 PM."],
        ["Saturday", "Train between 6:00 AM and 8:00 PM if your weekdays are full."],
        ["When plans change", "Move or cancel at least 12 hours ahead and the lesson goes back on your balance."],
      ] },
      { h2: "What the hour looks like", p: [SESSION_NOTE], list: SESSION_STEPS },
      { h2: "Start with 30 minutes", p: [
        "New clients begin with a $50, 30-minute intro lesson. You tell Connor what you want to train, and he builds the half hour around it.",
        "You can train strength and conditioning, striking, grappling, or full MMA. If you would rather train at work, ask Connor about <a href=\"/in-office-corporate-wellness-dallas/\">on-site training</a>. Ready to pick a time? <a href=\"#book\">Book your intro lesson</a>.",
      ] },
    ],
    faq: ["What hours", "Where do we train", "What is the cancellation", "How much is the intro", "How much are private"],
    extraFaq: [
      ["Is there a gym in Uptown Dallas?", "No. In-gym lessons are at Fortis MMA, 301 Texas St in Downtown Dallas, close to Uptown."],
    ],
  },
  {
    slug: "deep-ellum-private-mma-boxing",
    tracks: ["MMA"],
    navLabel: "Deep Ellum Private MMA & Boxing",
    title: "Private MMA & Boxing Lessons Near Deep Ellum | Simmons Performance Coaching",
    description: "Learn boxing, Muay Thai, Jiu-Jitsu or MMA from zero. Private lessons for people in Deep Ellum at Fortis MMA in Downtown Dallas, close by. $50 intro lesson.",
    eyebrow: "Near Deep Ellum · Beginners welcome",
    h1: ["Private MMA & Boxing Near", "Deep Ellum"],
    lede: "Learn real striking and grappling from the first step, 1-on-1 with Connor Simmons. Lessons are at Fortis MMA in Downtown Dallas, a short trip from Deep Ellum.",
    photo: PHOTO.mitts2,
    gallery: [PHOTO.striking, PHOTO.cage, PHOTO.drill],
    serviceType: "Private MMA, boxing and grappling lessons near Deep Ellum",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages"],
    sections: [
      { h2: "Lessons are in Downtown Dallas", p: [
        "To be clear up front: there is no Simmons Performance Coaching gym in Deep Ellum. Connor teaches at Fortis MMA, 301 Texas St in Downtown Dallas, near Deep Ellum.",
        "Every lesson is private. It is you and Connor, so you can ask anything and go as slowly as you need.",
      ] },
      { h2: "Starting from zero is normal", p: [
        "You do not need to be in shape first, and you do not need to know a single punch. Connor starts with how to stand and how to move, then adds one piece at a time.",
        "You never have to fight or spar. Plenty of people train only to learn the skill and get a good workout.",
      ] },
      { h2: "Pick what you want to learn", list: [
        ["Boxing", "Hands only. Stance, footwork, straight punches, and defense on the pads. See <a href=\"/private-boxing-lessons-dallas/\">private boxing lessons</a>."],
        ["Muay Thai and kickboxing", "Punches, kicks, knees, and elbows, taught by a coach who has fought professional Muay Thai in Thailand."],
        ["Jiu-Jitsu and wrestling", "Takedowns, escapes, and control on the ground from a coach with more than 200 grappling matches. See <a href=\"/private-jiu-jitsu-lessons-dallas/\">private Jiu-Jitsu lessons</a>."],
        ["Full MMA", "Striking and grappling joined together once the basics feel steady."],
      ] },
      { h2: "Your first visit", p: [
        "The first visit is a $50, 30-minute intro lesson for new clients. Wear athletic clothes and bring water. Gloves and hand wraps are there for you.",
        "After the intro, regular lessons are 60 minutes. You can stay with one skill or mix them as you go.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "What can I train", "What should I bring", "Where do we train"],
    extraFaq: [
      ["Do you teach lessons in Deep Ellum?", "In-gym lessons are at Fortis MMA, 301 Texas St in Downtown Dallas, near Deep Ellum. There is no gym location in Deep Ellum."],
    ],
  },
  {
    slug: "design-district-private-training",
    tracks: ["Strength & Conditioning"],
    navLabel: "Design District Strength Coach",
    title: "Private Strength Coach Near the Design District | Simmons Performance Coaching",
    description: "Private strength and conditioning for people in the Dallas Design District, at Fortis MMA in Downtown Dallas, close by. No fighting required. $50 intro lesson.",
    eyebrow: "Near the Design District · Strength & conditioning",
    h1: ["Private Strength & Fitness Coaching Near the", "Design District"],
    lede: "Get stronger and fitter with a coach who plans every session for you. Lessons are with Connor Simmons at Fortis MMA in Downtown Dallas, close to the Design District.",
    photo: PHOTO.floor,
    gallery: [PHOTO.team, PHOTO.mitts, PHOTO.striking],
    serviceType: "Private strength and conditioning coaching near the Dallas Design District",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "In-Office / In-Home Training"],
    sections: [
      { h2: "A private coach, one neighborhood over", p: [
        "Connor does not run a gym in the Design District. Sessions are at Fortis MMA, 301 Texas St in Downtown Dallas, a short trip from the Design District.",
        "On-site training is offered in Downtown Dallas and Richardson. If you want sessions at your office instead, ask Connor about <a href=\"/in-office-corporate-wellness-dallas/\">in-office training</a>.",
      ] },
      { h2: "Fitness without the fighting", p: [
        "Strength and conditioning is its own track. You can train for general fitness, weight loss, or strength and never put on a glove.",
        "Tell Connor your goal and where you are starting from. He picks the work, sets the pace, and watches your form the whole time. Read more about the <a href=\"/strength-conditioning-coach-dallas/\">strength and conditioning track</a>.",
      ] },
      { h2: "Why train 1-on-1", list: [
        ["A plan made for you", "Each session is built around your goal, not a group's."],
        ["Eyes on every rep", "Connor is with you for the full 60 minutes."],
        ["Any starting point", "He coaches complete beginners, competitive athletes, teens, and retirees in their 70s."],
        ["Room to add more", "Curious about pads or grappling later? Either can be added to your sessions when you want."],
      ] },
      { h2: "Try it for $50", p: [
        "Your first session is a $50, 30-minute intro lesson for new clients. It is enough time to talk through your goal and get a first taste of the work.",
        "From there, a single 60-minute lesson is $125, and <a href=\"/#packages\">lesson packages</a> bring that to $100 to $115 per lesson.",
      ] },
    ],
    faq: ["Do I have to fight", "Do you train teens", "Where do we train", "How much is the intro", "What hours"],
    extraFaq: [
      ["Can I train only strength and conditioning?", "Yes. Strength and conditioning is one of four tracks and stands on its own. No striking or grappling is required."],
    ],
  },
  {
    slug: "victory-park-private-training",
    tracks: [],
    navLabel: "Victory Park Private Training",
    title: "Private & Small Group Training Near Victory Park | Simmons Performance Coaching",
    description: "Train 1-on-1 or bring friends or coworkers. For people in Victory Park, at Fortis MMA in Downtown Dallas, close by. Groups $50 per person. $50 intro lesson.",
    eyebrow: "Near Victory Park · 1-on-1 or small group",
    h1: ["Private & Small Group Training Near", "Victory Park"],
    lede: "Train alone with Connor Simmons or bring two or more people with you. Sessions are at Fortis MMA in Downtown Dallas, near Victory Park.",
    photo: PHOTO.team,
    gallery: [PHOTO.drill, PHOTO.mitts2, PHOTO.floor],
    serviceType: "Private and small group training near Victory Park",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)", "Corporate Wellness & Team Events"],
    sections: [
      { h2: "Where sessions happen", p: [
        "There is no gym location in Victory Park. Sessions are held at Fortis MMA, 301 Texas St in Downtown Dallas, which is close to Victory Park.",
        "If you live or work in Victory Park, you can come on your own or come as a group. Both are booked directly with Connor.",
      ] },
      { h2: "Two ways to train", list: [
        ["1-on-1", "Just you and Connor. If you are new, you begin with a $50, 30-minute intro lesson. After that, a single 60-minute lesson is $125."],
        ["Lesson packages", "For regular 1-on-1 training. Packages are $100 to $115 per lesson."],
        ["Small group", "Three or more people training together at $50 per person."],
      ] },
      { h2: "Bring friends or coworkers", p: [
        "A small group is three or more people who want to train at the same time. It can be friends, family, or a few people from work.",
        "Nobody in the group needs experience, and nobody has to spar. The group can train striking, grappling, strength and conditioning, or MMA.",
        "Text Connor at (469) 307-6899 with how many people are coming and which track you want.",
      ] },
      { h2: "Planning something for a whole team?", p: [
        "Company sessions and team events are quoted to fit the group. <a href=\"/#corporate\">Request a quote</a> to get started.",
        "Connor brings training to offices in Downtown Dallas and Richardson. To ask about a session at your workplace, see <a href=\"/in-office-corporate-wellness-dallas/\">in-office training and corporate wellness</a>.",
      ] },
    ],
    faq: ["How much are private", "Do I need any", "Can you come to my office", "What should I bring", "What is the cancellation"],
    extraFaq: [
      ["How many people do we need for a small group?", "Three or more. Small group training is $50 per person."],
      ["Is there a gym in Victory Park?", "No. Sessions are at Fortis MMA, 301 Texas St in Downtown Dallas, close to Victory Park."],
    ],
  },
];
