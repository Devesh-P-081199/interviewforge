import Report from '../models/Report.js';
import Interview from '../models/Interview.js';
import User from '../models/User.js';

class ReportGenerator {
  /**
   * Generate a comprehensive report from a completed interview
   */
  async generate(interviewId) {
    const interview = await Interview.findById(interviewId);
    if (!interview) throw new Error('Interview not found');

    // Calculate dimension scores
    const scores = this.calculateScores(interview);
    const overallScore = this.calculateOverall(scores);
    const questionBreakdown = this.buildBreakdown(interview);
    const recommendations = this.generateRecommendations(scores, interview);
    const hireSignal = this.determineHireSignal(overallScore);

    const report = await Report.create({
      interviewId,
      userId: interview.userId,
      overallScore,
      scores,
      questionBreakdown,
      overallFeedback: this.generateOverallFeedback(scores, overallScore),
      recommendations,
      hireSignal,
    });

    // Update user stats
    await this.updateUserStats(interview.userId);

    return report;
  }

  /**
   * Calculate per-dimension scores from answers
   */
  calculateScores(interview) {
    const answers = interview.answers || [];

    const byType = {
      technical: [],
      behavioral: [],
      coding: [],
      'system-design': [],
      situational: [],
    };

    // Group scores by question type
    answers.forEach((ans, i) => {
      const question = interview.questions[i];
      if (question && ans.aiEvaluation?.score) {
        const type = question.type;
        if (byType[type]) byType[type].push(ans.aiEvaluation.score);
      }
    });

    const avg = (arr) => arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) : 0;

    // Calculate confidence from snapshots
    const snapshots = interview.confidenceSnapshots || [];
    const avgConfidence = snapshots.length > 0
      ? Math.round((snapshots.reduce((a, s) => a + s.score, 0) / snapshots.length) * 100)
      : 50; // default if no camera data

    return {
      technical: avg([...byType.technical, ...byType['system-design']]),
      behavioral: avg([...byType.behavioral, ...byType.situational]),
      confidence: avgConfidence,
      communication: avg(answers.filter(a => a.aiEvaluation?.score).map(a => a.aiEvaluation.score)),
      problemSolving: avg([...byType.coding, ...byType.technical]),
      codeQuality: avg(byType.coding),
    };
  }

  /**
   * Weighted overall score
   */
  calculateOverall(scores) {
    const weights = {
      technical: 0.25,
      behavioral: 0.15,
      confidence: 0.10,
      communication: 0.15,
      problemSolving: 0.25,
      codeQuality: 0.10,
    };

    return Math.round(
      Object.entries(weights).reduce((total, [key, weight]) => {
        return total + (scores[key] || 0) * weight;
      }, 0)
    );
  }

  /**
   * Build per-question feedback breakdown
   */
  buildBreakdown(interview) {
    return interview.questions.map((q, i) => {
      const answer = interview.answers[i];
      return {
        questionText: q.text,
        questionType: q.type,
        score: answer?.aiEvaluation?.score || 0,
        feedback: answer?.aiEvaluation?.feedback || 'No answer provided',
        strengths: answer?.aiEvaluation?.strengths || [],
        improvements: answer?.aiEvaluation?.improvements || [],
      };
    });
  }

  /**
   * Generate improvement recommendations
   */
  generateRecommendations(scores, interview) {
    const recs = [];

    if (scores.technical < 60) recs.push('Strengthen core technical concepts — review fundamentals of your listed technologies');
    if (scores.behavioral < 60) recs.push('Practice the STAR method — structure your stories with Situation, Task, Action, Result');
    if (scores.confidence < 50) recs.push('Work on maintaining eye contact and steady composure — practice with video recording');
    if (scores.codeQuality < 60) recs.push('Focus on writing clean, efficient code — practice daily on LeetCode or HackerRank');
    if (scores.communication < 60) recs.push('Articulate your thought process more clearly — practice thinking aloud while solving problems');
    if (scores.problemSolving < 60) recs.push('Break down problems into smaller steps before coding — verbalize your approach first');

    if (recs.length === 0) recs.push('Excellent performance! Keep practicing to maintain your edge.');

    return recs;
  }

  /**
   * Determine hire signal
   */
  determineHireSignal(overallScore) {
    if (overallScore >= 85) return 'strong-hire';
    if (overallScore >= 70) return 'hire';
    if (overallScore >= 55) return 'lean-hire';
    if (overallScore >= 40) return 'lean-no-hire';
    return 'no-hire';
  }

  /**
   * Generate overall feedback text
   */
  generateOverallFeedback(scores, overallScore) {
    const strongest = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    const weakest = Object.entries(scores).sort((a, b) => a[1] - b[1])[0];

    return `Overall score: ${overallScore}/100. Your strongest area was ${strongest[0]} (${strongest[1]}%). ` +
      `Your biggest opportunity for improvement is ${weakest[0]} (${weakest[1]}%). ` +
      `Focus your preparation on this area to see the most significant improvement in your next interview.`;
  }

  /**
   * Update user aggregate stats
   */
  async updateUserStats(userId) {
    const reports = await Report.find({ userId });
    const avgScore = reports.length > 0
      ? Math.round(reports.reduce((sum, r) => sum + r.overallScore, 0) / reports.length)
      : 0;

    await User.findByIdAndUpdate(userId, {
      interviewCount: reports.length,
      averageScore: avgScore,
    });
  }
}

export default new ReportGenerator();
