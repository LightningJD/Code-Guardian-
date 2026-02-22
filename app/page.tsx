"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  ChatMessage as ChatMessageType,
  Mode,
  MessageContent,
  SelectedFile,
  StagedChange,
} from "@/lib/types";
import { processImages } from "@/lib/imageUtils";
import { generateId } from "@/lib/utils";
import { extractKeywords } from "@/lib/codebaseSearch";
import Header from "@/components/Header";
import ModeSelector from "@/components/ModeSelector";
import WelcomeScreen from "@/components/WelcomeScreen";
import ChatInput from "@/components/ChatInput";
import ChatMessage from "@/components/ChatMessage";
import ConversationBanner from "@/components/ConversationBanner";
import ConfirmModal from "@/components/ConfirmModal";
import GitHubLogin from "@/components/GitHubLogin";
import RepoSelector from "@/components/RepoSelector";
import FileBrowser from "@/components/FileBrowser";
import FileChips from "@/components/FileChips";
import StagedChangesBar from "@/components/StagedChangesBar";
import CommitModal from "@/components/CommitModal";
import DiffPreview from "@/components/DiffPreview";

export default function Home() {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const user = session?.user as {
    name?: string | null;
    image?: string | null;
    githubUsername?: string;
  } | null;

  // Chat state
  const [mode, setMode] = useState<Mode>("bug-fix");
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [quickStartText, setQuickStartText] = useState("");
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // GitHub state
  const [selectedRepo, setSelectedRepo] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("main");
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Staged changes / commit state
  const [stagedChanges, setStagedChanges] = useState<StagedChange[]>([]);
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [pushResult, setPushResult] = useState<{
    success: boolean;
    message: string;
    url?: string;
  } | null>(null);

  // Diff preview state
  const [diffPreview, setDiffPreview] = useState<{
    filePath: string;
    oldContent: string;
    newContent: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const userMessageCount = messages.filter((m) => m.role === "user").length;

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const clearConversation = useCallback(() => {
    setMessages([]);
    setError("");
    setQuickStartText("");
    setStagedChanges([]);
    setPushResult(null);
  }, []);

  const handleStartOver = useCallback(() => {
    if (messages.length === 0) return;
    setConfirmAction({
      title: "Start over?",
      message:
        "This will clear your current conversation. You can't undo this.",
      confirmLabel: "Start Over",
      onConfirm: () => {
        clearConversation();
        setConfirmAction(null);
      },
    });
  }, [messages.length, clearConversation]);

  const handleModeSwitch = useCallback(
    (newMode: Mode) => {
      if (newMode === mode) return;

      if (messages.length > 0) {
        setConfirmAction({
          title: "Switch modes?",
          message:
            "This will clear your current conversation. Switch anyway?",
          confirmLabel: "Switch",
          onConfirm: () => {
            setMode(newMode);
            clearConversation();
            setConfirmAction(null);
          },
        });
      } else {
        setMode(newMode);
      }
    },
    [mode, messages.length, clearConversation]
  );

  const handleQuickStart = useCallback((prompt: string) => {
    setQuickStartText(prompt);
  }, []);

  // Auto-search codebase before sending to AI
  const searchCodebase = useCallback(
    async (text: string) => {
      if (!selectedRepo || !isAuthenticated) return [];

      const keywords = extractKeywords(text);
      if (keywords.length === 0) return [];

      try {
        const query = keywords.slice(0, 3).join(" ");
        const res = await fetch(
          `/api/github/search?repo=${encodeURIComponent(selectedRepo)}&q=${encodeURIComponent(query)}`
        );
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Silently fail — search is best-effort
      }
      return [];
    },
    [selectedRepo, isAuthenticated]
  );

  // Handle "Apply to File" from code blocks
  const handleApplyCode = useCallback(
    (code: string) => {
      if (selectedFiles.length === 0) {
        setError(
          "Select a file from the sidebar first so Code Guardian knows where to apply this change."
        );
        return;
      }

      // Use the first selected file as the target
      const targetFile = selectedFiles[0];
      setDiffPreview({
        filePath: targetFile.path,
        oldContent: targetFile.content,
        newContent: code,
      });
    },
    [selectedFiles]
  );

  // Confirm a diff preview and stage the change
  const handleConfirmDiff = useCallback(
    (editedContent: string) => {
      if (!diffPreview) return;

      const oldLines = diffPreview.oldContent.split("\n").length;
      const newLines = editedContent.split("\n").length;

      const change: StagedChange = {
        path: diffPreview.filePath,
        content: editedContent,
        sha:
          selectedFiles.find((f) => f.path === diffPreview.filePath)?.sha || "",
        oldContent: diffPreview.oldContent,
        linesAdded: Math.max(0, newLines - oldLines),
        linesRemoved: Math.max(0, oldLines - newLines),
      };

      setStagedChanges((prev) => {
        // Replace if same file already staged
        const existing = prev.findIndex((c) => c.path === change.path);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = change;
          return updated;
        }
        return [...prev, change];
      });

      setDiffPreview(null);
    },
    [diffPreview, selectedFiles]
  );

  // Push staged changes to GitHub
  const handlePush = useCallback(
    async (commitMessage: string) => {
      if (!selectedRepo || !selectedBranch || stagedChanges.length === 0)
        return;

      setIsPushing(true);
      try {
        const res = await fetch("/api/github/commit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            repo: selectedRepo,
            branch: selectedBranch,
            message: commitMessage,
            changes: stagedChanges.map((c) => ({
              path: c.path,
              content: c.content,
              sha: c.sha,
            })),
          }),
        });

        const data = await res.json();

        if (res.ok) {
          setPushResult({
            success: true,
            message: "Changes saved to GitHub!",
            url: data.url,
          });
          setStagedChanges([]);
          setShowCommitModal(false);
        } else {
          setPushResult({
            success: false,
            message:
              data.error ||
              "Could not save your changes. Try again.",
          });
        }
      } catch {
        setPushResult({
          success: false,
          message:
            "Could not reach GitHub. Check your internet and try again.",
        });
      } finally {
        setIsPushing(false);
      }
    },
    [selectedRepo, selectedBranch, stagedChanges]
  );

  // Generate commit message based on mode and conversation
  const generateCommitMessage = useCallback(() => {
    const modePrefix =
      mode === "bug-fix"
        ? "fix"
        : mode === "new-feature"
          ? "feat"
          : "style";
    const files = stagedChanges.map((c) => c.path.split("/").pop()).join(", ");
    const lastUserMsg = [...messages]
      .reverse()
      .find((m) => m.role === "user")?.content;
    const desc = lastUserMsg
      ? lastUserMsg.slice(0, 60).replace(/\n/g, " ")
      : files;
    return `${modePrefix}: ${desc}`;
  }, [mode, stagedChanges, messages]);

  const handleSend = useCallback(
    async (
      text: string,
      images: { file: File; dataUrl: string }[],
      fileName?: string,
      extraInfo?: string
    ) => {
      setError("");
      setPushResult(null);

      // Process images
      let contentBlocks: MessageContent[] = [];
      let imageDataUrls: string[] = [];

      if (images.length > 0) {
        try {
          const { blocks, dataUrls } = await processImages(
            images.map((i) => i.file)
          );
          contentBlocks = [
            ...blocks,
            ...(text ? [{ type: "text" as const, text }] : []),
          ];
          imageDataUrls = dataUrls;
        } catch {
          setError("Something went wrong with the images. Try again?");
          return;
        }
      }

      // Create user message
      const userMessage: ChatMessageType = {
        id: generateId(),
        role: "user",
        content: text,
        contentBlocks: contentBlocks.length > 0 ? contentBlocks : undefined,
        images: imageDataUrls.length > 0 ? imageDataUrls : undefined,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setQuickStartText("");

      // Auto-search codebase for relevant code
      const searchResults = await searchCodebase(text);

      // Build API messages
      const apiMessages = [...messages, userMessage].map((msg) => ({
        role: msg.role,
        content: msg.contentBlocks || msg.content,
      }));

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            messages: apiMessages,
            selectedFiles:
              selectedFiles.length > 0 ? selectedFiles : undefined,
            searchResults:
              searchResults.length > 0 ? searchResults : undefined,
            fileName,
            additionalContext: extraInfo,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(
            data?.error ||
              "Something went wrong. Try again, or start a new conversation."
          );
        }

        // Stream the response
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
          throw new Error(
            "Can't reach the server. Check your internet and try again."
          );
        }

        const assistantMessage: ChatMessageType = {
          id: generateId(),
          role: "assistant",
          content: "",
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, assistantMessage]);

        let accumulatedText = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          accumulatedText += chunk;

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessage.id
                ? { ...msg, content: accumulatedText }
                : msg
            )
          );
        }
      } catch (err: unknown) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Something went wrong. Try again, or start a new conversation.";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, mode, selectedFiles, searchCodebase]
  );

  // If loading auth, show nothing
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-guardian-muted">Loading...</div>
      </div>
    );
  }

  // If not authenticated, show login
  if (!isAuthenticated) {
    return <GitHubLogin />;
  }

  return (
    <div className="flex h-screen max-h-screen">
      {/* File browser sidebar */}
      {selectedRepo && (
        <FileBrowser
          repo={selectedRepo}
          branch={selectedBranch}
          selectedFiles={selectedFiles}
          onSelectFile={(file) =>
            setSelectedFiles((prev) => [...prev, file])
          }
          onDeselectFile={(path) =>
            setSelectedFiles((prev) => prev.filter((f) => f.path !== path))
          }
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          mode={mode}
          hasMessages={messages.length > 0}
          onStartOver={handleStartOver}
          user={user}
          repo={selectedRepo}
          branch={selectedBranch}
        />

        {/* Main scrollable area */}
        <div className="flex-1 overflow-y-auto">
          {/* Repo selector + mode selector */}
          <div className="max-w-4xl mx-auto px-4 pt-4 pb-2 space-y-4">
            <RepoSelector
              selectedRepo={selectedRepo}
              selectedBranch={selectedBranch}
              onRepoChange={(repo, defaultBranch) => {
                setSelectedRepo(repo);
                setSelectedBranch(defaultBranch);
                setSelectedFiles([]);
              }}
              onBranchChange={setSelectedBranch}
            />

            <ModeSelector
              selectedMode={mode}
              onSelectMode={handleModeSwitch}
            />
          </div>

          {/* File chips */}
          {selectedFiles.length > 0 && (
            <div className="max-w-4xl mx-auto">
              <FileChips
                files={selectedFiles}
                onRemove={(path) =>
                  setSelectedFiles((prev) =>
                    prev.filter((f) => f.path !== path)
                  )
                }
              />
            </div>
          )}

          {/* No files selected hint */}
          {selectedRepo && selectedFiles.length === 0 && messages.length === 0 && (
            <div className="max-w-4xl mx-auto px-4 py-2">
              <p className="text-xs text-guardian-muted text-center">
                Pick files from your project so Code Guardian can see your
                actual code.
              </p>
            </div>
          )}

          {/* Conversation banner */}
          <ConversationBanner
            messageCount={userMessageCount}
            onStartFresh={handleStartOver}
          />

          {/* Push result banner */}
          {pushResult && (
            <div
              className={`mx-4 mb-3 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3 ${
                pushResult.success
                  ? "bg-guardian-green/15 border border-guardian-green/30 text-guardian-green"
                  : "bg-guardian-red/15 border border-guardian-red/30 text-guardian-red"
              }`}
            >
              <p>{pushResult.message}</p>
              {pushResult.url && (
                <a
                  href={pushResult.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-guardian-accent hover:underline whitespace-nowrap text-xs"
                >
                  View on GitHub →
                </a>
              )}
              <button
                onClick={() => setPushResult(null)}
                className="text-xs opacity-60 hover:opacity-100"
                aria-label="Dismiss"
              >
                ✕
              </button>
            </div>
          )}

          {messages.length === 0 ? (
            <WelcomeScreen
              onQuickStart={handleQuickStart}
              isConnected={!!selectedRepo}
              repoName={selectedRepo}
              branchName={selectedBranch}
            />
          ) : (
            <div className="pb-4">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  mode={mode}
                  hasGitHub={!!selectedRepo}
                  onApplyCode={handleApplyCode}
                />
              ))}

              {/* Thinking indicator */}
              {isLoading &&
                messages[messages.length - 1]?.role === "user" && (
                  <div className="flex justify-start mb-4 px-4">
                    <div className="bg-guardian-card/50 border border-guardian-border rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-guardian-muted">
                        <span>Code Guardian is thinking</span>
                        <span className="flex gap-1">
                          <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-guardian-muted" />
                          <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-guardian-muted" />
                          <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-guardian-muted" />
                        </span>
                      </div>
                    </div>
                  </div>
                )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="mx-4 mb-4 px-4 py-3 rounded-lg bg-guardian-red/10 border border-guardian-red/30 text-guardian-red text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Mobile sidebar toggle + sticky input at bottom */}
        <div className="border-t border-guardian-border bg-guardian-surface/95 backdrop-blur-sm">
          {/* Mobile controls row */}
          {selectedRepo && (
            <div className="flex items-center gap-2 px-4 pt-2 md:hidden">
              <button
                onClick={() => setSidebarOpen(true)}
                className="flex items-center gap-1 text-xs text-guardian-muted hover:text-guardian-accent transition-colors min-h-[36px] px-2 border border-guardian-border rounded-lg"
                aria-label="Open file browser"
              >
                📁 Files
                {selectedFiles.length > 0 && (
                  <span className="bg-guardian-accent text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                    {selectedFiles.length}
                  </span>
                )}
              </button>
              <div className="text-[10px] text-guardian-muted truncate flex-1">
                {selectedRepo.split("/").pop()} / {selectedBranch}
              </div>
            </div>
          )}

          <ChatInput
            onSend={handleSend}
            isLoading={isLoading}
            initialText={quickStartText}
          />
        </div>

        {/* Staged changes bar */}
        <StagedChangesBar
          changes={stagedChanges}
          onPush={() => setShowCommitModal(true)}
          onClear={() => setStagedChanges([])}
        />
      </div>

      {/* Diff preview modal */}
      {diffPreview && (
        <DiffPreview
          filePath={diffPreview.filePath}
          oldContent={diffPreview.oldContent}
          newContent={diffPreview.newContent}
          onConfirm={handleConfirmDiff}
          onCancel={() => setDiffPreview(null)}
        />
      )}

      {/* Commit modal */}
      {showCommitModal && (
        <CommitModal
          changes={stagedChanges}
          suggestedMessage={generateCommitMessage()}
          repo={selectedRepo}
          branch={selectedBranch}
          onConfirm={handlePush}
          onCancel={() => setShowCommitModal(false)}
          isPushing={isPushing}
        />
      )}

      {/* Confirm modal */}
      {confirmAction && (
        <ConfirmModal
          title={confirmAction.title}
          message={confirmAction.message}
          confirmLabel={confirmAction.confirmLabel}
          onConfirm={confirmAction.onConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
