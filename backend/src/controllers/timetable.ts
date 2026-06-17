import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import { inngest } from "../inngest/index.ts";
import Timetable from "../models/timetable.ts";

// @desc    Generate a Timetable using AI
// @route   POST /api/timetables/generate
// @access  Private/Admin
export const generateTimetable = async (req: Request, res: Response) => {
  try {
    const { classId, academicYearId, settings } = req.body;
    console.log("[generateTimetable] req.body:", req.body);

    // Validate class has subjects and teachers
    const Class = require("../models/class.ts").default;
    const User = require("../models/user.ts").default;
    
    const classData = await Class.findById(classId).populate("subjects");
    console.log("[generateTimetable] classData found:", !!classData);
    if (!classData) {
      console.error("[generateTimetable] Class not found for ID:", classId);
      return res.status(404).json({ message: "Class not found" });
    }

    console.log("[generateTimetable] Class name:", classData.name);
    console.log("[generateTimetable] Subjects assigned:", classData.subjects?.length || 0);
    console.log("[generateTimetable] Subjects:", classData.subjects?.map((s: any) => ({ id: s._id, name: s.name })));

    if (!classData.subjects || classData.subjects.length === 0) {
      console.error("[generateTimetable] No subjects in class:", classData.name);
      return res.status(400).json({
        message: `❌ Class "${classData.name}" has NO SUBJECTS assigned. Go to Classes → Edit → Add Subjects (Math, English, etc.)`,
        missingSubjects: true,
        className: classData.name,
      });
    }

    const classSubjectsIds = classData.subjects.map((sub: any) => sub._id.toString());
    const subjectTeacherIds = new Set(
      classData.subjects
        .flatMap((sub: any) => (Array.isArray(sub.teacher) ? sub.teacher : []))
        .map((id: any) => id.toString())
    );
    const allTeachers = await User.find({ role: "teacher" });
    console.log("[generateTimetable] Total teachers:", allTeachers.length);

    const qualifiedTeachers = allTeachers.filter((teacher: any) => {
      const byTeacherSubject = Array.isArray(teacher.teacherSubject)
        ? teacher.teacherSubject.some((subId: any) =>
            classSubjectsIds.includes(subId.toString())
          )
        : false;
      const bySubjectTeacher = subjectTeacherIds.has(teacher._id.toString());
      return byTeacherSubject || bySubjectTeacher;
    });

    console.log("[generateTimetable] Qualified teachers:", qualifiedTeachers.length);
    qualifiedTeachers.forEach((t: any) => {
      console.log(`  - Teacher: ${t.name}, Subjects: ${t.teacherSubject?.length || 0}`);
    });

    if (qualifiedTeachers.length === 0) {
      console.error("[generateTimetable] No qualified teachers for subjects:", classSubjectsIds);
      return res.status(400).json({
        message: `❌ No TEACHERS assigned to the subjects in "${classData.name}". Go to Users → Select each teacher → Add Subject IDs to "Teacher Subject" field.`,
        missingTeachers: true,
        className: classData.name,
        requiredSubjectCount: classData.subjects.length,
      });
    }

    console.log("[generateTimetable] Validation passed. Sending to Inngest...");
    try {
      await inngest.send({
        name: "generate/timetable",
        data: {
          classId,
          academicYearId,
          settings,
        },
      });
    } catch (inngestError) {
      console.error("[generateTimetable] inngest.send error:", inngestError);
      return res.status(500).json({
        message:
          "Failed to queue AI generation. Start Inngest dev server: npx inngest-cli@latest dev -u http://localhost:5000/api/inngest",
        error: inngestError,
      });
    }
    const userId = (req as any).user._id;
    await logActivity({
      userId,
      action: `Requested timetable generation for class ID: ${classId}`,
    });
    console.log("[generateTimetable] Success. Event sent to Inngest.");
    res.status(200).json({ message: "Timetable generation initiated" });
  } catch (error) {
    console.error("[generateTimetable] Error:", error);
    res.status(500).json({ message: "Server Error", error });
  }
};

// @desc    Get Timetable by Class
// @route   GET /api/timetables/:classId
export const getTimetable = async (req: Request, res: Response) => {
  try {
    const timetable = await Timetable.findOne({ class: req.params.classId })
      .populate("schedule.periods.subject", "name code")
      .populate("schedule.periods.teacher", "name email");

    if (!timetable)
      return res.status(404).json({ message: "Timetable not found" });

    res.json(timetable);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
