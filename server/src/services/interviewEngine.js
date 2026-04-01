import geminiService from './ai/geminiService.js';
import {
  QUESTION_GENERATION_PROMPT,
  ANSWER_EVALUATION_PROMPT,
  CODE_REVIEW_PROMPT,
  BEHAVIORAL_EVALUATION_PROMPT,
  INTERVIEW_SYSTEM_PROMPT,
} from './ai/promptTemplates.js';

// Store active chat sessions in memory (keyed by interviewId)
const activeSessions = new Map();

class InterviewEngine {
  /**
   * Generate initial question set from resume data
   */
  async generateQuestions(parsedResume, interviewType = 'mixed', difficulty = 'mid') {
    const prompt = QUESTION_GENERATION_PROMPT(parsedResume, interviewType, difficulty);
    const questions = await geminiService.generateJSON(prompt, 0.8);
    return questions;
  }

  /**
   * Start an interactive interview chat session
   */
  startSession(interviewId, parsedResume, interviewType, difficulty) {
    const systemPrompt = INTERVIEW_SYSTEM_PROMPT(parsedResume, interviewType, difficulty);
    const chat = geminiService.startChat(systemPrompt);
    activeSessions.set(interviewId, { chat, parsedResume, interviewType });
    return chat;
  }

  /**
   * Evaluate a candidate's answer based on question type
   */
  async evaluateAnswer(question, answer, questionType) {
    let evaluation;

    if (questionType === 'coding') {
      evaluation = await geminiService.generateJSON(
        CODE_REVIEW_PROMPT(question.text, answer.codeAnswer, answer.language),
        0.4
      );
    } else if (questionType === 'behavioral' || questionType === 'situational') {
      evaluation = await geminiService.generateJSON(
        BEHAVIORAL_EVALUATION_PROMPT(question.text, answer.textAnswer),
        0.4
      );
    } else {
      evaluation = await geminiService.generateJSON(
        ANSWER_EVALUATION_PROMPT(question.text, answer.textAnswer, questionType),
        0.4
      );
    }

    return evaluation;
  }

  /**
   * Get adaptive follow-up in a live session
   */
  async getFollowUp(interviewId, userMessage) {
    const session = activeSessions.get(interviewId);
    if (!session) throw new Error('No active session found');

    const response = await geminiService.chatMessage(session.chat, userMessage);
    return response;
  }

  /**
   * End a session and clean up
   */
  endSession(interviewId) {
    activeSessions.delete(interviewId);
  }

  /**
   * Get count of active sessions
   */
  getActiveSessionCount() {
    return activeSessions.size;
  }
}

export default new InterviewEngine();
