import { prisma } from './prisma';
import { sha256 } from './utils';
import { sanitizeExternalUrl, sanitizePlainText } from './security';

const ALLOWED_INGESTION_HOSTS = new Set([
  'boards-api.greenhouse.io',
  'api.lever.co',
  'api.ashbyhq.com',
  'remotive.com',
  'www.arbeitnow.com',
  'weworkremotely.com',
  'nodesk.co',
  'www.workingnomads.com',
  'www.freelancer.com',
  'jobicy.com',
  'himalayas.app',
  'remoteok.com',
  'www.kalibrr.com',
  'landing.jobs',
  'djinni.co',
  'www.realworkfromanywhere.com',
  'larajobs.com',
  'jobs.wordpress.net',
  'jsearch.p.rapidapi.com',
  'api.adzuna.com',
  'serpapi.com',
  'api.upwork.com',
]);

const VALID_BOARD_SLUG_REGEX = /^[a-zA-Z0-9_-]+$/;

export interface CleanJobPayload {
  title: string;
  company: string;
  companyLogoUrl?: string | null;
  location: string;
  workSetup: string;
  salaryDisplay?: string | null;
  salaryMinUsd?: number | null;
  sourceName: string;
  sourceType: string;
  applyUrl: string;
  cleanDescription: string;
  postedAt: Date;
}

/**
 * SSRF-protected outbound fetch: strictly enforces hostname allowlist
 * and prevents redirects to internal network addresses.
 */
async function safeAllowlistedFetch(rawUrl: string, timeoutMs = 7000): Promise<Response | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') {
    console.warn(`[SSRF Guard] Blocked non-HTTPS ingestion URL: ${parsed.protocol}`);
    return null;
  }

  if (!ALLOWED_INGESTION_HOSTS.has(parsed.hostname.toLowerCase())) {
    console.warn(`[SSRF Guard] Blocked unauthorized ingestion host: ${parsed.hostname}`);
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: 'error',
      headers: { 'User-Agent': 'Huntly-Job-Scanner/2.0' },
    });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Remove HTML tags, script/iframe/onerror vectors, redundant entities, and common ATS boilerplate
 */
export function sanitizeJobDescription(rawHtmlOrText: string): string {
  if (!rawHtmlOrText) return '';

  let text = rawHtmlOrText
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<li>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const eeoMarkers = [
    'equal opportunity employer',
    'we do not discriminate on the basis',
    'all qualified applicants will receive consideration',
    'affirmative action employer',
    'applicant privacy policy',
  ];

  for (const marker of eeoMarkers) {
    const idx = text.toLowerCase().indexOf(marker);
    if (idx > 200) {
      text = text.substring(0, idx).trim();
      break;
    }
  }

  return text.replace(/\n{3,}/g, '\n\n').trim().slice(0, 15000);
}

/**
 * Lightweight RSS <item> parser without external XML dependencies
 */
function parseRssItems(xml: string, limit = 8) {
  const items: Array<{
    title: string;
    link: string;
    description: string;
    pubDate: string;
    region: string;
  }> = [];

  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const extractTag = (tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
    };

    items.push({
      title: extractTag('title'),
      link: extractTag('link'),
      description: extractTag('description'),
      pubDate: extractTag('pubDate'),
      region: extractTag('region'),
    });
  }

  return items;
}

/**
 * Fetch from We Work Remotely public RSS feed
 */
export async function fetchWeWorkRemotelyJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://weworkremotely.com/remote-jobs.rss');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 8);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => {
        // WWR titles are typically "Company Name: Job Title"
        const colonIdx = item.title.indexOf(':');
        const company =
          colonIdx > 0 ? item.title.slice(0, colonIdx).trim() : 'We Work Remotely Partner';
        const title =
          colonIdx > 0 ? item.title.slice(colonIdx + 1).trim() : item.title;

        return {
          title: sanitizePlainText(title, 160),
          company: sanitizePlainText(company, 120),
          companyLogoUrl: null,
          location: sanitizePlainText(item.region || 'Remote (Worldwide)', 120),
          workSetup: (item.region || '').toLowerCase().includes('anywhere')
            ? 'remote_global'
            : 'remote_regional',
          salaryDisplay: 'Competitive Remote',
          salaryMinUsd: 100000,
          sourceName: 'We Work Remotely',
          sourceType: 'job_board',
          applyUrl: sanitizeExternalUrl(item.link, 'https://weworkremotely.com')!,
          cleanDescription: sanitizeJobDescription(item.description),
          postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        };
      });
  } catch {
    console.warn('[Ingestion] We Work Remotely fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch from NoDesk public RSS feed
 */
export async function fetchNoDeskJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://nodesk.co/remote-jobs/index.xml');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 6);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => {
        // NoDesk titles often use "Role at Company"
        const atMatch = item.title.match(/^(.*?)\s+at\s+(.+)$/i);
        const title = atMatch ? atMatch[1].trim() : item.title;
        const company = atMatch ? atMatch[2].trim() : 'NoDesk Partner';

        return {
          title: sanitizePlainText(title, 160),
          company: sanitizePlainText(company, 120),
          companyLogoUrl: null,
          location: 'Remote (Worldwide)',
          workSetup: 'remote_global',
          salaryDisplay: 'Competitive Remote',
          salaryMinUsd: 105000,
          sourceName: 'NoDesk',
          sourceType: 'job_board',
          applyUrl: sanitizeExternalUrl(item.link, 'https://nodesk.co/remote-jobs/')!,
          cleanDescription: sanitizeJobDescription(
            item.description || `Remote opportunity for ${title} at ${company}.`
          ),
          postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        };
      });
  } catch {
    console.warn('[Ingestion] NoDesk fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch from Working Nomads public JSON API
 */
export async function fetchWorkingNomadsJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://www.workingnomads.com/api/exposed_jobs/');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data
      .filter((j: any) => Boolean(j.title && j.url))
      .slice(0, 8)
      .map((j: any) => ({
        title: sanitizePlainText(j.title || 'Remote Tech Specialist', 160),
        company: sanitizePlainText(j.company_name || 'Working Nomads Partner', 120),
        companyLogoUrl: null,
        location: sanitizePlainText(j.location || 'Remote (Worldwide)', 120),
        workSetup: (j.location || '').toLowerCase().includes('anywhere')
          ? 'remote_global'
          : 'remote_regional',
        salaryDisplay: 'Competitive Remote',
        salaryMinUsd: 95000,
        sourceName: 'Working Nomads',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(j.url, 'https://www.workingnomads.com/jobs')!,
        cleanDescription: sanitizeJobDescription(j.description || ''),
        postedAt: j.pub_date ? new Date(j.pub_date) : new Date(),
      }));
  } catch {
    console.warn('[Ingestion] Working Nomads fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch from Freelancer.com public active projects JSON API
 */
export async function fetchFreelancerJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch(
      'https://www.freelancer.com/api/projects/0.1/projects/active/?query=remote&limit=8'
    );
    if (!res || !res.ok) return [];

    const data = await res.json();
    const projects = data?.result?.projects;
    if (!Array.isArray(projects)) return [];

    return projects.slice(0, 5).map((p: any) => {
      const minBudget = p.budget?.minimum ? Math.round(p.budget.minimum) : 500;
      const maxBudget = p.budget?.maximum ? Math.round(p.budget.maximum) : 2500;

      return {
        title: sanitizePlainText(p.title || 'Freelance Web Project', 160),
        company: 'Freelancer.com Client',
        companyLogoUrl: null,
        location: 'Remote (Freelance / Contract)',
        workSetup: 'remote_global',
        salaryDisplay: `$${minBudget.toLocaleString()} - $${maxBudget.toLocaleString()} project`,
        salaryMinUsd: 80000,
        sourceName: 'Freelancer.com',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(
          p.seo_url ? `https://www.freelancer.com/projects/${p.seo_url}` : null,
          'https://www.freelancer.com/jobs/'
        )!,
        cleanDescription: sanitizeJobDescription(
          p.preview_description || `Freelance project: ${p.title}`
        ),
        postedAt: p.time_submitted ? new Date(p.time_submitted * 1000) : new Date(),
      };
    });
  } catch {
    console.warn('[Ingestion] Freelancer.com fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch from Remotive public API (allowlisted host)
 */
export async function fetchRemotiveJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch(
      'https://remotive.com/api/remote-jobs?limit=20'
    );
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs)) return [];

    return data.jobs.slice(0, 8).map((j: any) => {
      let minSalary: number | null = null;
      const salaryDisplay = j.salary ? sanitizePlainText(String(j.salary), 80) : null;

      if (salaryDisplay) {
        const salaryMatch = salaryDisplay.match(/\$?(\d{2,3})[,.]?(\d{3})/);
        if (salaryMatch) {
          minSalary = parseInt(`${salaryMatch[1]}${salaryMatch[2]}`, 10);
        }
      }

      const safeApplyUrl = sanitizeExternalUrl(j.url, 'https://remotive.com')!;
      const safeLogoUrl = sanitizeExternalUrl(j.company_logo, null);
      const locationText = sanitizePlainText(
        j.candidate_required_location || 'Remote (Worldwide)',
        120
      );

      return {
        title: sanitizePlainText(j.title || 'Software Engineer', 160),
        company: sanitizePlainText(j.company_name || 'Remote Company', 120),
        companyLogoUrl: safeLogoUrl,
        location: locationText,
        workSetup: locationText.toLowerCase().includes('worldwide')
          ? 'remote_global'
          : 'remote_regional',
        salaryDisplay:
          salaryDisplay ||
          (minSalary ? `$${minSalary.toLocaleString()} / yr` : '$110,000 - $140,000 / yr'),
        salaryMinUsd: minSalary || 110000,
        sourceName: 'Remotive',
        sourceType: 'job_board',
        applyUrl: safeApplyUrl,
        cleanDescription: sanitizeJobDescription(j.description || ''),
        postedAt: j.publication_date ? new Date(j.publication_date) : new Date(),
      };
    });
  } catch {
    console.warn('[Ingestion] Remotive live fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch from Arbeitnow public remote API (filtered to English remote tech roles)
 */
export async function fetchArbeitnowJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://www.arbeitnow.com/api/job-board-api');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.data)) return [];

    return data.data
      .filter((j: any) => j.remote && !/\(m\/w\/d\)/i.test(j.title || ''))
      .slice(0, 6)
      .map((j: any) => ({
        title: sanitizePlainText(j.title || 'Frontend Developer', 160),
        company: sanitizePlainText(j.company_name || 'Tech Startup', 120),
        companyLogoUrl: null,
        location: sanitizePlainText(j.location || 'Remote (Worldwide)', 120),
        workSetup: 'remote_global',
        salaryDisplay: '$95,000 - $125,000 / yr',
        salaryMinUsd: 95000,
        sourceName: 'Arbeitnow',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(j.url, 'https://www.arbeitnow.com')!,
        cleanDescription: sanitizeJobDescription(j.description || ''),
        postedAt: j.created_at ? new Date(j.created_at * 1000) : new Date(),
      }));
  } catch {
    console.warn('[Ingestion] Arbeitnow live fetch skipped/timed out');
    return [];
  }
}

/**
 * Fetch public Greenhouse board (validates boardSlug strictly against /^[a-zA-Z0-9_-]+$/ to prevent SSRF/traversal)
 */
export async function fetchGreenhouseBoard(boardSlug: string): Promise<CleanJobPayload[]> {
  if (!VALID_BOARD_SLUG_REGEX.test(boardSlug)) {
    console.warn(`[SSRF Guard] Invalid Greenhouse board slug rejected: ${boardSlug}`);
    return [];
  }

  try {
    const res = await safeAllowlistedFetch(
      `https://boards-api.greenhouse.io/v1/boards/${boardSlug}/jobs`
    );
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs)) return [];

    const safeCompanyName = sanitizePlainText(
      boardSlug.charAt(0).toUpperCase() + boardSlug.slice(1),
      100
    );

    return data.jobs
      .filter((j: any) => {
        const title = (j.title || '').toLowerCase();
        const loc = (j.location?.name || '').toLowerCase();
        return (
          loc.includes('remote') ||
          title.includes('engineer') ||
          title.includes('developer') ||
          title.includes('remote')
        );
      })
      .slice(0, 5)
      .map((j: any) => ({
        title: sanitizePlainText(j.title || 'Engineer', 160),
        company: safeCompanyName,
        companyLogoUrl: null,
        location: sanitizePlainText(j.location?.name || 'Remote (Worldwide)', 120),
        workSetup: 'remote_global',
        salaryDisplay: '$130,000 - $165,000 / yr',
        salaryMinUsd: 130000,
        sourceName: 'Greenhouse',
        sourceType: 'direct_ats',
        applyUrl: sanitizeExternalUrl(
          j.absolute_url,
          `https://boards.greenhouse.io/${boardSlug}`
        )!,
        cleanDescription: sanitizeJobDescription(
          j.content ||
            `Direct opening for ${sanitizePlainText(j.title, 100)} at ${safeCompanyName}. Architect modern cloud and web systems in a high-velocity distributed team.`
        ),
        postedAt: j.updated_at ? new Date(j.updated_at) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch public Ashby board (validates boardSlug strictly against /^[a-zA-Z0-9_-]+$/)
 */
export async function fetchAshbyBoard(boardSlug: string): Promise<CleanJobPayload[]> {
  if (!VALID_BOARD_SLUG_REGEX.test(boardSlug)) {
    console.warn(`[SSRF Guard] Invalid Ashby board slug rejected: ${boardSlug}`);
    return [];
  }

  try {
    const res = await safeAllowlistedFetch(
      `https://api.ashbyhq.com/posting-api/job-board/${boardSlug}`
    );
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs)) return [];

    const safeCompanyName = sanitizePlainText(
      boardSlug.charAt(0).toUpperCase() + boardSlug.slice(1),
      100
    );

    return data.jobs
      .filter((j: any) => j.isRemote || (j.location || '').toLowerCase().includes('remote'))
      .slice(0, 5)
      .map((j: any) => ({
        title: sanitizePlainText(j.title || 'Engineer', 160),
        company: safeCompanyName,
        companyLogoUrl: null,
        location: sanitizePlainText(j.location || 'Remote', 120),
        workSetup: 'remote_global',
        salaryDisplay: '$140,000 - $180,000 / yr',
        salaryMinUsd: 140000,
        sourceName: 'Ashby',
        sourceType: 'direct_ats',
        applyUrl: sanitizeExternalUrl(j.jobUrl, `https://jobs.ashbyhq.com/${boardSlug}`)!,
        cleanDescription: sanitizeJobDescription(
          j.descriptionPlain ||
            `Direct opening for ${sanitizePlainText(j.title, 100)} at ${safeCompanyName}.`
        ),
        postedAt: j.publishedAt ? new Date(j.publishedAt) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch public Lever board (validates boardSlug strictly against /^[a-zA-Z0-9_-]+$/)
 */
export async function fetchLeverBoard(boardSlug: string): Promise<CleanJobPayload[]> {
  if (!VALID_BOARD_SLUG_REGEX.test(boardSlug)) {
    console.warn(`[SSRF Guard] Invalid Lever board slug rejected: ${boardSlug}`);
    return [];
  }

  try {
    const res = await safeAllowlistedFetch(
      `https://api.lever.co/v0/postings/${boardSlug}?mode=json`
    );
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    const safeCompanyName = sanitizePlainText(
      boardSlug.charAt(0).toUpperCase() + boardSlug.slice(1),
      100
    );

    return data
      .filter((j: any) => {
        const loc = (j.categories?.location || '').toLowerCase();
        const workplace = (j.workplaceType || '').toLowerCase();
        return workplace === 'remote' || loc.includes('remote');
      })
      .slice(0, 5)
      .map((j: any) => ({
        title: sanitizePlainText(j.text || 'Engineer', 160),
        company: safeCompanyName,
        companyLogoUrl: null,
        location: sanitizePlainText(j.categories?.location || 'Remote', 120),
        workSetup: 'remote_global',
        salaryDisplay: '$130,000 - $170,000 / yr',
        salaryMinUsd: 130000,
        sourceName: 'Lever',
        sourceType: 'direct_ats',
        applyUrl: sanitizeExternalUrl(j.hostedUrl, `https://jobs.lever.co/${boardSlug}`)!,
        cleanDescription: sanitizeJobDescription(
          j.descriptionPlain || `Direct opening for ${sanitizePlainText(j.text, 100)} at ${safeCompanyName}.`
        ),
        postedAt: j.createdAt ? new Date(j.createdAt) : new Date(),
      }));
  } catch {
    return [];
  }
}

let lastJSearchPollMs = 0;
const JSEARCH_COOLDOWN_MS = 6 * 60 * 60 * 1000; // Max 4 calls/day (~120/mo)
const MAX_MONTHLY_JSEARCH_CALLS = 180; // Hard safety cap below RapidAPI 200/mo free limit

/**
 * Optional: Fetch aggregated LinkedIn/Indeed/Glassdoor remote jobs via JSearch (RapidAPI)
 * Activated automatically if JSEARCH_RAPIDAPI_KEY is set in .env.
 * Protected by a 6-hour cooldown AND a 180/month DB-tracked cap so 1 free key never runs out.
 */
export async function fetchJSearchJobs(query = 'remote jobs'): Promise<CleanJobPayload[]> {
  const rapidApiKey = process.env.JSEARCH_RAPIDAPI_KEY || '';
  if (!rapidApiKey) return [];

  const now = Date.now();
  if (now - lastJSearchPollMs < JSEARCH_COOLDOWN_MS) {
    return [];
  }

  // Persistent DB check across server restarts: enforce 6-hour cooldown & 180/month cap
  try {
    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);

    const [monthlyCount, lastPoll] = await Promise.all([
      prisma.webhookEvent.count({
        where: {
          provider: 'jsearch_quota',
          processedAt: { gte: startOfMonth },
        },
      }),
      prisma.webhookEvent.findFirst({
        where: { provider: 'jsearch_quota' },
        orderBy: { processedAt: 'desc' },
      }),
    ]);

    if (monthlyCount >= MAX_MONTHLY_JSEARCH_CALLS) {
      console.warn('[JSearch Limiter] Monthly safety cap (180) reached. Skipping until next month.');
      return [];
    }

    if (lastPoll && now - lastPoll.processedAt.getTime() < JSEARCH_COOLDOWN_MS) {
      lastJSearchPollMs = lastPoll.processedAt.getTime();
      return [];
    }

    lastJSearchPollMs = now;
    await prisma.webhookEvent.create({
      data: {
        provider: 'jsearch_quota',
        eventId: `jsearch_${now}`,
      },
    });
  } catch {
    lastJSearchPollMs = now;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const url = `https://jsearch.p.rapidapi.com/search-v2?query=${encodeURIComponent(query)}&num_pages=1&date_posted=week&work_from_home=true`;
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'error',
      headers: {
        'X-RapidAPI-Key': rapidApiKey,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const payload = await res.json();
    const jobsList = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.data?.jobs)
        ? payload.data.jobs
        : [];
    if (jobsList.length === 0) return [];

    return jobsList.slice(0, 8).map((j: any) => ({
      title: sanitizePlainText(j.job_title || 'Remote Engineer', 160),
      company: sanitizePlainText(j.employer_name || 'Hiring Company', 120),
      companyLogoUrl: sanitizeExternalUrl(j.employer_logo, null),
      location: sanitizePlainText(
        [j.job_city, j.job_country].filter(Boolean).join(', ') || 'Remote',
        120
      ),
      workSetup: 'remote_global',
      salaryDisplay: j.job_min_salary
        ? `$${Math.round(j.job_min_salary).toLocaleString()} / yr`
        : 'Competitive Remote',
      salaryMinUsd: j.job_min_salary ? Math.round(j.job_min_salary) : 100000,
      sourceName: sanitizePlainText(j.job_publisher || 'JSearch', 50),
      sourceType: 'job_board',
      applyUrl: sanitizeExternalUrl(j.job_apply_link, 'https://gethuntly.com')!,
      cleanDescription: sanitizeJobDescription(j.job_description || ''),
      postedAt: j.job_posted_at_datetime_utc ? new Date(j.job_posted_at_datetime_utc) : new Date(),
    }));
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

/**
 * Optional: Fetch aggregated remote jobs via Adzuna Official API
 * Activated when ADZUNA_APP_ID and ADZUNA_APP_KEY are set in .env
 */
export async function fetchAdzunaJobs(query = 'remote'): Promise<CleanJobPayload[]> {
  const appId = process.env.ADZUNA_APP_ID || '';
  const appKey = process.env.ADZUNA_APP_KEY || '';
  if (!appId || !appKey) return [];

  try {
    const url = `https://api.adzuna.com/v1/api/jobs/us/search/1?app_id=${encodeURIComponent(
      appId
    )}&app_key=${encodeURIComponent(appKey)}&results_per_page=8&what=${encodeURIComponent(
      query
    )}&content-type=application/json`;

    const res = await safeAllowlistedFetch(url);
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.results)) return [];

    return data.results.slice(0, 8).map((j: any) => ({
      title: sanitizePlainText(j.title || 'Software Engineer', 160),
      company: sanitizePlainText(j.company?.display_name || 'Hiring Company', 120),
      companyLogoUrl: null,
      location: sanitizePlainText(j.location?.display_name || 'Remote', 120),
      workSetup: 'remote_global',
      salaryDisplay: j.salary_min
        ? `$${Math.round(j.salary_min).toLocaleString()} / yr`
        : 'Competitive',
      salaryMinUsd: j.salary_min ? Math.round(j.salary_min) : 95000,
      sourceName: 'Adzuna',
      sourceType: 'job_board',
      applyUrl: sanitizeExternalUrl(j.redirect_url, 'https://www.adzuna.com')!,
      cleanDescription: sanitizeJobDescription(j.description || ''),
      postedAt: j.created ? new Date(j.created) : new Date(),
    }));
  } catch {
    return [];
  }
}

/**
 * Optional: Fetch aggregated Google Jobs (LinkedIn, Indeed, ZipRecruiter) via SerpAPI
 * Activated when SERPAPI_KEY is set in .env
 */
export async function fetchSerpApiGoogleJobs(
  query = 'remote jobs'
): Promise<CleanJobPayload[]> {
  const apiKey = process.env.SERPAPI_KEY || '';
  if (!apiKey) return [];

  try {
    const url = `https://serpapi.com/search.json?engine=google_jobs&q=${encodeURIComponent(
      query
    )}&hl=en&api_key=${encodeURIComponent(apiKey)}`;

    const res = await safeAllowlistedFetch(url);
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs_results)) return [];

    return data.jobs_results.slice(0, 8).map((j: any) => {
      const applyLink = j.apply_options?.[0]?.link || j.share_link || 'https://www.google.com/search?ibp=htl;jobs';
      return {
        title: sanitizePlainText(j.title || 'Remote Engineer', 160),
        company: sanitizePlainText(j.company_name || 'Hiring Company', 120),
        companyLogoUrl: sanitizeExternalUrl(j.thumbnail, null),
        location: sanitizePlainText(j.location || 'Remote', 120),
        workSetup: 'remote_global',
        salaryDisplay: j.detected_extensions?.salary
          ? sanitizePlainText(j.detected_extensions.salary, 80)
          : 'Competitive Remote',
        salaryMinUsd: 100000,
        sourceName: sanitizePlainText(j.via || 'Google Jobs', 50),
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(applyLink, 'https://www.google.com')!,
        cleanDescription: sanitizeJobDescription(j.description || ''),
        postedAt: new Date(),
      };
    });
  } catch {
    return [];
  }
}

let lastUpworkPollMs = 0;
const UPWORK_COOLDOWN_MS = 30 * 60 * 1000; // 30-minute anti-ban cooldown

/**
 * Optional: Official Upwork GraphQL API (Read-Only, Rate-Limited)
 * Activated ONLY when UPWORK_ACCESS_TOKEN is configured from an approved Upwork OAuth Developer App.
 * Enforces a strict 30-minute cooldown and read-only query to avoid rate-limit or bot flags.
 */
export async function fetchUpworkOfficialJobs(query = 'react next.js'): Promise<CleanJobPayload[]> {
  const accessToken = process.env.UPWORK_ACCESS_TOKEN || '';
  if (!accessToken || accessToken.includes('your_upwork')) return [];

  const now = Date.now();
  if (now - lastUpworkPollMs < UPWORK_COOLDOWN_MS) {
    return [];
  }
  lastUpworkPollMs = now;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const graphqlQuery = {
      query: `
        query SearchJobs($filter: MarketplaceJobFilter) {
          marketplaceJobPostingsSearch(
            marketPlaceJobFilter: $filter,
            searchType: USER_JOBS_SEARCH,
            sortAttributes: { field: RECENCY }
          ) {
            edges {
              node {
                id
                title
                description
                createdDateTime
                amount { rawValue currency }
              }
            }
          }
        }
      `,
      variables: {
        filter: {
          searchTerm_eq: { andTerms_all: query },
          pagination_eq: { after: '0', first: 5 },
        },
      },
    };

    const res = await fetch('https://api.upwork.com/graphql', {
      method: 'POST',
      signal: controller.signal,
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Huntly-Official-OAuth-Client/1.0',
      },
      body: JSON.stringify(graphqlQuery),
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const payload = await res.json();
    const edges = payload?.data?.marketplaceJobPostingsSearch?.edges;
    if (!Array.isArray(edges)) return [];

    return edges.slice(0, 5).map(({ node }: any) => ({
      title: sanitizePlainText(node.title || 'Upwork Contract', 160),
      company: 'Upwork Verified Client',
      companyLogoUrl: null,
      location: 'Remote (Upwork Contract)',
      workSetup: 'remote_global',
      salaryDisplay: node.amount?.rawValue
        ? `$${Math.round(Number(node.amount.rawValue)).toLocaleString()} ${node.amount.currency || 'USD'}`
        : 'Hourly / Fixed Contract',
      salaryMinUsd: 85000,
      sourceName: 'Upwork',
      sourceType: 'job_board',
      applyUrl: sanitizeExternalUrl(
        `https://www.upwork.com/jobs/~${encodeURIComponent(String(node.id || ''))}`,
        'https://www.upwork.com/nx/search/jobs/'
      )!,
      cleanDescription: sanitizeJobDescription(node.description || ''),
      postedAt: node.createdDateTime ? new Date(node.createdDateTime) : new Date(),
    }));
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

/**
 * Fetch from Jobicy free public remote jobs JSON API (all categories, no key required)
 */
export async function fetchJobicyJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://jobicy.com/api/v2/remote-jobs?count=12');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs)) return [];

    return data.jobs.slice(0, 8).map((j: any) => {
      const minSal = j.salaryMin ? Number(j.salaryMin) : null;
      const maxSal = j.salaryMax ? Number(j.salaryMax) : null;
      const salaryDisplay =
        minSal && maxSal
          ? `$${Math.round(minSal).toLocaleString()} - $${Math.round(maxSal).toLocaleString()} / yr`
          : minSal
          ? `$${Math.round(minSal).toLocaleString()} / yr`
          : 'Competitive Remote';

      const geo = sanitizePlainText(j.jobGeo || 'Anywhere', 120);
      return {
        title: sanitizePlainText(j.jobTitle || 'Remote Specialist', 160),
        company: sanitizePlainText(j.companyName || 'Remote Company', 120),
        companyLogoUrl: sanitizeExternalUrl(j.companyLogo, null),
        location: geo,
        workSetup: geo.toLowerCase().includes('anywhere') ? 'remote_global' : 'remote_regional',
        salaryDisplay,
        salaryMinUsd: minSal && minSal > 1000 ? Math.round(minSal) : 90000,
        sourceName: 'Jobicy',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(j.url, 'https://jobicy.com')!,
        cleanDescription: sanitizeJobDescription(j.jobDescription || j.jobExcerpt || ''),
        postedAt: j.pubDate ? new Date(j.pubDate) : new Date(),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Fetch from Himalayas free public remote jobs JSON API (all categories, no key required)
 */
export async function fetchHimalayasJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://himalayas.app/jobs/api?limit=12');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data.jobs)) return [];

    return data.jobs.slice(0, 8).map((j: any) => {
      const minSal = j.minSalary ? Number(j.minSalary) : null;
      const maxSal = j.maxSalary ? Number(j.maxSalary) : null;
      const salaryDisplay =
        minSal && maxSal
          ? `$${Math.round(minSal).toLocaleString()} - $${Math.round(maxSal).toLocaleString()} / yr`
          : minSal
          ? `$${Math.round(minSal).toLocaleString()} / yr`
          : 'Competitive Remote';

      const loc =
        Array.isArray(j.locationRestrictions) && j.locationRestrictions.length > 0
          ? j.locationRestrictions.join(', ')
          : 'Remote (Worldwide)';

      return {
        title: sanitizePlainText(j.title || 'Remote Role', 160),
        company: sanitizePlainText(j.companyName || 'Hiring Company', 120),
        companyLogoUrl: sanitizeExternalUrl(j.companyLogo, null),
        location: sanitizePlainText(loc, 120),
        workSetup: loc.toLowerCase().includes('worldwide') ? 'remote_global' : 'remote_regional',
        salaryDisplay,
        salaryMinUsd: minSal && minSal > 1000 ? Math.round(minSal) : 95000,
        sourceName: 'Himalayas',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(j.applicationLink || j.guid, 'https://himalayas.app/jobs')!,
        cleanDescription: sanitizeJobDescription(j.description || j.excerpt || ''),
        postedAt: j.pubDate ? new Date(j.pubDate * 1000) : new Date(),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Fetch from RemoteOK free public JSON API (all categories, no key required)
 */
export async function fetchRemoteOkJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://remoteok.com/api');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    // Element 0 is API legal metadata; actual jobs start at index 1
    return data
      .slice(1, 10)
      .filter((j: any) => j && j.position && j.url)
      .map((j: any) => {
        const minSal = j.salary_min ? Number(j.salary_min) : 0;
        const maxSal = j.salary_max ? Number(j.salary_max) : 0;
        const salaryDisplay =
          minSal > 0 && maxSal > 0
            ? `$${Math.round(minSal).toLocaleString()} - $${Math.round(maxSal).toLocaleString()} / yr`
            : 'Competitive Remote';

        return {
          title: sanitizePlainText(j.position, 160),
          company: sanitizePlainText(j.company || 'Remote Company', 120),
          companyLogoUrl: sanitizeExternalUrl(j.company_logo, null),
          location: sanitizePlainText(j.location || 'Remote (Worldwide)', 120),
          workSetup: 'remote_global',
          salaryDisplay,
          salaryMinUsd: minSal > 1000 ? Math.round(minSal) : 95000,
          sourceName: 'RemoteOK',
          sourceType: 'job_board',
          applyUrl: sanitizeExternalUrl(j.url, 'https://remoteok.com')!,
          cleanDescription: sanitizeJobDescription(j.description || ''),
          postedAt: j.date ? new Date(j.date) : new Date(),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Fetch live Philippine jobs (IT & non-IT) from Kalibrr public JSON search API
 */
export async function fetchKalibrrJobs(): Promise<CleanJobPayload[]> {
  try {
    const [generalRes, wfhRes] = await Promise.all([
      safeAllowlistedFetch('https://www.kalibrr.com/kjs/job_board/search?limit=15&offset=0'),
      safeAllowlistedFetch(
        'https://www.kalibrr.com/kjs/job_board/search?limit=15&offset=0&is_work_from_home=true'
      ),
    ]);

    const combinedRaw: any[] = [];
    if (generalRes && generalRes.ok) {
      const d1 = await generalRes.json();
      if (Array.isArray(d1.jobs)) combinedRaw.push(...d1.jobs);
    }
    if (wfhRes && wfhRes.ok) {
      const d2 = await wfhRes.json();
      if (Array.isArray(d2.jobs)) combinedRaw.push(...d2.jobs);
    }

    if (combinedRaw.length === 0) return [];

    // Deduplicate by Kalibrr job id
    const seen = new Set<number>();
    const uniqueJobs = combinedRaw.filter((j: any) => {
      if (!j || !j.name || !j.id || seen.has(j.id)) return false;
      seen.add(j.id);
      return true;
    });

    return uniqueJobs.slice(0, 28)
      .map((j: any) => {
        const compCode = j.company?.code || 'company';
        const slug = j.slug || 'job';
        const applyUrl = sanitizeExternalUrl(
          `https://www.kalibrr.com/c/${encodeURIComponent(compCode)}/jobs/${j.id}/${encodeURIComponent(slug)}`,
          'https://www.kalibrr.com/job-board/1'
        )!;

        const city = j.google_location?.address_components?.city || '';
        const region = j.google_location?.address_components?.region || '';
        const country = j.google_location?.address_components?.country || 'Philippines';
        const locParts = [city, region, country].filter(Boolean).join(', ');
        const location = j.is_work_from_home ? `Remote (${locParts})` : locParts;

        const baseSal = j.base_salary ? Number(j.base_salary) : null;
        const maxSal = j.maximum_salary ? Number(j.maximum_salary) : null;
        const interval = j.salary_interval === 'monthly' ? '/ mo' : '/ yr';
        const salaryDisplay =
          baseSal && maxSal
            ? `₱${Math.round(baseSal).toLocaleString()} - ₱${Math.round(maxSal).toLocaleString()} ${interval}`
            : baseSal
            ? `₱${Math.round(baseSal).toLocaleString()} ${interval}`
            : 'Competitive (PHP)';

        // Rough annual USD equivalent for sorting/comparison if monthly PHP salary is given
        const approxAnnualUsd = baseSal
          ? Math.round(((j.salary_interval === 'monthly' ? baseSal * 12 : baseSal) / 56))
          : 20000;

        return {
          title: sanitizePlainText(j.name, 160),
          company: sanitizePlainText(j.company_name || j.company?.name || 'Philippine Employer', 120),
          companyLogoUrl: sanitizeExternalUrl(j.company?.logo_128, null),
          location: sanitizePlainText(location || 'Philippines', 120),
          workSetup: j.is_work_from_home ? 'remote_regional' : j.is_hybrid ? 'hybrid' : 'onsite',
          salaryDisplay,
          salaryMinUsd: approxAnnualUsd,
          sourceName: 'Kalibrr',
          sourceType: 'job_board',
          applyUrl,
          cleanDescription: sanitizeJobDescription(
            j.description || `${j.name} at ${j.company_name || 'Philippine Employer'} (${location}).`
          ),
          postedAt: j.created_at ? new Date(j.created_at) : new Date(),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Fetch remote/tech jobs from Landing.jobs free public JSON API
 */
export async function fetchLandingJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://landing.jobs/api/v1/jobs.json');
    if (!res || !res.ok) return [];

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data
      .filter((j: any) => j && j.title && j.url && j.remote)
      .slice(0, 8)
      .map((j: any) => {
        const low = j.gross_salary_low ? Number(j.gross_salary_low) : null;
        const high = j.gross_salary_high ? Number(j.gross_salary_high) : null;
        const curr = j.currency_code || 'EUR';
        const salaryDisplay =
          low && high
            ? `${curr} ${Math.round(low).toLocaleString()} - ${Math.round(high).toLocaleString()} / yr`
            : 'Competitive Remote';

        return {
          title: sanitizePlainText(j.title, 160),
          company: sanitizePlainText(j.company_name || 'Landing.jobs Partner', 120),
          companyLogoUrl: null,
          location: 'Remote (Global / EU)',
          workSetup: 'remote_global',
          salaryDisplay,
          salaryMinUsd: low && low > 1000 ? Math.round(low * 1.08) : 85000,
          sourceName: 'Landing.jobs',
          sourceType: 'job_board',
          applyUrl: sanitizeExternalUrl(j.url, 'https://landing.jobs/jobs')!,
          cleanDescription: sanitizeJobDescription(
            j.role_description || j.main_requirements || `Remote role: ${j.title}`
          ),
          postedAt: j.published_at ? new Date(j.published_at) : new Date(),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Fetch remote tech/product jobs from Djinni public RSS feed
 */
export async function fetchDjinniJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://djinni.co/jobs/rss/');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 8);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: sanitizePlainText(item.title, 160),
        company: 'Djinni Remote Partner',
        companyLogoUrl: null,
        location: 'Remote (Worldwide / EU)',
        workSetup: 'remote_global',
        salaryDisplay: 'Competitive Remote',
        salaryMinUsd: 90000,
        sourceName: 'Djinni',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(item.link, 'https://djinni.co/jobs/')!,
        cleanDescription: sanitizeJobDescription(item.description),
        postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch worldwide remote jobs from RealWorkFromAnywhere RSS feed
 */
export async function fetchRealWorkFromAnywhereJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://www.realworkfromanywhere.com/rss.xml');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 8);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: sanitizePlainText(item.title, 160),
        company: 'RealWorkFromAnywhere Partner',
        companyLogoUrl: null,
        location: 'Remote (Worldwide)',
        workSetup: 'remote_global',
        salaryDisplay: 'Competitive Remote',
        salaryMinUsd: 95000,
        sourceName: 'RealWorkFromAnywhere',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(item.link, 'https://www.realworkfromanywhere.com')!,
        cleanDescription: sanitizeJobDescription(item.description),
        postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch remote PHP/Laravel/Full-Stack jobs from LaraJobs RSS feed
 */
export async function fetchLaraJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://larajobs.com/feed');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 6);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: sanitizePlainText(item.title, 160),
        company: 'LaraJobs Partner',
        companyLogoUrl: null,
        location: 'Remote (Worldwide)',
        workSetup: 'remote_global',
        salaryDisplay: 'Competitive Remote',
        salaryMinUsd: 90000,
        sourceName: 'LaraJobs',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(item.link, 'https://larajobs.com')!,
        cleanDescription: sanitizeJobDescription(item.description),
        postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch remote WordPress/Design/Content/Engineering jobs from WordPress Jobs RSS feed
 */
export async function fetchWordPressJobs(): Promise<CleanJobPayload[]> {
  try {
    const res = await safeAllowlistedFetch('https://jobs.wordpress.net/feed/');
    if (!res || !res.ok) return [];

    const xml = await res.text();
    const items = parseRssItems(xml, 6);

    return items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: sanitizePlainText(item.title, 160),
        company: 'WordPress Jobs Partner',
        companyLogoUrl: null,
        location: 'Remote (Worldwide)',
        workSetup: 'remote_global',
        salaryDisplay: 'Competitive Remote',
        salaryMinUsd: 80000,
        sourceName: 'WordPress Jobs',
        sourceType: 'job_board',
        applyUrl: sanitizeExternalUrl(item.link, 'https://jobs.wordpress.net')!,
        cleanDescription: sanitizeJobDescription(item.description),
        postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
  } catch {
    return [];
  }
}

/**
 * Ingest, sanitize, validate URLs, deduplicate via SHA-256, increment 60-day repost count, and persist
 */
export async function ingestAndDeduplicateJobs(rawJobs: CleanJobPayload[]) {
  const processedJobs = [];

  for (const item of rawJobs) {
    const safeTitle = sanitizePlainText(item.title, 180);
    const safeCompany = sanitizePlainText(item.company, 120);
    const safeLocation = sanitizePlainText(item.location, 120);
    const safeApplyUrl = sanitizeExternalUrl(item.applyUrl);
    const safeLogoUrl = sanitizeExternalUrl(item.companyLogoUrl, null);

    if (!safeTitle || !safeCompany || !safeApplyUrl) {
      continue;
    }

    const hash = sha256(
      `${safeCompany.toLowerCase()}::${safeTitle.toLowerCase()}::${safeLocation.toLowerCase()}`
    );

    const existing = await prisma.job.findUnique({
      where: { dedupHash: hash },
    });

    let repostCount60d = 1;
    if (existing) {
      const daysSincePosted = (Date.now() - existing.postedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSincePosted >= 7) {
        repostCount60d = existing.repostCount60d + 1;
      } else {
        repostCount60d = existing.repostCount60d;
      }

      const updated = await prisma.job.update({
        where: { id: existing.id },
        data: {
          repostCount60d,
          ingestedAt: new Date(),
        },
      });
      processedJobs.push(updated);
    } else {
      const created = await prisma.job.create({
        data: {
          dedupHash: hash,
          title: safeTitle,
          company: safeCompany,
          companyLogoUrl: safeLogoUrl,
          location: safeLocation,
          workSetup: item.workSetup,
          salaryDisplay: item.salaryDisplay ? sanitizePlainText(item.salaryDisplay, 80) : null,
          salaryMinUsd: item.salaryMinUsd ?? null,
          sourceName: sanitizePlainText(item.sourceName, 50),
          sourceType: item.sourceType === 'direct_ats' ? 'direct_ats' : 'job_board',
          applyUrl: safeApplyUrl,
          cleanDescription: sanitizeJobDescription(item.cleanDescription),
          repostCount60d,
          postedAt: item.postedAt,
          ingestedAt: new Date(),
        },
      });
      processedJobs.push(created);
    }
  }

  return processedJobs;
}
