"use client";

interface ConversationBannerProps {
  messageCount: number;
  onStartFresh: () => void;
}

export default function ConversationBanner({
  messageCount,
  onStartFresh,
}: ConversationBannerProps) {
  if (messageCount < 10) return null;

  const isStrong = messageCount >= 20;

  return (
    <div
      className={`mx-4 mb-3 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3 ${
        isStrong
          ? "bg-guardian-yellow/15 border border-guardian-yellow/30 text-guardian-yellow"
          : "bg-guardian-accent/10 border border-guardian-accent/20 text-guardian-accent"
      }`}
      role="status"
    >
      <p>
        {isStrong
          ? "This is a long conversation. Responses may be less precise. Consider starting over for your next task."
          : "Tip: Starting a new conversation gives you the best results."}
      </p>
      <button
        onClick={onStartFresh}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap min-h-[36px] ${
          isStrong
            ? "bg-guardian-yellow text-black hover:bg-guardian-yellow/80"
            : "bg-guardian-accent/20 text-guardian-accent hover:bg-guardian-accent/30"
        } transition-colors`}
      >
        Start Fresh
      </button>
    </div>
  );
}
