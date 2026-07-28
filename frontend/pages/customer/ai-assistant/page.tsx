import AIAssistantTabs from "@/components/AIAssistantTabs";

export default function AIAssistantPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-gradient-to-r from-purple-600 to-emerald-600 rounded-2xl p-8 text-white mb-8">
        <h2 className="text-3xl font-bold mb-2">&#129302; AI Budget Assistant</h2>
        <p className="text-purple-50">
          Get smart grocery suggestions based on your budget or what meal you want to cook
        </p>
      </div>
      <AIAssistantTabs />
    </main>
  );
}