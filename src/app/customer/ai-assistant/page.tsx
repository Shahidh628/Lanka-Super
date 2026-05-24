import AIAssistantForm from "@/components/AIAssistantForm";

export default function AIAssistantPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-gradient-to-r from-purple-600 to-emerald-600 rounded-2xl p-8 text-white mb-8">
        <h2 className="text-3xl font-bold mb-2">ðŸ¤– AI Budget Assistant</h2>
        <p className="text-purple-50">
          Tell us your budget and what you need â€” we&apos;ll suggest the best groceries that fit
        </p>
      </div>
      <AIAssistantForm />
    </main>
  );
}