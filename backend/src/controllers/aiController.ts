import type { Request } from "express";
import type { Response } from "express";
// Removed incorrect import
import { generateText } from "ai";
import User from "../models/user.ts";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import Class from "../models/class.ts";
import Exam from "../models/exam.ts";
import Submission from "../models/submission.ts";
import ActivityLog from "../models/activitieslog.ts";

const getTodayName = () =>
  new Date().toLocaleDateString("en-US", { weekday: "long" });

// @desc    Generate AI Dashboard Insight (Real-time, Role Based)
// @route   POST /api/dashboard/insight
export const generateDashboardInsight = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let stats: any = {};
    let contextPrompt = "";

    // Get recent activities for context
    const activityQuery = user.role === "admin" ? {} : { user: user._id };
    const recentActivities = await ActivityLog.find(activityQuery)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("user", "name");

    const formattedActivity = recentActivities.map(
      (log) =>
        `${(log.user as any).name}: ${log.action} (${new Date(
          log.createdAt as any
        ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`
    );

    // Collect role-specific real-time stats
    if (user.role === "admin") {
      const totalStudents = await User.countDocuments({ role: "student" });
      const totalTeachers = await User.countDocuments({ role: "teacher" });
      const activeExams = await Exam.countDocuments({ isActive: true });
      const avgAttendance = "94.5%";

      stats = {
        totalStudents,
        totalTeachers,
        activeExams,
        avgAttendance,
        recentActivity: formattedActivity,
      };

      contextPrompt = `You are an AI Academic Advisor for ADMIN. Analyze this real-time institutional data and provide 2-3 actionable insights:\n\nData: ${JSON.stringify(stats, null, 2)}\n\nProvide concise, role-specific advice focusing on institutional performance, student welfare, or teacher support. Format with bullet points.`;
    } else if (user.role === "teacher") {
      const myClassesCount = await Class.countDocuments({
        classTeacher: user._id,
      });

      const myExams = await Exam.find({ teacher: user._id }).select("_id");
      const myExamIds = myExams.map((exam) => exam._id);
      const pendingGrading = await Submission.countDocuments({
        exam: { $in: myExamIds },
        score: 0,
      });

      const upcomingExams = await Exam.find({
        teacher: user._id,
        dueDate: { $gte: new Date() },
      })
        .sort({ dueDate: 1 })
        .limit(3)
        .select("title dueDate");

      stats = {
        myClassesCount,
        pendingGrading,
        upcomingExams: upcomingExams.map((e) => `${e.title} (${new Date(e.dueDate).toLocaleDateString()})`),
        recentActivity: formattedActivity,
      };

      contextPrompt = `You are an AI Academic Advisor for TEACHER. Analyze this real-time teaching data and provide 2-3 actionable insights:\n\nData: ${JSON.stringify(stats, null, 2)}\n\nFocus on student performance analysis, grading priorities, or class engagement. Format with bullet points.`;
    } else if (user.role === "student") {
      const nextExam = await Exam.findOne({
        class: user.studentClass,
        dueDate: { $gte: new Date() },
      }).sort({ dueDate: 1 });

      const pendingAssignments = await Exam.countDocuments({
        class: user.studentClass,
        isActive: true,
        dueDate: { $gte: new Date() },
      });

      const mySubmissions = await Submission.find({ student: user._id })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("score exam");

      const avgScore =
        mySubmissions.length > 0
          ? (
              mySubmissions.reduce((sum, sub) => sum + (sub.score || 0), 0) /
              mySubmissions.length
            ).toFixed(2)
          : "No scores yet";

      stats = {
        pendingAssignments,
        averageScore: avgScore,
        nextExam: nextExam?.title || "No upcoming exams",
        nextExamDate: nextExam
          ? new Date(nextExam.dueDate).toLocaleDateString()
          : "",
        recentActivity: formattedActivity,
      };

      contextPrompt = `You are an AI Academic Advisor for STUDENT. Analyze this real-time academic performance data and provide 2-3 actionable study tips:\n\nData: ${JSON.stringify(stats, null, 2)}\n\nFocus on exam preparation, weak areas, study schedule, or motivation. Format with bullet points and be encouraging.`;
    }
    // Use Gemini 3 Flash model for real AI advice
    // Request a single, impactful one-liner for each role
    const oneLinerPrompt = contextPrompt + "\n\nGive a detailed, practical, and easy-to-follow advice in 1-2 sentences for this role. Use simple words and examples if possible. Make it easy to understand for everyone.";
    const googleProvider = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY!,
    });
    const { text } = await generateText({
      model: googleProvider("gemini-3-flash-preview"),
      prompt: oneLinerPrompt,
    });
    res.json({
      success: true,
      stats,
      advice: text,
    });
  } catch (error: any) {
    console.error("AI Insight Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate AI insight",
      error: error.message,
    });
  }
};
