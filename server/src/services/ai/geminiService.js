import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiService {
  get model() {
    if (!this._model) {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not defined in your environment variables.');
      }
      this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      this._model = this.genAI.getGenerativeModel({ model: 'gemini-flash-lite-latest' });
    }
    return this._model;
  }

  /**
   * Generate content with specified temperature
   */
  async generate(prompt, temperature = 0.7) {
    try {
      const result = await this.model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature },
      });
      return result.response.text();
    } catch (error) {
      console.error('Gemini API Fully Rejected the Request:', error);
      throw new Error(`Google Gemini Error: ${error.message}`);
    }
  }

  /**
   * Generate structured JSON output
   */
  async generateJSON(prompt, temperature = 0.3) {
    const jsonPrompt = `${prompt}\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no code fences, no explanation.`;
    const text = await this.generate(jsonPrompt, temperature);
    
    // Clean any markdown formatting
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      console.error('Failed to parse AI JSON:', cleaned.substring(0, 200));
      throw new Error('AI returned invalid structured data');
    }
  }

  /**
   * Start a multi-turn chat session
   */
  startChat(systemPrompt) {
    return this.model.startChat({
      history: [
        { role: 'user', parts: [{ text: `System instruction: ${systemPrompt}` }] },
        { role: 'model', parts: [{ text: 'Understood. I will follow these instructions.' }] },
      ],
      generationConfig: { temperature: 0.7 },
    });
  }

  /**
   * Send message in existing chat
   */
  async chatMessage(chat, message) {
    try {
      const result = await chat.sendMessage(message);
      return result.response.text();
    } catch (error) {
      console.error('Gemini chat error:', error.message);
      throw new Error('AI chat service error');
    }
  }
}

// Singleton instance
export default new GeminiService();
