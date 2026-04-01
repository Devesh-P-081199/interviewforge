import express from 'express';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import Resume from '../models/Resume.js';
import resumeParser from '../services/resumeParser.js';

const router = express.Router();

// POST /api/resume/upload — Upload and parse a resume
router.post('/upload', protect, upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    // Deactivate previous resumes
    await Resume.updateMany({ userId: req.user._id }, { isActive: false });

    // Parse the uploaded resume
    const { rawText, parsedData } = await resumeParser.parseResume(req.file.path);

    // Save to database
    const resume = await Resume.create({
      userId: req.user._id,
      originalFileName: req.file.originalname,
      rawText,
      parsedData,
      isActive: true,
    });

    // Clean up uploaded file (data is now in DB)
    resumeParser.cleanup(req.file.path);

    res.status(201).json({
      message: 'Resume parsed successfully',
      resume: {
        _id: resume._id,
        originalFileName: resume.originalFileName,
        parsedData: resume.parsedData,
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    // Clean up file on error
    if (req.file) resumeParser.cleanup(req.file.path);
    next(error);
  }
});

// GET /api/resume — Get user's resumes
router.get('/', protect, async (req, res, next) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-rawText');
    res.json(resumes);
  } catch (error) {
    next(error);
  }
});

// GET /api/resume/active — Get active resume
router.get('/active', protect, async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id, isActive: true })
      .select('-rawText');
    
    if (!resume) {
      return res.status(404).json({ message: 'No active resume found. Please upload one.' });
    }
    res.json(resume);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/resume/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: 'Resume not found' });
    res.json({ message: 'Resume deleted' });
  } catch (error) {
    next(error);
  }
});

export default router;
