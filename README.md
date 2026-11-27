<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Gemini_AI-Powered-4285F4?style=flat-square&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

# 🎯 Huntly — AI-Powered Job Hunting Platform

**Stop scrolling job boards. Let AI hunt for you.**

Huntly is an open-source AI career copilot that scrapes jobs directly from company Applicant Tracking Systems (Greenhouse, Lever, Ashby), scores them against your resume using Google Gemini AI, detects ghost job reposts, and sends instant Telegram/email alerts — so you can apply within the first 25 applicants, before listings flood LinkedIn.

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-why-huntly">Why Huntly</a> •
  <a href="#%EF%B8%8F-tech-stack">Tech Stack</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-project-structure">Project Structure</a> •
  <a href="#-contributing">Contributing</a> •
  <a href="#-license">License</a>
</p>

---

## 🔍 The Problem

Job seekers face a brutal reality:

- **80% of jobs are filled before they hit LinkedIn** — by the time you see a listing on an aggregator, hundreds have already applied
- **Ghost jobs are everywhere** — companies repost the same listing every few weeks with no intention of hiring, wasting your time
- **Generic resumes get filtered** — ATS systems reject 75% of applications before a human ever sees them
- **Alert fatigue is real** — existing job alerts send irrelevant noise that you learn to ignore

## 💡 Why Huntly

Huntly attacks each of these problems directly:

| Problem | Huntly's Solution |
|:---|:---|
| Jobs appear late on aggregators | Scrapes **directly from ATS APIs** (Greenhouse, Lever, Ashby) every 10 minutes |
| Ghost job reposts waste time | **60-day rolling hash detector** flags listings reposted 3+ times |
| Generic resumes get rejected | **AI resume tailoring** rewrites bullets into quantified STAR achievements with missing ATS keywords |
| Irrelevant alerts cause fatigue | **Gemini AI scoring** ranks each job against your parsed resume (0-100 match score) |
| No time to prep for interviews | **AI Interview Coach** generates role-specific questions with STAR-method grading |

---

## ✨ Features

### 🛰️ Smart Job Radar
Three-pane workspace with AI-scored job feed, detailed job preview with AI TL;DR summaries, and one-click resume tailoring — all with `J`/`K`/`S`/`Enter` keyboard navigation.

### 🔔 Scout Alert Rules
Create granular alert rules with include/exclude keywords, minimum salary thresholds, work setup filters (remote/hybrid/onsite), and direct-ATS-only toggles. Get notified instantly via Telegram or email.

### 👻 Ghost Job Detection
Rolling 60-day description hashing flags chronically recycled listings (`Reposted 3× in 60d`), saving you from applying to jobs that never actually hire.

### 📝 AI Resume Tailoring
One-click rewrite transforms your experience bullets into quantified STAR achievements, injects missing ATS keywords without fabricating experience, and exports ATS-safe single-column PDFs.

### 🎤 AI Interview Coach
Moving a job card to "Interview" on the Kanban tracker triggers 8 tailored questions across Role Depth, Skill-Gap Defense, and Culture Fit categories — with browser voice dictation and AI grading (0-10).

### 📊 Application Tracker
Drag-and-drop Kanban board (`Saved → Applied → Interview → Offer`) to manage your entire pipeline in one place.

### 🔐 Full Auth System
Email/password registration with bcrypt hashing, Google OAuth, email verification, password reset flows, and a guided 4-step onboarding wizard.

### 💳 Dual-Market Pricing
Freemium model with USD (Stripe) and PHP (PayMongo GCash/Maya) support — built for both global and Southeast Asian job markets.

---

## 🏗️ Tech Stack

