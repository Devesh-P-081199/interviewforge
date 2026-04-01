import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  overallScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  scores: {
    technical: { type: Number, min: 0, max: 100, default: 0 },
    behavioral: { type: Number, min: 0, max: 100, default: 0 },
    confidence: { type: Number, min: 0, max: 100, default: 0 },
    communication: { type: Number, min: 0, max: 100, default: 0 },
    problemSolving: { type: Number, min: 0, max: 100, default: 0 },
    codeQuality: { type: Number, min: 0, max: 100, default: 0 },
  },
  questionBreakdown: [{
    questionText: String,
    questionType: String,
    score: Number,
    feedback: String,
    strengths: [String],
    improvements: [String],
  }],
  overallFeedback: {
    type: String,
    default: '',
  },
  recommendations: [String],
  hireSignal: {
    type: String,
    enum: ['strong-hire', 'hire', 'lean-hire', 'lean-no-hire', 'no-hire'],
    default: 'lean-hire',
  },
}, {
  timestamps: true,
});

export default mongoose.model('Report', reportSchema);
