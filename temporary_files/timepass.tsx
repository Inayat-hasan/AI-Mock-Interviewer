"use client";
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  doc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/firebase/client";
import { RootState } from "@/redux/store";
import { useSelector } from "react-redux";

interface Transcript {
  role: "system" | "user" | "assistant";
  content: string;
  thinkingTime?: string;
}

interface SpeechSupportStatus {
  recognition: boolean;
  synthesis: boolean;
  overall: boolean;
}

type InitializationStatus =
  | "checking"
  | "supported"
  | "not-supported"
  | "ready";

export default function Interview() {
  // Route parameters and navigation
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const interviewId = params?.interviewId as string;

  // Redux state
  const { user } = useSelector((state: RootState) => state.auth);

  // Interview configuration from URL
  const [systemPrompt, setSystemPrompt] = useState<string | null>(null);
  const [interviewDurationMinutes, setInterviewDurationMinutes] =
    useState<number>(0);
  const [urlProcessed, setUrlProcessed] = useState(false);

  // Initialization and support detection
  const [initStatus, setInitStatus] =
    useState<InitializationStatus>("checking");
  const [speechSupport, setSpeechSupport] = useState<SpeechSupportStatus>({
    recognition: false,
    synthesis: false,
    overall: false,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Speech synthesis setup
  const [selectedVoice, setSelectedVoice] =
    useState<SpeechSynthesisVoice | null>(null);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  // Speech recognition setup
  const speechRecognitionRef = useRef<any>(null);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Interview state
  const [conversationHistory, setConversationHistory] = useState<Transcript[]>(
    []
  );
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [isInterviewCompleted, setIsInterviewCompleted] = useState(false);

  // Interview timing
  const [interviewStartTime, setInterviewStartTime] = useState<number | null>(
    null
  );
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<
    number | null
  >(null);
  const [thinkingTimeSeconds, setThinkingTimeSeconds] = useState<number>(0);
  const [isUserThinking, setIsUserThinking] = useState(false);
  const [currentQuestionThinkingTime, setCurrentQuestionThinkingTime] =
    useState<number>(0);

  // Speech states
  const [isAssistantSpeaking, setIsAssistantSpeaking] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isProcessingResponse, setIsProcessingResponse] = useState(false);
  const [currentAssistantText, setCurrentAssistantText] = useState("");
  const [currentUserAnswer, setCurrentUserAnswer] = useState("");
  const [interimSpeechText, setInterimSpeechText] = useState("");

  // UI states
  const [showInstructionModal, setShowInstructionModal] = useState(false);
  const [userAcceptedInstructions, setUserAcceptedInstructions] =
    useState(false);
  const [isStartingInterview, setIsStartingInterview] = useState(false);

  // Refs for stable references
  const isUserSpeakingRef = useRef(isUserSpeaking);
  const currentUserAnswerRef = useRef(currentUserAnswer);
  const isInterviewCompletedRef = useRef(isInterviewCompleted);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const interviewTimerRef = useRef<NodeJS.Timeout | null>(null);
  const thinkingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Update refs without causing re-renders
  isUserSpeakingRef.current = isUserSpeaking;
  currentUserAnswerRef.current = currentUserAnswer;
  isInterviewCompletedRef.current = isInterviewCompleted;

  // Utility functions
  const formatTime = useCallback((seconds: number | null) => {
    if (seconds === null) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, []);

  const getCompletedDuration = useCallback((): string => {
    if (!interviewStartTime) return "00:00";
    const now = Date.now();
    const elapsedMs = now - interviewStartTime;
    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}`;
  }, [interviewStartTime]);

  // Speech recognition event handlers - optimized with stable references
  const handleSpeechRecognitionResult = useCallback((event: any) => {
    let finalText = currentUserAnswerRef.current;
    let interimText = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText += transcript + " ";
      } else {
        interimText += transcript;
      }
    }

    setCurrentUserAnswer(finalText);
    setInterimSpeechText(interimText);
  }, []);

  const stopUserSpeaking = useCallback(() => {
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (e) {}
    }
    setIsUserSpeaking(false);
  }, []);

  const handleSpeechRecognitionError = useCallback(
    (event: any) => {
      console.error("Speech recognition error:", event.error);

      if (event.error === "not-allowed" || event.error === "audio-capture") {
        setErrorMessage(
          "Microphone access denied. Please allow microphone access and refresh the page."
        );
        stopUserSpeaking();
        toast.error("Microphone access denied");
      } else if (isUserSpeakingRef.current && event.error !== "aborted") {
        setTimeout(() => {
          if (isUserSpeakingRef.current && speechRecognitionRef.current) {
            try {
              speechRecognitionRef.current.start();
            } catch (err) {
              console.error("Failed to restart recognition:", err);
            }
          }
        }, 100);
      }
    },
    [stopUserSpeaking]
  );

  const handleSpeechRecognitionEnd = useCallback(() => {
    if (isUserSpeakingRef.current && !isInterviewCompletedRef.current) {
      try {
        speechRecognitionRef.current?.start();
      } catch (err) {
        console.error("Failed to restart recognition on end:", err);
      }
    }
  }, []);

  // Initialize speech features - optimized
  useEffect(() => {
    if (!urlProcessed || initStatus !== "checking") return;

    let mounted = true;

    const initializeSpeechFeatures = async () => {
      try {
        const SpeechRecognition =
          (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition;
        const recognitionSupported = !!SpeechRecognition;
        const synthesisSupported = "speechSynthesis" in window;
        const overallSupported = recognitionSupported && synthesisSupported;

        if (mounted) {
          setSpeechSupport({
            recognition: recognitionSupported,
            synthesis: synthesisSupported,
            overall: overallSupported,
          });
        }

        if (!overallSupported) {
          if (mounted) {
            setErrorMessage(
              `Speech features not supported: ${
                !recognitionSupported ? "Recognition" : ""
              } ${!synthesisSupported ? "Synthesis" : ""}`
            );
            setInitStatus("not-supported");
          }
          return;
        }

        if (recognitionSupported && mounted) {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = "en-US";
          recognition.onresult = handleSpeechRecognitionResult;
          recognition.onerror = handleSpeechRecognitionError;
          recognition.onend = handleSpeechRecognitionEnd;
          speechRecognitionRef.current = recognition;
        }

        if (synthesisSupported && mounted) {
          const loadVoices = () => {
            if (!mounted) return;
            const voices = window.speechSynthesis.getVoices();
            if (voices.length > 0) {
              const preferredVoice =
                voices.find((v) => v.name === "Google US English") ||
                voices.find((v) => v.lang.startsWith("en-US")) ||
                voices.find((v) => v.lang.startsWith("en")) ||
                voices[0];
              if (preferredVoice) {
                setSelectedVoice(preferredVoice);
                setVoicesLoaded(true);
              }
            }
          };

          loadVoices();
          window.speechSynthesis.onvoiceschanged = loadVoices;

          // Fallback timer for voice loading
          const voiceCheckInterval = setInterval(() => {
            if (window.speechSynthesis.getVoices().length > 0) {
              loadVoices();
              clearInterval(voiceCheckInterval);
            }
          }, 100);
          setTimeout(() => clearInterval(voiceCheckInterval), 3000);
        }

        if (mounted) setInitStatus("supported");
      } catch (error) {
        console.error("Error initializing speech features:", error);
        if (mounted) {
          setErrorMessage("Failed to initialize speech features");
          setInitStatus("not-supported");
        }
      }
    };

    initializeSpeechFeatures();

    return () => {
      mounted = false;
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (e) {}
      }
      window.speechSynthesis.cancel();
    };
  }, [
    urlProcessed,
    initStatus,
    handleSpeechRecognitionResult,
    handleSpeechRecognitionError,
    handleSpeechRecognitionEnd,
  ]);

  // Check if ready to show instruction modal
  useEffect(() => {
    if (
      initStatus === "supported" &&
      speechSupport.overall &&
      selectedVoice &&
      voicesLoaded &&
      user &&
      urlProcessed &&
      !userAcceptedInstructions &&
      !showInstructionModal
    ) {
      setShowInstructionModal(true);
      setInitStatus("ready");
    }
  }, [
    initStatus,
    speechSupport.overall,
    selectedVoice,
    voicesLoaded,
    user,
    urlProcessed,
    userAcceptedInstructions,
    showInstructionModal,
  ]);

  // Optimized timer effects
  useEffect(() => {
    if (
      !isInterviewActive ||
      isInterviewCompleted ||
      timeRemainingSeconds === null
    ) {
      if (interviewTimerRef.current) {
        clearInterval(interviewTimerRef.current);
        interviewTimerRef.current = null;
      }
      return;
    }

    interviewTimerRef.current = setInterval(() => {
      if (!isProcessingResponse) {
        setTimeRemainingSeconds((prevTime) => {
          if (prevTime !== null && prevTime > 1) return prevTime - 1;
          // Handle interview end in next tick to avoid state update during render
          setTimeout(() => {
            if (!isInterviewCompletedRef.current) {
              handleInterviewEnd();
            }
          }, 0);
          return 0;
        });
      }
    }, 1000);

    return () => {
      if (interviewTimerRef.current) {
        clearInterval(interviewTimerRef.current);
        interviewTimerRef.current = null;
      }
    };
  }, [
    isInterviewActive,
    isInterviewCompleted,
    timeRemainingSeconds,
    isProcessingResponse,
  ]);

  useEffect(() => {
    if (!isUserThinking) {
      if (thinkingTimerRef.current) {
        clearInterval(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
      return;
    }

    thinkingTimerRef.current = setInterval(() => {
      setThinkingTimeSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      if (thinkingTimerRef.current) {
        clearInterval(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
    };
  }, [isUserThinking]);

  // Auto-scroll messages - optimized
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversationHistory.length]);

  // Prevent accidental page refresh - optimized
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        isInterviewActive &&
        !isInterviewCompleted &&
        conversationHistory.length > 0
      ) {
        e.preventDefault();
        e.returnValue =
          "Are you sure you want to leave? Your interview progress will be lost.";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isInterviewActive, isInterviewCompleted, conversationHistory.length]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (interviewTimerRef.current) clearInterval(interviewTimerRef.current);
      if (thinkingTimerRef.current) clearInterval(thinkingTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (e) {}
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  // Process URL parameters and replace URL FIRST
  useEffect(() => {
    if (urlProcessed) return;

    const prompt = searchParams.get("systemPrompt");
    const duration = searchParams.get("duration");

    if (prompt && duration) {
      setSystemPrompt(prompt);
      setInterviewDurationMinutes(parseInt(duration, 10));
      setUrlProcessed(true);
      // Replace URL to clean it up
      router.replace(`/interview/${interviewId}`);
    } else if (!prompt || !duration) {
      setErrorMessage("Missing interview configuration");
      setInitStatus("not-supported");
    }
  }, [searchParams, interviewId, router, urlProcessed]);

  // Timer functions - optimized
  const startThinkingTimer = useCallback(() => {
    setIsUserThinking(true);
    setThinkingTimeSeconds(0);
  }, []);

  const stopThinkingTimer = useCallback(() => {
    const finalThinkingTime = thinkingTimeSeconds;
    setIsUserThinking(false);
    setCurrentQuestionThinkingTime(finalThinkingTime);
    setThinkingTimeSeconds(0);
    return finalThinkingTime;
  }, [thinkingTimeSeconds]);

  // Speech synthesis functions - optimized
  const startAssistantSpeech = useCallback(
    (text: string) => {
      if (!text || !selectedVoice) return;

      setCurrentAssistantText(text);
      setIsAssistantSpeaking(true);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = selectedVoice;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsAssistantSpeaking(true);
      utterance.onend = () => {
        setIsAssistantSpeaking(false);
        setCurrentAssistantText("");
        startThinkingTimer();
      };
      utterance.onerror = () => {
        setIsAssistantSpeaking(false);
        setCurrentAssistantText("");
        startThinkingTimer();
      };

      window.speechSynthesis.cancel();
      speechUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [selectedVoice, startThinkingTimer]
  );

  const stopAssistantSpeech = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsAssistantSpeaking(false);
    setCurrentAssistantText("");
    startThinkingTimer();
  }, [startThinkingTimer]);

  // User speech control functions - optimized
  const startUserSpeaking = useCallback(() => {
    if (!speechRecognitionRef.current || isInterviewCompletedRef.current)
      return;

    if (isAssistantSpeaking) {
      stopAssistantSpeech();
    }

    const thinkingTimeValue = stopThinkingTimer();
    setCurrentQuestionThinkingTime(thinkingTimeValue);

    setCurrentUserAnswer("");
    setInterimSpeechText("");
    setErrorMessage(null);

    try {
      speechRecognitionRef.current.start();
      setIsUserSpeaking(true);
    } catch (error) {
      console.error("Failed to start speech recognition:", error);
      setErrorMessage("Failed to start microphone");
      toast.error("Failed to start microphone. Please try again.");
    }
  }, [isAssistantSpeaking, stopAssistantSpeech, stopThinkingTimer]);

  const resetUserAnswer = useCallback(() => {
    setCurrentUserAnswer("");
    setInterimSpeechText("");
    if (isUserSpeaking && speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
        setTimeout(() => {
          if (isUserSpeakingRef.current) {
            speechRecognitionRef.current?.start();
          }
        }, 50);
      } catch (e) {}
    }
  }, [isUserSpeaking]);

  // Backend communication - optimized with abort controller
  const getAIInterviewerResponse = useCallback(
    async (responseContext: Transcript[]) => {
      if (isInterviewCompletedRef.current) return;

      setIsProcessingResponse(true);
      setErrorMessage(null);

      // Cancel previous request if any
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const systemMessage = messages.find((msg) => msg.role === "system");
        const nonSystemMessages = messages.filter(
          (msg) => msg.role !== "system"
        );
        const recentMessages = nonSystemMessages.slice(-5);

        const payload = systemMessage
          ? [
              systemMessage,
              ...recentMessages.map(({ thinkingTime, ...msg }) => msg),
            ]
          : recentMessages.map(({ thinkingTime, ...msg }) => msg);

        const timeoutId = setTimeout(() => controller.abort(), 30000);

        const res = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: payload }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);

        const { result } = await res.json();
        if (!result) throw new Error("Empty response from server");

        const newAssistantMessage: Transcript = {
          role: "assistant",
          content: result,
        };
        setConversationHistory((prev) => [...prev, newAssistantMessage]);

        if (interviewId) {
          updateDoc(doc(db, "interviews", interviewId), {
            transcripts: arrayUnion(newAssistantMessage),
            interviewDurationCompleted: getCompletedDuration(),
            status: "incomplete",
          }).catch(console.error);
        }

        startAssistantSpeech(result);
      } catch (error: any) {
        if (error.name === "AbortError") return; // Request was cancelled

        console.error("Backend communication error:", error);
        const errorMessage =
          error.name === "AbortError"
            ? "Request timed out. Please try again."
            : "Failed to communicate with server";
        setErrorMessage(errorMessage);
        toast.error(errorMessage);
      } finally {
        setIsProcessingResponse(false);
        abortControllerRef.current = null;
      }
    },
    [interviewId, getCompletedDuration, startAssistantSpeech]
  );

  // Interview management - optimized
  const handleInterviewEnd = useCallback(async () => {
    if (isInterviewCompletedRef.current) return;

    setIsInterviewCompleted(true);
    setIsInterviewActive(false);
    stopUserSpeaking();
    stopThinkingTimer();

    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (e) {}
    }
    window.speechSynthesis.cancel();

    try {
      const finalDuration = getCompletedDuration();
      if (interviewId) {
        await updateDoc(doc(db, "interviews", interviewId), {
          status: "complete",
          interviewDurationCompleted: finalDuration,
        });
        router.push(`/analysis/${interviewId}`);
      }
    } catch (error) {
      console.error("Error ending interview:", error);
      setErrorMessage("Failed to complete interview");
      toast.error("Failed to complete interview. Please try again.");
    }
  }, [
    stopUserSpeaking,
    stopThinkingTimer,
    getCompletedDuration,
    interviewId,
    router,
  ]);

  const startInterview = useCallback(async () => {
    try {
      console.log("Start interview triggered");
      setIsStartingInterview(true);
      setInterviewStartTime(Date.now());
      setTimeRemainingSeconds(interviewDurationMinutes * 60);
      setIsInterviewActive(true);

      const initialMessages: Transcript[] = [
        { role: "system", content: systemPrompt || "" },
        { role: "user", content: "Start the Interview" },
      ];

      setConversationHistory(initialMessages);

      if (interviewId) {
        await updateDoc(doc(db, "interviews", interviewId), {
          transcripts: initialMessages,
          createdAt: serverTimestamp(),
          status: "incomplete",
          interviewDurationCompleted: "00:00",
        });
      }

      await sendToBackend(initialMessages);
    } catch (error) {
      console.error("Error starting interview:", error);
      setErrorMessage("Failed to start interview");
      toast.error("Failed to start interview. Please try again.");
    } finally {
      setIsStartingInterview(false);
    }
  }, [systemPrompt, interviewDurationMinutes, interviewId, sendToBackend]);

  const submitUserAnswer = useCallback(async () => {
    const finalAnswer = (currentUserAnswer + " " + interimSpeechText).trim();
    if (!finalAnswer) {
      toast.warn("Please say something before submitting.");
      return;
    }

    stopUserSpeaking();

    const newUserMessage: Transcript = {
      role: "user",
      content: finalAnswer,
      thinkingTime: formatTime(currentQuestionThinkingTime),
    };

    const newConversationHistory = [...conversationHistory, newUserMessage];
    setConversationHistory(newConversationHistory);

    if (interviewId) {
      updateDoc(doc(db, "interviews", interviewId), {
        transcripts: arrayUnion(newUserMessage),
        interviewDurationCompleted: getCompletedDuration(),
        status: "incomplete",
      }).catch(console.error);
    }

    await sendToBackend(newConversationHistory);
    setCurrentUserAnswer("");
    setInterimSpeechText("");
    setCurrentQuestionThinkingTime(0);
  }, [
    currentUserAnswer,
    interimSpeechText,
    conversationHistory,
    formatTime,
    currentQuestionThinkingTime,
    stopUserSpeaking,
    interviewId,
    getCompletedDuration,
    sendToBackend,
  ]);

  // UI Event handlers - optimized
  const handleAcceptInstructions = useCallback(() => {
    if (!selectedVoice || isStartingInterview) {
      toast.error("Please wait for voice to load...");
      return;
    }
    setUserAcceptedInstructions(true);
    setShowInstructionModal(false);
    startInterview();
  }, [selectedVoice, isStartingInterview, startInterview]);

  const toggleMicrophone = useCallback(() => {
    if (isUserSpeaking) {
      submitUserAnswer();
    } else {
      startUserSpeaking();
    }
  }, [isUserSpeaking, submitUserAnswer, startUserSpeaking]);

  // Computed values - optimized
  const getStatusMessage = useCallback(() => {
    if (isInterviewCompleted)
      return "Interview completed! Redirecting to analysis...";
    if (isProcessingResponse) return "Processing your answer...";
    if (isAssistantSpeaking) return "AI interviewer is speaking...";
    if (isUserSpeaking)
      return "Listening... Click done when finished or reset to restart.";
    if (isUserThinking)
      return "Think about your answer. Click the mic button when ready.";
    if (errorMessage) return `Error: ${errorMessage}`;
    return "Click the microphone button to start answering.";
  }, [
    isInterviewCompleted,
    isProcessingResponse,
    isAssistantSpeaking,
    isUserSpeaking,
    isUserThinking,
    errorMessage,
  ]);

  const displayMessages = useMemo(() => {
    return conversationHistory.filter(
      (m) => m.role !== "system" && m.content !== "Start the Interview"
    );
  }, [conversationHistory]);

  const instructions = useMemo(
    () => [
      {
        id: 1,
        title: "Listen to Questions",
        description:
          "The AI interviewer will ask questions using voice synthesis",
      },
      {
        id: 2,
        title: "Take Your Time",
        description: "Think about your answer - your thinking time is tracked",
      },
      {
        id: 3,
        title: "Click to Answer",
        description:
          "Click the microphone button to start speaking your answer",
      },
      {
        id: 4,
        title: "Speak Clearly",
        description: "Speak at a normal pace and volume for best recognition",
      },
      {
        id: 5,
        title: "Reset if Needed",
        description: "Use the reset button to restart your answer if needed",
      },
      {
        id: 6,
        title: "Submit & Continue",
        description: "Click the done button to submit your answer and continue",
      },
    ],
    []
  );

  // Loading states
  if (initStatus === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-4">Checking Speech Support...</h2>
          <p>Please wait while we verify your browser compatibility.</p>
        </div>
      </div>
    );
  }

  if (initStatus === "not-supported" || !speechSupport.overall) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 border border-red-500 rounded-lg">
          <h2 className="text-xl font-bold mb-4 text-red-600">
            Browser Not Supported
          </h2>
          <p className="mb-4">
            Speech recognition and synthesis are not supported in this browser.
          </p>
          <p className="mb-4">
            Missing features:
            {!speechSupport.recognition ? "Speech Recognition " : ""}
            {!speechSupport.synthesis ? "Speech Synthesis" : ""}
          </p>
          <p>Please use Chrome, Edge, or Safari for the best experience.</p>
          {errorMessage && <p className="mt-4 text-red-500">{errorMessage}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <ToastContainer />

      {isInterviewCompleted && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-4 sm:p-8 rounded-lg text-center max-w-sm mx-4">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">
              Interview Completed!
            </h2>
            <p className="mb-4">Thank you for your participation.</p>
            <p>Redirecting to analysis page...</p>
          </div>
        </div>
      )}

      {showInstructionModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white p-4 sm:p-6 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">
              Welcome to Your Interview
            </h2>
            <p className="mb-6">
              Get ready for an interactive interview experience!
            </p>
            <div className="space-y-4 mb-6">
              {instructions.map((instruction) => (
                <div
                  key={instruction.id}
                  className="border-l-4 border-blue-500 pl-4"
                >
                  <h3 className="font-semibold text-sm sm:text-base">
                    {instruction.id}. {instruction.title}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {instruction.description}
                  </p>
                </div>
              ))}
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded p-4 mb-6">
              <p className="font-semibold text-sm">Important:</p>
              <p className="text-sm">
                Ensure your microphone is enabled and you're in a quiet
                environment.
              </p>
            </div>
            <button
              onClick={handleAcceptInstructions}
              disabled={isStartingInterview || !selectedVoice}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors text-sm sm:text-base"
            >
              {isStartingInterview
                ? "Starting Interview..."
                : !selectedVoice
                ? "Loading Voice..."
                : "START INTERVIEW"}
            </button>
          </div>
        </div>
      )}

      {userAcceptedInstructions && !isInterviewActive && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white p-6 sm:p-8 rounded-lg text-center max-w-sm">
            <h3 className="text-lg sm:text-xl font-bold mb-4">
              Preparing Interview
            </h3>
            <p className="text-sm sm:text-base">
              {!user
                ? "Authenticating user..."
                : isStartingInterview
                ? "Starting interview session..."
                : "Finalizing setup..."}
            </p>
          </div>
        </div>
      )}

      <div
        className="flex-1 flex flex-col"
        style={{
          opacity: showInstructionModal ? 0.3 : 1,
          pointerEvents: showInstructionModal ? "none" : "auto",
        }}
      >
        {/* Header Section */}
        <header className="sticky bg-white border-b border-gray-200 p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm sm:text-base">
              <span className="font-semibold text-gray-700">
                Time: {formatTime(timeRemainingSeconds)}
              </span>
              {isUserThinking && (
                <span className="text-orange-600 font-semibold">
                  Thinking: {formatTime(thinkingTimeSeconds)}
                </span>
              )}
            </div>
            <button
              onClick={handleInterviewEnd}
              disabled={isInterviewCompleted || isStartingInterview}
              className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base font-medium"
            >
              End Interview
            </button>
          </div>
        </header>

        {/* Main Content Section */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Real-time Transcript Area (75%) + Controls (25%) */}
          <div className="flex-1 lg:flex-[3] flex flex-col border-b lg:border-b-0 lg:border-r border-gray-200">
            <div className="flex-1 flex flex-col lg:flex-row min-h-0">
              {/* Real-time Transcript (75%) */}
              <div className="flex-[3] flex flex-col p-3 sm:p-4 min-h-0">
                <h3 className="text-lg font-semibold mb-3">
                  Real-time Transcript
                </h3>
                <div className="flex-1 border border-gray-200 rounded-lg p-3 sm:p-4 overflow-y-auto bg-gray-50 min-h-[200px]">
                  {isProcessingResponse ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center text-gray-500">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                        <p>Processing your answer...</p>
                      </div>
                    </div>
                  ) : isAssistantSpeaking && currentAssistantText ? (
                    <div>
                      <div className="text-blue-600 font-semibold mb-2 text-sm sm:text-base">
                        🤖 Interviewer:
                      </div>
                      <p className="text-sm sm:text-base leading-relaxed">
                        {currentAssistantText}
                      </p>
                      <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs sm:text-sm text-blue-700">
                        💡 Click the mic button whenever you're ready to answer
                      </div>
                    </div>
                  ) : isUserSpeaking ? (
                    <div>
                      <div className="text-green-600 font-semibold mb-2 text-sm sm:text-base">
                        🎤 You:
                      </div>
                      <p className="text-sm sm:text-base leading-relaxed">
                        {currentUserAnswer}
                        <span className="text-gray-400">
                          {interimSpeechText}
                        </span>
                      </p>
                    </div>
                  ) : isUserThinking ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center text-gray-500">
                        <div className="mb-4">
                          <div className="text-2xl mb-2">🤔</div>
                          <p className="font-medium text-sm sm:text-base">
                            Think about your answer
                          </p>
                        </div>
                        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <p className="text-orange-700 font-medium text-sm">
                            Click the mic button when ready
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center text-gray-400">
                        <div className="text-2xl mb-2">💬</div>
                        <p className="text-sm sm:text-base">
                          Your conversation will appear here...
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Control Panel (25%) */}
              <div className="flex-1 lg:flex-[1] flex flex-col p-3 sm:p-4 lg:border-l border-gray-200">
                <h3 className="text-lg font-semibold mb-3">Controls</h3>
                <div className="flex flex-col gap-3 flex-1">
                  <div className="bg-gray-100 p-3 rounded-lg">
                    <p className="text-xs sm:text-sm text-gray-600">
                      {getStatusMessage()}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 flex-1">
                    <button
                      onClick={toggleMicrophone}
                      disabled={
                        isProcessingResponse ||
                        isInterviewCompleted ||
                        !!errorMessage
                      }
                      className={`w-full py-3 px-4 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base ${
                        isUserSpeaking
                          ? "bg-green-600 text-white hover:bg-green-700"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }`}
                    >
                      {isUserSpeaking ? "✓ Done" : "🎤 Start Answering"}
                    </button>

                    {isUserSpeaking && (
                      <button
                        onClick={resetUserAnswer}
                        className="w-full py-2 px-4 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors text-sm sm:text-base font-medium"
                      >
                        🔄 Reset
                      </button>
                    )}

                    {isAssistantSpeaking && (
                      <button
                        onClick={stopAssistantSpeech}
                        className="w-full py-2 px-4 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm sm:text-base font-medium"
                      >
                        ⏹️ Stop Speaking
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Conversation History Section */}
          <div className="flex-1 lg:flex-[2] flex flex-col min-h-0">
            <div className="bg-gray-50 p-3 sm:p-4 border-b border-gray-200">
              <h2 className="text-lg sm:text-xl font-bold">
                Conversation History
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              {displayMessages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-400">
                    <div className="text-2xl mb-2">📝</div>
                    <p className="text-sm sm:text-base">
                      Interview conversation will appear here...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {displayMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 sm:p-4 rounded-lg ${
                        msg.role === "assistant"
                          ? "bg-blue-50 border-l-4 border-blue-500"
                          : "bg-green-50 border-l-4 border-green-500"
                      }`}
                    >
                      <div className="font-semibold mb-2 text-sm sm:text-base">
                        {msg.role === "assistant" ? "🤖 Interviewer" : "👤 You"}
                      </div>
                      <div className="mb-2 text-sm sm:text-base leading-relaxed">
                        {msg.content}
                      </div>
                      {msg.thinkingTime && (
                        <div className="text-xs text-gray-500">
                          💭 Thinking time: {msg.thinkingTime}
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
