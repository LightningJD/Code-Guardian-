export type Mode = "bug-fix" | "new-feature" | "design-change";

export interface ImageContent {
  type: "image";
  source: {
    type: "base64";
    media_type: string;
    data: string;
  };
}

export interface TextContent {
  type: "text";
  text: string;
}

export type MessageContent = TextContent | ImageContent;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  contentBlocks?: MessageContent[];
  images?: string[]; // base64 data URLs for display
  timestamp: number;
}

export interface ChatRequest {
  mode: Mode;
  messages: {
    role: "user" | "assistant";
    content: string | MessageContent[];
  }[];
  fileName?: string;
  additionalContext?: string;
}

export interface ParsedSection {
  id: string;
  label: string;
  icon: string;
  content: string;
}

export interface ParsedResponse {
  sections: ParsedSection[];
  raw: string;
}

export interface SecurityFlag {
  level: "red" | "yellow";
  message: string;
}

export interface DiffSummary {
  totalLines: number;
  newImports: number;
  newCodeUnits: number;
  estimatedImpact: "Small change" | "Medium change" | "Large change";
  warnings: string[];
  securityFlags: SecurityFlag[];
}

export interface ModeConfig {
  id: Mode;
  icon: string;
  name: string;
  description: string;
}

export const MODES: ModeConfig[] = [
  {
    id: "bug-fix",
    icon: "🔧",
    name: "Fix a Problem",
    description: "Something's broken and you need help fixing it without breaking other things",
  },
  {
    id: "new-feature",
    icon: "✨",
    name: "Build Something New",
    description: "You want to add a new feature or page to your app",
  },
  {
    id: "design-change",
    icon: "🎨",
    name: "Change the Look",
    description: "You want to move, remove, or rearrange things on your screen",
  },
];
