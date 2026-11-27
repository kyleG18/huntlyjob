const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

const SEED_JOBS = [
  {
    title: "Senior Full Stack Engineer (Next.js & Node.js)",
    company: "Vercel Partner Network",
    companyLogoUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$120,000 - $155,000 / yr",
    salaryMinUsd: 120000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/vercel/jobs/5928102",
    repostCount60d: 1,
    postedHoursAgo: 2,
    cleanDescription: `We are seeking an experienced Senior Full Stack Engineer to build high-performance web applications powered by Next.js, React, and TypeScript. You will architect serverless backend endpoints, optimize edge rendering, and integrate third-party APIs.

Requirements:
- 5+ years of production experience with TypeScript, React, and Node.js
- Deep understanding of Next.js App Router, SSR, and Server Components
- Experience with Prisma ORM, PostgreSQL, or MySQL
- Familiarity with Tailwind CSS and modern UI component systems
- Excellent asynchronous communication in a fully distributed remote team.`
  },
  {
    title: "AI Solutions Architect (LLM & Agentic Workflows)",
    company: "Anthropic Ecosystem",
    companyLogoUrl: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Global / APAC friendly)",
    workSetup: "remote_global",
    salaryDisplay: "$150,000 - $190,000 / yr",
    salaryMinUsd: 150000,
    sourceName: "Ashby",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.ashbyhq.com/anthropic-partner/83019",
    repostCount60d: 1,
    postedHoursAgo: 4,
    cleanDescription: `Join our rapid-deployment AI team crafting multi-agent systems and enterprise LLM applications. You will work directly with Gemini and Claude APIs, build vector retrieval pipelines, and optimize latency for real-time copilots.

Key Responsibilities:
- Design structured prompt workflows and evaluation benchmarks for generative models
- Integrate embedding models, RAG architectures, and tool-calling subagents
- Full-stack integration with Next.js, FastAPI, and TypeScript
- Collaborate across global time zones.`
  },
  {
    title: "Lead Frontend Developer (Design Systems & React)",
    company: "Linear Technologies",
    companyLogoUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Americas & APAC)",
    workSetup: "remote_global",
    salaryDisplay: "$130,000 - $160,000 / yr",
    salaryMinUsd: 130000,
    sourceName: "Lever",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.lever.co/linear/472810",
    repostCount60d: 1,
    postedHoursAgo: 6,
    cleanDescription: `We are looking for a meticulous Lead Frontend Developer to champion our design systems and client-side performance. You will build buttery-smooth 60fps micro-interactions, dark-mode color tokens, and keyboard-first workflows.

Stack & Skills:
- Mastery of React 18, TypeScript, and CSS architecture
- Experience building zero-latency keyboard shortcuts and optimistic UI updates
- Web Workers and Canvas performance tuning
- Passion for craftsmanship and Superhuman/Linear design standards.`
  },
  {
    title: "Senior Backend Engineer (Distributed Systems & Go)",
    company: "Supabase Core",
    companyLogoUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Global)",
    workSetup: "remote_global",
    salaryDisplay: "$140,000 - $175,000 / yr",
    salaryMinUsd: 140000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/supabase/jobs/719201",
    repostCount60d: 1,
    postedHoursAgo: 8,
    cleanDescription: `Supabase is scaling open-source developer tooling globally. We are looking for backend engineers who love high-concurrency Go, PostgreSQL internals, and distributed message queues.

Responsibilities:
- Scale real-time replication engines and connection pooling
- Maintain 99.99% reliability across multi-cloud regions
- Build robust developer-facing CLI tools and REST/gRPC endpoints.`
  },
  {
    title: "Full Stack Web Developer (Ghost Repost Example)",
    company: "Apex Cloud Innovations",
    companyLogoUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (US/Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$90,000 - $115,000 / yr",
    salaryMinUsd: 90000,
    sourceName: "Indeed Syndicated",
    sourceType: "job_board",
    applyUrl: "https://apexcloud.careers/job/9812",
    repostCount60d: 3, // Reposted 3x in 60 days!
    postedHoursAgo: 1,
    cleanDescription: `Apex Cloud is looking for an agile Web Developer to assist with client portals. (Note: Huntly has detected this listing was reposted 3 times in the past 60 days without hires).

Requirements:
- PHP, Laravel or Node.js backend
- React or Vue frontend
- MySQL database management.`
  },
  {
    title: "Product Engineer (Next.js & AI Copilots)",
    company: "Cursor Labs",
    companyLogoUrl: "https://images.unsplash.com/photo-1534972195531-a756b1126975?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Anywhere)",
    workSetup: "remote_global",
    salaryDisplay: "$135,000 - $170,000 / yr",
    salaryMinUsd: 135000,
    sourceName: "Ashby",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.ashbyhq.com/cursor/11029",
    repostCount60d: 1,
    postedHoursAgo: 10,
    cleanDescription: `Cursor is crafting the future of coding with AI. As a Product Engineer, you will bridge machine learning models and fluid developer interfaces, shipping daily to thousands of enthusiastic software engineers.

What you will do:
- Implement generative code suggestions, inline diff rendering, and conversational chat
- Optimize client-side caching and streaming completions
- Build with Next.js, Electron, TypeScript, and Tailwind.`
  },
  {
    title: "Senior DevOps / SRE Engineer",
    company: "Railway Infrastructure",
    companyLogoUrl: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Global)",
    workSetup: "remote_global",
    salaryDisplay: "$130,000 - $165,000 / yr",
    salaryMinUsd: 130000,
    sourceName: "Lever",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.lever.co/railway/99102",
    repostCount60d: 1,
    postedHoursAgo: 12,
    cleanDescription: `Help us build and maintain the developer cloud platform. We are seeking an SRE with strong knowledge of Kubernetes, Docker buildpacks, Linux kernel namespaces, and zero-downtime deployments.`
  },
  {
    title: "Remote React & TypeScript Specialist",
    company: "GitLab",
    companyLogoUrl: "https://images.unsplash.com/photo-1579389083078-4e7018379f7e?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$115,000 - $145,000 / yr",
    salaryMinUsd: 115000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/gitlab/jobs/48201",
    repostCount60d: 1,
    postedHoursAgo: 14,
    cleanDescription: `GitLab is 100% remote. We are hiring a Frontend Specialist to join our CI/CD visualization group. Build complex graph pipelines, live-updating job logs, and accessible dashboard UI with React and TypeScript.`
  },
  {
    title: "Staff AI Data Engineer (Python & Spark)",
    company: "Scale AI",
    companyLogoUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (US & APAC)",
    workSetup: "remote_regional",
    salaryDisplay: "$160,000 - $210,000 / yr",
    salaryMinUsd: 160000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/scaleai/jobs/6301",
    repostCount60d: 1,
    postedHoursAgo: 16,
    cleanDescription: `Scale data infrastructure for frontier foundation models. Build automated ingestion, sanitization, and synthetic data generation pipelines handling billions of tokens daily.`
  },
  {
    title: "Remote Full Stack Engineer (Fintech)",
    company: "Stripe",
    companyLogoUrl: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$145,000 - $185,000 / yr",
    salaryMinUsd: 145000,
    sourceName: "Lever",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.lever.co/stripe/82103",
    repostCount60d: 1,
    postedHoursAgo: 18,
    cleanDescription: `Build reliable payment infrastructure for millions of businesses worldwide. You will write clean, well-tested code in Ruby, Go, and React, building seamless checkout experiences.`
  },
  {
    title: "Ghost Repost: Senior Frontend Architect",
    company: "MegaCorp Legacy Systems",
    companyLogoUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=100&h=100&fit=crop&crop=faces",
    location: "Remote",
    workSetup: "remote_global",
    salaryDisplay: "$100,000 - $120,000 / yr",
    salaryMinUsd: 100000,
    sourceName: "Job Board Scraper",
    sourceType: "job_board",
    applyUrl: "https://megacorp.test/careers/44",
    repostCount60d: 4, // Chronic repost!
    postedHoursAgo: 20,
    cleanDescription: `Looking for Senior Frontend Architect to refactor legacy monolith. Warning: Huntly has flagged this job as reposted 4 times in 60 days without an active hiring team response.`
  },
  {
    title: "Mobile Engineer (React Native & Expo)",
    company: "BeReal",
    companyLogoUrl: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Global)",
    workSetup: "remote_global",
    salaryDisplay: "$110,000 - $140,000 / yr",
    salaryMinUsd: 110000,
    sourceName: "Ashby",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.ashbyhq.com/bereal/1029",
    repostCount60d: 1,
    postedHoursAgo: 22,
    cleanDescription: `Scale our cross-platform mobile app for millions of daily active users. Optimize camera capture speed, background sync, and instant push notifications using React Native and native iOS/Android modules.`
  },
  {
    title: "Cloud Infrastructure Engineer (Terraform & AWS)",
    company: "Remotive Tech Partner",
    companyLogoUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (APAC / Philippines Friendly)",
    workSetup: "remote_regional",
    salaryDisplay: "$85,000 - $110,000 / yr (₱4,800,000 - ₱6,200,000)",
    salaryMinUsd: 85000,
    sourceName: "Remotive",
    sourceType: "job_board",
    applyUrl: "https://remotive.com/remote-jobs/devops/9102",
    repostCount60d: 1,
    postedHoursAgo: 24,
    cleanDescription: `Manage multi-region AWS cloud infrastructure with Terraform. Great opportunity for senior Philippine or Southeast Asian remote DevOps engineers seeking direct USD compensation.`
  },
  {
    title: "Senior Next.js Developer (E-Commerce)",
    company: "Shopify Plus Partner",
    companyLogoUrl: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$95,000 - $125,000 / yr",
    salaryMinUsd: 95000,
    sourceName: "Arbeitnow",
    sourceType: "job_board",
    applyUrl: "https://arbeitnow.com/jobs/nextjs-dev-99",
    repostCount60d: 1,
    postedHoursAgo: 28,
    cleanDescription: `Build lightning-fast headless storefronts with Next.js App Router, Tailwind CSS, and Shopify Storefront API. Integrate Stripe webhooks and high-converting checkout flows.`
  },
  {
    title: "AI Prompt Engineer & Evaluator",
    company: "OpenAI Partner Agency",
    companyLogoUrl: "https://images.unsplash.com/photo-1614680376593-902f749f7ffc?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$80,000 - $110,000 / yr",
    salaryMinUsd: 80000,
    sourceName: "Lever",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.lever.co/agency-ai/112",
    repostCount60d: 1,
    postedHoursAgo: 30,
    cleanDescription: `Evaluate LLM responses for safety, hallucination, and factual accuracy. Write comprehensive evaluation rubrics, test edge cases, and fine-tune structured JSON outputs.`
  },
  {
    title: "Senior UI/UX Engineer (Tailwind & Framer Motion)",
    company: "Resend Email",
    companyLogoUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$125,000 - $155,000 / yr",
    salaryMinUsd: 125000,
    sourceName: "Ashby",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.ashbyhq.com/resend/5920",
    repostCount60d: 1,
    postedHoursAgo: 32,
    cleanDescription: `Build delightful developer tools with extreme attention to detail. Craft responsive layouts, micro-animations, accessible dialogs, and high-conversion landing pages.`
  },
  {
    title: "Security & Compliance Engineer",
    company: "Vanta Technologies",
    companyLogoUrl: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Global)",
    workSetup: "remote_global",
    salaryDisplay: "$130,000 - $160,000 / yr",
    salaryMinUsd: 130000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/vanta/jobs/8319",
    repostCount60d: 1,
    postedHoursAgo: 35,
    cleanDescription: `Help automate SOC2, ISO27001, and HIPAA compliance for thousands of fast-growing tech companies. Work on cloud audit logging, static analysis, and vulnerability management.`
  },
  {
    title: "Lead Technical Writer & Developer Advocate",
    company: "Prisma Systems",
    companyLogoUrl: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Worldwide)",
    workSetup: "remote_global",
    salaryDisplay: "$105,000 - $135,000 / yr",
    salaryMinUsd: 105000,
    sourceName: "Lever",
    sourceType: "direct_ats",
    applyUrl: "https://jobs.lever.co/prisma/4819",
    repostCount60d: 1,
    postedHoursAgo: 38,
    cleanDescription: `Write world-class documentation, interactive guides, and schema tutorials for Prisma ORM. Engage with the open-source community across GitHub, Discord, and YouTube.`
  },
  {
    title: "Senior Data Scientist (Recommender Systems)",
    company: "Spotify Music",
    companyLogoUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Americas/EMEA)",
    workSetup: "remote_regional",
    salaryDisplay: "$150,000 - $180,000 / yr",
    salaryMinUsd: 150000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/spotify/jobs/9921",
    repostCount60d: 1,
    postedHoursAgo: 40,
    cleanDescription: `Power personalization for over 500 million listeners. Train collaborative filtering models, graph neural networks, and real-time contextual bandit algorithms.`
  },
  {
    title: "Founding Full Stack Engineer (Remote PH/APAC)",
    company: "Kaya Labs (YC W24)",
    companyLogoUrl: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=100&h=100&fit=crop&crop=faces",
    location: "Remote (Philippines / Southeast Asia)",
    workSetup: "remote_regional",
    salaryDisplay: "$75,000 - $100,000 / yr (₱4,200,000 - ₱5,600,000)",
    salaryMinUsd: 75000,
    sourceName: "Greenhouse",
    sourceType: "direct_ats",
    applyUrl: "https://boards.greenhouse.io/kayalabs/jobs/1101",
    repostCount60d: 1,
    postedHoursAgo: 44,
    cleanDescription: `Join an early-stage Y Combinator startup as our first remote hire in Southeast Asia. You will have immense ownership across our Next.js frontend, Python FastAPI backend, and AI agent pipeline.`
  }
];

