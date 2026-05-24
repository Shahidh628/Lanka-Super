"use client";
import { useEffect, useRef, useState } from "react";

type Msg = { id: string; sender: string; message: string; createdAt: string };

export default function OrderChat({ orderId, sender }: { orderId: string; sender: "CUSTOMER" | "PARTNER" }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function load() {
    const res = await fetch(`/api/orders/${orderId}/chat`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [orderId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    await fetch(`/api/orders/${orderId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, sender }),
    });
    setText("");
    setLoading(false);
    load();
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
      <div className="px-6 py-3 border-b bg-gray-50">
        <h3 className="font-bold">Chat</h3>
      </div>
      <div ref={scrollRef} className="h-64 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {messages.length === 0 && <p className="text-sm text-gray-400 text-center mt-12">No messages yet. Say hi!</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender === sender ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
              m.sender === sender ? "bg-emerald-600 text-white" : "bg-white border"
            }`}>
              {m.message}
              <p className={`text-xs mt-1 ${m.sender === sender ? "text-emerald-100" : "text-gray-400"}`}>
                {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="border-t flex">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..."
          className="flex-1 px-4 py-3 focus:outline-none text-sm" />
        <button type="submit" disabled={loading || !text.trim()} className="px-6 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium">
          Send
        </button>
      </form>
    </div>
  );
}