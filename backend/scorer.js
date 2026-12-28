import { GoogleGenAI } from '@google/genai';
import { ROLE_KEYWORDS, ACTION_VERBS } from './keywords.js';
import dotenv from 'dotenv';
dotenv.config();

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// Standard rule-based fallback (kept intact)
function runRuleBasedScorer(text, formatChecks, targetRole, jobDescription) {
  const lowercaseText = text.toLowerCase();
  
  // 1. Parsing Compatibility (100)
  let parsingScore = 100;
  let parsingIssues = [];
  if (formatChecks.hasTables) {
    parsingScore -= 20;
    parsingIssues.push('Avoid using tables to format critical text as many ATS parsers cannot read inside them.');
  }
  if (formatChecks.hasColumns) {
    parsingScore -= 15;
    parsingIssues.push('Multi-column layouts can confuse ATS reading order. Stick to a simple, single-column design.');
  }
  if (formatChecks.hasImages) {
    parsingScore -= 15;
    parsingIssues.push('Ensure your resume contains no images or icons. ATS systems cannot parse text embedded in images.');
  }
  if (formatChecks.hasHeadersFootersInfo) {
    parsingScore -= 15;
    parsingIssues.push('Contact info detected in headers/footers. Keep contact info in the main body text at the top.');
  }
  parsingScore = Math.max(0, parsingScore);

  // 2. Section Structure (100)
  let sectionScore = 0;
  let sectionsFound = [];
  let sectionsMissing = [];
  
  const sectionsToCheck = {
    summary: /summary|profile|about me|professional summary/i,
    experience: /experience|employment|work history|professional/i,
    education: /education|academic/i,
    skills: /skills|expertise|technologies/i
  };

  for (const [key, pattern] of Object.entries(sectionsToCheck)) {
    if (pattern.test(lowercaseText)) {
      sectionScore += 25;
      sectionsFound.push(key);
    } else {
      sectionsMissing.push(key);
    }
  }

  // 3. Keyword Match (100)
  let keywordScore = 0;
  let missingKeywords = [];
  let matchedKeywords = [];
  
  let keywordsToMatch = [];
  if (jobDescription && jobDescription.trim()) {
    const jdWords = jobDescription.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
    const uniqueJDWords = Array.from(new Set(jdWords));
    const allKnownKeywords = Object.values(ROLE_KEYWORDS).flat();
    keywordsToMatch = uniqueJDWords.filter(w => allKnownKeywords.includes(w));
    if (keywordsToMatch.length === 0) {
      const wordCounts = {};
      jdWords.forEach(w => {
        if (!['this', 'that', 'with', 'from', 'have', 'your', 'about'].includes(w)) {
          wordCounts[w] = (wordCounts[w] || 0) + 1;
        }
      });
      keywordsToMatch = Object.keys(wordCounts)
        .sort((a, b) => wordCounts[b] - wordCounts[a])
        .slice(0, 15);
    }
  } else {
    const roleKey = targetRole.toLowerCase();
    keywordsToMatch = ROLE_KEYWORDS[roleKey] || ROLE_KEYWORDS['software engineer'];
  }

  keywordsToMatch.forEach(kw => {
    const regex = new RegExp('\\b' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    if (regex.test(lowercaseText)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  });

  keywordScore = keywordsToMatch.length > 0 
    ? Math.round((matchedKeywords.length / keywordsToMatch.length) * 100) 
    : 100;

  // 4. Formatting & Readability (100)
  let formattingScore = 100;
  let formattingIssues = [];
  
  const pronounMatches = text.match(/\b(I|me|my|we|our|us)\b/gi) || [];
  if (pronounMatches.length > 0) {
    formattingScore -= Math.min(25, pronounMatches.length * 5);
    formattingIssues.push(`Resume contains ${pronounMatches.length} first-person pronouns (like 'I' or 'my'). Write in the third person/passive voice.`);
  }

  let actionVerbCount = 0;
  ACTION_VERBS.forEach(verb => {
    const regex = new RegExp('\\b' + verb + '\\b', 'i');
    if (regex.test(lowercaseText)) {
      actionVerbCount++;
    }
  });
  if (actionVerbCount < 3) {
    formattingScore -= 20;
    formattingIssues.push('Start your bullet points with powerful action verbs (e.g., Led, Developed, Achieved).');
  }

  const longParagraphs = text.split('\n').filter(p => p.trim().split(/\s+/).length > 50);
  if (longParagraphs.length > 0) {
    formattingScore -= 15;
    formattingIssues.push('Avoid walls of text (paragraphs longer than 50 words). Use concise, bulleted lists.');
  }
  formattingScore = Math.max(0, formattingScore);

  // 5. Length Appropriateness & Fresher/Student Checks
  let lengthScore = 100;
  let isFresher = false;
  let lengthIssues = [];

  const experienceYearsMatch = text.match(/(\d+)\+?\s*years?\s*of?\s*experience/i);
  let yearsOfExperience = experienceYearsMatch ? parseInt(experienceYearsMatch[1]) : null;
  
  if (
    lowercaseText.includes('student') || 
    lowercaseText.includes('fresher') || 
    lowercaseText.includes('intern') || 
    (yearsOfExperience !== null && yearsOfExperience < 3) ||
    (!yearsOfExperience && !lowercaseText.includes('director') && !lowercaseText.includes('manager') && !lowercaseText.includes('lead'))
  ) {
    isFresher = true;
  }

  if (isFresher && formatChecks.pageCount > 1) {
    lengthScore = 60;
    lengthIssues.push('As an entry-level candidate/student, your resume should fit on exactly 1 page. Trim non-essential details.');
  } else if (!isFresher && formatChecks.pageCount > 2) {
    lengthScore = 70;
    lengthIssues.push('Your resume is over 2 pages. For experienced professionals, keep it strictly to 1-2 pages.');
  }

  // 6. Quantification (100)
  let quantificationScore = 0;
  const numberMatches = text.match(/\b\d+(%|\+)?\b/g) || [];
  const metricCount = numberMatches.filter(n => parseInt(n) > 0).length;
  
  if (metricCount >= 5) {
    quantificationScore = 100;
  } else if (metricCount >= 3) {
    quantificationScore = 80;
  } else if (metricCount >= 1) {
    quantificationScore = 50;
  } else {
    quantificationScore = 20;
  }

  const overallScore = Math.round(
    parsingScore * 0.25 +
    sectionScore * 0.15 +
    keywordScore * 0.25 +
    formattingScore * 0.15 +
    lengthScore * 0.10 +
    quantificationScore * 0.10
  );

  let strengths = [];
  let weaknesses = [];

  if (parsingScore >= 80) strengths.push('Good layout compliance - clean structure without complex tables/images.');
  else weaknesses.push('Parsing limitations - uses complex layout elements that can break ATS scanners.');

  if (sectionScore === 100) strengths.push('Standard sections complete - includes Summary, Experience, Education, and Skills.');
  else weaknesses.push(`Missing core sections: ${sectionsMissing.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}.`);

  if (keywordScore >= 70) strengths.push('Strong keyword optimization for the target job category.');
  else weaknesses.push('Weak keyword alignment. Customize your skills to match the target job description.');

  if (formattingScore >= 80) strengths.push('Active writing style - uses professional tone and action verbs.');
  else weaknesses.push('Needs formatting cleanup - relies on first-person pronouns or long paragraphs.');

  if (quantificationScore >= 80) strengths.push('Measurable results - highlights metrics and impact in descriptions.');
  else weaknesses.push('Needs metric inclusion - lacks measurable achievements or statistics.');

  let suggestions = [];
  parsingIssues.forEach(msg => suggestions.push({ category: 'Parsing', text: msg }));
  sectionsMissing.forEach(s => suggestions.push({ category: 'Structure', text: `Create a distinct, labeled '${s.charAt(0).toUpperCase() + s.slice(1)}' section.` }));
  if (missingKeywords.length > 0) {
    suggestions.push({ 
      category: 'Keywords', 
      text: `Incorporate these key terms: ${missingKeywords.slice(0, 5).join(', ')}.` 
    });
  }
  formattingIssues.forEach(msg => suggestions.push({ category: 'Formatting', text: msg }));
  lengthIssues.forEach(msg => suggestions.push({ category: 'Length', text: msg }));
  if (quantificationScore < 80) {
    suggestions.push({
      category: 'Quantification',
      text: 'Add specific percentages, dollar amounts, or numbers to describe the impact of your actions.'
    });
  }

  const beforeBullets = [
    'Responsible for managing multiple client projects.',
    'Helped with building a new React dashboard.',
    'Worked on improving the database queries.'
  ];
  const afterBullets = [
    'Managed 12+ client projects simultaneously, improving delivery timelines by 28% and ensuring 100% on-time completion.',
    'Designed and implemented a high-performance React dashboard, reducing initial page load time by 42%.',
    'Optimized complex SQL database queries, increasing data retrieval speed by 35% and reducing server load.'
  ];

  return {
    overallScore,
    isFresher,
    metrics: {
      atsScore: `${overallScore}%`,
      parsingAccuracy: `${parsingScore}%`,
      keywordOptimization: `${keywordScore}%`,
      recruiterReadiness: overallScore >= 75 ? 'High' : overallScore >= 50 ? 'Moderate' : 'Needs Work'
    },
    breakdown: [
      { name: 'Keyword Match', value: keywordScore },
      { name: 'Formatting Compliance', value: formattingScore },
      { name: 'Experience Relevance', value: Math.round((quantificationScore + sectionScore) / 2) },
      { name: 'Section Completeness', value: sectionScore }
    ],
    strengths,
    weaknesses,
    missingKeywords: missingKeywords.slice(0, 10),
    suggestions,
    aiBullets: [
      { before: beforeBullets[0], after: afterBullets[0] },
      { before: beforeBullets[1], after: afterBullets[1] },
      { before: beforeBullets[2], after: afterBullets[2] }
    ]
  };
}

export async function scoreResume(text, formatChecks, targetRole = 'software engineer', jobDescription = '') {
  // If Gemini API is available and configured
  if (genAI) {
    try {
      const prompt = `You are an expert ATS (Applicant Tracking System) optimizer and recruiter. Analyze the following resume details and output a structured JSON analysis.
      
      Important Context: The current date is ${new Date().toDateString()}. Do not flag dates prior to today as "future dates".
      
      Resume text:
      """
      ${text}
      """
      
      Target Job Title: ${targetRole}
      Target Job Description (if any): ${jobDescription}
      
      Document Parsing Flags (detected programmatically):
      - Has Tables: ${formatChecks.hasTables}
      - Has Columns: ${formatChecks.hasColumns}
      - Has Images: ${formatChecks.hasImages}
      - Has Headers/Footers with Contact Info: ${formatChecks.hasHeadersFootersInfo}
      - Page Count: ${formatChecks.pageCount}

      Output ONLY a valid JSON block containing:
      {
        "overallScore": number (0-100),
        "isFresher": boolean,
        "metrics": {
          "atsScore": "XX%",
          "parsingAccuracy": "XX%",
          "keywordOptimization": "XX%",
          "recruiterReadiness": "High" | "Moderate" | "Needs Work"
        },
        "breakdown": [
          { "name": "Keyword Match", "value": number (0-100) },
          { "name": "Formatting Compliance", "value": number (0-100) },
          { "name": "Experience Relevance", "value": number (0-100) },
          { "name": "Section Completeness", "value": number (0-100) }
        ],
        "strengths": ["string of strengths detected"],
        "weaknesses": ["string of weaknesses or layout issues"],
        "missingKeywords": ["string of keywords to include"],
        "suggestions": [
          { "category": "Parsing" | "Structure" | "Keywords" | "Formatting" | "Length" | "Quantification", "text": "actionable feedback" }
        ],
        "aiBullets": [
          { "before": "weak passive phrasing", "after": "quantified impact phrasing" }
        ]
      }

      Return ONLY the raw JSON block without markdown formatting or code backticks.`;

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          temperature: 0
        }
      });
      const rawText = response.text;
      const cleanJsonStr = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      
      return JSON.parse(cleanJsonStr);
    } catch (err) {
      console.warn('Gemini analysis failed or JSON parse error. Falling back to rules engine:', err.message);
      return runRuleBasedScorer(text, formatChecks, targetRole, jobDescription);
    }
  }

  // Fallback to offline rule scorer
  return runRuleBasedScorer(text, formatChecks, targetRole, jobDescription);
}

