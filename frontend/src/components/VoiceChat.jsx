import { useState, useRef } from "react";

const BACKEND = import.meta.env.VITE_BACKEND_URL;
const CONVEX_URL = import.meta.env.VITE_CONVEX_URL;

export default function VoiceChat() {
  const [status, setStatus] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  const isSupported =
    "webkitSpeechRecognition" in window || "SpeechRecognition" in window;

  const startListening = () => {
    if (!isSupported) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setStatus("listening");

    recognition.onresult = async (event) => {
      const question = event.results[0][0].transcript;
      setTranscript(question);
      setStatus("thinking");
      await askQuestion(question);
    };

    recognition.onerror = (e) => {
      console.error(e);
      setStatus("idle");
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    synthRef.current?.cancel();
    setStatus("idle");
  };

  const askQuestion = async (question) => {
    try {
      const embedRes = await fetch(`${BACKEND}/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const { embedding } = await embedRes.json();

      const convexRes = await fetch(`${CONVEX_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "documents:searchSimilar",
          args: { embedding, limit: 4 },
        }),
      });
      const { value: chunks } = await convexRes.json();
      const context = chunks.map((c) => c.content);

      const chatRes = await fetch(`${BACKEND}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, context }),
      });

      const fullAnswer = await chatRes.text();
      setAnswer(fullAnswer);

      setStatus("speaking");
      const utterance = new SpeechSynthesisUtterance(fullAnswer);
      utterance.lang = "en-US";
      utterance.rate = 1;
      utterance.onend = () => setStatus("idle");
      synthRef.current.speak(utterance);
    } catch (err) {
      console.error(err);
      setStatus("idle");
    }
  };

  const isActive = status !== "idle";

  const statusLabel = {
    idle: "Ask a question by voice",
    listening: "🎙 Listening...",
    thinking: "🧠 Thinking...",
    speaking: "🔊 Speaking...",
  };

  if (!isSupported) {
    return (
      <div className="p-3 bg-yellow-50 rounded-xl text-sm text-yellow-700">
        ⚠ Voice not supported in this browser. Use Chrome or Edge.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-xl">
        <button
          onClick={isActive ? stopListening : startListening}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition
            ${isActive
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-purple-500 text-white hover:bg-purple-600"
            }`}
        >
          {isActive ? "⏹ Stop" : "🎙 Voice"}
        </button>
        <span className="text-sm text-purple-700">{statusLabel[status]}</span>
        {isActive && (
          <span className="ml-auto flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1.5 h-4 bg-purple-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        )}
      </div>

      {transcript && (
        <div className="px-3 py-2 bg-gray-50 rounded-lg text-xs text-gray-500">
          <span className="font-medium">You said:</span> {transcript}
        </div>
      )}

      {answer && status === "idle" && (
        <div className="px-3 py-2 bg-purple-50 rounded-lg text-xs text-purple-800">
          <span className="font-medium">Answer:</span> {answer}
        </div>
      )}
    </div>
  );
}