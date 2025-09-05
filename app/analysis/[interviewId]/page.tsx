"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { db } from "@/firebase/client";
import { doc, onSnapshot } from "firebase/firestore";
import { ToastContainer, toast } from "react-toastify";
import {
  ArrowLeft,
  FileText,
  BarChart3,
  Building2,
  Calendar,
  Clock,
  Sparkles,
  Brain,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  PlayCircle,
  RotateCcw,
} from "lucide-react";
import { ThreeCircles } from "react-loader-spinner";

type Transcript = {
  role: "user" | "assistant";
  content: string;
};

type Interview = {
  id: string;
  userId: string;
  status: "incomplete" | "complete";
  interviewDuration: string;
  interviewDurationCompleted?: string;
  interviewDetails: {
    company: string;
    role: string;
    description: string;
    difficulty: string;
  };
  transcripts: Transcript[];
  createdAt?: any;
  analysis?: {
    mock_score: number;
    feedback: string;
    clarity: string;
    content_accuracy: string;
    soft_skills: string[];
    strengths: string[];
    weaknesses: string[];
    role_fit: {
      level: string;
      role_fit_score: number;
      reason: string;
    };
  };
  [key: string]: any;
};

const formatCreatedAt = (val: any) => {
  if (!val) return "-";
  if (typeof val === "string") return val;
  if (val?.seconds) return new Date(val.seconds * 1000).toLocaleString();
  const d = new Date(val);
  return isNaN(+d) ? "-" : d.toLocaleString();
};

const ProgressBar = ({ value }: { value: number }) => {
  const safe = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
      <div
        className="h-full bg-indigo-500 dark:bg-indigo-400 rounded-full transition-all"
        style={{ width: `${safe}%` }}
      />
    </div>
  );
};

const Badge = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-block text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
    {children}
  </span>
);

