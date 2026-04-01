import express from 'express';
import { protect } from '../middleware/auth.js';
import Report from '../models/Report.js';
import reportGenerator from '../services/reportGenerator.js';

const router = express.Router();

// POST /api/report/generate/:interviewId — Generate report for completed interview
router.post('/generate/:interviewId', protect, async (req, res, next) => {
  try {
    // Check if report already exists
    const existing = await Report.findOne({ interviewId: req.params.interviewId });
    if (existing) {
      return res.json(existing);
    }

    const report = await reportGenerator.generate(req.params.interviewId);
    res.status(201).json(report);
  } catch (error) {
    next(error);
  }
});

// GET /api/report/:interviewId — Get report for an interview
router.get('/:interviewId', protect, async (req, res, next) => {
  try {
    const report = await Report.findOne({ interviewId: req.params.interviewId });
    if (!report) {
      return res.status(404).json({ message: 'Report not found. Generate one first.' });
    }
    res.json(report);
  } catch (error) {
    next(error);
  }
});

// GET /api/report — Get all user reports
router.get('/', protect, async (req, res, next) => {
  try {
    const reports = await Report.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('interviewId overallScore scores hireSignal createdAt');
    res.json(reports);
  } catch (error) {
    next(error);
  }
});

export default router;
