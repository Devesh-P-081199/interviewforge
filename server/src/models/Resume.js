import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  originalFileName: {
    type: String,
    required: true,
  },
  rawText: {
    type: String,
    required: true,
  },
  parsedData: {
    name: { type: String, default: '' },
    title: { type: String, default: '' },
    summary: { type: String, default: '' },
    skills: [{
      name: String,
      category: { type: String, enum: ['language', 'framework', 'database', 'tool', 'cloud', 'concept', 'other'] },
      proficiency: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
    }],
    experience: [{
      role: String,
      company: String,
      duration: String,
      highlights: [String],
      technologies: [String],
    }],
    projects: [{
      name: String,
      description: String,
      technologies: [String],
      impact: String,
    }],
    education: [{
      degree: String,
      institution: String,
      year: String,
    }],
    certifications: [String],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

export default mongoose.model('Resume', resumeSchema);
