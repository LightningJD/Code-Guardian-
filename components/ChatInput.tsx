"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import ImageUpload from "./ImageUpload";

interface ChatInputProps {
  onSend: (
    text: string,
    images: { file: File; dataUrl: string }[],
    fileName?: string,
    extraInfo?: string
  ) => void;
  isLoading: boolean;
  initialText?: string;
}

export default function ChatInput({ onSend, isLoading, initialText }: ChatInputProps) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [extraInfo, setExtraInfo] = useState("");
  const [showExtra, setShowExtra] = useState(false);
  const [images, setImages] = useState<{ file: File; dataUrl: string }[]>([]);
  const [imageError, setImageError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      textareaRef.current?.focus();
    }
  }, [initialText]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed && images.length === 0) return;
    if (isLoading) return;

    onSend(trimmed, images, fileName.trim() || undefined, extraInfo.trim() || undefined);
    setText("");
    setImages([]);
    setImageError("");
  }, [text, images, fileName, extraInfo, isLoading, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  };

  return (
    <div className="border-t border-guardian-border bg-guardian-surface/95 backdrop-blur-sm">
      <div className="max-w-4xl mx-auto px-4 py-3">
        {/* File name field */}
        <div className="mb-2">
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="Which file is this about? (optional)"
            className="w-full px-3 py-1.5 text-sm bg-guardian-card border border-guardian-border rounded-lg text-guardian-text placeholder:text-guardian-muted/50 focus:outline-none focus:border-guardian-accent"
            aria-label="File name (optional)"
          />
        </div>

        {/* Extra info toggle */}
        <button
          type="button"
          onClick={() => setShowExtra(!showExtra)}
          className="text-xs text-guardian-muted hover:text-guardian-text mb-2 flex items-center gap-1"
        >
          <span className={`transition-transform ${showExtra ? "rotate-90" : ""}`}>▶</span>
          Extra info
        </button>

        {showExtra && (
          <textarea
            value={extraInfo}
            onChange={(e) => setExtraInfo(e.target.value)}
            placeholder="Add details like what your app does or what tools you use"
            className="w-full px-3 py-2 text-sm bg-guardian-card border border-guardian-border rounded-lg text-guardian-text placeholder:text-guardian-muted/50 focus:outline-none focus:border-guardian-accent mb-2 resize-none"
            rows={2}
            aria-label="Extra information (optional)"
          />
        )}

        {/* Main input area */}
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder="Tell me what's going on, or paste your code here..."
              className="w-full px-3 py-2.5 text-sm bg-guardian-card border border-guardian-border rounded-lg text-guardian-text placeholder:text-guardian-muted/50 focus:outline-none focus:border-guardian-accent resize-none overflow-y-auto"
              style={{ minHeight: "44px", maxHeight: "200px" }}
              rows={1}
              aria-label="Describe your task or paste code"
            />
          </div>

          <div className="flex gap-2 items-end">
            <ImageUpload
              images={images}
              onImagesChange={setImages}
              onError={setImageError}
            />

            <button
              onClick={handleSend}
              disabled={isLoading || (!text.trim() && images.length === 0)}
              className="px-4 py-2.5 rounded-lg bg-guardian-accent text-white font-medium text-sm hover:bg-guardian-accent/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-[44px] whitespace-nowrap"
              aria-label="Ask Code Guardian"
            >
              {isLoading ? (
                <span className="flex items-center gap-1">
                  <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-white" />
                  <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-white" />
                  <span className="thinking-dot inline-block w-1.5 h-1.5 rounded-full bg-white" />
                </span>
              ) : (
                "Ask Code Guardian"
              )}
            </button>
          </div>
        </div>

        {/* Image error */}
        {imageError && (
          <p className="text-xs text-guardian-red mt-1">{imageError}</p>
        )}

        {/* Keyboard shortcut hint */}
        <p className="text-[10px] text-guardian-muted/50 mt-1 text-right">
          ⌘/Ctrl + Enter to send
        </p>
      </div>
    </div>
  );
}
