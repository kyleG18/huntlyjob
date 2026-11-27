export type PlatformCategory =
  | 'remote_boards'
  | 'filipino_remote'
  | 'freelance_gig'
  | 'major_boards';

export interface JobPlatform {
  id: string;
  name: string;
  category: PlatformCategory;
  categoryLabel: string;
  integrationMode: 'live_feed' | 'smart_search';
  statusNote: string;
  buildSearchUrl: (query: string) => string;
}

export const JOB_PLATFORMS: JobPlatform[] = [
  // 1. Dedicated Remote Job Boards
  {
    id: 'weworkremotely',
    name: 'We Work Remotely',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'live_feed',
    statusNote: 'Live RSS feed synced into Huntly',
    buildSearchUrl: (q) =>
      `https://weworkremotely.com/remote-jobs/search?term=${encodeURIComponent(q)}`,
  },
  {
    id: 'flexjobs',
    name: 'FlexJobs',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'smart_search',
    statusNote: 'Subscription-gated — 1-click search',
    buildSearchUrl: (q) =>
      `https://www.flexjobs.com/search?search=${encodeURIComponent(q)}&location=Remote`,
  },
  {
    id: 'remotive',
    name: 'Remotive',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'live_feed',
    statusNote: 'Live JSON API synced into Huntly',
    buildSearchUrl: (q) =>
      `https://remotive.com/remote-jobs?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'nodesk',
    name: 'NoDesk',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'live_feed',
    statusNote: 'Live RSS feed synced into Huntly',
    buildSearchUrl: (q) =>
      `https://nodesk.co/remote-jobs/?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'workingnomads',
    name: 'Working Nomads',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'live_feed',
    statusNote: 'Live JSON API synced into Huntly',
    buildSearchUrl: (q) =>
      `https://www.workingnomads.com/jobs?search=${encodeURIComponent(q)}`,
  },
  {
    id: 'remoteco',
    name: 'Remote.co',
    category: 'remote_boards',
    categoryLabel: 'Dedicated Remote Job Boards',
    integrationMode: 'smart_search',
    statusNote: '1-click remote search',
    buildSearchUrl: (q) =>
      `https://remote.co/remote-jobs/search/?search_keywords=${encodeURIComponent(q)}`,
  },

  // 2. Direct-Hire Platforms for Filipino Remote Workers
  {
    id: 'onlinejobsph',
    name: 'OnlineJobs.ph',
    category: 'filipino_remote',
    categoryLabel: 'Direct-Hire for Filipino Remote Workers',
    integrationMode: 'smart_search',
    statusNote: 'Login-protected — 1-click search',
    buildSearchUrl: (q) =>
      `https://www.onlinejobs.ph/jobseekers/jobsearch?jobkeyword=${encodeURIComponent(q)}`,
  },
  {
    id: 'virtualstaffph',
    name: 'VirtualStaff.ph',
    category: 'filipino_remote',
    categoryLabel: 'Direct-Hire for Filipino Remote Workers',
    integrationMode: 'smart_search',
    statusNote: 'Login-protected — 1-click search',
    buildSearchUrl: (q) =>
      `https://www.virtualstaff.ph/jobs?search=${encodeURIComponent(q)}`,
  },
  {
    id: 'remoteworkph',
    name: 'RemoteWork.ph',
    category: 'filipino_remote',
    categoryLabel: 'Direct-Hire for Filipino Remote Workers',
    integrationMode: 'smart_search',
    statusNote: '1-click search',
    buildSearchUrl: (q) =>
      `https://remotework.ph/?s=${encodeURIComponent(q)}`,
  },
  {
    id: 'filipinocontractors',
    name: 'FilipinoContractors.com',
    category: 'filipino_remote',
    categoryLabel: 'Direct-Hire for Filipino Remote Workers',
    integrationMode: 'smart_search',
    statusNote: '1-click search',
    buildSearchUrl: (q) =>
      `https://www.filipinocontractors.com/jobs?search=${encodeURIComponent(q)}`,
  },

  // 3. Freelance & Gig Marketplaces
  {
    id: 'upwork',
    name: 'Upwork',
    category: 'freelance_gig',
    categoryLabel: 'Freelance & Gig Marketplaces',
    integrationMode: 'smart_search',
    statusNote: 'Auth/Cloudflare protected — 1-click search',
    buildSearchUrl: (q) =>
      `https://www.upwork.com/nx/search/jobs/?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'fiverr',
    name: 'Fiverr',
    category: 'freelance_gig',
    categoryLabel: 'Freelance & Gig Marketplaces',
    integrationMode: 'smart_search',
    statusNote: 'Marketplace — 1-click search',
    buildSearchUrl: (q) =>
      `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'toptal',
    name: 'Toptal',
    category: 'freelance_gig',
    categoryLabel: 'Freelance & Gig Marketplaces',
    integrationMode: 'smart_search',
    statusNote: 'Vetted network — 1-click portal',
    buildSearchUrl: () => `https://www.toptal.com/talent/apply`,
  },
  {
    id: 'freelancer',
    name: 'Freelancer.com',
    category: 'freelance_gig',
    categoryLabel: 'Freelance & Gig Marketplaces',
    integrationMode: 'live_feed',
    statusNote: 'Live Projects API synced into Huntly',
    buildSearchUrl: (q) =>
      `https://www.freelancer.com/jobs/?keyword=${encodeURIComponent(q)}`,
  },
  {
    id: 'guru',
    name: 'Guru',
    category: 'freelance_gig',
    categoryLabel: 'Freelance & Gig Marketplaces',
    integrationMode: 'smart_search',
    statusNote: '1-click freelance search',
    buildSearchUrl: (q) =>
      `https://www.guru.com/d/jobs/q/${encodeURIComponent(q)}/`,
  },

  // 4. Major Job Boards with Remote Filters
  {
    id: 'linkedin',
    name: 'LinkedIn Jobs',
    category: 'major_boards',
    categoryLabel: 'Major Job Boards (Remote Filter)',
    integrationMode: 'smart_search',
    statusNote: 'Auth-protected — 1-click remote filter',
    buildSearchUrl: (q) =>
      `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}&f_WT=2`,
  },
  {
    id: 'indeed',
    name: 'Indeed',
    category: 'major_boards',
    categoryLabel: 'Major Job Boards (Remote Filter)',
    integrationMode: 'smart_search',
    statusNote: 'Cloudflare-protected — 1-click remote filter',
    buildSearchUrl: (q) =>
      `https://www.indeed.com/jobs?q=${encodeURIComponent(q)}&sc=0kf%3Aattr%28DSQF7%29%3B`,
  },
  {
    id: 'jobstreet',
    name: 'JobStreet',
    category: 'major_boards',
    categoryLabel: 'Major Job Boards (Remote Filter)',
    integrationMode: 'smart_search',
    statusNote: '1-click PH remote search',
    buildSearchUrl: (q) =>
      `https://ph.jobstreet.com/${encodeURIComponent(q.toLowerCase().replace(/\s+/g, '-') || 'remote')}-jobs/work-from-home`,
  },
  {
    id: 'kalibrr',
    name: 'Kalibrr',
    category: 'major_boards',
    categoryLabel: 'Major Job Boards (Remote Filter)',
    integrationMode: 'live_feed',
    statusNote: 'Live Philippines JSON API synced into Huntly',
    buildSearchUrl: (q) =>
      `https://www.kalibrr.com/job-board/te/${encodeURIComponent(q)}/work_from_home/1`,
  },
  {
    id: 'wellfound',
    name: 'Wellfound',
    category: 'major_boards',
    categoryLabel: 'Major Job Boards (Remote Filter)',
    integrationMode: 'smart_search',
    statusNote: 'Auth-protected — 1-click remote search',
    buildSearchUrl: (q) =>
      `https://wellfound.com/jobs?q=${encodeURIComponent(q)}&remote=true`,
  },
];
