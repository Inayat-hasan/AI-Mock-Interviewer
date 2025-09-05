"use client";

import { db } from "@/firebase/client";
import { RootState } from "@/redux/store";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import {
  LogIn,
  PlayCircle,
  Search,
  Filter,
  ArrowUpDown,
  Calendar,
  Building2,
  Clock,
  FileText,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast, ToastContainer } from "react-toastify";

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
  // Handles Firestore Timestamp, string, or undefined gracefully
  if (!val) return "-";
  if (typeof val === "string") return val;
  if (val?.seconds) return new Date(val.seconds * 1000).toLocaleString();
  try {
    const d = new Date(val);
    return isNaN(+d) ? "-" : d.toLocaleString();
  } catch {
    return "-";
  }
};

const AllInterviews = () => {
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);

  const [fetching, setFetching] = useState(true);
  const [allInterviews, setAllInterviews] = useState<Interview[]>([]);
  const [tab, setTab] = useState<"all" | "complete" | "incomplete">("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<
    "date_desc" | "date_asc" | "score_desc" | "duration_desc"
  >("date_desc");

  useEffect(() => {
    if (!user) return;
    setFetching(true);

    const q = query(
      collection(db, "interviews"),
      where("userId", "==", user.uid)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: Interview[] = snap.docs.map((doc) => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.seconds
              ? new Date(data.createdAt.seconds * 1000).toLocaleString()
              : data.createdAt ?? "-",
          };
        });
        setAllInterviews(items);
        setFetching(false);
      },
      (err) => {
        console.error(err);
        toast.error("Failed to load interviews.");
        setFetching(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const filtered = useMemo(() => {
    let list = [...allInterviews];

    if (tab !== "all") {
      list = list.filter((i) => i.status === tab);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((i) => {
        const { company, role, description, difficulty } =
          i.interviewDetails || {};
        return (
          i.id.toLowerCase().includes(q) ||
          (company || "").toLowerCase().includes(q) ||
          (role || "").toLowerCase().includes(q) ||
          (description || "").toLowerCase().includes(q) ||
          (difficulty || "").toLowerCase().includes(q)
        );
      });
    }

    switch (sort) {
      case "date_desc":
        list.sort((a, b) => {
          const da = new Date(a.createdAt || 0).getTime();
          const db = new Date(b.createdAt || 0).getTime();
          return db - da;
        });
        break;
      case "date_asc":
        list.sort((a, b) => {
          const da = new Date(a.createdAt || 0).getTime();
          const db = new Date(b.createdAt || 0).getTime();
          return da - db;
        });
        break;
      case "score_desc":
        list.sort(
          (a, b) =>
            (b.analysis?.mock_score || -1) - (a.analysis?.mock_score || -1)
        );
        break;
      case "duration_desc":
        // assumes interviewDuration like "30 min" or "45m"; parse leading number
        const parseNum = (s?: string) => (s ? parseInt(s, 10) || 0 : 0);
        list.sort(
          (a, b) =>
            parseNum(b.interviewDuration) - parseNum(a.interviewDuration)
        );
        break;
    }

    return list;
  }, [allInterviews, tab, search, sort]);

  const completedCount = allInterviews.filter(
    (i) => i.status === "complete"
  ).length;
  const incompleteCount = allInterviews.filter(
    (i) => i.status === "incomplete"
  ).length;

  const handleNewInterview = () => router.push("/setup-interview");

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <ToastContainer />
        <h1 className="text-3xl font-bold mb-6 text-center">All Interviews</h1>
        <button
          onClick={() => router.push("/login")}
          className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-md"
        >
          <LogIn className="w-5 h-5" />
          Login to View
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <ToastContainer />
      {/* Header / Actions */}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">All Interviews</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Browse, filter, and resume your interviews. View detailed analysis
              for completed ones.
            </p>
          </div>
          <button
            onClick={handleNewInterview}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 shadow"
          >
            <PlayCircle className="w-5 h-5" />
            Start New Interview
          </button>
        </div>

        {/* Controls */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 shadow px-3 py-2">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, company, description…"
              className="w-full bg-transparent outline-none text-sm placeholder:text-gray-500"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 shadow px-3 py-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <div className="flex gap-2">
              {(["all", "complete", "incomplete"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={[
                    "px-3 py-1 rounded-lg text-xs font-medium transition",
                    tab === t
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
                  ].join(" ")}
                >
                  {t === "all" && "All"}
                  {t === "complete" && `Completed (${completedCount})`}
                  {t === "incomplete" && `Incomplete (${incompleteCount})`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 shadow px-3 py-2">
            <ArrowUpDown className="w-4 h-4 text-gray-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as any)}
              className="w-full bg-transparent text-sm outline-none"
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="score_desc">Highest score</option>
              <option value="duration_desc">Longest duration</option>
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="mt-6">
          {fetching ? (
            // Skeletons
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white dark:bg-gray-800 shadow p-4 animate-pulse"
                >
                  <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded mb-3" />
                  <div className="h-3 w-2/3 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                  <div className="h-3 w-1/3 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
                  <div className="flex gap-2">
                    <div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-8 w-28 bg-gray-200 dark:bg-gray-700 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-gray-800 shadow p-8 text-center">
              <p className="text-gray-600 dark:text-gray-400">
                No interviews found.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setTab("all");
                  setSort("date_desc");
                }}
                className="mt-4 inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                <RefreshCw className="w-4 h-4" />
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((i) => {
                const isComplete = i.status === "complete";
                const dateStr = formatCreatedAt(i.createdAt);
                const score = i.analysis?.mock_score;
                return (
                  <div
                    key={i.id}
                    className="group rounded-2xl bg-white dark:bg-gray-800 shadow p-5 flex flex-col justify-between border border-transparent hover:border-indigo-200 dark:hover:border-indigo-700 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold">
                            {i.interviewDetails?.role || "Role"}
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                            <Building2 className="w-4 h-4" />
                            <span>{i.interviewDetails?.company || "—"}</span>
                          </div>
                        </div>
                        <span
                          className={[
                            "px-2 py-0.5 rounded-full text-xs font-medium",
                            isComplete
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
                          ].join(" ")}
                        >
                          {isComplete ? "Completed" : "Incomplete"}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 text-sm">
                        <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                          <Calendar className="w-4 h-4" />
                          <span>{dateStr}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                          <Clock className="w-4 h-4" />
                          <span>
                            Duration:{" "}
                            {isComplete
                              ? i.interviewDurationCompleted ||
                                i.interviewDuration
                              : i.interviewDuration}
                          </span>
                        </div>
                        {isComplete ? (
                          <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                            <FileText className="w-4 h-4" />
                            <span>
                              Score:{" "}
                              <span className="font-semibold">
                                {typeof score === "number" ? score : "—"}
                              </span>
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                            <FileText className="w-4 h-4" />
                            <span>
                              Difficulty:{" "}
                              {i.interviewDetails?.difficulty || "—"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {isComplete ? (
                        <button
                          onClick={() => router.push(`/analysis/${i.id}`)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                          <FileText className="w-4 h-4" />
                          View Analysis
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            router.push(`/incomplete-interview/${i.id}`)
                          }
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                        >
                          <PlayCircle className="w-4 h-4" />
                          Continue Interview
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => router.push(`/setup-interview`)}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
                        title="Start a fresh one"
                      >
                        <PlayCircle className="w-4 h-4" />
                        New
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer counts */}
        <div className="mt-8 text-xs text-gray-600 dark:text-gray-400">
          Showing {filtered.length} of {allInterviews.length} interview
          {allInterviews.length === 1 ? "" : "s"} • Completed: {completedCount}{" "}
          • Incomplete: {incompleteCount}
        </div>
      </div>
    </div>
  );
};

export default AllInterviews;