export async function autofillTemplate(text, templateContent) {
  if (genAI) {
    try {
      const prompt = `You are an expert resume writer. I have a user's resume text and a resume template with placeholders (like [YOUR NAME], [Email], [Company Name], etc.).
      
      User Resume:
      """
      ${text}
      """
      
      Template:
      """
      ${templateContent}
      """
      
      Your task is to fill in the template using the user's resume details. 
      - Infer the missing details (like skills, experience) from the text. 
      - Adapt the bullet points and summaries to match the user's experience while adhering to the template's structure.
      - If certain information (like LinkedIn or Phone) is completely missing, leave the placeholder as is.
      - ONLY output the filled template text. Do not include markdown formatting like \`\`\` or any other commentary.`;

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      let filled = response.text.trim();
      // Remove possible markdown formatting if gemini includes it
      filled = filled.replace(/^```[a-z]*\n?/im, '').replace(/\n?```$/im, '');
      return filled;
    } catch (err) {
      console.warn('Gemini autofill failed, falling back to basic replacement:', err.message);
    }
  }

  // Fallback if no GenAI or if it fails
  return templateContent
    .replace(/\[YOUR NAME\]/g, 'Candidate Profile')
    .replace(/\[Email\]/g, 'candidate@example.com')
    .replace(/\[Phone\]/g, '+1 (555) 019-2834')
    .replace(/\[LinkedIn\]/g, 'linkedin.com/in/candidate')
    .replace(/\[Location\]/g, 'San Francisco, CA');
}

