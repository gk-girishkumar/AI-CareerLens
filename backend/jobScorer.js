import { GoogleGenAI } from '@google/genai';

/**
 * Calculates a match score (0-99) between a resume text and a job description.
 * It uses simple keyword matching for speed since it runs synchronously against many jobs.
 */
export function calculateMatch(resumeText, jobDescription) {
  const lowercaseResume = resumeText.toLowerCase();
  const jobText = (jobDescription || '').toLowerCase();
  
  const commonTech = [
    'react', 'node', 'python', 'java', 'sql', 'javascript', 'typescript', 
    'aws', 'docker', 'machine learning', 'html', 'css', 'data', 'agile', 
    'scrum', 'kubernetes', 'azure', 'gcp', 'c++', 'c#', 'ruby', 'go', 'rust',
    'angular', 'vue', 'django', 'flask', 'spring', 'figma', 'analytics'
  ];
  
  let jobRequired = 0;
  let matchedCount = 0;
  
  commonTech.forEach(tech => {
    // If the job mentions this tech, it's considered a requirement
    if (jobText.includes(tech)) {
      jobRequired++;
      if (lowercaseResume.includes(tech)) {
        matchedCount++;
      }
    }
  });
  
  // If the job doesn't mention any common tech, give a baseline generic score
  if (jobRequired === 0) return 60; 
  
  return Math.max(30, Math.round((matchedCount / jobRequired) * 100));
}
