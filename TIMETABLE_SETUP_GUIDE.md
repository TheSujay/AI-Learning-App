# Timetable Generation Setup Guide

## Status
✅ Backend Server: Running on port 5000
✅ Frontend Server: Running on port 5174
✅ Code Issues: Fixed (Inngest functions corrected)

---

## What's Working Now
- Timetable generation endpoint is active
- Better error messages guide you through setup
- Database connection is working
- All validation is in place

---

## Why Timetable Generation Fails
The AI timetable generation requires:
1. **A Class** with at least **1 Subject** assigned
2. **Teachers** with those **Subjects** assigned to them

**Current Error**: Your class doesn't have subjects or teachers assigned.

---

## Step-by-Step Setup

### Step 1: Create/Verify Academic Year
1. Go to **Dashboard** → **Academics** → **Academic Years**
2. Make sure you have at least one academic year (e.g., "2024-2025")
3. Mark it as "Current" if it isn't already

### Step 2: Create/Verify Classes
1. Go to **Dashboard** → **Academics** → **Classes**
2. Create a class or use an existing one (e.g., "Grade 10-A")
3. **Note the Class ID** (shown in the table) - you'll need this

### Step 3: Create/Verify Subjects
1. Go to **Dashboard** → **Academics** → **Subjects**
2. Create subjects like:
   - "Mathematics" (code: MATH101)
   - "English" (code: ENG101)
   - "Physics" (code: PHY101)
3. **Note the Subject IDs** - you'll need them

### Step 4: Assign Subjects to Class
1. Go back to **Classes**
2. Click **Edit** on your class
3. In the "Subjects" field, select/add the subjects you created
4. Save the class
5. ✅ Now your class has subjects!

### Step 5: Create/Verify Teachers
1. Go to **Dashboard** → **Users** → **Teachers** (or Users page if no dedicated teacher section)
2. Ensure you have at least one teacher for each subject
3. **Note the Teacher ID**

### Step 6: Assign Subjects to Teachers
1. Click **Edit** on a teacher
2. Find the "Teacher Subject" field
3. Add the **Subject IDs** (from Step 3) to this field
4. Save the teacher
5. Repeat for other teachers/subjects
6. ✅ Now your teachers have subjects!

### Step 7: Generate Timetable
1. Go to **Dashboard** → **Academics** → **Timetable**
2. Select the class you modified in Step 4
3. Click **"Generate with AI"** (if available)
4. Set the schedule settings:
   - Start Time: "08:00"
   - End Time: "14:00"
   - Periods per Day: "5"
5. Click **Generate**
6. Wait 5-10 seconds for AI to process
7. Your timetable should now appear! ✅

---

## Debugging Checklist

| Issue | Solution |
|-------|----------|
| "No Subjects assigned" | Go to Classes → Edit → Add subjects |
| "No Teachers assigned to subjects" | Go to Users/Teachers → Edit → Add subject IDs to "Teacher Subject" |
| "Class not found" | Verify the class exists and the class ID is correct |
| Backend not responding | Check backend is running: `bun run ./src/server.ts` in `/backend` |
| Frontend not loading | Check frontend is running: `npm run dev` in `/frontend` |

---

## Example Valid Setup

**Academic Year**: 2024-2025 (isCurrent: true)

**Class**: Grade 10-A
- Subjects: [Math_ID, English_ID, Physics_ID]

**Subjects**:
- Math (code: MATH101, _id: 66abc123...)
- English (code: ENG101, _id: 66abc124...)
- Physics (code: PHY101, _id: 66abc125...)

**Teachers**:
- Teacher 1: (teacherSubject: [Math_ID, Physics_ID])
- Teacher 2: (teacherSubject: [English_ID])

**Result**: When generating timetable for Grade 10-A, the AI will:
- See 3 subjects to schedule
- See 2 qualified teachers (both have required subjects)
- Generate a valid weekly schedule ✅

---

## Attendance Page
⚠️ Currently a placeholder. To enable real attendance:
- Need to implement Attendance model, controller, and routes
- Let me know if you want this!

---

## Need Help?
If you still get errors:
1. Check the browser console (F12) for frontend errors
2. Check the backend terminal for detailed logs
3. Verify all IDs are valid ObjectIds (24-char hex strings)
4. Ensure teachers have subject arrays (not null)

**Backend is running at**: http://localhost:5000  
**Frontend is running at**: http://localhost:5174

Go to the Timetable page and try again! 🚀