| Layer | Technology |
|:---|:---|
| **Framework** | [Next.js 14](https://nextjs.org/) (App Router) + TypeScript |
| **Database** | MySQL + [Prisma](https://www.prisma.io/) ORM |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) + [Lucide Icons](https://lucide.dev/) |
| **AI Engine** | [Google Gemini](https://ai.google.dev/) (`gemini-2.5-flash` with Structured Outputs) |
| **Auth** | [NextAuth.js](https://next-auth.js.org/) (Credentials + Google OAuth) |
| **Payments** | [Stripe](https://stripe.com/) (USD) + [PayMongo](https://www.paymongo.com/) (PHP) |
| **Notifications** | Telegram Bot API + [Resend](https://resend.com/) email |
| **Background Jobs** | `node-cron` (in-process, no Redis required) |
| **Validation** | [Zod](https://zod.dev/) schema validation |
| **Security** | bcrypt password hashing, rate limiting, CSRF protection |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **MySQL** 8.0+ (via [Laragon](https://laragon.org/), Docker, or any MySQL server)
- **Google Gemini API key** ([Get one free](https://aistudio.google.com/apikey))

### Installation

```bash
# Clone the repository
git clone https://github.com/kyleG18/huntlyjob.git
cd huntlyjob

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
```

### Configure Environment

Edit `.env` with your credentials:

```env
# Required
DATABASE_URL="mysql://root:@127.0.0.1:3306/huntly_db"
NEXTAUTH_SECRET="generate-a-random-secret-here"
GEMINI_API_KEY="your-gemini-api-key"

# Optional (features degrade gracefully without these)
GOOGLE_CLIENT_ID="your-google-oauth-client-id"
GOOGLE_CLIENT_SECRET="your-google-oauth-secret"
TELEGRAM_BOT_TOKEN="your-telegram-bot-token"
RESEND_API_KEY="your-resend-api-key"
STRIPE_SECRET_KEY="your-stripe-secret-key"
PAYMONGO_SECRET_KEY="your-paymongo-secret-key"
```

> **Note:** Huntly is designed to work with just `DATABASE_URL`, `NEXTAUTH_SECRET`, and `GEMINI_API_KEY`. All other integrations are optional and the app gracefully falls back when they're not configured (console logging for emails, disabled OAuth buttons, etc.).

### Setup Database & Run

```bash
# Push schema to MySQL
npx prisma db push

# Seed sample data (20 realistic jobs + test accounts)
npm run prisma:seed

# Start development server
npm run dev
```

Open **http://localhost:5000** and you're ready to go.

### Test Accounts (Development Only)

On localhost, quick-login chips appear in the auth modal:

| Account | Plan | Description |
|:---|:---|:---|
| `alex.morgan@example.com` | Free | 10 alerts/day quota, sample applications in tracker |
| `sarah.chen@example.com` | Pro | Unlimited alerts, all features unlocked |

---

## 📁 Project Structure

```
huntly/
├── prisma/
│   ├── schema.prisma          # Database schema (User, Job, Scout, Application, etc.)
│   └── seed.js                # Sample data seeder
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing page with live job preview
│   │   ├── radar/             # AI-scored job feed (main dashboard)
│   │   ├── scouts/            # Alert rule management
│   │   ├── tracker/           # Kanban application tracker
│   │   ├── interview/         # AI Interview Coach
│   │   ├── resume/            # Resume upload & AI parsing
│   │   ├── settings/          # User preferences & billing
│   │   ├── onboarding/        # 4-step guided setup wizard
│   │   └── api/
│   │       ├── ai/            # Gemini AI endpoints (tailor, interview coach)
│   │       ├── auth/          # Registration, login, password reset, email verify
│   │       ├── cron/          # Background job ingestion trigger
│   │       ├── feed/          # Job feed status
│   │       ├── jobs/          # Job CRUD operations
│   │       ├── payments/      # Stripe & PayMongo checkout
│   │       ├── public/        # Unauthenticated preview endpoints
│   │       ├── resume/        # Resume upload & skill extraction
│   │       ├── scouts/        # Alert rule CRUD
│   │       ├── user/          # User settings, onboarding, test alerts
│   │       └── webhooks/      # Stripe, PayMongo, Telegram webhooks
│   ├── components/
│   │   ├── AuthModal.tsx      # Sign up/login modal with OAuth
│   │   ├── Navbar.tsx         # Navigation with auth state
│   │   ├── AlertModal.tsx     # Scout rule builder
│   │   ├── ScoreRing.tsx      # Circular AI match score display
│   │   └── ...
│   ├── lib/
│   │   ├── auth.ts            # NextAuth configuration
│   │   ├── gemini.ts          # Gemini AI client & prompts
│   │   ├── ingestion.ts       # ATS job scraping engine
│   │   ├── platforms.ts       # ATS platform definitions
│   │   ├── cron.ts            # Background job scheduler
│   │   ├── telegram.ts        # Telegram Bot API client
│   │   ├── email.ts           # Email sending (Resend)
│   │   ├── rateLimit.ts       # API rate limiting
│   │   └── security.ts        # Token hashing, CSRF, sanitization
│   └── middleware.ts          # Route guards & auth redirects
└── package.json
```

---

## 🤝 Contributing

We welcome contributions of all kinds! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

**Good first issues:**
- Add support for new ATS platforms (Workday, iCIMS, SmartRecruiters)
- Improve AI scoring prompts for specific industries
- Add new notification channels (Discord, Slack, WhatsApp)
- Localization / i18n support
- Accessibility improvements
- Write tests

### Development Workflow

```bash
# Fork & clone
git clone https://github.com/kyleG18/huntlyjob.git

# Create a feature branch
git checkout -b feat/your-feature

# Make changes, then verify
npx tsc --noEmit        # Type check
npm run build           # Build check

# Submit a PR
```

---

## 🗺️ Roadmap

- [ ] **More ATS integrations** — Workday, iCIMS, SmartRecruiters, BambooHR
- [ ] **Discord/Slack notifications** — beyond Telegram and email
- [ ] **Salary insights** — aggregate and display salary ranges per role/location
- [ ] **Browser extension** — auto-detect job pages and score them in real-time
- [ ] **Mobile app** — React Native companion for on-the-go alerts
- [ ] **Multi-language support** — i18n for global job seekers
- [ ] **Self-hosted Docker image** — one-command deployment
- [ ] **Job application auto-fill** — pre-fill common application fields

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- [Google Gemini](https://ai.google.dev/) for powering the AI scoring, resume tailoring, and interview coaching
- [Greenhouse](https://www.greenhouse.com/), [Lever](https://www.lever.co/), [Ashby](https://www.ashbyhq.com/) for maintaining open API endpoints
- The open-source community for the incredible ecosystem of tools this project is built on

---

<p align="center">
  <b>Built with 💚 for job seekers who deserve better than ghost jobs and LinkedIn noise.</b>
</p>
