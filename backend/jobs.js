import { calculateMatch } from './jobScorer.js';
import dotenv from 'dotenv';
dotenv.config();

const ALLOWED_PLATFORMS = ['linkedin', 'indeed', 'apna', 'internshala'];

function isAllowedPlatform(jobObj, applyUrl) {
  const publisher = (jobObj.publisher || jobObj.employer_name || '').toLowerCase();
  const link = (applyUrl || '').toLowerCase();
  
  return ALLOWED_PLATFORMS.some(platform => 
    publisher.includes(platform) || link.includes(platform)
  );
}

function determinePlatform(applyUrl) {
  const link = (applyUrl || '').toLowerCase();
  if (link.includes('linkedin')) return 'LinkedIn';
  if (link.includes('indeed')) return 'Indeed';
  if (link.includes('apna')) return 'Apna';
  if (link.includes('internshala')) return 'Internshala';
  return 'Direct / Other';
}

async function fetchJSearchJobs(queryRole, location) {
  const apiKey = process.env.JSEARCH_RAPIDAPI_KEY;
  if (!apiKey) return [];

  const locStr = location && location.trim() !== '' ? location : 'India';
  // Include our target platforms in the query to bias the aggregator
  const query = encodeURIComponent(`${queryRole} jobs in ${locStr} (LinkedIn OR Indeed OR Apna OR Internshala)`);

  try {
    const url = `https://jsearch.p.rapidapi.com/search?query=${query}&num_pages=2`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'jsearch.p.rapidapi.com'
      }
    });

    if (!response.ok) return [];
    
    const json = await response.json();
    const rawJobs = json.data || [];

    const mapped = [];
    rawJobs.forEach(job => {
      const applyUrl = job.job_apply_link || job.job_google_link || '';
      if (isAllowedPlatform(job, applyUrl)) {
        mapped.push({
          title: job.job_title || 'Unknown Title',
          company: job.employer_name || 'Unknown Company',
          match: '0%', 
          salary: 'Not Disclosed',
          type: job.job_is_remote ? 'Remote' : 'Onsite',
          skills: [],
          category: queryRole,
          platform: determinePlatform(applyUrl) || job.employer_name,
          applyUrl: applyUrl,
          description: job.job_description || '',
          location: `${job.job_city || ''}, ${job.job_country || ''}`.trim() || locStr
        });
      }
    });
    return mapped;
  } catch (error) {
    console.error("JSearch Error:", error.message);
    return [];
  }
}

async function fetchSerpApiJobs(queryRole, location) {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) return [];

  const locStr = location && location.trim() !== '' ? location : 'India';
  const query = encodeURIComponent(`${queryRole} jobs in ${locStr} (LinkedIn OR Indeed OR Apna OR Internshala)`);

  try {
    const url = `https://serpapi.com/search.json?engine=google_jobs&q=${query}&gl=in&api_key=${apiKey}`;
    const response = await fetch(url);
    if (!response.ok) return [];

    const json = await response.json();
    const rawJobs = json.jobs_results || [];

    const mapped = [];
    rawJobs.forEach(job => {
      let applyUrl = '';
      if (job.apply_options && job.apply_options.length > 0) {
        // Try to find one of our allowed platforms
        const allowedOption = job.apply_options.find(opt => isAllowedPlatform({}, opt.link));
        applyUrl = allowedOption ? allowedOption.link : job.apply_options[0].link;
      } else {
        applyUrl = job.share_link || '';
      }

      if (isAllowedPlatform(job, applyUrl)) {
        mapped.push({
          title: job.title || 'Unknown Title',
          company: job.company_name || 'Unknown Company',
          match: '0%', 
          salary: job.detected_extensions?.salary || 'Not Disclosed',
          type: job.detected_extensions?.work_from_home ? 'Remote' : 'Onsite',
          skills: [],
          category: queryRole,
          platform: determinePlatform(applyUrl) || job.company_name,
          applyUrl: applyUrl,
          description: job.description || '',
          location: job.location || locStr
        });
      }
    });
    return mapped;
  } catch (error) {
    console.error("SerpApi Error:", error.message);
    return [];
  }
}

/**
 * Dynamically fetches jobs from JSearch and SerpApi, filtering strictly for target platforms.
 */
export async function getRecommendedJobs(resumeText, targetRole = 'software engineer', location = '') {
  const numJobsTarget = 15;
  
  // Run both fetches in parallel to maximize jobs
  const [jsearchJobs, serpJobs] = await Promise.all([
    fetchJSearchJobs(targetRole, location),
    fetchSerpApiJobs(targetRole, location)
  ]);

  // Merge and deduplicate by applyUrl
  const allRawJobs = [...jsearchJobs, ...serpJobs];
  const uniqueJobsMap = new Map();
  allRawJobs.forEach(job => {
    if (job.applyUrl && !uniqueJobsMap.has(job.applyUrl)) {
      uniqueJobsMap.set(job.applyUrl, job);
    }
  });
  
  let validJobs = Array.from(uniqueJobsMap.values());

  // Score jobs against resume
  validJobs = validJobs.map(job => {
    let matchPercent = calculateMatch(resumeText, job.description) + (Math.floor(Math.random() * 10) - 5);
    matchPercent = Math.max(30, Math.min(99, matchPercent));
    return { ...job, match: `${matchPercent}%` };
  });

  // Sort by match descending
  validJobs.sort((a, b) => parseInt(b.match) - parseInt(a.match));

  return validJobs.slice(0, numJobsTarget);
}
