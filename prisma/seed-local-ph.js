const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

const phJobs = [
  {
    title: 'Senior React & Next.js Engineer (Remote PH)',
    company: 'Manila Tech Ventures',
    location: 'Remote (Philippines / Manila)',
    workSetup: 'remote_regional',
    salaryDisplay: '₱130,000 - ₱180,000 / mo',
    salaryMinUsd: 32000,
    sourceName: 'Direct PH',
    sourceType: 'direct_ats',
    applyUrl: 'https://www.kalibrr.com/job-board/te/react/work_from_home/1',
    cleanDescription:
      'Build fast SaaS dashboards using Next.js App Router, TypeScript, and Tailwind CSS for a Manila-based product team.',
  },
  {
    title: 'Full Stack TypeScript Developer (BGC Hybrid / Remote)',
    company: 'PayFlow Philippines',
    location: 'BGC, Taguig / Remote PH',
    workSetup: 'hybrid',
    salaryDisplay: '₱110,000 - ₱155,000 / mo',
    salaryMinUsd: 28000,
    sourceName: 'JobStreet PH',
    sourceType: 'job_board',
    applyUrl: 'https://ph.jobstreet.com/full-stack-jobs/work-from-home',
    cleanDescription:
      'Develop scalable Node.js and React fintech services integrating GCash and Maya payment rails.',
  },
  {
    title: 'Technical Virtual Assistant & AI Ops Specialist',
    company: 'Cebu Digital Studio',
    location: 'Remote (Cebu / Philippines)',
    workSetup: 'remote_regional',
    salaryDisplay: '₱55,000 - ₱85,000 / mo',
    salaryMinUsd: 15000,
    sourceName: 'OnlineJobs.ph',
    sourceType: 'job_board',
    applyUrl: 'https://www.onlinejobs.ph/jobseekers/jobsearch?jobkeyword=AI+Ops',
    cleanDescription:
      'Manage client automation workflows, Notion workspaces, and AI prompt operations remotely from the Philippines.',
  },
  {
    title: 'Backend Node.js & MySQL Engineer (PH)',
    company: 'Makati Cloud Labs',
    location: 'Makati, Metro Manila (Remote)',
    workSetup: 'remote_regional',
    salaryDisplay: '₱100,000 - ₱145,000 / mo',
    salaryMinUsd: 26000,
    sourceName: 'Kalibrr',
    sourceType: 'job_board',
    applyUrl: 'https://www.kalibrr.com/job-board/te/node.js/work_from_home/1',
    cleanDescription:
      'Design REST APIs, Prisma ORM schemas, and high-availability MySQL microservices.',
  },
];

async function main() {
  for (const j of phJobs) {
    const hash = sha(
      j.company.toLowerCase() + '::' + j.title.toLowerCase() + '::' + j.location.toLowerCase()
    );
    await prisma.job.upsert({
      where: { dedupHash: hash },
      update: { ...j, postedAt: new Date() },
      create: { ...j, dedupHash: hash, postedAt: new Date(), ingestedAt: new Date() },
    });
  }
  console.log('Seeded 4 Local PH jobs successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
