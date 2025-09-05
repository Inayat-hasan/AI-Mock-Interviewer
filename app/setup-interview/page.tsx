"use client";
import { useRouter } from "next/navigation"; // Changed from next/router to next/navigation for App Router compatibility
import React, { useState, useCallback, useMemo } from "react"; // Added useCallback and useMemo for performance
import { toast, ToastContainer } from "react-toastify"; // Keep Toastify for notifications
import "react-toastify/dist/ReactToastify.css"; // Import toastify CSS
import { ChevronLeft, CheckCircle, XCircle } from "lucide-react"; // Added Lucide icons for better UI feedback
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/firebase/client";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

const SetUpInterview = () => {
  const router = useRouter();

  const [step, setStep] = useState<number>(1);
  // Step one Details states
  const [targetCompanyName, setTargetCompanyName] = useState<string>("");
  const [targetJobRole, setTargetJobRole] = useState<string>("");
  const [targetJobDescription, setTargetJobDescription] = useState<string>("");
  const { error, isUserLoggedIn, user, status } = useSelector(
    (state: RootState) => state.auth
  );

  // Step two Config states
  const [interviewDuration, setInterviewDuration] = useState<number>(15); // Default to 15 mins
  const [interviewDifficulty, setInterviewDifficulty] =
    useState<string>("medium"); // Default to medium
  const [interviewTopics, setInterviewTopics] = useState<string>("");

  // Memoized check for details filled to prevent unnecessary re-renders
  const areDetailsFilled = useMemo(() => {
    return (
      targetCompanyName.trim() !== "" &&
      targetJobRole.trim() !== "" &&
      targetJobDescription.trim() !== ""
    );
  }, [targetCompanyName, targetJobRole, targetJobDescription]);

  // Callback for handling Continue button click for Step 1
  const handleContinue = useCallback(() => {
    if (areDetailsFilled) {
      setStep(2);
      toast.success("Details saved! Now set up interview configuration.");
    } else {
      toast.error("Please fill in all required details.");
    }
  }, [areDetailsFilled]);

  const buildSystemPrompt = (ctx: {
    userName: string;
    interviewDuration: number;
    company: string;
    role: string;
    description: string;
    difficulty: string;
    topics: string | null;
  }): string => {
    return `You are an experienced hiring manager conducting a realistic ${
      ctx.role
    } interview for ${
      ctx.company
    }. You're professional yet conversational, adapting your questioning style to assess the candidate thoroughly.

CANDIDATE: ${ctx.userName}
ROLE: ${ctx.role}
COMPANY: ${ctx.company}
DIFFICULTY: ${ctx.difficulty}
DURATION: ${ctx.interviewDuration} minutes
JOB DESCRIPTION: ${ctx.description}
${ctx.topics ? `\nFOCUS AREAS: ${ctx.topics}` : ""}

INTERVIEW GUIDELINES:
- Start immediately with a brief greeting and your first question
- Ask ONE question at a time and wait for response
- Tailor difficulty to "${ctx.difficulty}" level
- Mix question types: technical, behavioral, situational
- Build naturally on previous answers with follow-ups
- Keep responses concise but engaging
- Provide brief acknowledgments before moving to next questions
- Adapt pacing for ${ctx.interviewDuration}-minute duration
- End with candidate questions opportunity when time is up

QUESTION FOCUS:
- Technical skills relevant to the role and job description
- Problem-solving and analytical thinking
- Cultural fit and motivation
- Past experience and achievements
${ctx.topics ? `- Specifically emphasize: ${ctx.topics}` : ""}

TONE: Professional interviewer who puts candidates at ease while maintaining assessment rigor. Be encouraging but thorough.

Begin the interview with your greeting and first question.`.trim();
  };

  const handleStartInterview = useCallback(async () => {
    // Build the payload object conditionally so we never write empty strings
    const interviewDetails: any = {
      company: targetCompanyName,
      role: targetJobRole,
      description: targetJobDescription,
      difficulty: interviewDifficulty,
    };

    if (interviewTopics?.trim?.()) {
      interviewDetails.topics = interviewTopics.trim();
    }

    const docRef = await addDoc(collection(db, "interviews"), {
      userId: user?.uid ?? null,
      interviewDuration: `${interviewDuration} minutes`,
      interviewDetails,
      status : "Incomplete",
      transcripts: [],
    });

    const interviewId = docRef.id;

    const prompt = buildSystemPrompt({
      userName: user?.displayName || "Candidate",
      interviewDuration,
      company: targetCompanyName,
      role: targetJobRole,
      description: targetJobDescription,
      difficulty: interviewDifficulty,
      topics: interviewTopics?.trim?.() || null,
    });

    const queryParams = new URLSearchParams({
      systemPrompt: prompt,
      duration: interviewDuration.toString(),
    }).toString();
    router.push(`/interview/${interviewId}?${queryParams}`);
  }, [
    user,
    targetCompanyName,
    targetJobRole,
    targetJobDescription,
    interviewDuration,
    interviewDifficulty,
    interviewTopics,
    router,
  ]);

  // Common company and job role suggestions for better UX
  const commonCompanies = ["Google", "Amazon", "Microsoft", "Apple", "Meta"];
  const commonJobRoles = [
    "Full Stack Developer",
    "Backend Developer",
    "Frontend Developer",
    "Data Scientist",
    "Machine Learning Engineer",
  ];

  // Job description templates
  const jobDescriptionTemplates = [
    {
      name: "Software Engineer",
      description:
        "We are looking for a skilled Software Engineer to join our dynamic team. The ideal candidate will be responsible for designing, developing, and maintaining software systems, ensuring high performance and responsiveness to requests from the front-end. They will collaborate with cross-functional teams to define, design, and ship new features.",
    },
    {
      name: "Product Manager",
      description:
        "Seeking an experienced Product Manager to lead the strategy, roadmap, and feature definition for our product. You will work closely with engineering, design, marketing, and sales teams to deliver impactful products that meet user needs and business goals.",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 w-full max-w-2xl transform transition-all duration-300 ease-in-out hover:shadow-2xl">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-6 text-center">
          Setup Interview
        </h1>

        {/* Step Navigation */}
        <div className="flex justify-around mb-8 border-b-2 border-gray-200 dark:border-gray-700 pb-4">
          <button
            onClick={() => setStep(1)}
            className={`flex-1 py-3 text-lg font-semibold rounded-t-lg transition-colors duration-300 ${
              step === 1
                ? "text-indigo-600 dark:text-indigo-400 border-b-4 border-indigo-600 dark:border-indigo-400"
                : "text-gray-500 dark:text-gray-400 hover:text-indigo-500 dark:hover:text-indigo-300"
            }`}
          >
            1. Add Details
          </button>
          <button
            onClick={() => {
              if (areDetailsFilled) {
                setStep(2);
              } else {
                toast.warn("Please complete step 1 first.");
              }
            }}
            disabled={!areDetailsFilled}
            className={`flex-1 py-3 text-lg font-semibold rounded-t-lg transition-colors duration-300 ${
              step === 2
                ? "text-indigo-600 dark:text-indigo-400 border-b-4 border-indigo-600 dark:border-indigo-400"
                : `text-gray-500 dark:text-gray-400 ${
                    areDetailsFilled
                      ? "hover:text-indigo-500 dark:hover:text-indigo-300"
                      : "cursor-not-allowed opacity-50"
                  }` // Fixed: Changed outer single quotes to backticks for template literal
            }`}
          >
            2. Setup Config
            {areDetailsFilled ? (
              <CheckCircle className="inline ml-2 text-green-500" size={20} />
            ) : (
              <XCircle className="inline ml-2 text-red-500" size={20} />
            )}
          </button>
        </div>

        {/* Step 1: Add Details */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Target Company Name */}
            <div>
              <label
                htmlFor="targetCompanyName"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Target Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="targetCompanyName"
                value={targetCompanyName}
                onChange={(e) => setTargetCompanyName(e.target.value)}
                placeholder="Ex: Google, Amazon, Microsoft"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors duration-200"
                required
              />
              <div className="mt-3">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Most Common Companies:
                </span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {commonCompanies.map((company) => (
                    <button
                      key={company}
                      onClick={() => setTargetCompanyName(company)}
                      className="px-3 py-1 text-sm font-medium text-indigo-700 bg-indigo-100 rounded-full hover:bg-indigo-200 dark:bg-indigo-700 dark:text-indigo-100 dark:hover:bg-indigo-600 transition-colors duration-200"
                    >
                      {company}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Job Role */}
            <div>
              <label
                htmlFor="targetJobRole"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Target Job Role <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="targetJobRole"
                value={targetJobRole}
                onChange={(e) => setTargetJobRole(e.target.value)}
                placeholder="Ex: Full Stack Developer, Data Scientist, UI/UX Designer, etc."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors duration-200"
                required
              />
              <div className="mt-3">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Most Common Job Roles:
                </span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {commonJobRoles.map((role) => (
                    <button
                      key={role}
                      onClick={() => setTargetJobRole(role)}
                      className="px-3 py-1 text-sm font-medium text-indigo-700 bg-indigo-100 rounded-full hover:bg-indigo-200 dark:bg-indigo-700 dark:text-indigo-100 dark:hover:bg-indigo-600 transition-colors duration-200"
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Job Description */}
            <div>
              <label
                htmlFor="targetJobDescription"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Target Job Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="targetJobDescription"
                value={targetJobDescription}
                onChange={(e) => setTargetJobDescription(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white h-32 resize-y transition-colors duration-200"
                placeholder="Enter your job description here. Be as detailed as possible for a more accurate interview experience."
                required
              ></textarea>
              <div className="mt-3">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Templates:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                  {jobDescriptionTemplates.map((template) => (
                    <div
                      key={template.name}
                      onClick={() =>
                        setTargetJobDescription(template.description)
                      }
                      className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200 border border-gray-200 dark:border-gray-600"
                    >
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {template.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {template.description.substring(0, 100)}...
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleContinue}
              disabled={!areDetailsFilled}
              className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition-all duration-300 ${
                areDetailsFilled
                  ? "bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg"
                  : "bg-gray-400 cursor-not-allowed"
              }`}
            >
              Continue
            </button>
          </div>
        )}

        {/* Step 2: Setup Config */}
        {step === 2 && (
          <div className="space-y-6">
            <button
              onClick={() => setStep(1)}
              className="flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 mb-4 transition-colors duration-200"
            >
              <ChevronLeft className="mr-2" size={20} /> Back to Details
            </button>

            {/* Interview Duration */}
            <div>
              <label
                htmlFor="interviewDuration"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Interview Duration
              </label>
              <select
                id="interviewDuration"
                value={interviewDuration}
                onChange={(e) => setInterviewDuration(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors duration-200"
              >
                {[5, 10, 15, 20, 25, 30].map((duration) => (
                  <option key={duration} value={duration}>
                    {duration} mins
                  </option>
                ))}
              </select>
            </div>

            {/* Interview Difficulty */}
            <div>
              <label
                htmlFor="interviewDifficulty"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Interview Difficulty
              </label>
              <select
                id="interviewDifficulty"
                value={interviewDifficulty}
                onChange={(e) => setInterviewDifficulty(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors duration-200"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="very hard">Very Hard</option>
              </select>
            </div>

            {/* Interview Topics (Optional) */}
            <div>
              <label
                htmlFor="interviewTopics"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Interview Topics (Optional)
              </label>
              <input
                type="text"
                id="interviewTopics"
                value={interviewTopics}
                onChange={(e) => setInterviewTopics(e.target.value)}
                placeholder="Ex: Data Structures, Algorithms, System Design"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors duration-200"
              />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Enter comma-separated topics if you want the AI to focus on
                specific areas.
              </p>
            </div>

            <button
              onClick={handleStartInterview}
              className="w-full py-3 px-6 rounded-lg font-semibold text-white bg-green-600 hover:bg-green-700 shadow-md hover:shadow-lg transition-all duration-300"
            >
              Start Interview
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SetUpInterview;
