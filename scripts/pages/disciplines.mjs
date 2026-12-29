// One page per discipline, for people in Dallas searching for private lessons in that discipline.
// Same object shape as LANDING_PAGES in ../site-data.mjs. Only verified facts: see BUSINESS, TRACKS and SERVICES.
import { PHOTO, SESSION_STEPS, SESSION_NOTE } from "../site-data.mjs";

export const DISCIPLINE_PAGES = [
  {
    slug: "private-boxing-lessons-dallas",
    tracks: ["Striking"],
    navLabel: "Private Boxing Lessons",
    title: "Private Boxing Lessons in Dallas | Simmons Performance Coaching",
    description: "Private boxing lessons in Dallas with Connor Simmons at Fortis MMA. 1-on-1 padwork, footwork and defense for beginners. Book a $50, 30-minute intro lesson.",
    eyebrow: "1-on-1 boxing coach · Downtown Dallas",
    h1: ["Private Boxing Lessons in", "Dallas"],
    lede: "Learn to box 1-on-1 with Connor Simmons. You hit pads, not people, and every round is coached.",
    photo: PHOTO.mitts,
    gallery: [PHOTO.floor, PHOTO.drill, PHOTO.striking],
    serviceType: "Private boxing lessons",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)"],
    sections: [
      { h2: "What a private boxing lesson covers", p: [
        "A boxing lesson with Connor is built on the mitts. He holds, you punch, and he fixes one thing at a time.",
      ], list: [
        ["Stance and footwork", "How to stand, move, and stay balanced while you punch."],
        ["Straight punches", "A clean jab and cross before anything else."],
        ["Hooks and uppercuts", "Added once your straight punches look right."],
        ["Combinations", "Putting punches together on the pads without losing your form."],
        ["Defense", "Hands up, head movement, and blocking, drilled at a safe pace."],
      ] },
      { h2: "Who boxing lessons suit", p: [
        "Most people who book have never boxed. That is the normal starting point, and in a private lesson all of the coaching goes to you.",
        "Some clients box only for the workout. Others want sharper hands for MMA or a second look at their technique. Sparring is never required for any of them.",
      ] },
      { h2: "Boxing and the other tracks", p: [
        "Boxing is part of the striking track, next to Muay Thai and kickboxing. If you want to add kicks later, see <a href=\"/private-muay-thai-kickboxing-dallas/\">private Muay Thai and kickboxing lessons</a>.",
        "You can also keep it to boxing only. Regular 60-minute lessons end with conditioning, so you leave tired either way.",
      ] },
      { h2: "Where, when, and how to start", p: [
        "Boxing lessons are at Fortis MMA, 301 Texas St in Downtown Dallas. Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM. Connor provides the gloves and hand wraps.",
        "New clients begin with a $50, 30-minute intro lesson. <a href=\"#book\">Book your intro</a> or text Connor at (469) 307-6899.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "What should I bring", "How much is the intro", "How much are private", "Where do we train"],
  },
  {
    slug: "private-muay-thai-kickboxing-dallas",
    tracks: ["Striking"],
    navLabel: "Private Muay Thai & Kickboxing",
    title: "Private Muay Thai & Kickboxing Lessons in Dallas | Simmons Performance Coaching",
    description: "Private Muay Thai and kickboxing lessons in Dallas with Connor Simmons, who has fought professional Muay Thai in Thailand. Book a $50, 30-minute intro lesson.",
    eyebrow: "Muay Thai & kickboxing · Downtown Dallas",
    h1: ["Private Muay Thai & Kickboxing Lessons in", "Dallas"],
    lede: "Learn kicks, knees, and elbows from a coach who has fought professional Muay Thai in Thailand. One coach, one student, your pace.",
    photo: PHOTO.striking,
    gallery: [PHOTO.mitts2, PHOTO.fight, PHOTO.floor],
    serviceType: "Private Muay Thai and kickboxing lessons",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)"],
    sections: [
      { h2: "What you learn in a Muay Thai lesson", p: [
        "Muay Thai uses punches, kicks, knees, and elbows. Kickboxing uses the punches and kicks. Connor teaches both, and you choose where to put your time.",
      ], list: [
        ["Stance and balance", "A stance you can kick from and still defend."],
        ["Kicks", "The round kick and the push kick, taught slowly first."],
        ["Knees and elbows", "Close-range strikes, thrown on the pads."],
        ["Clinch basics", "How to hold, control, and get out when someone is close."],
        ["Checking and blocking", "How to stop a kick instead of taking it."],
      ] },
      { h2: "A good fit if you are new", p: [
        "You do not need to be flexible or fit to begin. Kicks start low and get higher as your hips loosen up.",
        "Connor has fought Muay Thai as a professional in Thailand, and he teaches it to first-timers in a plain order: basics first, then speed.",
        "If you already train, a private lesson is a chance to have one coach look closely at your kicks and your clinch.",
      ] },
      { h2: "How it fits with boxing and MMA", p: [
        "Kicks work better when your hands are good. You can split your sessions with <a href=\"/private-boxing-lessons-dallas/\">private boxing lessons</a> if your punches need the work.",
        "Muay Thai is also one half of full MMA. You can add grappling whenever you like, or never.",
      ] },
      { h2: "Getting started", p: [
        "Lessons are 1-on-1 at Fortis MMA, 301 Texas St, Downtown Dallas. Times are open Monday to Friday from 5:00 AM to 8:00 PM, and Saturday from 6:00 AM to 8:00 PM.",
        "Your first visit is a $50, 30-minute intro lesson for new clients. After that, see <a href=\"/#packages\">lesson prices and packages</a>.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "What can I train", "What should I bring", "How much is the intro", "What hours"],
  },
  {
    slug: "private-jiu-jitsu-lessons-dallas",
    tracks: ["Grappling"],
    navLabel: "Private Jiu-Jitsu Lessons",
    title: "Private Jiu-Jitsu (BJJ) Lessons in Dallas | Simmons Performance Coaching",
    description: "Private Jiu-Jitsu (BJJ) lessons in Dallas with Connor Simmons, a coach with 200+ grappling matches. Beginners welcome. Start with a $50, 30-minute intro lesson.",
    eyebrow: "Private BJJ · Fortis MMA · Dallas",
    h1: ["Private Jiu-Jitsu Lessons in", "Dallas"],
    lede: "1-on-1 Jiu-Jitsu with Connor Simmons, who has competed in more than 200 grappling matches. Learn the ground game one clear step at a time.",
    photo: PHOTO.team,
    gallery: [PHOTO.cage, PHOTO.drill, PHOTO.mitts],
    serviceType: "Private Jiu-Jitsu (BJJ) lessons",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)"],
    sections: [
      { h2: "What a private Jiu-Jitsu lesson covers", p: [
        "Jiu-Jitsu is grappling on the ground. In a private lesson you drill with Connor himself, so you feel each move done right and get corrected on the spot.",
      ], list: [
        ["Positions", "Guard, side control, mount, and back control, and what each one means."],
        ["Escapes", "Getting out from underneath when someone is on top of you."],
        ["Control", "Holding a position without burning all your energy."],
        ["Submissions", "Chokes and joint locks, applied slowly and safely."],
        ["Sweeps and guard passing", "Getting from the bottom to the top, and past the legs."],
      ] },
      { h2: "Who it suits", p: [
        "Start here if you have never grappled. Jiu-Jitsu can feel confusing in a big class. 1-on-1, you can stop and ask why at any point.",
        "It also suits people who already roll at a gym and want focused help with one problem, like a guard that keeps getting passed.",
        "Live rolling is your choice. You can drill technique only for as long as you want.",
      ] },
      { h2: "Jiu-Jitsu, wrestling, and MMA", p: [
        "Jiu-Jitsu and wrestling make up the grappling track. Jiu-Jitsu covers what happens on the mat. <a href=\"/private-wrestling-lessons-dallas/\">Private wrestling lessons</a> cover how the match gets there.",
        "Add striking and the two become full MMA. Each piece also stands alone.",
      ] },
      { h2: "Book your first lesson", p: [
        "Connor teaches Jiu-Jitsu at Fortis MMA, 301 Texas St in Downtown Dallas, Monday to Saturday. Weekdays start at 5:00 AM and Saturdays at 6:00 AM, and the last sessions finish by 8:00 PM.",
        "If you are a new client, you start with a $50, 30-minute intro lesson. Wear athletic clothes and bring water. <a href=\"#book\">Book online</a> or email Connor@SimmonsPerformanceCoaching.com.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "What can I train", "How much is the intro", "How much are private", "What is the cancellation"],
  },
  {
    slug: "private-wrestling-lessons-dallas",
    tracks: ["Grappling"],
    navLabel: "Private Wrestling Lessons",
    title: "Private Wrestling Lessons & Coaching in Dallas | Simmons Performance Coaching",
    description: "Private wrestling coaching in Dallas with Connor Simmons: takedowns, defense and control for MMA, Jiu-Jitsu and young wrestlers. $50, 30-minute intro lesson.",
    eyebrow: "Takedowns · defense · control",
    h1: ["Private Wrestling Lessons in", "Dallas"],
    lede: "1-on-1 wrestling coaching with Connor Simmons. Learn to take someone down, stay on your feet, and control the top position.",
    photo: PHOTO.cage,
    gallery: [PHOTO.team, PHOTO.fight, PHOTO.mitts2],
    serviceType: "Private wrestling coaching",
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)"],
    sections: [
      { h2: "What a private wrestling lesson covers", list: [
        ["Stance and motion", "Level changes, hand fighting, and moving your feet."],
        ["Takedowns", "Single legs, double legs, and takedowns from the clinch."],
        ["Takedown defense", "Sprawling and getting your hips back when someone shoots."],
        ["Top control", "Keeping someone down once you have put them there."],
        ["Getting back up", "Working to your feet from the bottom."],
      ] },
      { h2: "Who trains wrestling with Connor", p: [
        "Adults who are new to grappling and want to start standing up. No experience is needed, and every takedown is drilled slowly before any speed is added.",
        "Jiu-Jitsu players who are comfortable on the ground but stuck on the feet. And MMA students, because wrestling decides where a fight takes place.",
        "Connor also trains teens and kids, so school-age wrestlers can book extra 1-on-1 mat time. A parent or guardian books for anyone under 18.",
      ] },
      { h2: "Wrestling inside the grappling track", p: [
        "Connor has competed in more than 200 grappling matches and holds a 3-1 amateur MMA record, so takedowns are taught the way they get used against a real opponent.",
        "Wrestling pairs with <a href=\"/private-jiu-jitsu-lessons-dallas/\">private Jiu-Jitsu lessons</a>: one gets the match to the mat, the other finishes it there. You can train either one alone.",
      ] },
      { h2: "Where and how to start", p: [
        "Wrestling lessons are held at Fortis MMA, 301 Texas St, Downtown Dallas. Sessions are open on weekdays from 5:00 AM until 8:00 PM, and on Saturday from 6:00 AM until 8:00 PM.",
        "The first step is a $50, 30-minute intro lesson for new clients. <a href=\"#book\">Book your intro lesson</a>, or see the <a href=\"/#faq\">full FAQ</a> first.",
      ] },
    ],
    faq: ["Do I need any", "Do I have to fight", "Do you train teens", "How much is the intro", "How much are private", "Where do we train"],
  },
  {
    slug: "strength-conditioning-coach-dallas",
    tracks: ["Strength & Conditioning"],
    navLabel: "Strength & Conditioning Coach",
    title: "Strength & Conditioning Coach in Dallas | Simmons Performance Coaching",
    description: "Private strength and conditioning with Connor Simmons in Dallas. Personal training for fitness and strength, no fighting required. $50, 30-minute intro lesson.",
    eyebrow: "Personal training · No fighting required",
    h1: ["Private Strength & Conditioning Coach in", "Dallas"],
    lede: "Personal training with Connor Simmons for general fitness and strength. No gloves, no fighting, and no sparring unless you ask for it.",
    photo: PHOTO.floor,
    gallery: [PHOTO.team, PHOTO.mitts, PHOTO.drill],
    serviceType: "Private strength and conditioning coaching",
    area: ["Downtown Dallas, TX", "Richardson, TX"],
    services: ["30-Minute Intro Lesson", "Single Private Lesson", "Private Lesson Packages", "Small Group Training (3+ people)", "In-Office / In-Home Training"],
    sections: [
      { h2: "What strength and conditioning sessions cover", p: [
        "Strength and conditioning is its own track. You train 1-on-1 with Connor, and the plan is set around your goal and your current fitness.",
      ], list: [
        ["Strength training", "Strength work with coaching on form, starting at a level you can control."],
        ["Conditioning", "Work that raises your heart rate and builds stamina."],
        ["Mobility", "Each session opens with movement to get your body ready."],
        ["A plan for your goal", "General fitness, weight loss, or getting stronger. You set the goal and Connor builds the sessions around it."],
      ] },
      { h2: "Who it suits", p: [
        "People who want a personal trainer and have no interest in fighting. You will never be pushed toward the other tracks.",
        "It works if you are starting from zero. Connor trains clients from teens to retirees in their 70s and adjusts every session to age and fitness.",
        "Athletes use it too. Connor competes at 145 lb himself and has coached former NFL and UFC athletes.",
      ] },
      { h2: "Example 60-minute session", p: [
        SESSION_NOTE + " On this track, the technique block is strength work.",
      ], list: SESSION_STEPS },
      { h2: "Where, when, and how to start", p: [
        "Train at Fortis MMA, 301 Texas St in Downtown Dallas, or have Connor come to you. He brings <a href=\"/in-office-corporate-wellness-dallas/\">in-office and in-home training</a> to Downtown Dallas and Richardson.",
        "Sessions run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM. Book a $50, 30-minute intro lesson to begin; it is for new clients. If you get curious about hitting pads later, <a href=\"/private-boxing-lessons-dallas/\">private boxing lessons</a> are the easiest add.",
      ] },
    ],
    faq: ["Do I have to fight", "Do I need any", "Can you come to my office", "Do you train teens", "How much is the intro", "What hours"],
  },
];
