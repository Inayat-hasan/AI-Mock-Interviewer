"use client";
import { ChevronDownIcon } from "lucide-react";
import React, { useState } from "react";

const HelpCenter = () => {
  const [open, setOpen] = useState<string | null>(null);

  const toggleOpen = (id: string) => {
    setOpen(open === id ? null : id);
  };

  const questions = [
    {
      id: "1",
      question: "How do I start a new project?",
      answer:
        "To start a new project, click on the 'New Project' button on the dashboard. Choose the type of project and follow the prompts.",
    },
    {
      id: "2",
      question: "How do I invite team members to my project?",
      answer:
        "Go to project settings → 'Team' → 'Invite Team Members'. Enter their emails and they’ll get an invite link.",
    },
    {
      id: "3",
      question: "How do I assign tasks to team members?",
      answer:
        "Open the task list, select a task, click 'Assign', choose a member, and confirm.",
    },
    {
      id: "4",
      question: "How do I track the progress of my project?",
      answer:
        "Visit the project dashboard to see task progress and time spent.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
      <h1 className="text-3xl md:text-4xl font-extrabold mb-8 text-gray-900 dark:text-white text-center">
        Your Questions Answered
      </h1>

      <div className="w-full max-w-4xl bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 md:p-8">
        <h3 className="text-xl md:text-2xl font-semibold mb-6 text-gray-800 dark:text-gray-100">
          Frequently Asked Questions
        </h3>

        <div className="space-y-4">
          {questions.map(({ id, question, answer }) => (
            <div
              key={id}
              className={`rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors duration-300 ${
                open === id
                  ? "bg-gray-50 dark:bg-gray-700"
                  : "bg-white dark:bg-gray-800"
              }`}
            >
              <button
                onClick={() => toggleOpen(id)}
                className="w-full flex justify-between items-center px-4 py-3 text-left focus:outline-none"
              >
                <span className="text-base md:text-lg font-medium text-gray-900 dark:text-gray-100">
                  {question}
                </span>
                <ChevronDownIcon
                  className={`h-5 w-5 text-gray-500 dark:text-gray-300 transform transition-transform duration-300 ${
                    open === id ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className={`px-4 pb-4 text-sm md:text-base text-gray-600 dark:text-gray-300 transition-all duration-300 ease-in-out ${
                  open === id
                    ? "max-h-40 opacity-100"
                    : "max-h-0 opacity-0 overflow-hidden"
                }`}
              >
                {answer}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center text-gray-600 dark:text-gray-300">
          Can’t find your answer?{" "}
          <a
            href="mailto:support@example.com"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Email us
          </a>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
