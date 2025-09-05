"use client";
import { RootState } from "@/redux/store";
import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import { ThreeCircles } from "react-loader-spinner";
import { useSelector } from "react-redux";
import { toast, ToastContainer } from "react-toastify";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/firebase/client";
import { PlayCircle, BarChart3, LogIn, Building2, Clock } from "lucide-react";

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

const Home = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const { user } = useSelector((state: RootState) => state.auth);
  const [completeInterviews, setCompleteInterviews] = useState<Interview[]>([]);
  const [incompleteInterviews, setIncompleteInterviews] = useState<Interview[]>(
    []
  );

  useEffect(() => {
    if (!user) return;

    setFetching(true);
    const q = query(
      collection(db, "interviews"),
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const interviews = querySnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.seconds
              ? new Date(data.createdAt.seconds * 1000).toLocaleString()
              : "-",
          } as Interview;
        });

        setCompleteInterviews(
          interviews
            .filter((i) => i.status === "complete")
            .sort(
              (a, b) =>
                (b.analysis?.mock_score || 0) - (a.analysis?.mock_score || 0)
            )
            .slice(0, 5)
        );

        setIncompleteInterviews(
          interviews
            .filter((i) => i.status === "incomplete")
            .sort((a, b) =>
              b.createdAt && a.createdAt
                ? new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
                : 0
            )
            .slice(0, 5)
        );

        setFetching(false);
      },
      (error) => {
        console.error("Error fetching interviews:", error);
        toast.error("Failed to load interviews.");
        setFetching(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleStartInterview = () => {
    setLoading(true);
    router.push("/setup-interview");
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <ToastContainer />
        <h1 className="text-3xl font-bold mb-6 text-center">
          Your Path To Interview Success
        </h1>
        <button
          onClick={() => router.push("/login")}
          className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-md"
        >
          <LogIn className="w-5 h-5" />
          Login to Start
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 text-gray-900 dark:text-gray-100">
      <ToastContainer />
      <h1 className="text-3xl font-bold mb-8 text-center">
        Your Path To Interview Success
      </h1>

      {/* Practice Card */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 shadow">
          <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-indigo-500" />
            Practice with AI Mock Interviews
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            Prepare for interviews with our AI interviewer and get detailed
            performance feedback to dramatically increase your chances of
            success.
          </p>
          {loading ? (
            <ThreeCircles
              height={40}
              width={40}
              color="#6366f1"
              ariaLabel="loading"
            />
          ) : (
            <button
              onClick={() => {
                setLoading(true);
                router.push("/setup-interview");
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
            >
              Start a New Mock Interview
            </button>
          )}
        </div>

        {/* Performance Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 shadow">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-500" />
            Your Interview Performance
          </h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <span className="block text-lg font-bold">
                {completeInterviews.length}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Completed
              </span>
            </div>
            <div>
              <span className="block text-lg font-bold">
                {incompleteInterviews.length}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Incomplete
              </span>
            </div>
            <div>
              <span className="block text-lg font-bold">
                {completeInterviews.length === 0
                  ? 0
                  : Math.round(
                      completeInterviews.reduce(
                        (acc, i) => acc + (i.analysis?.mock_score || 0),
                        0
                      ) / completeInterviews.length
                    )}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Avg. Score
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Completed Interviews Table */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold mb-3">
          Mock Interviews Completed
        </h3>
        <div className="overflow-x-auto rounded-2xl shadow bg-white dark:bg-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700 text-left">
              <tr>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Date & Time</th>
                <th className="px-4 py-2">Score</th>
                <th className="px-4 py-2">Analysis</th>
              </tr>
            </thead>
            <tbody>
              {completeInterviews.map((i, idx) => (
                <tr
                  key={idx}
                  className="border-t border-gray-200 dark:border-gray-700"
                >
                  <td className="px-4 py-2">{i.interviewDetails.role}</td>
                  <td className="px-4 py-2">{i.createdAt}</td>
                  <td className="px-4 py-2">{i.analysis?.mock_score}</td>
                  <td
                    className="px-4 py-2 text-indigo-500 cursor-pointer"
                    onClick={() => router.push(`/analysis/${i.id}`)}
                  >
                    View
                  </td>
                </tr>
              ))}
              {completeInterviews.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-6 text-center text-gray-500 dark:text-gray-400"
                  >
                    No completed interviews yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Incomplete Interviews Table */}
      <div>
        <h3 className="text-xl font-semibold mb-3">
          Mock Interviews Incomplete
        </h3>
        <div className="overflow-x-auto rounded-2xl shadow bg-white dark:bg-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700 text-left">
              <tr>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Company</th>
                <th className="px-4 py-2">Duration</th>
                <th className="px-4 py-2">Date & Time</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {incompleteInterviews.map((i, idx) => (
                <tr
                  key={idx}
                  className="border-t border-gray-200 dark:border-gray-700"
                >
                  <td className="px-4 py-2">{i.interviewDetails.role}</td>
                  <td className="px-4 py-2 flex items-center gap-1">
                    <Building2 className="w-4 h-4 text-gray-500" />
                    {i.interviewDetails.company}
                  </td>
                  <td className="px-4 py-2 flex items-center gap-1">
                    <Clock className="w-4 h-4 text-gray-500" />
                    {i.interviewDuration}
                  </td>
                  <td className="px-4 py-2">{i.createdAt}</td>
                  <td
                    className="px-4 py-2 text-indigo-500 cursor-pointer"
                    onClick={() => router.push(`/incomplete-interview/${i.id}`)}
                  >
                    Continue
                  </td>
                </tr>
              ))}
              {incompleteInterviews.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-gray-500 dark:text-gray-400"
                  >
                    No incomplete interviews.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Home;
