# Coach Booking

A booking and payments site for private coaches. Clients buy lesson packages, then book, reschedule and cancel lessons online. Package money is **held by Stripe and released to the coach one lesson at a time** as lessons are marked done.

Built for one coach first, with multiple coaches supported from day one: each coach gets their own page at `/<their-name>`, their own clients and their own payouts.

## Launch checklist (Simmons Performance Coaching)

Live at **https://simmonsperformancecoaching.netlify.app** (Netlify project `simmonsperformancecoaching`, deploys on every push to `main`).

1. **Deploy on Netlify** from this repo. The build command (`node scripts/build.mjs`) builds the finished site into `dist/`: it pre-renders the home page so search engines and AI crawlers get the full copy without running scripts, writes the search info (JSON-LD), the four local landing pages, `/llms.txt` and the sitemap, and fills in the site address. Netlify Database is set up and every migration runs on deploy.
2. **Create your coach account first** at `/admin`, using page address `simmons`. The very first account is filled in automatically from `src/defaults.ts`: name, headline, bio, credentials, Dallas location and training spots, contact email and phone, Zelle and Cash App, 12-hour cancel window, weekly hours (Mon–Fri 5 AM–8 PM, Sat 6 AM–8 PM, closed Sunday) and the packages (12-pack, 8-pack, single, $50 intro lesson for new clients, small groups). Change anything in Settings.
3. **Turn on email**, the same setup as the Fortis MMA site (Netlify Forms):
   - In Netlify, open **Forms** and enable form detection, then redeploy once so the forms are picked up.
   - Under **Forms → Form notifications → Add notification → Email**, send to `Connor@SimmonsPerformanceCoaching.com`. Add one for each form (or "Any form"):
     - `contact`: "Send a message" on the page
     - `payment-submitted`: someone paid by Zelle, Cash App or Venmo and is waiting for approval (includes a link to review it)
     - `quote-request`: corporate training quote requests
     - `lesson-booked`: a client booked a lesson (time, place and any in-home address)
4. **Domain:** add your domain under Domain management and redeploy, so link previews use it.
   - **Google Search Console:** the homepage includes the HTML meta verification tag, and `google2dc6f1fb4a4322b3.html` is published at the site root.
   - **Google Analytics 4 (optional):** add `GA_MEASUREMENT_ID` = `G-XXXXXXXX` in Netlify environment variables (Builds scope) and redeploy. Leave it unset to keep analytics off. Successful contact, quote, and booking submissions fire `generate_lead`; `tel:` link clicks fire `click_call`.
5. **Card payments (Stripe) are turned off.** Clients pay by Zelle, Cash App or Venmo and upload a screenshot, which you approve under Money. To bring card checkout back, add `CARD_CHECKOUT` = `on` in Netlify's environment variables and redeploy. Card payments made before the switch still show in the dashboard and can be refunded. With it on: card checkout shows on the page once Netlify has your Stripe key. Clients pay on Stripe's checkout, are sent back to the site, and their lessons unlock right away. No screenshot and nothing to approve. The payment shows in the dashboard under Money and Clients as "card (Stripe)", and you get the `payment-submitted` email marked "already paid". Stripe Tax adds sales tax on top of the listed price at checkout (the page says so). It only collects where you add a registration: in Stripe, go to **Settings → Tax**, add your business address and a Texas registration, and check the preset tax code. Until that's done, checkout charges the listed price with no tax.
   - In Stripe: **Developers → API keys → Create restricted key** with **Checkout Sessions: Write** and **Payment Intents: Write** (Write is needed for refunds from the dashboard). Leave everything else as None.
   - In Netlify: **Site configuration → Environment variables**, add `STRIPE_SECRET_KEY` = that key (`rk_live_...`), then redeploy. *(Done: the restricted key is set for production functions.)*
   - Recommended, so a payment still counts if the client closes the tab before coming back: in Stripe, go to **Developers → Webhooks → Add endpoint** `https://simmonsperformancecoaching.netlify.app/api/stripe/webhook` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Then add its signing secret in Netlify as `STRIPE_WEBHOOK_SECRET` (`whsec_...`).
   - Card money goes straight to your own Stripe balance and pays out on your normal Stripe schedule. Stripe Connect and holding funds aren't used for this.

