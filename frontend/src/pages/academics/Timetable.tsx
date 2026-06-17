import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import type { schedule } from "@/types";
import GeneratorControls, {
  type GenSettings,
} from "@/components/timetable/GeneratorControls";
import TimetableGrid from "@/components/timetable/TimetableGrid";

const Timetable = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  const [scheduleData, setScheduleData] = useState<schedule[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedClass, setSelectedClass] = useState("");

  // Show setup reminder on first load
  useEffect(() => {
    if (isAdmin) {
      toast(
        "📋 For AI generation to work:\n1. Class must have Subjects\n2. Teachers must have those Subjects assigned\n3. Inngest Dev Server must be running",
        {
          icon: "ℹ️",
          duration: 5000,
        }
      );
    }
  }, [isAdmin]);

  // fetch timetable
  const fetchTimetable = async (classId: string) => {
    if (!classId) return;

    try {
      setLoadingSchedule(true);
      const { data } = await api.get(`/timetables/${classId}`);
      setScheduleData(data.schedule || []);
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        setScheduleData([]);
        if (!isAdmin) {
          // Only show toast if user isn't admin (admins expect empty on new classes)
          toast("No schedule found for this class", { icon: "📅" });
        }
      } else {
        toast.error("Failed to load timetable");
      }
    } finally {
      setLoadingSchedule(false);
    }
  };

  // auto fetch using useEffect
  useEffect(() => {
    if (selectedClass) {
      fetchTimetable(selectedClass);
    }
  }, [selectedClass]);

  const handleGenerate = async (
    selectedClass: string,
    yearId: string,
    settings: GenSettings
  ) => {
    try {
      setIsGenerating(true);
      const { data } = await api.post("/timetables/generate", {
        classId: selectedClass,
        academicYearId: yearId,
        settings,
      });

      toast.success(data.message || "AI Generation Started. Processing...", {
        duration: 3000,
      });

      // Poll for timetable with retries (AI takes 5-15 seconds)
      let retries = 0;
      const maxRetries = 12; // Try for up to 60 seconds
      const pollInterval = 5000; // 5 seconds

      const pollTimetable = async () => {
        try {
          const { data: timetableData } = await api.get(
            `/timetables/${selectedClass}`
          );
          if (timetableData.schedule && timetableData.schedule.length > 0) {
            setScheduleData(timetableData.schedule);
            toast.success("✅ Timetable generated successfully!");
            setIsGenerating(false);
            return;
          }
        } catch (err: any) {
          // 404 is expected while generating
          if (err.response?.status !== 404) {
            console.error("[Timetable] Poll error:", err);
          }
        }

        retries++;
        if (retries < maxRetries) {
          setTimeout(pollTimetable, pollInterval);
        } else {
          toast.error(
            "Generation timeout. Check backend logs for AI errors. Inngest Dev Server must be running!"
          );
          setIsGenerating(false);
        }
      };

      // Start polling after 3 seconds (give Inngest time to start processing)
      setTimeout(pollTimetable, 3000);
    } catch (error: any) {
      let errorMsg = error.response?.data?.message || "Generation failed";
      
      // Show detailed error with helpful info
      if (error.response?.data?.missingSubjects) {
        errorMsg = `⚠️ ${errorMsg}\n\nQuick Fix:\n1. Go to Classes\n2. Edit "${error.response?.data?.className}"\n3. Click "Add Subjects"\n4. Select: Math, English, Physics, etc.\n5. Save & Try Again`;
      } else if (error.response?.data?.missingTeachers) {
        errorMsg = `⚠️ ${errorMsg}\n\nQuick Fix:\n1. Go to Users/Teachers\n2. Edit each teacher\n3. Find "Teacher Subject" field\n4. Add subject IDs (copy from Subjects page)\n5. Save & Try Again`;
      }
      
      toast.error(errorMsg, { duration: 6000 });
      console.error("[Timetable] Generation error:", error);
      setIsGenerating(false);
    }
  };
  //   console.log("class timetable:", scheduleData);
  //   console.log("selected class:", selectedClass);
  return (
    <div className="p-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Timetable Management
        </h1>
        <p className="text-muted-foreground">
          {isStudent
            ? "View your weekly class schedule."
            : "View or manage weekly schedules."}
        </p>
      </div>
      {!isStudent && (
        <GeneratorControls
          onGenerate={handleGenerate}
          onClassChange={fetchTimetable}
          isGenerating={isGenerating}
          selectedClass={selectedClass}
          setSelectedClass={setSelectedClass}
        />
      )}
      <TimetableGrid schedule={scheduleData} isLoading={loadingSchedule} />
    </div>
  );
};

export default Timetable;
