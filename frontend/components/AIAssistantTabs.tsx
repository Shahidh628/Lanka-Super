"use client";
import { useState } from "react";
import AIAssistantForm from "./AIAssistantForm";
import MealAssistantForm from "./MealAssistantForm";

const tabs = [
  { id: "budget", label: "Budget-Based" },
  { id: "meal", label: "Meal-Based (AI Powered)" },
] as const;

export default function AIAssistantTabs() {
  const [tab, setTab] = useState<"budget" | "meal">("budget");

  return (
    <div>
      <div className="flex gap-2 mb-6 bg-white p-2 rounded-xl border shadow-sm">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${
              tab === id
                ? "bg-gradient-to-r from-purple-600 to-emerald-600 text-white"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "budget" ? <AIAssistantForm /> : <MealAssistantForm />}
    </div>
  );
}