async function main() {
  console.log('🌱 Starting Huntly database seed for Laragon Localhost...');

  // 1. Create Alex Morgan (Free user at 8/10 quota with 1 referral)
  const alex = await prisma.user.upsert({
    where: { email: 'alex.morgan@example.com' },
    update: {},
    create: {
      email: 'alex.morgan@example.com',
      name: 'Alex Morgan',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
      planTier: 'free',
      preferredCurrency: 'USD',
      telegramChatId: 'chat_dev_alex',
      telegramUsername: 'alex_remote_dev',
      telegramLinkToken: 'alex-hunt-token98',
      timezone: 'Asia/Manila',
      dailyAlertsSent: 8, // 8/10 used today!
      dailyAiScoresUsed: 2,
      referralCode: 'HUNT-ALEX99',
      referralCount: 1, // 1 of 2 friends referred
    }
  });

  // 2. Create Sarah Chen (Pro Monthly user)
  const sarah = await prisma.user.upsert({
    where: { email: 'sarah.chen@example.com' },
    update: {},
    create: {
      email: 'sarah.chen@example.com',
      name: 'Sarah Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&h=150&fit=crop&crop=face',
      planTier: 'pro_monthly',
      preferredCurrency: 'PHP',
      telegramChatId: 'chat_dev_sarah',
      telegramUsername: 'sarah_ph_ai',
      telegramLinkToken: 'sarah-hunt-token44',
      timezone: 'Asia/Manila',
      dailyAlertsSent: 24,
      dailyAiScoresUsed: 15,
      referralCode: 'HUNT-SARAH77',
      referralCount: 3,
    }
  });

  console.log(`👤 Users seeded: ${alex.name} (${alex.planTier}) & ${sarah.name} (${sarah.planTier})`);

  // 3. Create ResumeProfile for Alex
  const resumeText = `Alex Morgan
Senior Full Stack & AI Product Engineer
alex.morgan@example.com | Manila, Philippines (Remote Worldwide Available)

Summary:
Full Stack Developer with 5+ years of experience architecting high-scale web applications using TypeScript, Next.js, React, Node.js, and Prisma. Experienced in deploying serverless architectures and integrating generative AI APIs (Gemini, Claude) for real-time customer workflows.

Core Technical Skills:
- Languages & Frameworks: TypeScript, JavaScript, React 18, Next.js (App Router), Node.js, Express, HTML5/CSS3
- Styling & UI: Tailwind CSS, Lucide, Radix UI, Framer Motion
- Databases & ORM: PostgreSQL, MySQL, Prisma ORM, Redis
- AI & Tooling: Google Gemini API, OpenAI API, Structured JSON Outputs, Docker, Git, Jest

Experience:
Senior Software Engineer | CloudVenture (Remote) | 2022 - Present
- Spearheaded migration to Next.js App Router, decreasing initial server response time by 42%.
- Built high-concurrency background job processor with Redis and Node.js handling 100k+ events daily.
- Integrated AI copilot workflow improving support team ticket resolution by 35%.

Full Stack Developer | PixelForge Systems | 2019 - 2022
- Developed responsive SaaS dashboards using React, TypeScript, and Tailwind CSS.
- Designed RESTful API endpoints in Node.js connected to MySQL databases.
- Implemented real-time notifications and WebSocket synchronization for multi-user collaboration.`;

  const alexResume = await prisma.resumeProfile.upsert({
    where: { userId: alex.id },
    update: {},
    create: {
      userId: alex.id,
      rawFilename: 'Alex_Morgan_Resume_2026.pdf',
      rawResumeText: resumeText,
      resumeVersionHash: sha256(resumeText),
      compressedJson: {
        skills: ["TypeScript", "Next.js", "React", "Node.js", "Tailwind CSS", "Prisma", "MySQL", "PostgreSQL", "Google Gemini", "REST APIs"],
        years_exp: 5,
        roles: ["Full Stack Engineer", "Senior Frontend Engineer", "Product Engineer"],
        industries: ["SaaS", "Developer Tools", "AI Products"],
        dealbreakers: ["Onsite requirement", "Unpaid overtime", "No flexible hours"]
      }
    }
  });

  // 4. Create AlertRules ("Scouts") for Alex
  const scout1 = await prisma.alertRule.create({
    data: {
      userId: alex.id,
      title: "Senior Full Stack Remote (Global)",
      includeKeywords: ["Full Stack", "Next.js", "React", "TypeScript", "Node.js"],
      excludeKeywords: ["Junior", "Unpaid", "Onsite"],
      workSetup: "remote_global",
      minSalaryUsd: 100000,
      directAtsOnly: false,
      channels: { telegram: true, email: true, push: false },
      isActive: true,
    }
  });

  const scout2 = await prisma.alertRule.create({
    data: {
      userId: alex.id,
      title: "AI Solutions & Direct ATS Only",
      includeKeywords: ["AI", "LLM", "Agent", "Frontend"],
      excludeKeywords: ["Intern"],
      workSetup: "remote_global",
      minSalaryUsd: 120000,
      directAtsOnly: true, // Pro scout filter
      channels: { telegram: true, email: false, push: true },
      isActive: true,
    }
  });

  console.log('📡 Scouts created: 2 active rules for Alex');

  // 5. Seed 20 Jobs and calculate match scores
  console.log('💼 Seeding 20 realistic remote tech jobs...');
  const createdJobs = [];

  for (const jobData of SEED_JOBS) {
    const dedupText = `${jobData.company}::${jobData.title}::${jobData.location}`;
    const hash = sha256(dedupText);
    const postedDate = new Date(Date.now() - jobData.postedHoursAgo * 60 * 60 * 1000);

    const job = await prisma.job.upsert({
      where: { dedupHash: hash },
      update: {},
      create: {
        dedupHash: hash,
        title: jobData.title,
        company: jobData.company,
        companyLogoUrl: jobData.companyLogoUrl,
        location: jobData.location,
        workSetup: jobData.workSetup,
        salaryDisplay: jobData.salaryDisplay,
        salaryMinUsd: jobData.salaryMinUsd,
        sourceName: jobData.sourceName,
        sourceType: jobData.sourceType,
        applyUrl: jobData.applyUrl,
        cleanDescription: jobData.cleanDescription,
        repostCount60d: jobData.repostCount60d,
        postedAt: postedDate,
        ingestedAt: new Date(),
      }
    });
    createdJobs.push(job);
  }

  // 6. Seed AI Match Scores & User Feeds for Alex
  console.log('🤖 Computing AI Match scores and Inbox/Kanban feeds...');
  for (let i = 0; i < createdJobs.length; i++) {
    const job = createdJobs[i];
    
    // Realistic score heuristic based on title/skills
    let score = 75;
    let matchedSkills = ["TypeScript", "React", "Next.js"];
    let missingSkills = ["AWS Lambda"];
    let pitchAngle = "Strong background building scalable web applications with Next.js and TypeScript matches their immediate roadmap.";
    let redFlagSummary = null;

    if (job.title.includes("Full Stack") || job.title.includes("Next.js")) {
      score = 94;
      matchedSkills = ["TypeScript", "Next.js", "React", "Node.js", "Tailwind CSS", "Prisma"];
      missingSkills = ["GraphQL"];
      pitchAngle = "Your 5 years building with Next.js App Router and full-stack TypeScript aligns directly with their production requirements.";
    } else if (job.title.includes("AI")) {
      score = 88;
      matchedSkills = ["TypeScript", "Next.js", "Google Gemini", "REST APIs"];
      missingSkills = ["Python FastAPI", "LangChain"];
      pitchAngle = "Experience integrating generative AI endpoints with structured outputs positions you well for their copilot architecture.";
    } else if (job.title.includes("Frontend")) {
      score = 86;
      matchedSkills = ["React 18", "TypeScript", "Tailwind CSS", "Design Systems"];
      missingSkills = ["Web Workers"];
      pitchAngle = "Meticulous UI craftsmanship and component system experience fits their frontend velocity.";
    } else if (job.repostCount60d >= 3) {
      score = 68;
      redFlagSummary = "Ghost-job warning: This role has been reposted 3+ times in 60 days. Proceed with caution as response rates are statistically lower.";
    }

    // Save AI Match Cache
    await prisma.jobMatchScore.upsert({
      where: {
        jobHash_resumeVersionHash: {
          jobHash: job.dedupHash,
          resumeVersionHash: alexResume.resumeVersionHash,
        }
      },
      update: {},
      create: {
        jobHash: job.dedupHash,
        resumeVersionHash: alexResume.resumeVersionHash,
        score,
        matchedSkills,
        missingSkills,
        pitchAngle,
        redFlagSummary,
      }
    });

    // Populate Alex's UserJobFeed (Simulating Inbox & Kanban)
    let status = 'new';
    let alertRuleId = scout1.id;

    if (i === 0) {
      status = 'interview'; // High-score job in Interview column to test AI Interview Coach!
      alertRuleId = scout1.id;
    } else if (i === 1) {
      status = 'applied'; // Applied column
      alertRuleId = scout2.id;
    } else if (i === 2 || i === 3) {
      status = 'saved'; // Saved column
    } else if (i >= 10 && i < 14) {
      status = 'locked_overflow'; // Matches #11+ for Free tier capped at 10 alerts/day!
    } else if (i >= 14) {
      status = 'new';
    }

    await prisma.userJobFeed.upsert({
      where: {
        userId_jobId: {
          userId: alex.id,
          jobId: job.id,
        }
      },
      update: {},
      create: {
        userId: alex.id,
        jobId: job.id,
        alertRuleId,
        status,
        isNotified: status !== 'locked_overflow',
        notifiedAt: status !== 'locked_overflow' ? new Date(Date.now() - i * 3600000) : null,
        appliedAt: status === 'applied' || status === 'interview' ? new Date(Date.now() - 2 * 86400000) : null,
        generatedPitch: `Hi hiring team, I noticed your opening for ${job.title} at ${job.company}. Given my 5+ years building production Next.js and TypeScript systems, I would love to connect.`,
      }
    });
  }

  // 7. Seed Tailored Resume for Job #1 (Vercel Partner)
  const vercelJob = createdJobs[0];
  await prisma.tailoredResume.upsert({
    where: {
      userId_jobId: {
        userId: alex.id,
        jobId: vercelJob.id,
      }
    },
    update: {},
    create: {
      userId: alex.id,
      jobId: vercelJob.id,
      baselineScore: 84,
      projectedScore: 96,
      tailoredSummary: "Senior Full Stack & Next.js Engineer with 5+ years of verified production expertise building high-throughput edge web apps. Proven track record architecting Next.js App Router, SSR, TypeScript, and Prisma ORM systems with 99.9% uptime.",
      rewrittenBullets: [
        {
          original: "Spearheaded migration to Next.js App Router, decreasing initial server response time by 42%.",
          tailored: "Architected enterprise Next.js App Router migration with Server Components and edge caching, slashing TTFB by 42% for 250k+ monthly active users.",
          keywordAdded: "Server Components & Edge Caching"
        },
        {
          original: "Built high-concurrency background job processor with Redis and Node.js handling 100k+ events daily.",
          tailored: "Engineered distributed serverless microservices utilizing Node.js, Prisma ORM, and MySQL handling 100k+ concurrent transactions with zero data loss.",
          keywordAdded: "Prisma ORM & MySQL High-Concurrency"
        },
        {
          original: "Developed responsive SaaS dashboards using React, TypeScript, and Tailwind CSS.",
          tailored: "Crafted accessible 60fps design system components in React 18, TypeScript, and Tailwind CSS, standardizing UI development across 4 product squads.",
          keywordAdded: "Design System & React 18 Performance"
        }
      ]
    }
  });

  // 8. Seed Interview Session for Vercel Job
  await prisma.interviewSession.create({
    data: {
      userId: alex.id,
      jobId: vercelJob.id,
      overallScore: 9,
      completedAt: new Date(),
      questionsJson: [
        {
          id: "q1",
          category: "Role & Technical Depth",
          question: "How do you handle data caching and cache invalidation when working with Next.js App Router and dynamic server-rendered pages?",
          gapContext: "Tests depth with Next.js 14+ fetch cache tags and revalidatePath.",
          idealFramework: "STAR (Situation: Stale product data in SSR; Task: Real-time price consistency; Action: Tag-based on-demand revalidation; Result: 0 stale renders, 40% DB load drop).",
          userAnswer: "In Next.js App Router, I rely on fetch cache tags like next: { tags: ['products'] } combined with revalidateTag in Route Handlers or Server Actions whenever an entity changes. For static pages with predictable updates, time-based ISR is used.",
          starScore: 9,
          aiFeedback: "Excellent direct explanation mentioning both time-based ISR and on-demand tag revalidation. To make it even stronger, mention handling error boundaries during background revalidations.",
          improvedAnswer: "I architect data caching across two tiers: time-based ISR for catalogue pages and granular on-demand tag revalidation using fetch(url, { next: { tags: ['item-id'] } }) triggered by webhooks. This provides instantaneous freshness with 90%+ edge cache hit ratios."
        },
        {
          id: "q2",
          category: "Skill-Gap Defense",
          question: "The job listing lists GraphQL and federated schemas, but your resume highlights REST and Prisma. How quickly can you bridge this gap?",
          gapContext: "Direct defense of GraphQL missing skill flagged in AI Match Score.",
          idealFramework: "Acknowledge and Pivot: Highlight deep Prisma/SQL schema design expertise and demonstrate understanding of GraphQL resolvers and N+1 query batching via DataLoader.",
          userAnswer: "While my recent applications used RESTful endpoints with Prisma, the core relational graph principles are identical. I have built GraphQL resolvers and understand how tools like DataLoader prevent N+1 query bottlenecks.",
          starScore: 9,
          aiFeedback: "Strong answer addressing the core architectural concern (N+1 queries and resolvers) rather than defensively claiming experience you lack.",
          improvedAnswer: "The transition from Prisma relations to GraphQL is very natural because both model domain graphs. I am already well-versed in resolving nested queries and using DataLoader to batch SQL roundtrips, allowing me to contribute to your schema on week one."
        },
        {
          id: "q3",
          category: "Company & Culture Fit",
          question: "Describe your communication workflow when working asynchronously across multiple time zones in a 100% remote company.",
          gapContext: "Verifies remote readiness and documentation-first habits.",
          idealFramework: "Emphasize writing over meetings, proactive Loom/video walkthroughs, and clear pull request summaries.",
          userAnswer: "I practice documentation-first engineering: writing detailed RFCs before building, recording brief Loom walkthroughs for complex PRs, and maintaining clear Slack status updates so teammates in opposite time zones never wait on blockers.",
          starScore: 10,
          aiFeedback: "Spot-on response that remote leaders love. Highlights RFCs, Loom, and proactive async handoffs.",
          improvedAnswer: "I operate on an async-by-default philosophy: comprehensive RFCs for architectural decisions, self-documenting pull requests with Loom demos, and end-of-day handoff summaries so European and US colleagues can unblock themselves immediately."
        }
      ]
    }
  });

  console.log('✅ Laragon seed complete! Huntly database initialized with 20 jobs, AI scores, tailored resume, and mock interview session.');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
