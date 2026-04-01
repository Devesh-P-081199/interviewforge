import express from 'express';
import { protect } from '../middleware/auth.js';
import Interview from '../models/Interview.js';
import Resume from '../models/Resume.js';
import interviewEngine from '../services/interviewEngine.js';

const router = express.Router();

// POST /api/interview/start — Start a new interview
router.post('/start', protect, async (req, res, next) => {
  try {
    const { resumeId, type = 'mixed', difficulty = 'mid' } = req.body;

    // Get resume data
    let resume;
    if (resumeId) {
      resume = await Resume.findById(resumeId);
    } else {
      resume = await Resume.findOne({ userId: req.user._id, isActive: true });
    }

    if (!resume) {
      return res.status(404).json({ message: 'No resume found. Please upload one first.' });
    }

    // Generate questions from resume
    const questions = await interviewEngine.generateQuestions(resume.parsedData, type, difficulty);

    // Create interview record
    const interview = await Interview.create({
      userId: req.user._id,
      resumeId: resume._id,
      type,
      difficulty,
      questions,
      status: 'in-progress',
      startTime: new Date(),
    });

    // Start live chat session
    interviewEngine.startSession(
      interview._id.toString(),
      resume.parsedData,
      type,
      difficulty
    );

    res.status(201).json({
      interviewId: interview._id,
      type: interview.type,
      difficulty: interview.difficulty,
      questions: interview.questions,
      totalQuestions: interview.questions.length,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/interview/:id/answer — Submit an answer
router.post('/:id/answer', protect, async (req, res, next) => {
  try {
    const { questionIndex, textAnswer, codeAnswer, language, timeTaken } = req.body;
    const interview = await Interview.findById(req.params.id);

    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const question = interview.questions[questionIndex];
    if (!question) return res.status(400).json({ message: 'Invalid question index' });

    // Evaluate the answer with AI
    const evaluation = await interviewEngine.evaluateAnswer(
      question,
      { textAnswer, codeAnswer, language },
      question.type
    );

    // Store answer
    const answer = {
      questionId: question._id,
      textAnswer: textAnswer || '',
      codeAnswer: codeAnswer || '',
      language: language || '',
      timeTaken: timeTaken || 0,
      aiEvaluation: {
        score: evaluation.score,
        feedback: evaluation.feedback,
        strengths: evaluation.strengths || [],
        improvements: evaluation.improvements || [],
      },
    };

    interview.answers.push(answer);
    interview.currentQuestionIndex = questionIndex + 1;

    // Add to conversation history
    interview.conversationHistory.push(
      { role: 'interviewer', content: question.text },
      { role: 'candidate', content: textAnswer || codeAnswer || '' }
    );

    await interview.save();

    res.json({
      evaluation,
      followUpQuestion: evaluation.followUpQuestion || null,
      nextQuestionIndex: questionIndex + 1,
      isLastQuestion: questionIndex + 1 >= interview.questions.length,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/interview/:id/confidence — Save confidence snapshot
router.post('/:id/confidence', protect, async (req, res, next) => {
  try {
    const { snapshots } = req.body; // array of { timestamp, score, faceDetected }

    await Interview.findByIdAndUpdate(req.params.id, {
      $push: { confidenceSnapshots: { $each: snapshots } },
    });

    res.json({ message: 'Confidence data saved' });
  } catch (error) {
    next(error);
  }
});

// POST /api/interview/:id/end — End the interview
router.post('/:id/end', protect, async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });

    interview.status = 'completed';
    interview.endTime = new Date();
    interview.totalDuration = Math.round((interview.endTime - interview.startTime) / 1000);
    await interview.save();

    // Clean up live session
    interviewEngine.endSession(req.params.id);

    res.json({
      message: 'Interview completed',
      interviewId: interview._id,
      totalDuration: interview.totalDuration,
      questionsAnswered: interview.answers.length,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/interview — Get user's interview history
router.get('/', protect, async (req, res, next) => {
  try {
    const interviews = await Interview.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('type difficulty status startTime totalDuration questions answers createdAt')
      .limit(20);

    const summary = interviews.map(i => ({
      _id: i._id,
      type: i.type,
      difficulty: i.difficulty,
      status: i.status,
      date: i.createdAt,
      totalDuration: i.totalDuration,
      questionsCount: i.questions.length,
      answeredCount: i.answers.length,
      avgScore: i.answers.length > 0
        ? Math.round(i.answers.reduce((sum, a) => sum + (a.aiEvaluation?.score || 0), 0) / i.answers.length * 10)
        : 0,
    }));

    res.json(summary);
  } catch (error) {
    next(error);
  }
});

// GET /api/interview/:id — Get interview details
router.get('/:id', protect, async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    if (interview.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    res.json(interview);
  } catch (error) {
    next(error);
  }
});

export default router;
