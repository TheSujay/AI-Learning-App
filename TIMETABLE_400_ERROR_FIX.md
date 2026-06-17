# Timetable Generation - 400 Error Troubleshooting

## Current Error
```
POST /api/timetables/generate 400 (Bad Request)
[Timetable] Generation error: AxiosError: Request failed with status code 400
```

This means your **data is incomplete**. The error message from the server tells you exactly what's missing.

---

## What 400 Error Means

Your class is missing one of these:
1. ❌ **No Subjects assigned to class**
2. ❌ **No Teachers with those subjects**

---

## How to Check What's Missing

### Option 1: Check Backend Logs (Recommended)
When you try to generate, look at your backend terminal (Terminal 2: `bun run ./src/server.ts`)

You'll see logs like:
```
[generateTimetable] req.body: { classId: '...', academicYearId: '...', ... }
[generateTimetable] classData found: true
[generateTimetable] Class name: Grade 10-A
[generateTimetable] Subjects assigned: 0    ❌ THIS MEANS NO SUBJECTS!
[generateTimetable] No subjects in class: Grade 10-A
```

OR:
```
[generateTimetable] Subjects assigned: 3
[generateTimetable] Subjects: [
  { id: '66abc123...', name: 'Math' },
  { id: '66abc124...', name: 'English' },
  { id: '66abc125...', name: 'Physics' }
]
[generateTimetable] Total teachers: 5
[generateTimetable] Qualified teachers: 0    ❌ THIS MEANS NO TEACHERS WITH THOSE SUBJECTS!
```

---

## Step-By-Step Fix

### Fix #1: Add Subjects to Class

1. Go to Dashboard → **Classes**
2. Find your class (e.g., "Grade 10-A")
3. Click **Edit** button
4. Look for **"Subjects"** field
5. Click it and select subjects:
   - ✅ Mathematics
   - ✅ English
   - ✅ Science
   - ✅ Social Studies
   (Select at least 3-4)
6. Click **Save**

**Check Backend Logs After:**
Should now show:
```
[generateTimetable] Subjects assigned: 4
[generateTimetable] Subjects: [
  { id: '...', name: 'Mathematics' },
  { id: '...', name: 'English' },
  ...
]
```

---

### Fix #2: Assign Subjects to Teachers

After assigning subjects to the class, you need teachers with those subjects:

1. Go to Dashboard → **Users**
2. Find a **Teacher** account (or create one if needed)
3. Click **Edit**
4. Look for **"Teacher Subject"** field (or similar)
5. Click it and add subject IDs:
   - Get IDs from Subjects page (copy the ID column)
   - Example: `66abc123, 66abc124, 66abc125`
   - OR: Click the dropdown and select
6. Click **Save**
7. Repeat for other teachers (at least 1 teacher per subject)

**Check Backend Logs After:**
Should now show:
```
[generateTimetable] Total teachers: 5
[generateTimetable] Qualified teachers: 2    ✅ NOW WE HAVE TEACHERS!
  - Teacher: Mr. Smith, Subjects: 2
  - Teacher: Ms. Johnson, Subjects: 3
[generateTimetable] Validation passed. Sending to Inngest...
```

---

## Valid Setup Example

Your data should look like this in MongoDB:

### Classes Collection
```json
{
  "_id": ObjectId("66abc111..."),
  "name": "Grade 10-A",
  "academicYear": ObjectId("66abc000..."),
  "subjects": [
    ObjectId("66bbb111..."),  // Math
    ObjectId("66bbb222..."),  // English
    ObjectId("66bbb333...")   // Science
  ],
  "students": [...],
  "classTeacher": ObjectId("...")
}
```

### Users Collection (Teacher)
```json
[
  {
    "_id": ObjectId("66ccc111..."),
    "name": "Mr. Smith",
    "role": "teacher",
    "teacherSubject": [
      ObjectId("66bbb111..."),  // Math
      ObjectId("66bbb333...")   // Science
    ]
  },
  {
    "_id": ObjectId("66ccc222..."),
    "name": "Ms. Johnson",
    "role": "teacher",
    "teacherSubject": [
      ObjectId("66bbb222...")   // English
    ]
  }
]
```

