# Inngest Gemini Timetable Generation - Complete Diagnosis

## Status Summary

### ✅ What I Fixed:

1. **Backend Inngest Functions** (`src/inngest/functions.ts`)
   - Fixed `generateTimeTable` function (was corrupted/nested)
   - Created proper `generateExam` function
   - Added robust error handling & logging

2. **Backend Timetable Controller** (`src/controllers/timetable.ts`)
   - Added pre-validation before Inngest processing
   - Clear error messages for missing subjects/teachers
   - Better debugging logs

3. **Frontend Timetable Page** (`src/pages/academics/Timetable.tsx`)
   - Improved polling logic (5-60 seconds, 12 retries)
   - Better error messages explaining Inngest setup
   - Shows helpful hints about backend requirements

### ⚠️ What's Missing:

**Inngest Dev Server** - This is the critical piece!

Without it, events are sent but never processed.

---

## Complete Setup (Step-by-Step)

### Prerequisites:
- ✅ Backend files fixed
- ✅ Gemini API key in `.env`
- ✅ MongoDB Atlas connected
- ✅ Class with subjects assigned
- ✅ Teachers with subjects assigned

### Three Terminals Required:

#### Terminal 1: Inngest Dev Server (NEW)
```bash
cd c:\Users\PC\Desktop\Edunexus-main\backend
npx inngest-cli dev
```
Output:
```
Inngest Dev Server listening on http://localhost:8288
Waiting for events...
```

#### Terminal 2: Backend Server
```bash
cd c:\Users\PC\Desktop\Edunexus-main\backend
bun run ./src/server.ts
```
Output:
```
Server is running on port 5000
MongoDB connected
```

#### Terminal 3: Frontend Server
```bash
cd c:\Users\PC\Desktop\Edunexus-main\frontend
npm run dev
```
Output:
```
Local: http://localhost:5174
```

---

## Workflow During Generation

### Frontend User:
1. Open http://localhost:5174/timetable
2. Select a class
3. Click "Generate with AI"
4. Set: Start=08:00, End=14:00, Periods=5
5. Click "Generate"

### What Happens Behind Scenes:

```
Frontend POST /api/timetables/generate
    ↓
Backend validates class/subjects/teachers
    ↓
If error → Return 400 (clear message why it failed)
    ↓
If valid → inngest.send() event
    ↓
Backend responds: "Timetable generation initiated"
    ↓
[INNGEST DEV SERVER PICKS UP EVENT]
    ↓
Inngest calls generateTimeTable function
    ↓
Fetches class, subjects, teachers from MongoDB
    ↓
Calls Gemini API with prompt (YOUR GEMINI KEY USED HERE)
    ↓
Gemini returns JSON schedule
    ↓
Saves to MongoDB timetables collection
    ↓
Frontend polls every 5 seconds (12 times = 60s total)
    ↓
Once found → Display timetable ✅
```

---

## Data Flow - What Each Part Does

### Gemini/AI Part:
**File**: `src/inngest/functions.ts` (lines 70-106)

```typescript
// 1. Get Gemini API key
const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

// 2. Create Gemini client
const google = createGoogleGenerativeAI({ apiKey });
const activeModel = google("gemini-3-flash-preview");

// 3. Call Gemini with prompt
const result = await generateText({ prompt, model: activeModel });
const text = result.text; // Returns JSON string

// 4. Parse JSON
return JSON.parse(cleanJSON);

// 5. Result stored in aiSchedule = { schedule: [...] }
```

**Output Format Expected**:
```json
{
  "schedule": [
    {
      "day": "Monday",
      "periods": [
        {
          "subject": "66abc123...",
          "teacher": "66abc456...",
          "startTime": "08:00",
          "endTime": "08:45"
        }
      ]
    }
  ]
}
```

---

## Debugging Checklist

### 404 Still Happening?

| Check | Command/Location | Expected |
|-------|------------------|----------|
| Inngest running? | Terminal 1 output | "listening on localhost:8288" |
| Backend running? | Terminal 2 output | "Server is running on port 5000" |
| Frontend running? | Terminal 3 output | "Local: http://localhost:5174" |
| Event received? | http://localhost:8288 (UI) | See "generate/timetable" event |
| Event failed? | http://localhost:8288 → Event details | See error message |
| Backend logs? | Terminal 2 | Look for `[Inngest/...]` messages |
| MongoDB entry? | MongoDB Atlas → Timetable collection | New document with schedule |

### If Event Shows "Failed":

Check Terminal 2 for logs like:
```
[Inngest/fetch-class-context] Error: ...
[Inngest/AI API error]: ...
[Inngest/generate-timetable-logic] Error: ...
[Inngest/save-timetable] Error: ...
```

---

## Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `404 after generation` | Inngest Dev Server not running | Start Terminal 1: `npx inngest-cli dev` |
| `No Subjects or Teachers assigned to class` | Class doesn't have subjects/teachers | Add subjects to class, assign subjects to teachers |
| `GOOGLE_GENERATIVE_AI_API_KEY is missing` | Missing in `.env` | Add key to backend/.env (already done ✅) |
| `AI response not valid JSON` | Gemini returned non-JSON | Check Gemini API status & quota |
| `Class not found` | Invalid classId sent | Verify classId is real MongoDB ID |

---

## Files Modified Today

| File | Changes |
|------|---------|
| `backend/src/inngest/functions.ts` | Fixed corrupted function, cleaned up logic |
| `backend/src/controllers/timetable.ts` | Added pre-validation & better error messages |
| `frontend/src/pages/academics/Timetable.tsx` | Improved polling (5-60s), better error messages |
| `backend/.env` | Gemini API key (already present) ✅ |

---

## Production Deployment

Once ready for production, replace Inngest Dev Server with:

1. **Option A: Inngest Cloud** (Recommended)
   - Visit [inngest.com](https://inngest.com)
   - Create account & app
   - Get signing key
   - Add to `.env`: `INNGEST_EVENT_KEY=...`

2. **Option B: Self-hosted**
   - Deploy Inngest Server yourself
   - Configure backend to connect

---

## Next Steps

### Right Now:
1. Open 3 terminals
2. Run Inngest Dev Server in Terminal 1
3. Keep backend in Terminal 2
4. Keep frontend in Terminal 3
5. Go to http://localhost:5174/timetable
6. Generate timetable
7. Watch Inngest dashboard at http://localhost:8288

### If It Works:
🎉 You're done! AI timetable generation is live!

### If 404 Still Happens:
1. Check http://localhost:8288 dashboard
2. Is event there? 
   - YES → See "Failed" tab for error
   - NO → Inngest server not connecting properly
3. Terminal 2 logs → Find `[Inngest/...]` error message

---

## Attendance Page Note

Currently placeholder. To implement:
- Need Attendance MongoDB model
- Need controller with CRUD
- Need routes
- Need frontend components

Let me know if needed!

---

## Support

All code is ready. You just need:
1. **Inngest Dev Server running** ← This is the missing piece
2. Valid class/subject/teacher data

That's it! 🚀
