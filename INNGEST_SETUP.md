# Inngest Setup & Timetable Generation Guide

## ⚠️ Critical Issue
**Your AI functions are being sent to Inngest but NOT being processed** because the Inngest Dev Server is not running!

---

## What's Happening Now (Broken):
1. Frontend calls `POST /api/timetables/generate`
2. Backend validates ✅ and sends event to Inngest ✅
3. Backend responds: "Timetable generation initiated" ✅
4. **Inngest Dev Server is missing ❌ → Event is queued but NEVER processed**
5. Frontend polls after 5s → Gets 404 because table never created ❌

---

## How to Fix It (Three Options)

### **Option 1: Use Inngest Dev Server (RECOMMENDED for Local Dev)**

#### Step 1: Terminal 1 - Start Inngest Dev Server
```bash
cd backend
npx inngest-cli dev
```
This starts a local Inngest dev server at `http://localhost:8288`.

#### Step 2: Terminal 2 - Start Express Backend
```bash
cd backend
bun run ./src/server.ts
```
The backend automatically connects to the local Inngest dev server.

#### Step 3: Terminal 3 - Start Frontend
```bash
cd frontend
npm run dev
```

#### Step 4: Now Generate Timetable
1. Go to Timetable page
2. Select a class with subjects & teachers
3. Click "Generate with AI"
4. **Wait 3-5 seconds** (AI is processing in real-time!)
5. ✅ Timetable appears!

**Monitor Inngest Dev Server at**: `http://localhost:8288` (see all events & logs)

---

### **Option 2: Use Inngest Cloud (Best for Production)**

1. Go to [https://www.inngest.com](https://www.inngest.com)
2. Create a free account
3. Create an app
4. Get your **Signing Key** and **Event API URL**
5. Add to `.env`:
   ```env
   INNGEST_EVENT_KEY=your_signing_key_here
   INNGEST_BASE_URL=https://inn.inngest.com
   ```
6. Restart backend
7. Events auto-process in background ✅

---

### **Option 3: Quick Test (Skip Inngest For Now)**

If you want to test without AI:
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. View your database and manually create a timetable document:
```json
{
  "_id": ObjectId("..."),
  "class": ObjectId("6995659b16cf1823302b2cec"),
  "academicYear": ObjectId("..."),
  "schedule": [
    {
      "day": "Monday",
      "periods": [
        {
          "subject": ObjectId("..."),
          "teacher": ObjectId("..."),
          "startTime": "08:00",
          "endTime": "08:45"
        }
      ]
    }
  ],
  "createdAt": new Date(),
  "updatedAt": new Date()
}
```
3. Go to Timetable page → Fetch button → See your manual timetable ✅

---

## Requirements Checklist

### Before Timetable Generation Works:

- [ ] Inngest Dev Server running (`npx inngest-cli dev`)
- [ ] Backend running (`bun run ./src/server.ts`)
- [ ] Frontend running (`npm run dev`)
- [ ] Class exists with at least 1 subject assigned
- [ ] At least 1 teacher with that subject assigned
- [ ] Gemini API key in `.env` (already configured ✅)

---

## Backend Files (Already Fixed):

| File | Status | Details |
|------|--------|---------|
| `src/inngest/functions.ts` | ✅ Fixed | Clean timetable & exam functions |
| `src/controllers/timetable.ts` | ✅ Fixed | Pre-validation & clear error messages |
| `.env` | ✅ Ready | Gemini key configured |
| `src/server.ts` | ✅ Ready | Functions registered with Inngest |

---

## Frontend Files:

| File | Status | Details |
|------|--------|---------|
| `src/pages/academics/Timetable.tsx` | ⚠️ Review | 5s polling might be too short if AI is slow |

---

## Debugging Steps

### If still 404 after generation:

1. **Check Inngest Dev Server**:
   - Open [localhost:8288](http://localhost:8288)
   - Do you see the "generate/timetable" event?
   - Is it showing "Success" or "Failed"?

2. **Check Backend Logs** (terminal running `bun run ./src/server.ts`):
   ```
   [Inngest/generateTimeTable] event.data: { ... }
   [Inngest/fetch-class-context] ClassData: { ... }
   [Inngest/AI API error]: Check for Gemini API errors
   [Inngest/save-timetable] Success: true
   ```

3. **Check MongoDB**:
   - Open MongoDB Atlas
   - Look for new Timetable document
   - Check if `class` ID matches your request
   - Check if `schedule` array has periods

4. **Check Frontend Console** (F12):
   - Any errors when fetching `/api/timetables/:classId`?
   - Is polling working?

---

## Next Steps

### Start with Option 1 (Recommended):

```bash
# Terminal 1
cd backend
npx inngest-cli dev

# Terminal 2 (new terminal)
cd backend
bun run ./src/server.ts

# Terminal 3 (new terminal)
cd frontend
npm run dev
```

Then:
1. Go to http://localhost:5174 (frontend)
2. Login as admin
3. Go to Timetable page
4. Select a class
5. Click "Generate with AI"
6. Wait 5 seconds
7. ✅ See timetable!

---

## Attendance Page

Currently a **placeholder**. To implement real attendance:
- Need Attendance model in MongoDB
- Need controller with endpoints
- Need frontend components

Let me know if you want me to implement it!

---

## Questions?

Check backend terminal for `[Inngest/...]` logs to see exactly where it's failing.
