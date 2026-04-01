import fs from 'fs';
import { PDFParse } from 'pdf-parse';
import geminiService from './ai/geminiService.js';
import { RESUME_PARSE_PROMPT } from './ai/promptTemplates.js';

class ResumeParserService {
  /**
   * Extract text from uploaded PDF file
   */
  async extractText(filePath) {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const parser = new PDFParse({ data: dataBuffer });
      const data = await parser.getText();
      return data.text;
    } catch (error) {
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
  }

  /**
   * Parse resume: extract text → send to Gemini → get structured data
   */
  async parseResume(filePath) {
    // Step 1: Extract raw text
    const rawText = await this.extractText(filePath);

    if (!rawText || rawText.trim().length < 50) {
      throw new Error('Resume appears to be empty or too short. Please upload a valid resume.');
    }

    // Step 2: Send to Gemini for structured extraction
    const prompt = RESUME_PARSE_PROMPT(rawText);
    const parsedData = await geminiService.generateJSON(prompt, 0.3);

    // Step 3: Validate required fields
    if (!parsedData.skills || parsedData.skills.length === 0) {
      console.warn('⚠️ No skills extracted from resume, using fallback');
      parsedData.skills = [{ name: 'General', category: 'other', proficiency: 'intermediate' }];
    }

    return { rawText, parsedData };
  }

  /**
   * Clean up uploaded file
   */
  cleanup(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (e) {
      console.warn('Could not clean up file:', filePath);
    }
  }
}

export default new ResumeParserService();