### Subjects Collection
```json
[
  {
    "_id": ObjectId("66bbb111..."),
    "name": "Mathematics",
    "code": "MATH101"
  },
  {
    "_id": ObjectId("66bbb222..."),
    "name": "English",
    "code": "ENG101"
  },
  {
    "_id": ObjectId("66bbb333..."),
    "name": "Science",
    "code": "SCI101"
  }
]
```

---

## What Happens If Setup is Correct

### Before Generation:
```
POST /api/timetables/generate

Frontend sends: { classId: "...", academicYearId: "...", settings: {...} }
```

### Backend validates:
```
[generateTimetable] Subjects assigned: 4 ✅
[generateTimetable] Qualified teachers: 2 ✅
[generateTimetable] Validation passed. Sending to Inngest...
```

### Response:
```
Status: 200 OK
Message: "Timetable generation initiated"
```

### Frontend polling:
```
Waiting 3 seconds...
Polling /api/timetables/:classId (retry 1/12)
>>> 404 (still generating)
>>> 404 (AI processing)
>>> 404 (saving to DB)
>>> 200 { schedule: [...] }  ✅ Success!
Display timetable
```

---

## Frontend Now Shows Better Errors

When you get a 400, the frontend will show:

### If Missing Subjects:
```
❌ Class "Grade 10-A" has NO SUBJECTS assigned. 
Go to Classes → Edit → Add Subjects (Math, English, etc.)

Quick Fix:
1. Go to Classes
2. Edit "Grade 10-A"
3. Click "Add Subjects"
4. Select: Math, English, Physics, etc.
5. Save & Try Again
```

### If Missing Teachers:
```
❌ No TEACHERS assigned to the subjects in "Grade 10-A". 

Quick Fix:
1. Go to Users/Teachers
2. Edit each teacher
3. Find "Teacher Subject" field
4. Add subject IDs (copy from Subjects page)
5. Save & Try Again
```

---

## Testing Checklist

- [ ] 1. Check Classes: Does your class have Subjects assigned? (Look in edit form)
- [ ] 2. Check Teachers: Do they have "Teacher Subject" field filled? (Look in user edit form)
- [ ] 3. Backend logs: Do you see `Subjects assigned: >0` and `Qualified teachers: >0`?
- [ ] 4. If yes to all above: You're ready!
- [ ] 5. Try generating again: Should get 200 OK
- [ ] 6. Wait 5-15 seconds for Inngest to process
- [ ] 7. Timetable should appear! ✅

---

## Common Issues

| Issue | Check | Solution |
|-------|-------|----------|
| "Subjects assigned: 0" | Classes page → Edit your class | Add subjects to the Subjects field |
| "Qualified teachers: 0" | Users page → Edit teachers | Add subject IDs to "Teacher Subject" field for each teacher |
| Still 404 after fix | Backend terminal | Check Inngest Dev Server is running: `npx inngest-cli dev` |
| No error toast shown | Browser console (F12) | Check if error response structure matches expected format |

---

## Inngest Dev Server - Still Required

Assuming your data is correct, you still need:

```bash
# Terminal 1
cd backend
npx inngest-cli dev
```

This processes the timetable generation in the background.

Without it, even with correct data:
1. POST succeeds (200 OK) ✅
2. Event sent to Inngest ✅
3. Inngest Dev Server processes it ❌ (not running)
4. Timetable never created ❌
5. Frontend polling gets 404 forever ❌

---

## Next Actions

1. **Check backend logs** when you try to generate
2. **See which fix is needed** (subjects or teachers)
3. **Go to Classes/Users** and make the fix
4. **Try generating again**
5. **If still 404**: Ensure Inngest Dev Server is running

All the code is ready! You just need the correct data setup! 🚀