export async function autoTailorResume(text, targetRole = '', jobDescription = '') {
  if (genAI) {
    try {
      const prompt = `You are an expert resume writer and career coach. I have a user's resume text and a specific job description they want to apply for.
      
      User Resume:
      """
      ${text}
      """
      
      Target Job Role: ${targetRole}
      Target Job Description:
      """
      ${jobDescription}
      """
      
      Your task is to completely rewrite and optimize the user's resume to perfectly align with this specific job description. 
      - Rephrase professional experience bullet points to highlight skills mentioned in the job description.
      - Ensure you use strong action verbs and maintain any quantitative metrics from the original resume.
      - Add a highly targeted Professional Summary at the top.
      - Re-order or highlight the most relevant skills.
      - Keep the final output professional and ATS-friendly.
      - Output the result as plain text, organized clearly with headers (e.g., SUMMARY, SKILLS, EXPERIENCE, EDUCATION).
      - Do NOT include markdown formatting like \`\`\` or any conversational intro/outro text. ONLY output the tailored resume text.`;

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      let tailored = response.text.trim();
      tailored = tailored.replace(/^```[a-z]*\n?/im, '').replace(/\n?```$/im, '');
      return tailored;
    } catch (err) {
      console.warn('Gemini auto-tailor failed:', err.message);
      throw new Error('Failed to generate tailored resume using AI.');
    }
  } else {
    throw new Error('AI Engine is not configured.');
  }
}
