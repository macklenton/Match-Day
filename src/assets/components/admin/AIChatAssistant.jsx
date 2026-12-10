
import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  Loader2,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { auth } from "../../firebase/firebase";
import API_BASE_URL from "../../../config/api";

const suggestedQuestions = [
  {
    title: "Top ticket sales",
    description: "Find the matches selling the most tickets.",
    question: "Which matches have sold the most tickets?",
  },
  {
    title: "Highest bookings",
    description: "Discover matches attracting the most bookings.",
    question: "Which matches have the highest bookings?",
  },
  {
    title: "Lowest ticket sales",
    description: "Identify matches that need more attention.",
    question: "Which matches have the lowest ticket sales?",
  },
  {
    title: "Payment verification",
    description: "Review outstanding payment verification.",
    question: "How many payments are awaiting verification?",
  },
  {
    title: "Ticket revenue",
    description: "Understand revenue generated from ticket sales.",
    question: "Summarize our ticket revenue.",
  },
  {
    title: "Matchday performance",
    description: "Compare performance across different matchdays.",
    question: "Compare performance across matchdays.",
  },
];

function MarkdownContent({ content }) {
  return (
    <div className="ai-markdown min-w-0 text-sm leading-7 text-gray-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-4 mt-2 text-xl font-bold tracking-tight text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-3 mt-5 border-b border-white/10 pb-2 text-lg font-bold text-white">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 text-base font-semibold text-[#C6F36B]">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-3 last:mb-0">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-white">
              {children}
            </strong>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 ml-5 list-disc space-y-2 marker:text-[#C6F36B]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 ml-5 list-decimal space-y-2 marker:font-semibold marker:text-[#C6F36B]">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-[#C6F36B] bg-white/[0.03] py-2 pl-4 text-gray-300">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-white/10" />,
          table: ({ children }) => (
            <div className="my-4 w-full overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-white/[0.06] text-gray-300">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-white/10 px-4 py-3 font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-white/[0.06] px-4 py-3 text-gray-300">
              {children}
            </td>
          ),
          code: ({ children, className }) => (
            <code
              className={`rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-xs text-[#C6F36B] ${
                className || ""
              }`}
            >
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto rounded-xl border border-white/10 bg-[#080A0E] p-4 text-xs">
              {children}
            </pre>
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#C6F36B] underline decoration-[#C6F36B]/40 underline-offset-4 hover:text-[#D5FF83]"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function AIChatAssistant() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const sendMessage = async (question) => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    const user = auth.currentUser;

    if (!user) {
      setError("Your admin session has expired. Please log in again.");
      return;
    }

    setError("");
    setFailedQuestion("");
    setMessage("");
    setLoading(true);

    const previousMessages = messages
      .filter((item) => ["user", "assistant"].includes(item.role))
      .map(({ role, content }) => ({ role, content }));

    setMessages((previous) => [
      ...previous,
      { role: "user", content: trimmedQuestion },
    ]);

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/admin/ai/chat`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: trimmedQuestion,
            history: previousMessages,
          }),
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error(
          "The server returned an invalid response. Please check your connection."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get an AI response."
        );
      }

      if (!data.answer || typeof data.answer !== "string") {
        throw new Error("The AI returned an empty response.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setFailedQuestion(trimmedQuestion);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(message);
  };

  const handleRetry = () => {
    if (failedQuestion) {
      sendMessage(failedQuestion);
    }
  };

  const handleCopy = async (content, index) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
    } catch {
      setError("Unable to copy this response. Please try again.");
    }
  };

  const handleClearChat = () => {
    if (loading) return;

    setMessages([]);
    setError("");
    setFailedQuestion("");
    setCopiedIndex(null);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Assistant header */}
      <div className="rounded-2xl border border-white/10 bg-[#11141B] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
            <Bot size={25} />
          </div>

          <div className="min-w-0">
            <h3 className="font-semibold text-white">
              MATCHDAY AI Assistant
            </h3>
            <p className="text-xs text-gray-400 sm:text-sm">
              Your platform intelligence and analytics assistant.
            </p>
          </div>

          <div className="ml-auto hidden items-center gap-2 rounded-full border border-[#C6F36B]/20 bg-[#C6F36B]/5 px-3 py-1.5 text-xs text-[#C6F36B] sm:flex">
            <span className="h-2 w-2 rounded-full bg-[#C6F36B]" />
            Connected
          </div>
        </div>
      </div>

      {/* Empty state and suggested questions */}
      {messages.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#11141B] p-5 sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
              <Sparkles size={20} />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                What would you like to know?
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Explore your ticket sales, bookings, revenue and customer issues.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {suggestedQuestions.map((item) => (
              <button
                key={item.question}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(item.question)}
                className="group rounded-xl border border-white/10 bg-[#090B10] p-4 text-left transition duration-200 hover:border-[#C6F36B]/40 hover:bg-[#C6F36B]/[0.04] disabled:opacity-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-200 transition group-hover:text-[#C6F36B]">
                    {item.title}
                  </span>
                  <MessageSquare
                    size={15}
                    className="shrink-0 text-gray-600 transition group-hover:text-[#C6F36B]"
                  />
                </div>

                <p className="mt-2 text-xs leading-5 text-gray-500">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation */}
      {messages.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#11141B]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <MessageSquare size={16} className="text-[#C6F36B]" />
              Conversation
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-gray-400">
                {messages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleClearChat}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-400 transition hover:bg-white/5 hover:text-red-400 disabled:opacity-40"
            >
              <Trash2 size={14} />
              Clear chat
            </button>
          </div>

          <div
            className="flex max-h-[600px] min-h-[180px] flex-col gap-6 overflow-y-auto p-4 sm:p-5"
            aria-live="polite"
            aria-label="Chat messages"
          >
            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`flex gap-3 ${
                  item.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {item.role === "assistant" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C6F36B]/10 bg-[#C6F36B]/10 text-[#C6F36B]">
                    <Bot size={19} />
                  </div>
                )}

                <div
                  className={`min-w-0 ${
                    item.role === "user"
                      ? "max-w-[85%] sm:max-w-[75%]"
                      : "max-w-[calc(100%-48px)] flex-1"
                  }`}
                >
                  <div
                    className={`mb-2 flex items-center gap-2 text-[11px] font-medium ${
                      item.role === "user"
                        ? "justify-end text-gray-500"
                        : "text-[#C6F36B]"
                    }`}
                  >
                    {item.role === "user" ? "You" : "MATCHDAY AI"}
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-3 sm:px-5 sm:py-4 ${
                      item.role === "user"
                        ? "rounded-tr-sm bg-[#C6F36B] text-[#090B10]"
                        : "rounded-tl-sm border border-white/[0.07] bg-[#090B10]"
                    }`}
                  >
                    {item.role === "user" ? (
                      <p className="whitespace-pre-wrap text-sm leading-6 text-[#090B10]">
                        {item.content}
                      </p>
                    ) : (
                      <MarkdownContent content={item.content} />
                    )}
                  </div>

                  {item.role === "assistant" && (
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.content, index)}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-gray-500 transition hover:bg-white/5 hover:text-[#C6F36B]"
                        aria-label="Copy AI response"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check size={13} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            Copy response
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {loading && (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
                  <Bot size={19} />
                </div>

                <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-[#090B10] px-4 py-3">
                  <div className="flex items-center gap-3 text-sm text-gray-400">
                    <Loader2
                      size={17}
                      className="animate-spin text-[#C6F36B]"
                    />
                    Analysing your platform data...
                  </div>
                  <p className="mt-1 text-xs text-gray-600">
                    Preparing your insights and recommendations.
                  </p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      )}

      {/* Error and retry */}
      {error && (
        <div
          className="flex flex-col gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-red-400"
            />
            <div>
              <p className="text-sm font-medium text-red-300">
                Something went wrong
              </p>
              <p className="mt-1 text-xs leading-5 text-red-300/70">
                {error}
              </p>
            </div>
          </div>

          {failedQuestion && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={loading}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-400/20 px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
            >
              <RotateCcw size={14} />
              Try again
            </button>
          )}
        </div>
      )}

      {/* Message input */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-white/10 bg-[#11141B] p-3 transition focus-within:border-[#C6F36B]/30"
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              handleSubmit(event);
            }
          }}
          placeholder="Ask MATCHDAY AI a question..."
          rows={2}
          maxLength={1000}
          disabled={loading}
          className="min-h-[60px] w-full resize-none bg-transparent p-2 text-sm leading-6 text-white outline-none placeholder:text-gray-500 disabled:opacity-50"
        />

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
          <span className="px-2 text-[11px] text-gray-600">
            Enter to send · Shift + Enter for a new line
          </span>

          <button
            type="submit"
            disabled={loading || !message.trim()}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-4 text-sm font-semibold text-[#090B10] transition hover:bg-[#D5FF83] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            <span>Send</span>
          </button>
        </div>
      </form>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 px-1">
        <Sparkles
          size={14}
          className="mt-0.5 shrink-0 text-[#C6F36B]/70"
        />
        <p className="text-xs leading-5 text-gray-500">
          MATCHDAY AI analyses available platform data. Its recommendations
          are advisory. Verify important financial and payment decisions
          against your administrative records.
        </p>
      </div>
    </div>
  );
}