const AnalysisPage = () => {
  const { interviewId } = useParams<{ interviewId: string }>();
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);

  const [loading, setLoading] = useState(true);
  const [interview, setInterview] = useState<Interview | null>(null);

  useEffect(() => {
    if (!user) return; // handled below with login UI
    if (!interviewId) return;

    setLoading(true);
    const ref = doc(db, "interviews", interviewId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          toast.error("Interview not found.");
          setInterview(null);
          setLoading(false);
          return;
        }
        const data = snap.data() as any;
        const shaped: Interview = {
          id: snap.id,
          ...data,
          createdAt: data.createdAt?.seconds
            ? new Date(data.createdAt.seconds * 1000).toLocaleString()
            : data.createdAt ?? "-",
        };
        setInterview(shaped);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        toast.error("Failed to load analysis.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user, interviewId]);

  {
    /*
    const formatMessagesToTranscript = useCallback((messages: Message[]) => {
        const conversationMessages = messages.slice(2);
        return conversationMessages
          .map((msg) => {
            const speaker = msg.role === "assistant" ? "Interviewer" : "User";
            const thinkingTimeNote = msg.thinkingTime
              ? ` (Thinking time: ${msg.thinkingTime})`
              : "";
            return `${speaker}: ${msg.content}${thinkingTimeNote}`;
          })
          .join("\n");
      }, []);
      
     // Prepare analysis
          const analysisData = [
            {
              role: "system",
              content: `You are an expert interview analyst AI. Provide honest, constructive analysis based on the interview transcript and job details. Output must match this exact JSON schema:
  {
    "mock_score": number (0-100),
    "feedback": string (2-3 paragraphs),
    "clarity": string (1 paragraph),
    "content_accuracy": string (1 paragraph),
    "soft_skills": [string, string, string, string, string],
    "strengths": [string, string, string, string, string],
    "weaknesses": [string, string, string, string, string],
    "role_fit": {
      "level": "High|Medium|Low",
      "role_fit_score": number (0-100),
      "reason": string (1-2 sentences)
    }
  }`,
            },
            {
              role: "user",
              content: `Analyze this interview:
  
  Company: ${data.interviewDetails.company}
  Role: ${data.interviewDetails.role}
  Description: ${data.interviewDetails.description}
  Difficulty: ${data.interviewDetails.difficulty}
  Duration: ${data.interviewDuration} minutes
  Topics: ${data.interviewDetails.topics || "N/A"}
  
  Transcript:
  ${formatMessagesToTranscript(messages)}`,
            },
          ];
  
          // Get analysis
          const analysisResponse = await fetch("/api/analysis", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: analysisData }),
          });
  
          if (!analysisResponse.ok) throw new Error("Analysis failed");
  
          const analysisResult = await analysisResponse.json();
  
          // Save analysis
          await updateDoc(doc(db, "interviews", interviewId), {
            analysis: analysisResult.result,
          }); */
  }

  const score = interview?.analysis?.mock_score ?? null;
  const softSkills = interview?.analysis?.soft_skills ?? [];
  const strengths = interview?.analysis?.strengths ?? [];
  const weaknesses = interview?.analysis?.weaknesses ?? [];

  const strengthsWeaknessRows = useMemo(() => {
    const max = Math.max(strengths.length, weaknesses.length);
    return Array.from({ length: max }).map((_, idx) => ({
      left: strengths[idx] ?? "",
      right: weaknesses[idx] ?? "",
    }));
  }, [strengths, weaknesses]);

  // Login wall
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex items-center justify-center p-6">
        <ToastContainer />
        <div className="max-w-md w-full text-center">
          <h1 className="text-3xl font-bold mb-4">Analysis</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Please log in to view interview analysis.
          </p>
          <button
            onClick={() => router.push("/login")}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <ToastContainer />
      <header className="sticky top-0 z-10 backdrop-blur bg-white/60 dark:bg-gray-900/60 border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl md:text-2xl font-bold">
              Interview Analysis
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {interview?.status === "incomplete" ? (
              <button
                onClick={() => router.push(`/incomplete/${interview?.id}`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white"
              >
                <PlayCircle className="w-4 h-4" />
                Continue Interview
              </button>
            ) : (
              <button
                onClick={() => router.push(`/setup-interview`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <RotateCcw className="w-4 h-4" />
                Retake / New
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Loading state */}
        {loading && (
          <div className="w-full flex justify-center py-16">
            <ThreeCircles
              height={54}
              width={54}
              color="#6366f1"
              ariaLabel="loading"
            />
          </div>
        )}

        {!loading && interview && (
          <>
            {/* Top summary cards */}
            <section className="grid md:grid-cols-2 gap-4">
              {/* Score & Role Fit */}
              <div className="rounded-2xl bg-white dark:bg-gray-800 shadow p-5">
                <div className="flex items-center gap-2 mb-3">
                  <BarChart3 className="w-5 h-5 text-indigo-500" />
                  <h2 className="text-lg font-semibold">Overall Score & Fit</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="col-span-1 sm:col-span-1">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Score
                    </div>
                    <div className="text-3xl font-bold">
                      {typeof score === "number" ? score : "—"}
                    </div>
                    <div className="mt-2">
                      <ProgressBar
                        value={typeof score === "number" ? score : 0}
                      />
                    </div>
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Role Fit
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge>
                        {interview.analysis?.role_fit?.level ?? "—"}
                      </Badge>
                      <Badge>
                        Fit Score:{" "}
                        {interview.analysis?.role_fit?.role_fit_score ?? "—"}
                      </Badge>
                    </div>
                    <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
                      {interview.analysis?.role_fit?.reason ||
                        "No specific reasoning provided."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pre-Interview Details */}
              <div className="rounded-2xl bg-white dark:bg-gray-800 shadow p-5">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-5 h-5 text-indigo-500" />
                  <h2 className="text-lg font-semibold">
                    Pre-Interview Details
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-gray-500" />
                    <div className="text-sm">
                      <div className="text-gray-500 dark:text-gray-400">
                        Company
                      </div>
                      <div className="font-medium">
                        {interview.interviewDetails?.company || "—"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gray-500" />
                    <div className="text-sm">
                      <div className="text-gray-500 dark:text-gray-400">
                        Role
                      </div>
                      <div className="font-medium">
                        {interview.interviewDetails?.role || "—"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-500" />
                    <div className="text-sm">
                      <div className="text-gray-500 dark:text-gray-400">
                        Duration
                      </div>
                      <div className="font-medium">
                        {interview.status === "complete"
                          ? interview.interviewDurationCompleted ||
                            interview.interviewDuration
                          : interview.interviewDuration || "—"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <div className="text-sm">
                      <div className="text-gray-500 dark:text-gray-400">
                        Date & Time
                      </div>
                      <div className="font-medium">
                        {formatCreatedAt(interview.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-gray-500 dark:text-gray-400 text-sm mb-1">
                      Description
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {interview.interviewDetails?.description || "—"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-gray-500 dark:text-gray-400 text-sm mb-1">
                      Difficulty
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge>
                        {interview.interviewDetails?.difficulty || "—"}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Deep Analysis */}
            <section className="grid lg:grid-cols-3 gap-4">
              {/* Feedback & Metrics */}
              <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-gray-800 shadow p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Brain className="w-5 h-5 text-indigo-500" />
                  <h2 className="text-lg font-semibold">Detailed Analysis</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      Clarity
                    </div>
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      {interview.analysis?.clarity || "—"}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      Content Accuracy
                    </div>
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      {interview.analysis?.content_accuracy || "—"}
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      Feedback
                    </div>
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      {interview.analysis?.feedback || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Soft Skills
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {softSkills.length > 0 ? (
                      softSkills.map((s, idx) => <Badge key={idx}>{s}</Badge>)
                    ) : (
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        —
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Strengths & Weaknesses Matrix */}
              <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-gray-800 shadow p-5">
                <div className="flex items-center gap-2 mb-3">
                  <ThumbsUp className="w-5 h-5 text-green-500" />
                  <ThumbsDown className="w-5 h-5 text-rose-500" />
                  <h2 className="text-lg font-semibold">
                    Strengths & Weaknesses
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-separate border-spacing-y-2">
                    <thead>
                      <tr>
                        <th className="text-left px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-l-lg">
                          Strengths
                        </th>
                        <th className="text-left px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-r-lg">
                          Weaknesses
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {strengthsWeaknessRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-2 py-3 text-center text-gray-500 dark:text-gray-400"
                          >
                            No data
                          </td>
                        </tr>
                      ) : (
                        strengthsWeaknessRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="align-top px-2 py-2 bg-white dark:bg-gray-800 rounded-l-lg border border-gray-200 dark:border-gray-700">
                              {row.left || (
                                <span className="text-gray-500 dark:text-gray-400">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="align-top px-2 py-2 bg-white dark:bg-gray-800 rounded-r-lg border border-gray-200 dark:border-gray-700">
                              {row.right || (
                                <span className="text-gray-500 dark:text-gray-400">
                                  —
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Transcripts */}
            <section className="rounded-2xl bg-white dark:bg-gray-800 shadow p-5">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-semibold">Transcripts</h2>
              </div>

              {!interview.transcripts || interview.transcripts.length === 0 ? (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  No transcript yet.
                </div>
              ) : (
                <div className="max-h-[60vh] overflow-auto pr-1 space-y-3">
                  {interview.transcripts.map((t, idx) => {
                    const isUser = t.role === "user";
                    return (
                      <div
                        key={idx}
                        className={`flex ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={[
                            "max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow",
                            isUser
                              ? "bg-indigo-600 text-white rounded-br-sm"
                              : "bg-gray-100 dark:bg-gray-700 dark:text-gray-100 text-gray-900 rounded-bl-sm",
                          ].join(" ")}
                        >
                          <div className="text-xs opacity-80 mb-1">
                            {isUser ? "You" : "AI"}
                          </div>
                          <div className="text-sm whitespace-pre-wrap leading-relaxed">
                            {t.content}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default AnalysisPage;
