import DeepAnalysisClient from '@/components/ai/DeepAnalysisClient';

export const metadata = {
  title: 'Deep Analysis Studio',
  description: 'Generate structured, multi-perspective analytical reports that clearly distinguish established knowledge from AI synthesis.',
};

export default function DeepAnalysisPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">AI Research Companion</p>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink">Deep Analysis Studio</h1>
        <p className="text-sm sm:text-base text-ink-secondary max-w-3xl">
          Enter any scientific, historical, economic, or technological topic to receive a structured
          12-part analytical briefing. Established consensus is visually separated from AI-generated
          synthesis, and fabricated citations or statistics are strictly disallowed.
        </p>
      </header>

      <DeepAnalysisClient />
    </div>
  );
}
