import { useEffect, useState } from "react";
import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Sparkles, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { Class, subject } from "@/types";

const schema = z.object({
  mode: z.enum(["AI", "MANUAL"]),
  title: z.string().min(2, "Title is required"),
  subject: z.string().min(1, "Subject is required"),
  classId: z.string().min(1, "Class is required"),
  topic: z.string().optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  count: z.coerce.number().min(1).max(20),
  duration: z.coerce.number().min(5).max(300),
  dueDate: z.string().min(1, "Due date & time is required"),
  isActive: z.boolean().default(false),
});

type FormValues = z.infer<typeof schema>;

type ManualQuestion = {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const ExamGenerator = ({ open, onOpenChange, onSuccess }: Props) => {
  const [subjects, setSubjects] = useState<subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [manualQuestions, setManualQuestions] = useState<ManualQuestion[]>([
    {
      questionText: "",
      options: ["", "", "", ""],
      correctAnswer: "",
      points: 1,
    },
  ]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      mode: "AI",
      title: "",
      topic: "",
      difficulty: "Medium",
      count: 5,
      duration: 60,
      dueDate: "",
      isActive: false,
    },
  });

  const mode = form.watch("mode");

  // Fetch Options
  useEffect(() => {
    if (open) {
      Promise.all([api.get("/subjects"), api.get("/classes")]).then(
        ([subRes, clsRes]) => {
          setSubjects(subRes.data.subjects);
          setClasses(clsRes.data.classes);
        }
      );
    }
  }, [open]);

  const updateQuestion = (
    index: number,
    updater: (question: ManualQuestion) => ManualQuestion
  ) => {
    setManualQuestions((prev) =>
      prev.map((question, i) => (i === index ? updater(question) : question))
    );
  };

  const addQuestion = () => {
    setManualQuestions((prev) => [
      ...prev,
      {
        questionText: "",
        options: ["", "", "", ""],
        correctAnswer: "",
        points: 1,
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (manualQuestions.length === 1) return;
    setManualQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: FormValues) => {
    try {
      setLoading(true);

      if (values.mode === "AI") {
        if (!values.topic || values.topic.trim().length < 3) {
          toast.error("Topic is required for AI generation");
          return;
        }

        await api.post("/exams/generate", {
          title: values.title,
          subject: values.subject,
          class: values.classId,
          topic: values.topic,
          difficulty: values.difficulty,
          count: values.count,
          duration: values.duration,
          dueDate: values.dueDate,
        });
        toast.success("AI is generating the exam! Publish it after questions are ready.");
      } else {
        const normalizedQuestions = manualQuestions.map((question) => ({
          questionText: question.questionText.trim(),
          type: "MCQ",
          options: question.options.map((option) => option.trim()).filter(Boolean),
          correctAnswer: question.correctAnswer.trim(),
          points: Number(question.points || 1),
        }));

        const hasInvalidQuestion = normalizedQuestions.some(
          (question) =>
            !question.questionText ||
            question.options.length < 2 ||
            !question.correctAnswer ||
            !question.options.includes(question.correctAnswer) ||
            question.points <= 0
        );

        if (hasInvalidQuestion) {
          toast.error("Please complete all manual questions correctly.");
          return;
        }

        await api.post("/exams", {
          title: values.title,
          subject: values.subject,
          class: values.classId,
          duration: values.duration,
          dueDate: values.dueDate,
          isActive: values.isActive,
          questions: normalizedQuestions,
        });
        toast.success(
          values.isActive
            ? "Manual exam created and published."
            : "Manual exam created as draft."
        );
      }

      onSuccess();
      onOpenChange(false);
      form.reset({
        mode: "AI",
        title: "",
        topic: "",
        difficulty: "Medium",
        count: 5,
        duration: 60,
        dueDate: "",
        isActive: false,
      });
      setManualQuestions([
        {
          questionText: "",
          options: ["", "", "", ""],
          correctAnswer: "",
          points: 1,
        },
      ]);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to save exam");
    } finally {
      setLoading(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-125">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-600" />
            Generate AI Quiz
          </DialogTitle>
          <DialogDescription>
            Describe the topic, and AI will create questions for you.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="space-y-4">
            <Controller
              name="mode"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel>Creation Mode</FieldLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AI">AI Generation</SelectItem>
                      <SelectItem value="MANUAL">Manual Question Set</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />

            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Exam Title</FieldLabel>
                  <Input placeholder="e.g. Mid-Term Algebra Test" {...field} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="subject"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Subject</FieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem key={s._id} value={s._id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />

              <Controller
                name="classId"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Class</FieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((c) => (
                          <SelectItem key={c._id} value={c._id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            {mode === "AI" && (
              <Controller
                name="topic"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Topic / Concept</FieldLabel>
                    <Input
                      placeholder="e.g. Photosynthesis, WW2, Algebra"
                      {...field}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              {mode === "AI" ? (
                <Controller
                  name="difficulty"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Difficulty (AI only)</FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                />
              ) : (
                <Controller
                  name="duration"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <FieldLabel>Duration (minutes)</FieldLabel>
                      <Input type="number" min={5} max={300} {...field} />
                    </Field>
                  )}
                />
              )}

              <Controller
                name={mode === "AI" ? "count" : "duration"}
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>{mode === "AI" ? "Question Count" : "Duration (minutes)"}</FieldLabel>
                    <Input
                      type="number"
                      min={mode === "AI" ? 1 : 5}
                      max={mode === "AI" ? 20 : 300}
                      {...field}
                    />
                  </Field>
                )}
              />
            </div>

            <Controller
              name="dueDate"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Due Date & Time</FieldLabel>
                  <Input type="datetime-local" {...field} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            {mode === "MANUAL" && (
              <div className="space-y-4 border rounded-md p-3">
                <div className="flex items-center justify-between">
                  <FieldLabel>Manual Questions</FieldLabel>
                  <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
                    Add Question
                  </Button>
                </div>

                {manualQuestions.map((question, index) => (
                  <div key={index} className="space-y-3 border rounded-md p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Question {index + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeQuestion(index)}
                        disabled={manualQuestions.length === 1}
                      >
                        Remove
                      </Button>
                    </div>

                    <Textarea
                      placeholder="Enter question text"
                      value={question.questionText}
                      onChange={(e) =>
                        updateQuestion(index, (prev) => ({
                          ...prev,
                          questionText: e.target.value,
                        }))
                      }
                    />

                    <div className="grid grid-cols-2 gap-2">
                      {question.options.map((option, optionIndex) => (
                        <Input
                          key={optionIndex}
                          placeholder={`Option ${optionIndex + 1}`}
                          value={option}
                          onChange={(e) =>
                            updateQuestion(index, (prev) => ({
                              ...prev,
                              options: prev.options.map((existing, idx) =>
                                idx === optionIndex ? e.target.value : existing
                              ),
                            }))
                          }
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Select
                        value={question.correctAnswer}
                        onValueChange={(value) =>
                          updateQuestion(index, (prev) => ({
                            ...prev,
                            correctAnswer: value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select correct answer" />
                        </SelectTrigger>
                        <SelectContent>
                          {question.options
                            .filter((option) => option.trim().length > 0)
                            .map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>

                      <Input
                        type="number"
                        min={1}
                        placeholder="Points"
                        value={question.points}
                        onChange={(e) =>
                          updateQuestion(index, (prev) => ({
                            ...prev,
                            points: Number(e.target.value || 1),
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mode === "MANUAL" && (
              <Controller
                name="isActive"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <div className="flex items-center justify-between border rounded-md p-3">
                      <div>
                        <FieldLabel>Publish immediately</FieldLabel>
                        <p className="text-xs text-muted-foreground">
                          If enabled, students can see this exam instantly (until due date).
                        </p>
                      </div>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </div>
                  </Field>
                )}
              />
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                  Saving...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  {mode === "AI" ? "Generate AI Questions" : "Create Manual Exam"}
                </>
              )}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};
// let try again
export default ExamGenerator;
