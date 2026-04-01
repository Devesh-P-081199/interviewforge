import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  type: { type: String, enum: ['technical', 'behavioral', 'coding', 'system-design', 'situational'], required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  topic: { type: String, default: '' },
  expectedAnswer: { type: String, default: '' },
  timeLimit: { type: Number, default: 300 }, // seconds
}, { _id: true });

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId },
  textAnswer: { type: String, default: '' },
  codeAnswer: { type: String, default: '' },
  language: { type: String, default: '' },
  timeTaken: { type: Number, default: 0 }, // seconds
  aiEvaluation: {
    score: { type: Number, min: 0, max: 10 },
    feedback: { type: String, default: '' },
    strengths: [String],
    improvements: [String],
  },
}, { _id: true });

const confidenceSnapshotSchema = new mongoose.Schema({
  timestamp: { type: Number },
  score: { type: Number, min: 0, max: 1 },
  faceDetected: { type: Boolean },
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
  },
  type: {
    type: String,
    enum: ['technical', 'behavioral', 'mixed', 'coding'],
    default: 'mixed',
  },
  difficulty: {
    type: String,
    enum: ['junior', 'mid', 'senior', 'lead'],
    default: 'mid',
  },
  questions: [questionSchema],
  answers: [answerSchema],
  confidenceSnapshots: [confidenceSnapshotSchema],
  conversationHistory: [{
    role: { type: String, enum: ['interviewer', 'candidate'] },
    content: { type: String },
    timestamp: { type: Date, default: Date.now },
  }],
  status: {
    type: String,
    enum: ['setup', 'in-progress', 'completed', 'abandoned'],
    default: 'setup',
  },
  currentQuestionIndex: {
    type: Number,
    default: 0,
  },
  startTime: Date,
  endTime: Date,
  totalDuration: Number, // seconds
}, {
  timestamps: true,
});

export default mongoose.model('Interview', interviewSchema);
