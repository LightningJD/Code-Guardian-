"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ChatMessage as ChatMessageType, Mode, MessageContent } from "@/lib/types";
import { processImages } from "@/lib/imageUtils";
import { generateId } from "@/lib/utils";
import Header from "@/components/Header";
import ModeSelector from "@/components/ModeSelector";
import WelcomeScreen from "@/components/WelcomeScreen";
import ChatInput from "@/components/ChatInput";
import ChatMessage from "@/components/ChatMessage";
import ConversationBanner from "@/components/ConversationBanner";
import ConfirmModal from "@/components/ConfirmModal";

export default function Home() {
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
  }, []);

  const handleStartOver = useCallback(() => {
    if (messages.length === 0) return;
    setConfirmAction({
      title: "Start over?",
      message: "This will clear your current conversation. You can't undo this.",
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
          message: "This will clear your current conversation. Switch anyway?",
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

  const handleSend = useCallback(
    async (
      text: string,
      images: { file: File; dataUrl: string }[],
      fileName?: string,
      extraInfo?: string
    ) => {
      setError("");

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
            fileName,
            additionalContext: extraInfo,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(
            data?.error || "Something went wrong. Try again, or start a new conversation."
          );
        }

        // Stream the response
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
          throw new Error("Can't reach the server. Check your internet and try again.");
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
    [messages, mode]
  );

  return (
    <div className="flex flex-col h-screen max-h-screen">
      <Header
        mode={mode}
        hasMessages={messages.length > 0}
        onStartOver={handleStartOver}
      />

      {/* Main content area — scrollable */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 pt-4 pb-4">
          <ModeSelector selectedMode={mode} onSelectMode={handleModeSwitch} />
        </div>

        {/* Conversation banner */}
        <ConversationBanner
          messageCount={userMessageCount}
          onStartFresh={handleStartOver}
        />

        {messages.length === 0 ? (
          <WelcomeScreen onQuickStart={handleQuickStart} />
        ) : (
          <div className="pb-4">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} mode={mode} />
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

      {/* Sticky input at bottom */}
      <ChatInput
        onSend={handleSend}
        isLoading={isLoading}
        initialText={quickStartText}
      />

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
