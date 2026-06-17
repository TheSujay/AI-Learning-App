import { type Request, type Response } from "express";
import mongoose from "mongoose";
import Class from "../models/class.ts";
import { logActivity } from "../utils/activitieslog.ts";

const isValidObjectId = (value: unknown) =>
  typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

const normalizeSubjectIds = (value: unknown) => {
  if (!Array.isArray(value)) {
    return { ids: [] as mongoose.Types.ObjectId[], invalid: [] as unknown[] };
  }

  const invalid: unknown[] = [];
  const ids: mongoose.Types.ObjectId[] = [];

  for (const item of value) {
    if (isValidObjectId(item)) {
      ids.push(new mongoose.Types.ObjectId(item));
    } else {
      invalid.push(item);
    }
  }

  return { ids, invalid };
};

// @desc    Create a new Class
// @route   POST /api/classes
// @access  Private/Admin
export const createClass = async (req: Request, res: Response) => {
  try {
    const { name, capacity } = req.body;
    const academicYear = req.body.academicYear;
    const classTeacher = req.body.classTeacher;

    const { ids: subjects, invalid: invalidSubjects } = normalizeSubjectIds(
      req.body.subjects || req.body.subjectIds || []
    );

    // Log all incoming data for debugging
    console.log("[createClass] req.body:", req.body);
    console.log("[createClass] subjects:", subjects);

    if (!name || !academicYear) {
      console.error("[createClass] Missing required fields", { name, academicYear });
      return res.status(400).json({ message: "Name and academicYear are required." });
    }

    if (!isValidObjectId(academicYear)) {
      return res.status(400).json({
        message: "Invalid academicYear ID.",
      });
    }

    if (classTeacher !== null && classTeacher !== "" && classTeacher !== undefined && !isValidObjectId(classTeacher)) {
      return res.status(400).json({
        message: "Invalid classTeacher ID.",
      });
    }

    if (invalidSubjects.length > 0) {
      return res.status(400).json({
        message: "Invalid subject ID in subjects array.",
        invalidSubjects,
      });
    }

    const existingClass = await Class.findOne({ name, academicYear });
    if (existingClass) {
      console.error("[createClass] Duplicate class", { name, academicYear });
      return res.status(400).json({
        message:
          "Class with this name already exists for the specified academic year.",
      });
    }

    const createPayload: any = {
      name,
      academicYear: new mongoose.Types.ObjectId(academicYear),
      capacity,
      subjects,
    };

    if (classTeacher) {
      createPayload.classTeacher = new mongoose.Types.ObjectId(classTeacher);
    }

    const newClass = await Class.create(createPayload);
    await logActivity({
      userId: (req as any).user.id,
      action: `Created new class: ${(newClass as any).name}`,
    });
    res.status(201).json(newClass);
  } catch (error) {
    console.error("[createClass] Error:", error);
    res.status(500).json({ message: "Server Error", error });
  }
};

// @desc    Get All Classes
// @route   GET /api/classes
// @access  Private
export const getAllClasses = async (req: Request, res: Response) => {
  try {
    // 1. Parse Query Parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;

    // 2. Build Search Query (Case-insensitive regex on Name)
    const query: any = {};
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    // 3. Execute Query (Count & Find)
    const [total, classes] = await Promise.all([
      Class.countDocuments(query),
      Class.find(query)
        .populate("academicYear", "name")
        .populate("classTeacher", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    // 4. Return Data + Pagination Meta
    res.json({
      classes,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// @desc    Update Class
// @route   PUT /api/classes/:id
// @access  Private/Admin
export const updateClass = async (req: Request, res: Response) => {
  try {
    const classId = req.params.id;
    // Log incoming data for debugging
    console.log("[updateClass] classId:", classId);
    console.log("[updateClass] req.body:", req.body);
    const foundClass = await Class.findById(classId);
    if (!foundClass) {
      console.error("[updateClass] Class not found for id:", classId);
      return res.status(404).json({ message: "Class not found" });
    }

    if (req.body.academicYear !== undefined && !isValidObjectId(req.body.academicYear)) {
      return res.status(400).json({ message: "Invalid academicYear ID." });
    }

    if (
      req.body.classTeacher !== undefined &&
      req.body.classTeacher !== null &&
      req.body.classTeacher !== "" &&
      !isValidObjectId(req.body.classTeacher)
    ) {
      return res.status(400).json({ message: "Invalid classTeacher ID." });
    }

    if (req.body.subjects !== undefined) {
      const { ids, invalid } = normalizeSubjectIds(req.body.subjects);
      if (invalid.length > 0) {
        console.error("[updateClass] Invalid subject IDs:", invalid);
        return res.status(400).json({
          message: "Invalid subject ID in subjects array.",
          invalidSubjects: invalid,
        });
      }
      req.body.subjects = ids;
    }

    if (req.body.academicYear) {
      req.body.academicYear = new mongoose.Types.ObjectId(req.body.academicYear);
    }
    if (req.body.classTeacher === "") {
      req.body.classTeacher = null;
    }
    if (req.body.classTeacher) {
      req.body.classTeacher = new mongoose.Types.ObjectId(req.body.classTeacher);
    }
    try {
      const updatedClass = await Class.findByIdAndUpdate(classId, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updatedClass) {
        console.error("[updateClass] Class could not be updated for id:", classId);
        return res.status(404).json({ message: "Class not found after update" });
      }
      await logActivity({
        userId: (req as any).user.id,
        action: `Updated class: ${updatedClass.name}`,
      });
      return res.status(200).json(updatedClass);
    } catch (validationErr) {
      console.error("[updateClass] Validation error:", validationErr);
      return res.status(400).json({ message: "Validation error", error: validationErr });
    }
  } catch (error) {
    console.error("[updateClass] Error:", error);
    res.status(500).json({ message: "Server Error", error });
  }
};

// @desc    Delete Class
// @route   DELETE /api/classes/:id
// @access  Private/Admin
export const deleteClass = async (req: Request, res: Response) => {
  try {
    const deletedClass = await Class.findByIdAndDelete(req.params.id);
    const userId = (req as any).user._id;
    await logActivity({
      userId,
      action: `Deleted class: ${deletedClass?.name}`,
    });
    if (!deletedClass) {
      return res.status(404).json({ message: "Class not found" });
    }
    res.json({ message: "Class removed" });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