### Search pages and content
- **Things only Connor can fill in** (each is one line; the build leaves the part out until it is set, it never guesses):
  - ZIP code: `postalCode` in `scripts/site-data.mjs`. Shows in the footer address and in the search info on every page.
  - Google Maps link for the Business Profile: `mapsUrl` in `scripts/site-data.mjs`.
  - Instagram, LinkedIn and other profile links: `social` in `scripts/site-data.mjs`. Each one filled in appears in the footer of every page and in the search info.
  - Reviews and the number of Google reviews: `scripts/reviews.mjs`. Real reviews only, word for word. With `count` set, pages say "5.0 on Google (N reviews)".
  - Spots left on the weight loss offer: `spotsLeft` in `scripts/pages/offers.mjs` (the home page strip and the offer page both read it).
- **Footer:** the Training, Areas and Guides columns are `FOOT_COLS` in `scripts/build.mjs` and appear on every page, the home page included. The build fails if a page is missing from them.
- **Inquiry form on every search page:** the same form as the home page (Netlify form `contact`). `tracks` on a page's entry sets which box is already ticked.
- **Privacy and terms** are built as real pages at `/connor-simmons/privacy` and `/connor-simmons/terms`. Their words still come from `legalPage` in `public/index.html`.
- The home page copy, FAQ and prices shown on cards are in `SITE_CONTENT` near the top of the script in `public/index.html`. The FAQ there is also what goes into the search info, so the two always match.
- `scripts/site-data.mjs` holds the verified business facts, the service price list, the copy for the first four local landing pages (`/downtown-dallas-mma-boxing/`, `/richardson-private-mma-training/`, `/in-office-corporate-wellness-dallas/`, `/beginner-mma-fitness-dallas/`), and `HOME_SNAPSHOT`, a copy of what Settings holds today (headline, bio, contact, intro lesson). If you change those in Settings, update `HOME_SNAPSHOT` to match so the pre-rendered page and the live page say the same thing.
- **Hours** are written in two places that must match (the build fails if they don't): `hours` and `hoursShort` in `public/index.html` (`SITE_CONTENT.simmons`) and `BUSINESS.hours` in `scripts/site-data.mjs`, which also feeds the search-engine opening hours. Today: Monday to Friday 5:00 AM to 8:00 PM, Saturday 6:00 AM to 8:00 PM, closed Sunday. The times clients can actually pick in the booking calendar are set separately in the dashboard under Hours.
- **More search pages** live in `scripts/pages/`: `disciplines.mjs` (boxing, Muay Thai, Jiu-Jitsu, wrestling, strength), `areas.mjs` (Uptown, Deep Ellum, Design District, Victory Park), `guides.mjs` (beginner guides, listed at `/guides/`) and `offers.mjs` (the New Year 8-Week Weight Loss Transformation, with every number of the offer in `WEIGHT_OFFER`). Add an object to one of those files and the build makes the page, links it from the footer, and adds it to `sitemap.xml` and `llms.txt`. To take the offer strip off the home page, remove `promo` from `SITE_CONTENT.simmons` in `public/index.html`.
- **Photos:** after adding or replacing a photo in `public/`, run `python3 scripts/make-images.py` (needs Pillow with AVIF support). It writes the small AVIF and WebP copies into `public/img/` and updates the table of sizes in `public/index.html` and `scripts/images.json`. Commit the results.
- **Link previews:** the picture shown when a page is texted or posted is `public/og.jpg` for the home page and `public/share/<page>.jpg` for the others. After changing a headline or adding a page, run `node scripts/make-share-cards.mjs` (needs Playwright) and commit the results. A page without its own picture uses the home page one.
- **Fonts** are served from `public/fonts/` (no Google Fonts request). **Speed:** the build minifies the CSS and script with esbuild and puts the script in `/assets/app.<hash>.js`.
- **Unknown addresses** get a real "page not found" page (`dist/404.html`, status 404). Only `/admin` and `/connor-simmons/...` are handed to the app; see `dist/_redirects`, which the build writes.
- Pricing shown on the page: 30-minute intro lesson $50 (the price comes from the intro package in the dashboard), single private lesson $125, lesson packages $100 to $115 per 60-minute lesson, small group $50 per person. In-office / in-home training and corporate wellness show no price.
- There is no sign-in button on the page. Clients sign in at `/?signin`; the coach dashboard is at `/admin`.
- `npm run build` stops with an error if a page is missing its copy or FAQ, has a broken link or image, shows a sign-in link or an old price, or if the output contains the old email address, the word "practice", or a certification claim.

### Pages
- `/<slug>`: the coach page. `/<slug>/privacy` and `/<slug>/terms`: privacy policy and terms (drafts written from how the site works; review them).
- `/admin`: the coach dashboard.

### Spam protection on Zelle / Cash App payments
- A hidden honeypot field stops simple bots.
- Each sender (by IP) can submit 5 payments a day; at most 60 can wait for review at once.
- Screenshots are shrunk in the browser and capped at 2 MB on the server.

## Paying by Zelle, Cash App or Venmo (default)

No account is needed to buy. On any package the client:
1. Sees the amount and your Zelle email/phone or Cash App $cashtag (with a copy button and an "Open Cash App" link).
2. Enters their name and email (phone optional).
3. Uploads a screenshot of the payment. It's shrunk in the browser to 1600px before upload.

An account is created from their email automatically and they're signed in on that device, with an optional step to set a password. If the email already has an account, the purchase is added to it and they sign in as usual.

You review each one under **Money → Payments to approve** (the Money tab shows a count). Each entry has the screenshot, amount and package, with **Approve** and **Reject** buttons. Approving unlocks the lessons right away. Rejecting shows your reason on their page. Set your Zelle and Cash App details in **Settings → Getting paid**.

These payments go straight to you, so nothing is held; delivered lessons are tracked under "Lessons delivered."

## How the money works (card payments, optional)

```
Client buys "4 lessons for $240" by card
        │
        ▼
$240 lands in the PLATFORM Stripe balance (payouts set to manual, so it stays there)
        │
        │  Coach marks lesson 1 Done / No-show / Late cancel
        ▼
$60 transfers to the COACH's connected Stripe account → their bank (daily)
```

- Each lesson releases `price ÷ lessons`. The last lesson picks up any rounding, so the total always matches exactly.
- **Canceled in time**: the lesson goes back on the client's balance and nothing is released.
- **Refund**: refunds whatever is still held and cancels that package's upcoming lessons. Lessons already done stay paid.
- **Expired package**: the coach chooses **Keep** (release the rest) or **Refund**.
- **Paid in person** (cash, Zelle, Venmo): the coach adds the package by hand. The client gets the lessons and nothing is held.
- A Stripe outage never blocks marking a lesson. Releases queue up and send on the next try, and each transfer is idempotent, so nothing pays twice.

Stripe fees: about 2.9% + 30¢ per card payment (about $7.26 on $240). Transfers and payouts to the coach are free on standard Connect pricing; check your Stripe pricing page.

## Pages

| URL | Who | What |
|---|---|---|
| `/<slug>` | Clients | Coach bio, packages, policies; sign up, buy, book, reschedule, cancel |
| `/admin` | Coach | Schedule, close-out queue, clients, money, packages, weekly hours, time off, settings |
| `/` | Anyone | Redirects to the coach when there's only one; otherwise a list of coaches |

## Packages, groups and corporate

- **Private packages**: one price for N lessons. The **Packages** tab has a one-tap starter set: Single $125, 8-Pack $880 ($110 each), 12-Pack $1,200 ($100 each).
- **Small groups** (type "Small group"): the price is **per person** with a min/max headcount (starter: $50/person, 3–10 people). One client picks the headcount and pays for everyone, e.g. 4 people = $200. The booked lesson shows as "Group of 4", and closing it out releases the full $200.
- **Premium corporate training**: a "Request a quote" form on the coach page sends requests to the **Requests** tab. **Create offer** makes a private package with a custom price and a link only that company can open (it's never listed publicly). They sign up through the link and pay by card like any other package, and it releases per session.
- Clients with more than one kind of lesson left (say a private lesson and a group of 3) pick which one when booking.

## Booking rules (set per coach in Settings)

Lesson length, start-time spacing, break between lessons, minimum notice, how far ahead clients can book, and the free cancel/reschedule window (default 24h). Inside the window, clients see "contact your coach" instead of the buttons, and the coach can mark it a **Late cancel**, which counts as used and releases the money.

## Setup

### 1. Deploy on Netlify
Create a **new Netlify site** from this repo (no base directory needed). Netlify Database is provisioned automatically, and migrations in `netlify/database/migrations` run on deploy.

### 2. Stripe
1. Create a Stripe account for the business and turn on **Connect** (Dashboard → Connect → Get started, choose "Platform").
2. **Set the platform's payout schedule to Manual** (Settings → Payouts). This is what keeps client money held. Without it, Stripe sweeps the balance to your bank and the hold does nothing.
3. Add a webhook endpoint `https://<your-site>/api/stripe/webhook` with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `account.updated`.
   Enable "Listen to events on Connected accounts" as well, for `account.updated`.
4. In Netlify → Site configuration → Environment variables, add:
   - `STRIPE_SECRET_KEY`: `sk_test_...` while testing, `sk_live_...` when live
   - `STRIPE_WEBHOOK_SECRET`: `whsec_...` from the webhook you created
5. Redeploy.

### 3. Create your coach account
Go to `/admin` → **Create an account**. The first account needs no invite code. Then:
1. **Settings**: bio, headline, booking rules.
2. **Packages**: add packages. Keep use-by at **90 days or less**, because Stripe limits how long funds can be held before transfer.
3. **Availability**: weekly hours.
4. **Money** → **Connect payouts**: Stripe collects your business checking and ID. Released lessons wait until this is done, then send automatically.

### Adding more coaches later
Set `COACH_SIGNUP_CODE` in Netlify env vars and share it. Each coach signs up at `/admin`, gets their own page and connects their own bank. To take a cut, set `platform_fee_bps` on their row (for example `500` = 5% of each released lesson; it stays in the platform balance).

## Local development

```bash
npm install
# any Postgres with the migration applied:
psql "$DB" -f netlify/database/migrations/20261105000000_init.sql
npm run build                                                        # optional: serve the built site (dist/) with pre-rendered pages
COACH_DB_URL="$DB" PAYMENTS_MODE=fake node scripts/dev-server.mjs   # http://localhost:8888
COACH_DB_URL="$DB" PAYMENTS_MODE=fake npm test                      # wipes the database's tables
```

`PAYMENTS_MODE=fake` simulates Stripe (checkout succeeds instantly and transfers are pretend). Never set it on the live site.

## Not built yet
- Email/text reminders and booking notifications
- Self-serve "forgot password" (for now the coach resets it from the client's page in the dashboard)
- Google Calendar sync
- Undoing a lesson that has already paid out (do it in the Stripe dashboard with a transfer reversal)

## Photo credits

`public/corporate.jpg` is the main training floor at Fortis MMA, taken from the Fortis MMA website (`img/hero-bg.jpg`). The other photos are the coach's own.

## Client portal (`/portal/`)

The client portal is a separate small app in `public/portal/`, linked from the footer as "Client login". It talks to the Supabase project "Simmons Performance Portal" (not Netlify Database): clients log in with phone number and password, book single or weekly lessons, send Zelle / Cash App payment screenshots, and read notes; the coach logs in with the same form and gets Schedule, Hours and Clients.

- The database decides every booking. One lesson at a time is enforced by a constraint on the bookings table, and the booking functions check lesson hours, the evening lock (a lesson at one gym from 5 PM closes the other gym that evening), the 12-hour window and weekly holds.
- New clients: add them under Clients, then text them the sign-up code shown on their card. They create their own password at `/portal/` with "Create your login".
- `public/portal/fuel/` is the Simmons fuel guide, shown in the Nutrition tab. Its own top bar is removed so the portal header is the only one.
- `public/portal/supabase.js` is the Supabase browser library (v2.121.0), kept in the repo so the page loads nothing from other sites.
- `scripts/build.mjs` ships `public/portal/` unchanged and leaves it out of the marketing-page checks.

### Card payments in the portal (Stripe)

Clients can pay for a pack by card from the pack's "Add lessons" sheet. They pay on Stripe's checkout page, come back to the portal, and the lessons are on their balance right away, with nothing to confirm. Zelle and Cash App stay available underneath. Card money goes to your own Stripe balance; Stripe's fee (about 2.9% + 30¢) comes out of it. No sales tax is added.

- **Switch:** Hours → Getting paid → Card payments → Turn on. While it is off, clients see only Zelle and Cash App. The same card lists the latest card payments.
- **Code:** `supabase/migrations/20261224000000_card_payments.sql` (database) and `supabase/functions/card-checkout` and `card-webhook` (edge functions in the Supabase project). They are deployed to Supabase directly, not by Netlify.
- **Stripe key:** in Supabase, **Edge Functions → Secrets**, add `STRIPE_SECRET_KEY`. A restricted key with **Checkout Sessions: Write** is enough. Until it is there, "Pay by card" answers that card payments are not set up.
- **Webhook (recommended):** so a payment still counts if the client closes the page before coming back. In Stripe, **Developers → Webhooks → Add endpoint** `https://sydyjflmqvxsmkxejpgh.supabase.co/functions/v1/card-webhook` with events `checkout.session.completed` and `checkout.session.expired`, then save its signing secret in Supabase as `STRIPE_WEBHOOK_SECRET`.
- **Rules:** the price always comes from the database (including a client's own pricing), a checkout is counted once however many times Stripe reports it, and the amount Stripe charged must match the pack price.
- **Refunds:** refund in the Stripe dashboard, then take the lessons off under Clients.
