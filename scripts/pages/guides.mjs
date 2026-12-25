// Beginner guides: short, helpful articles under /guides/. Same object shape as LANDING_PAGES in
// ../site-data.mjs, with `kind: "guide"`, no `serviceType`, and no gallery. Only verified facts about the
// business go here; anything about the sports themselves is kept general and uncontroversial.
import { PHOTO, SESSION_STEPS, SESSION_NOTE } from "../site-data.mjs";

export const GUIDES = [
  {
    kind: "guide",
    slug: "guides/first-private-lesson",
    navLabel: "Your First Private Lesson",
    title: "What to Expect in Your First Private Lesson | Simmons Performance Coaching",
    description: "What to bring, what happens, and how hard it is. A plain guide to your first private lesson with Connor Simmons in Dallas, starting with the $50 intro.",
    eyebrow: "Beginner guide · First lesson",
    h1: ["What to Expect in Your", "First Private Lesson"],
    lede: "Short answer: show up in gym clothes with a water bottle. Connor handles the rest, and you decide how hard it gets.",
    photo: PHOTO.mitts,
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson"],
    sections: [
      { h2: "The short version", p: [
        "Your first lesson is a 30-minute, 1-on-1 session with Connor. You do not need experience, gear, or a base level of fitness to walk in.",
        "You tell Connor what you want to train, and he builds the half hour around that. Nobody else is in your lesson, so there is no one to keep up with.",
      ] },
      { h2: "What to bring", list: [
        ["Athletic clothes", "Anything you can move and sweat in."],
        ["Water", "You will want it between rounds."],
        ["Nothing else", "Gloves and hand wraps are provided, so you do not need to buy anything first."],
      ] },
      { h2: "What happens in the 30-minute intro", p: [
        "The intro is a shorter version of a regular session. Expect a quick warm-up, a few basics for the track you picked, and enough work to feel it.",
        "You can pick strength and conditioning, striking, grappling, or full MMA. If you are not sure, say so. Many people try one and adjust later. The <a href=\"/beginner-mma-fitness-dallas/\">beginner coaching page</a> explains each option.",
      ] },
      { h2: "How a regular 60-minute session is laid out", p: [
        "After the intro, lessons are 60 minutes. " + SESSION_NOTE,
      ], list: SESSION_STEPS },
      { h2: "You set the pace", p: [
        "Need a breather? Take one. Want to go over a move again? Ask. A private lesson moves at your speed, and sparring is never required.",
        "The first step is the $50, 30-minute intro lesson for new clients. You can <a href=\"/#book\">book it here</a>. Lessons run Monday to Friday from 5:00 AM to 8:00 PM and Saturday from 6:00 AM to 8:00 PM.",
      ] },
    ],
    faq: ["What should I bring", "Do I need any", "How much is the intro", "Where do we train", "What is the cancellation"],
  },
  {
    kind: "guide",
    slug: "guides/boxing-vs-muay-thai",
    navLabel: "Boxing vs Muay Thai",
    title: "Boxing vs Muay Thai for Beginners: Which to Start With? | Simmons Performance Coaching",
    description: "Boxing uses only your hands. Muay Thai adds kicks, knees, elbows and the clinch. A plain comparison for beginners, plus a $50 intro lesson to try either one.",
    eyebrow: "Beginner guide · Striking",
    h1: ["Boxing vs Muay Thai: Which Should a", "Beginner Start With?"],
    lede: "Start with the one you are more curious about. Both teach you to strike, both are a hard workout, and you can switch or mix them later.",
    photo: PHOTO.striking,
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson"],
    sections: [
      { h2: "The short answer", p: [
        "Neither one is the right first choice for everyone. Boxing has fewer tools, so you spend more time on each. Muay Thai has more tools, so there is more variety from day one.",
        "If you can't decide, pick the one that sounds more fun. You are more likely to keep showing up for the sport you enjoy.",
      ] },
      { h2: "What each sport allows", list: [
        ["Boxing", "Punches only. You learn the jab, cross, hook, and uppercut, plus how to defend against them."],
        ["Muay Thai", "Punches, kicks, knees, and elbows, plus the clinch, where you hold and control your opponent standing up."],
        ["Kickboxing", "Sits between the two: punches and kicks. The exact rules vary by style."],
      ] },
      { h2: "Stance and footwork", p: [
        "Boxers often stand a little more side-on and move their head and feet a lot. With only punches to deal with, slipping and angling off is a big part of the sport.",
        "Muay Thai fighters usually stand taller and more square, with less weight on the front leg. That makes it easier to kick, and to lift the leg to block a kick.",
        "These are habits, not strict rules. A coach will show you a stance that fits the sport you chose.",
      ] },
      { h2: "For fitness, either works", p: [
        "Rounds on the pads are hard work in both sports. If your main goal is a good workout while learning a real skill, you can't pick wrong.",
        "You are also not locked in. Plenty of people start with boxing and add kicks later, or the other way around.",
      ] },
      { h2: "Try one in a 30-minute intro", p: [
        "Connor coaches both, 1-on-1. He has fought professional Muay Thai in Thailand and holds a 3-1 amateur MMA record. Read more about <a href=\"/private-boxing-lessons-dallas/\">private boxing lessons</a> or <a href=\"/private-muay-thai-kickboxing-dallas/\">private Muay Thai and kickboxing</a>.",
        "The $50, 30-minute intro lesson for new clients is enough time to try one. Tell Connor which sport you want, or ask to sample a little of each.",
      ] },
    ],
    faq: ["What can I train", "Do I need any", "Do I have to fight", "How much is the intro", "What should I bring"],
  },
  {
    kind: "guide",
    slug: "guides/do-you-have-to-spar",
    navLabel: "Do You Have to Spar?",
    title: "Do You Have to Spar or Fight to Train MMA? | Simmons Performance Coaching",
    description: "No. You can train MMA, boxing or grappling with padwork, drilling and conditioning and never spar. Here is how that works, starting with a $50 intro lesson.",
    eyebrow: "Beginner guide · Sparring",
    h1: ["Do You Have to Spar or Fight to", "Train MMA?"],
    lede: "No. In private lessons with Connor, sparring is optional and never required. Most of the work is padwork, drilling, and conditioning.",
    photo: PHOTO.mitts2,
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson"],
    sections: [
      { h2: "The answer is no", p: [
        "You can learn to punch, kick, and grapple without ever being hit hard or stepping into a fight. Training a skill and testing it against a resisting partner are two separate things.",
        "With Connor, whether you ever spar is your call. Saying no does not hold up your lessons.",
      ] },
      { h2: "What you do instead", list: [
        ["Padwork", "You throw strikes at pads Connor holds. He sets the rhythm and corrects your form as you go."],
        ["Drilling", "You repeat one movement, such as a combination, a takedown, or an escape, until it feels natural."],
        ["Conditioning", "Strength and conditioning work that builds the fitness the sport asks for."],
      ] },
      { h2: "Strength and conditioning is its own track", p: [
        "Some clients never put on gloves at all. The <a href=\"/strength-conditioning-coach-dallas/\">strength and conditioning track</a> is general fitness and strength training, with no striking or grappling unless you ask for it.",
      ] },
      { h2: "If you want to compete one day", p: [
        "That road is open too. Connor coaches complete beginners through competitive athletes, so your lessons can change as your goals do.",
        "It is still a choice you make later, not something you sign up for on day one.",
      ] },
      { h2: "Start with a 30-minute intro", p: [
        "The $50, 30-minute intro lesson is for new clients. Tell Connor up front that you do not want to spar, and the session is planned that way. <a href=\"/#book\">Book your intro</a> when you are ready.",
      ] },
    ],
    faq: ["Do I have to fight", "Do I need any", "What can I train", "How much is the intro", "Do you train teens"],
  },
  {
    kind: "guide",
    slug: "guides/private-lessons-vs-group-classes",
    navLabel: "Private Lessons vs Group Classes",
    title: "Private Lessons vs Group Classes: Which Fits You? | Simmons Performance Coaching",
    description: "Private lessons and group classes compared on pace, attention, scheduling and cost. Connor Simmons coaches 1-on-1 in Dallas, starting with a $50 intro lesson.",
    eyebrow: "Beginner guide · Ways to train",
    h1: ["Private Lessons vs", "Group Classes"],
    lede: "Both can work. Group classes usually cost less and bring a room full of energy. Private lessons give you the coach's full attention at times you choose.",
    photo: PHOTO.drill,
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson"],
    sections: [
      { h2: "The short answer", p: [
        "Choose based on how you like to learn, your schedule, and your budget. Neither format is the better one for everybody, and many people use both at different times.",
      ] },
      { h2: "How they compare", list: [
        ["Pace", "A class follows one plan for the whole room. A private lesson speeds up or slows down for one person."],
        ["Attention", "In a class the coach's time is shared. In a private lesson every correction is about you."],
        ["Scheduling", "Classes run at set times. Private lessons are booked at a time that suits you."],
        ["Cost", "A group class usually costs less per session, because the coach's time is split between more people."],
      ] },
      { h2: "Who tends to like each", p: [
        "A group class can suit you if you enjoy training alongside other people and a fixed timetable helps you stay on track.",
        "A private lesson can suit you if you are brand new and want to go slowly, if your work hours change from week to week, or if you have one specific thing to fix.",
      ] },
      { h2: "What Connor offers", p: [
        "Simmons Performance Coaching is private coaching. Connor teaches 1-on-1 lessons, and small groups of three or more at $50 per person, so friends, family, or coworkers can train together.",
        "A single 60-minute private lesson is $125, and packages bring that to $100 to $115 per lesson. <a href=\"/#packages\">See the lesson packages</a>.",
      ] },
      { h2: "Try a private lesson first", p: [
        "The simplest way to find out if 1-on-1 coaching fits you is the $50, 30-minute intro lesson for new clients. If you are curious what that half hour looks like, read <a href=\"/guides/first-private-lesson/\">what to expect in your first private lesson</a>.",
      ] },
    ],
    faq: ["How much are private", "How much is the intro", "What hours", "What is the cancellation", "Do I need any"],
  },
  {
    kind: "guide",
    slug: "guides/how-often-should-beginners-train",
    navLabel: "How Often Should You Train?",
    title: "How Often Should a Beginner Train? | Simmons Performance Coaching",
    description: "How often should a beginner train boxing, Muay Thai, grappling or MMA? Plain, general guidance on consistency and rest, plus a $50 intro lesson in Dallas.",
    eyebrow: "Beginner guide · Training schedule",
    h1: ["How Often Should a", "Beginner Train?"],
    lede: "As often as you can keep up week after week. Many people start with one or two sessions a week and build from there.",
    photo: PHOTO.team,
    area: ["Downtown Dallas, TX"],
    services: ["30-Minute Intro Lesson"],
    sections: [
      { h2: "The short answer", p: [
        "There is no single right number. A schedule you can stick to matters more than a big one you drop after a month.",
        "One or two sessions a week is a common place to begin. Treat that as a starting point, not a rule.",
      ] },
      { h2: "Consistency over intensity", p: [
        "Skills like footwork, a clean jab, or a basic escape come from repeating them over many weeks. Showing up on a regular basis does more for that than one very hard week followed by a long break.",
        "It also helps to leave a session feeling like you could come back. If every lesson wipes you out, it gets harder to keep going.",
      ] },
      { h2: "Start with what your schedule allows", list: [
        ["Look at your real week", "Pick days you can protect, not days you hope will open up."],
        ["Start small", "It is easier to add a session later than to cut one."],
        ["Tell your coach", "Connor can plan each lesson around how often you come in."],
      ] },
      { h2: "Rest is part of training", p: [
        "Your body needs time between hard sessions, especially when the movements are new to you. Feeling sore after your first few lessons is common.",
        "This is general guidance, not medical advice. If you have an injury or a health concern, talk to your doctor before you start, and let Connor know so he can adjust the session.",
      ] },
      { h2: "Find your starting point", p: [
        "The $50, 30-minute intro lesson is a good time to talk through your week with Connor and settle on a plan that fits. Lessons run on weekdays from 5:00 AM to 8:00 PM and on Saturday from 6:00 AM to 8:00 PM, and you can <a href=\"/#book\">book the intro here</a>.",
        "Wondering whether hard contact comes with the plan? Read <a href=\"/guides/do-you-have-to-spar/\">do you have to spar to train MMA</a>.",
      ] },
    ],
    faq: ["What hours", "Do I need any", "How much is the intro", "What is the cancellation", "Do you train teens"],
  },
];
