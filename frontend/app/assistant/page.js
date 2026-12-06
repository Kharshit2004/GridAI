"use client";

import { useState, useRef, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { Bot, Send, User, Sparkles, Loader2 } from "lucide-react";

const STARTER_PROMPTS = [
  "What is my current energy consumption?",
  "How can I reduce my electricity bill?",
  "When are the peak demand hours today?",
  "Explain my optimization recommendations",
  "How does the solar offset calculation work?",
];

const SYSTEM_RESPONSES = {
  "What is my current energy consumption?": "Based on your smart meter data, your current energy consumption is approximately **12.4 kWh** today (as of 5 PM). Your average daily usage this month is **18.2 kWh**, which is **8% lower** than last month — great progress! 🎉",
  "How can I reduce my electricity bill?": "Here are your top 3 personalized recommendations:\n\n1. **Shift AC usage** to 11 PM – 6 AM (saves ~₹450/month)\n2. **Delay dishwasher** cycles to 10 PM (saves ~₹120/month)\n3. **Enable smart standby** on your TV and appliances (saves ~₹44/month)\n\nTotal potential savings: **₹614/month** based on your current usage pattern.",
  "When are the peak demand hours today?": "Today's predicted peak demand windows are:\n- **10 AM – 12 PM**: High grid load (82% capacity)\n- **6 PM – 9 PM**: Evening peak (91% capacity)\n\nI recommend avoiding heavy appliances like washing machines, dishwashers, and electric heaters during these windows to save on time-of-use tariffs.",
};

function generateAIResponse(message) {
  const lower = message.toLowerCase();
  if (SYSTEM_RESPONSES[message]) return SYSTEM_RESPONSES[message];
  if (lower.includes("solar") || lower.includes("renewable")) return "Your solar panels generated **14.2 kWh** today, offsetting **47%** of your grid consumption. The peak generation window was 10 AM – 3 PM with a max output of 3.8 kW. This saved you approximately ₹78 today.";
  if (lower.includes("alert") || lower.includes("notification")) return "You currently have **2 unread alerts**: a High-severity peak demand alert from this morning and a Medium-severity voltage fluctuation notice. I recommend checking the Alerts page for details.";
  if (lower.includes("predict") || lower.includes("forecast")) return "Based on my ML model (Random Forest ensemble), tomorrow's energy demand forecast is **21.4 kWh** with an average confidence of **87.3%**. Peak demand is expected between 7–9 PM. Consider pre-cooling your home before 6 PM if using AC.";
  return "I'm your GridAI Energy Assistant. I can help you understand your energy consumption, interpret forecasts, explain optimization recommendations, and answer questions about your smart grid. What would you like to know?";
}

export default function AssistantPage() {
  const { API_URL } = useAuth();
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hello! I'm your **GridAI Energy Assistant** 🤖⚡\n\nI can help you understand your energy data, interpret AI forecasts, explain optimization tips, and answer any questions about your smart grid setup. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setLoading(true);

    // Try real API, fall back to simulated response
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API_URL}/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: msg }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.response || data.message }]);
        setLoading(false);
        return;
      }
    } catch (e) {}

    // Simulated response
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 600));
    setMessages((prev) => [...prev, { role: "assistant", content: generateAIResponse(msg) }]);
    setLoading(false);
  };

  const renderContent = (text) => {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>');
  };

  return (
    <DashboardLayout title="AI Assistant">
      <div className="flex flex-col h-[calc(100vh-7rem)] max-w-3xl mx-auto fade-in">
        {/* Header */}
        <div className="card p-3 mb-4 flex items-center gap-3 border-l-4 border-l-blue-600 flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">GridAI Energy Assistant</p>
            <p className="text-xs text-[var(--text-muted)]">Powered by ML · Simulated responses</p>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />Online
          </span>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === "assistant" ? "bg-blue-600" : "bg-[var(--bg-hover)] border border-[var(--border-color)]"}`}>
                {m.role === "assistant" ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-[var(--text-secondary)]" />}
              </div>
              <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                m.role === "assistant"
                  ? "bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-tl-sm"
                  : "bg-blue-600 text-white rounded-tr-sm"
              }`}>
                <span dangerouslySetInnerHTML={{ __html: renderContent(m.content) }} />
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-[var(--bg-primary)] border border-[var(--border-color)]">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Starter Prompts */}
        {messages.length <= 1 && (
          <div className="flex gap-2 flex-wrap mt-3 mb-2 flex-shrink-0">
            {STARTER_PROMPTS.map((p) => (
              <button key={p} onClick={() => sendMessage(p)}
                className="px-3 py-1.5 rounded-full text-xs border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />{p}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="mt-3 flex gap-2 flex-shrink-0">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder="Ask about your energy data..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[var(--text-muted)]"
          />
          <button onClick={() => sendMessage()} disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors flex-shrink-0">
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
