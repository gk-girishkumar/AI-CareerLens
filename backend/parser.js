import pdf from 'pdf-parse';
import mammoth from 'mammoth';

// Standard headers regex
const SECTIONS_MAP = {
  summary: /summary|profile|professional summary|about me|career objective/i,
  experience: /experience|employment history|work history|work experience|professional background/i,
  education: /education|academic background|academic credentials|qualifications/i,
  skills: /skills|technical skills|core competencies|expertise|technologies/i,
  projects: /projects|academic projects|key projects|personal projects/i,
  certifications: /certifications|licenses|certifications & licenses|awards/i
};

// Common fonts checked by checking PDF metadata or text pattern length
// Multer parses file buffer

export async function parseResumeBuffer(buffer, mimeType) {
  let text = '';
  let formatChecks = {
    hasTables: false,
    hasColumns: false,
    hasImages: false,
    hasHeadersFootersInfo: false,
    fontConsistency: true,
    pageCount: 1
  };

  if (mimeType === 'application/pdf') {
    try {
      const data = await pdf(buffer);
      text = data.text;
      formatChecks.pageCount = data.numpages || 1;
      
      // Simple heuristic for columns (large spaces inside lines)
      const lines = text.split('\n');
      let multiColumnCount = 0;
      for (const line of lines) {
        if (line.match(/\s{8,}\w+/)) {
          multiColumnCount++;
        }
      }
      if (multiColumnCount > lines.length * 0.15) {
        formatChecks.hasColumns = true;
      }
      
      // PDF-parse doesn't easily extract table tags, but multi-columns + tabs can indicate tables
      if (text.includes('\t') || text.includes(' | ') || multiColumnCount > lines.length * 0.25) {
        formatChecks.hasTables = true;
      }

      // Check if metadata contains standard images
      if (data.info && data.info.Producer && data.info.Producer.toLowerCase().includes('canvas')) {
        formatChecks.hasImages = true;
      }
    } catch (err) {
      console.error('PDF parsing error:', err);
      throw new Error('Failed to parse PDF resume.');
    }
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;

      // Mammoth can extract HTML to detect tables specifically
      const htmlResult = await mammoth.convertToHtml({ buffer });
      const html = htmlResult.value;
      if (html.includes('<table') || html.includes('</td>')) {
        formatChecks.hasTables = true;
      }
      if (html.includes('<img')) {
        formatChecks.hasImages = true;
      }
    } catch (err) {
      console.error('DOCX parsing error:', err);
      throw new Error('Failed to parse DOCX resume.');
    }
  } else {
    throw new Error('Unsupported file format. Please upload a PDF or DOCX file.');
  }

  // Common format audit logic
  const cleanedText = text.trim();
  
  // Check headers/footers for contact info
  const first10Percent = cleanedText.slice(0, Math.floor(cleanedText.length * 0.1));
  const last10Percent = cleanedText.slice(Math.floor(cleanedText.length * 0.9));
  const contactPattern = /[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}|(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  
  if (last10Percent.match(contactPattern)) {
    // If contact details are at the very bottom, it might be in a footer
    formatChecks.hasHeadersFootersInfo = true;
  }

  return {
    text: cleanedText,
    formatChecks
  };
}
