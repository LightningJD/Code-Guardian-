"use client";

interface WelcomeScreenProps {
  onQuickStart: (prompt: string) => void;
  isConnected: boolean;
  repoName?: string;
  branchName?: string;
}

const EXAMPLES = [
  "My button stopped working after I changed the layout",
  "I need to add a new page to my app",
  "I want to move my navigation to the side",
];

export default function WelcomeScreen({
  onQuickStart,
  isConnected,
  repoName,
  branchName,
}: WelcomeScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="text-4xl mb-4">👋</div>
      <h2 className="text-xl font-bold text-guardian-text mb-2">
        Hey! I&apos;m Code Guardian.
      </h2>

      {isConnected && repoName ? (
        <>
          <p className="text-sm text-guardian-text mb-1 max-w-md">
            You&apos;re connected to{" "}
            <span className="text-guardian-accent font-semibold">
              {repoName.split("/").pop()}
            </span>{" "}
            on{" "}
            <span className="text-guardian-accent font-semibold">
              {branchName}
            </span>
            .
          </p>
          <p className="text-sm text-guardian-muted mb-2 max-w-md">
            Pick what you need help with above, then tell me what&apos;s going
            on.
          </p>
          <p className="text-sm text-guardian-muted mb-8 max-w-md">
            Select files from the sidebar so I can see your code, or just
            describe the problem.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm text-guardian-muted mb-1 max-w-md">
            I help you write safer code. Pick what you need help with above,
            then tell me what&apos;s going on.
          </p>
          <p className="text-sm text-guardian-muted mb-8 max-w-md">
            You can type a description, paste code, or even upload a screenshot.
          </p>
        </>
      )}

      <div className="w-full max-w-md space-y-2">
        <p className="text-xs text-guardian-muted uppercase tracking-wider mb-2">
          Try one of these:
        </p>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            onClick={() => onQuickStart(example)}
            className="w-full p-3 text-left text-sm rounded-lg bg-guardian-card border border-guardian-border text-guardian-muted hover:text-guardian-text hover:border-guardian-accent transition-colors min-h-[44px]"
          >
            &ldquo;{example}&rdquo;
          </button>
        ))}
      </div>
    </div>
  );
}
