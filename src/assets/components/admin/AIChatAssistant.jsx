
import React, { useState } from "react";
import { Bot, Send, Sparkles, Loader2 } from "lucide-react";
import { auth } from "../../firebase/firebase";
import API_BASE_URL from "../../../config/api";

const suggestedQuestions = [
  "Which matches have sold the most tickets?",
  "Which matches have the highest bookings?",
  "Which matches have the lowest ticket sales?",
  "How many payments are awaiting verification?",
  "Summarize our ticket revenue.",
  "Compare performance across matchdays.",
];

export default function AIChatAssistant() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = async (question) => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    const user = auth.currentUser;

    if (!user) {
      setError("Your admin session has expired. Please log in again.");
      return;
    }

    setError("");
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get an AI response."
        );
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

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "I couldn't retrieve an answer just now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(message);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-white/10 bg-[#11141B] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
            <Bot size={25} />
          </div>

          <div>
            <h3 className="font-semibold text-white">
              MATCHDAY AI Assistant
            </h3>
            <p className="text-sm text-gray-400">
              Ask questions about your platform's performance.
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2 text-xs text-[#C6F36B]">
            <span className="h-2 w-2 rounded-full bg-[#C6F36B]" />
            Analytics connected
          </div>
        </div>
      </div>

      {messages.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#11141B] p-5">
          <div className="mb-4 flex items-center gap-2 text-white">
            <Sparkles size={18} className="text-[#C6F36B]" />
            <h3 className="font-semibold">What would you like to know?</h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {suggestedQuestions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(question)}
                className="rounded-xl border border-white/10 bg-[#090B10] p-4 text-left text-sm text-gray-300 transition hover:border-[#C6F36B]/50 hover:text-white disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.length > 0 && (
        <div className="flex max-h-[520px] flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 bg-[#11141B] p-5">
          {messages.map((item, index) => (
            <div
              key={`${item.role}-${index}`}
              className={`flex gap-3 ${
                item.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {item.role === "assistant" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C6F36B]/10 text-[#C6F36B]">
                  <Bot size={19} />
                </div>
              )}

              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                  item.role === "user"
                    ? "bg-[#C6F36B] text-[#090B10]"
                    : "border border-white/10 bg-[#090B10] text-gray-200"
                }`}
              >
                {item.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <Loader2 size={18} className="animate-spin text-[#C6F36B]" />
              MATCHDAY AI is analysing your data...
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-3 rounded-2xl border border-white/10 bg-[#11141B] p-3"
      >
        <textarea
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
          className="min-h-[52px] flex-1 resize-none bg-transparent p-2 text-sm text-white outline-none placeholder:text-gray-500 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C6F36B] text-[#090B10] transition hover:bg-[#d5ff83] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Send message"
        >
          {loading ? (
            <Loader2 size={19} className="animate-spin" />
          ) : (
            <Send size={19} />
          )}
        </button>
      </form>

      <p className="text-xs text-gray-500">
        MATCHDAY AI uses live platform analytics. Verify important
        financial and payment decisions against your administrative records.
      </p>
    </div>
  );
}
