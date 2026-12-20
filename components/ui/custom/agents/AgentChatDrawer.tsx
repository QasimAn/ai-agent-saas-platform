"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Paperclip, Sparkles } from "lucide-react";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { CreatedAgentType } from "./CreateAgent";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  agent: CreatedAgentType | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type ChatMessage = {
  id: string;
  role: "user" | "agent";
  content: string;
};

function AgentChatDrawer({ agent, open, onOpenChange }: Props) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAgentReplying, setIsAgentReplying] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isAgentReplying]);

  const sendMessage = async () => {
    const message = prompt.trim();
    if (!message || isAgentReplying) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };

    setMessages((prev) => [...prev, userMessage]);
    setPrompt("");
    setIsAgentReplying(true);

    try {
      const result = await axios.post("/api/agent/run", {
            agentConfig: agent,
            agentId: agent?.agentId,
            input: prompt
        })

        console.log(result.data?.finalOutput);

      const agentMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "agent",
        content:
  typeof result.data?.finalOutput === "string"
    ? result.data.finalOutput
    : JSON.stringify(result.data?.finalOutput ?? "No response"),
      };
      setMessages((prev) => [...prev, agentMessage]);
    } catch (error: any)
     {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "agent",
          content: `Sorry, I couldn't process your message. ${
  error?.response?.data?.error ?? "Please try again."
}`,
        },
      ]);
    } finally {
      setIsAgentReplying(false);
    }
  };

  if(!agent) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {/* Header (rebuilt) */}
        <SheetHeader className="shrink-0 border-b p-4">
          <div className="flex items-center gap-3">
            <img
              src={agent?.agentImage}
              alt={agent?.name || "Agent"}
              className="size-10 rounded-full border bg-background"
            />
            <div>
              <SheetTitle>{agent?.name}</SheetTitle>
              <SheetDescription>
                Chat with your agent and give it a task.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Empty state (rebuilt) */}
          {messages.length === 0 && (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-purple-100">
                <Sparkles className="size-5 text-purple-600" />
              </div>
              <h2 className="text-sm font-medium">
                Start a chat with {agent?.name}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {agent?.objective || agent?.description}
              </p>
            </div>
          )}

          <AgentMessage
            agent={agent}
            content={`Hi! I'm ${agent?.name}. What would you like me to help you with today?`}
          />

          {messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end">
                <Bubble align="end" variant="default">
                  <BubbleContent>
                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  </BubbleContent>
                </Bubble>
              </div>
            ) : (
              <AgentMessage
                key={message.id}
                agent={agent}
                content={message.content}
              />
            )
          )}

          {isAgentReplying && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {agent?.name} is thinking...
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 border-t bg-background p-3">
          <div className="rounded-2xl border p-2 shadow-sm">
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                isAgentReplying
                  ? `${agent?.name} is replying...`
                  : `Message ${agent?.name}...`
              }
              disabled={isAgentReplying}
              aria-label="Message your agent"
              className="max-h-40 min-h-16 resize-none border-0 shadow-none focus-visible:ring-0"
            />

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Attach a file"
              >
                <Paperclip className="size-4" />
              </Button>

              <Button
                type="button"
                size="icon"
                onClick={sendMessage}
                disabled={!prompt.trim() || isAgentReplying}
                className="rounded-full bg-purple-600 hover:bg-purple-700"
                aria-label="Send message"
              >
                {isAgentReplying ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function AgentMessage({
  agent,
  content,
}: {
  agent: CreatedAgentType;
  content: string;
}) {
  return (
    <div className="flex items-end gap-2">
      <img
        src={agent.agentImage}
        alt={agent.name || "Agent"}
        className="size-8 rounded-full border bg-background"
      />

      <Bubble align="start" variant="outline">
        <BubbleContent>
          <div className="whitespace-pre-wrap break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              >
                {content}
                </ReactMarkdown>
                </div>
        </BubbleContent>
      </Bubble>
    </div>
  );
}

export default AgentChatDrawer;