"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";
import { Vortex, Blocks, RevolvingDot } from "react-loader-spinner";
import {
  MicIcon,
  CheckCheckIcon,
  RotateCcwIcon,
  PauseIcon,
  CircleStopIcon,
} from "lucide-react";
import {
  useSpeechRecognition,
  useSpeechSynthesis,
  ListenOptions,
  SpeakOptions,
  UseSpeechSynthesisOptions,
  UseSpeechRecognitionOptions,
  UseSpeechRecognitionReturn,
  UseSpeechSynthesisReturn,
} from "react-speech-kit";
import {
  arrayUnion,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/firebase/client";
import { transformSync } from "next/dist/build/swc/generated-native";

interface Transcript {
  role: "system" | "user" | "assistant";
  content: string;
  thinkingTime?: string;
}

const Interview = () => {
  const [urlProcessed, setUrlProcessed] = useState<boolean>(false);
  const searchParams = useSearchParams();
  const params = useParams();
  const router = useRouter();
  const [systemPrompt, setSystemPrompt] = useState<string | null>(null);
  const [interviewDurationMinutes, setInterviewDurationMinutes] = useState<
    number | null
  >(null);
  const interviewId = params.interviewId as string;

  useEffect(() => {
    const prompt = searchParams.get("systemPrompt");
    const duration = searchParams.get("duration");
    setSystemPrompt(prompt);
    setInterviewDurationMinutes(duration ? parseInt(duration, 10) : 0);
    // Replace URL to clean it up
    router.replace(`/interview/${interviewId}`);
    setUrlProcessed(true);
  }, [searchParams, interviewId, router]);

  const [loadedVoices, setLoadedVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice>();

  const {
    listen,
    listening,
    stop,
    supported: speechRecognitionSupported,
  } = useSpeechRecognition({
    onResult: (result) => {
      console.log(result);
    },
    onError: (error) => {
      console.log(error);
    },
    onEnd: () => {
      console.log("Speech recognition ended");
    },
  });

  const {
    cancel,
    speak,
    speaking,
    supported: speechSynthesisSupported,
    voices,
  } = useSpeechSynthesis({
    onEnd: () => {
      console.log("Speech synthesis ended");
    },
  });

  useEffect(() => {
    // Function to update voices when available
    const loadVoices = () => {
      if (voices.length > 0) {
        setLoadedVoices(voices);
        setSelectedVoice(
          voices.find((v) => v.name === "Google US English") ||
            voices.find((v) => v.lang.startsWith("en-US")) ||
            voices.find((v) => v.lang.startsWith("en")) ||
            voices[0]
        );
      }
    };

    // Initial try
    loadVoices();

    // Listen for async loading
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [voices]);

  const [showInstructionModal, setShowInstructionModal] = useState(true);

  const instructions = [
    "Please allow the browser to use your microphone and your speakers.",
    "Please wait for the interview to start.",
    "Please wait for the interview to end.",
  ];

  const [interviewStartTime, setInterviewStartTime] = useState<number | null>(
    null
  );
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<
    number | null
  >(null);
  const [transcriptsHistory, setTranscriptsHistory] = useState<Transcript[]>(
    []
  );
  const [processingUserResponse, setProcessingUserResponse] = useState(false);

  const getCompletedDuration = useCallback(() => {
    if (!interviewStartTime) return "00:00";
    const elapsedSeconds = Math.floor((Date.now() - interviewStartTime) / 1000);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}`;
  }, [interviewStartTime]);

  const getAIInterviewerResponse = useCallback(
    async (responseContext: Transcript[]) => {
      setProcessingUserResponse(true);

      const response = await fetch("api/interview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: responseContext }),
      });

      const { result } = await response.json();
      setTranscriptsHistory((prevHistory) => [
        ...prevHistory,
        { role: "assistant", content: result },
      ]);
      await updateDoc(doc(db, "interviews", interviewId), {
        transcripts: arrayUnion({ role: "assistant", content: result }),
        interviewDurationCompleted: getCompletedDuration(),
        status: "incomplete",
      });

      speak({
        text: result,
        pitch: 1.5,
        rate: 1.2,
        voice: selectedVoice,
      });
    },
    []
  );

  const startInterview = useCallback(async () => {
    setShowInstructionModal(false);

    const initialMessages: Transcript[] = [
      {
        role: "system",
        content: systemPrompt || "",
      },
      {
        role: "user",
        content: "Start the Interview",
      },
    ];

    setTranscriptsHistory(initialMessages);

    if (interviewId) {
      await updateDoc(doc(db, "interviews", interviewId), {
        transcripts: initialMessages,
        createdAt: serverTimestamp(),
        status: "incomplete",
        interviewDurationCompleted: "00:00",
      });
    }

    setInterviewStartTime(Date.now());
    if (interviewDurationMinutes) {
      setTimeRemainingSeconds(interviewDurationMinutes * 60);
    }
  }, []);

  return (
    <div
      className="min-h-screen max-h-screen min-w-screen max-w-screen"
      about="should not be scrollable at all."
    >
      {!urlProcessed && (
        <div>
          <Vortex height={40} width={40} />
          <p>Url is processing....</p>
        </div>
      )}

      {urlProcessed &&
        !speechRecognitionSupported &&
        !speechSynthesisSupported && (
          <div>
            <h3>
              Sorry to say,but ur browser is not compatibile for this interview.
            </h3>
            <h2>Please use another browser for the interview.</h2>
          </div>
        )}

      {urlProcessed &&
        speechRecognitionSupported &&
        speechSynthesisSupported &&
        showInstructionModal && (
          <div>
            {instructions.map((instruction) => (
              <p>{instruction}</p>
            ))}
            <button onClick={startInterview}>Okay,Continue</button>
          </div>
        )}

      {/* {urlProcessed &&
        speechRecognitionSupported &&
        speechSynthesisSupported &&
        !showInstructionModal &&
        interviewDurationMinutes && (
          <div
            className="min-h-screen max-h-screen min-w-screen max-w-screen"
            about="should not be scrollable at all."
          >
            <header className="w-[10%] sticky top-0">
              Timers & End Interview btn <button>End Interview</button>
            </header>
            <section className="w-[45%]">
              <div about="Should be scrollable">
                Real time transcripts or words spoken by web speech and what to
                do next instruction
              </div>
              <div about="should not be scrollable">
                Buttons : Mic, etc.
                <button>
                  <MicIcon />
                </button>
                <button>
                  <CheckCheckIcon />
                </button>
                <button>
                  <RotateCcwIcon />
                </button>
                <button>
                  <CircleStopIcon />
                </button>
              </div>
            </section>
            <section className="w-[45%]">
              <p>All transcripts</p>
              <div about="should be scrollable">...</div>
            </section>
          </div>
        )} */}

      {/* {interviewEnded && (
        <div>
          <RevolvingDot height={40} width={40} />
          <p>Interview ended</p>
          <p>Taking you to analysis..</p>
        </div>
      )} */}
    </div>
  );
};

export default Interview;
