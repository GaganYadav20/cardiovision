/**
 * components/ChatbotSidebar.tsx
 * ------------------------------
 * A floating AI chat assistant available on every dashboard page.
 *
 * UI structure:
 *  - A circular button in the bottom-right corner opens the chat panel.
 *  - The panel slides in from the right and shows the conversation history.
 *  - Users type a message and press Enter or the send button.
 *  - The AI response streams in word-by-word (like ChatGPT) using Server-Sent Events.
 *
 * HOW STREAMING WORKS:
 *  The backend sends the AI response as a stream of small chunks instead of
 *  one big response. The browser reads them one-by-one using the Fetch ReadableStream
 *  API. Each chunk contains a small piece of the AI's reply (e.g. a few words).
 *  We append each chunk to the last message in the list so it appears to "type".
 *
 *  The stream format is SSE (Server-Sent Events):
 *    data: {"content":"Hello"}\n\n
 *    data: {"content":" world"}\n\n
 *    data: [DONE]\n\n
 *
 * MARKDOWN SUPPORT:
 *  AI responses can contain markdown (bold, bullet lists, headings, etc.).
 *  We use the ReactMarkdown component to render them as proper HTML.
 */
"use client";

import { useState, useRef, useEffect } from "react";
import { Send, MessageSquare, X, Trash2, Loader2, Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import api from "@/services/api";

export default function ChatbotSidebar() {
  // ── State ─────────────────────────────────────────────────────────────────────
  const [isOpen,   setIsOpen]   = useState(false);                              // panel open/closed
  const [messages, setMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]); // chat history
  const [input,    setInput]    = useState("");                                  // current text in the input box
  const [loading,  setLoading]  = useState(false);                              // waiting for AI response

  // A ref to the invisible div at the bottom of the messages list.
  // Calling scrollIntoView() on it scrolls the chat down to the latest message.
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to the newest message whenever messages update or the panel opens
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // ── handleSend() — send a message and stream the AI response ─────────────────
  const handleSend = async () => {
    if (!input.trim()) return; // ignore empty messages

    const userMsg = input.trim();

    // 1. Add the user's message to the chat immediately
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setInput(""); // clear the input box
    setLoading(true);

    try {
      // 2. Add a blank placeholder for the AI's reply (we will fill it in as chunks arrive)
      setMessages((prev) => [...prev, { role: "ai", content: "" }]);

      // 3. Open a streaming HTTP connection to the backend
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

      const response = await fetch(`${baseUrl}/chat/stream`, {
        method:  "POST",
        headers: {
          "Content-Type":  "application/json",
        },
        body: JSON.stringify({ message: userMsg }),
      });

      if (!response.ok) {
        throw new Error("Failed to stream response");
      }

      setLoading(false); // stop the "thinking" spinner — chunks are now arriving

      // 4. Set up the SSE reader
      const reader  = response.body?.getReader(); // reads the raw byte stream
      const decoder = new TextDecoder();           // converts bytes to text
      let done   = false;
      let buffer = ""; // accumulates partial chunks between reads

      // 5. Loop: read chunks until the stream signals [DONE] or ends
      while (reader && !done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;

        if (value) {
          // Decode the chunk and append it to our buffer
          buffer += decoder.decode(value, { stream: true });

          // SSE events are separated by double newlines (\n\n)
          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || ""; // keep the incomplete last block in the buffer

          for (const block of blocks) {
            // Strip the "data: " prefix that SSE adds to each event
            const dataStr = block.replace(/^data:\s*/, "").trim();

            if (dataStr === "[DONE]") {
              // The backend signalled that the full response has been sent
              done = true;
              break;
            }

            if (dataStr) {
              try {
                const data = JSON.parse(dataStr);

                if (data.content) {
                  // Append the new chunk to the LAST message in the list (the AI placeholder)
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastIndex   = newMessages.length - 1;
                    // Clone the message object so React detects the change
                    const lastMessage = { ...newMessages[lastIndex] };
                    lastMessage.content += data.content;
                    newMessages[lastIndex] = lastMessage;
                    return newMessages;
                  });
                } else if (data.error) {
                  // The backend sent an error inside the stream
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastIndex   = newMessages.length - 1;
                    const lastMessage = { ...newMessages[lastIndex] };
                    lastMessage.content += `\n[Error: ${data.error}]`;
                    newMessages[lastIndex] = lastMessage;
                    return newMessages;
                  });
                }
              } catch (e) {
                console.error("Failed to parse SSE data", dataStr);
              }
            }
          }
        }
      }
    } catch (error: any) {
      // Network or server error — replace the blank AI placeholder with an error message
      console.error("Chat error:", error);
      setMessages((prev) => {
        const lastMsg = prev[prev.length - 1];
        if (lastMsg.role === "ai" && lastMsg.content === "") {
          lastMsg.content = "Sorry, I am having trouble connecting right now.";
          return [...prev];
        }
        return [...prev, { role: "ai", content: "Sorry, I am having trouble connecting right now." }];
      });
    } finally {
      setLoading(false);
    }
  };

  // ── handleClear() — delete all chat history ───────────────────────────────────
  const handleClear = async () => {
    try {
      await api.delete("/chat/clear"); // ask the backend to delete server-side history
      setMessages([]);                 // clear the local message list
    } catch (error) {
      console.error("Failed to clear chat history", error);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── FLOATING ACTION BUTTON ───────────────────────────────────────────── */}
      {/* Circular green button in the bottom-right corner that opens the chat panel */}
      <button
        onClick={() => setIsOpen(true)}
        title="Open Chatbot"
        aria-label="Open Chatbot"
        className={`fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary shadow-lg shadow-primary/20 flex items-center justify-center text-on-primary hover:scale-105 transition-all z-40 ${
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {/* ── CHAT PANEL ────────────────────────────────────────────────────────── */}
      {/* Slides in from the right when isOpen is true */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-96 bg-surface-1 border-l border-hairline shadow-2xl z-50 flex flex-col transition-transform duration-300 transform ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* ── Panel header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-ink">CardioBot AI</h3>
              <p className="text-xs text-primary-400">Your Medical AI Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Clear history button */}
            <button
              onClick={handleClear}
              title="Clear Chat History"
              aria-label="Clear Chat History"
              className="p-2 text-ink-mute hover:text-red-400 transition-colors rounded-lg hover:bg-surface-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {/* Close button */}
            <button
              onClick={() => setIsOpen(false)}
              title="Close Chatbot"
              aria-label="Close Chatbot"
              className="p-2 text-ink-mute hover:text-ink transition-colors rounded-lg hover:bg-surface-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Messages list ─────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Empty state — shown when no messages exist yet */}
          {messages.length === 0 && (
            <div className="text-center text-ink-faint my-10 space-y-3">
              <Bot className="w-12 h-12 mx-auto text-gray-600 opacity-50" />
              <p className="text-sm">Hi! I am CardioBot. Ask me about your predictions, heart health, or the uploaded report.</p>
            </div>
          )}

          {/* Render each message bubble */}
          {messages.map((msg, i) => {
            // Don't render the empty AI placeholder while it's loading
            if (msg.role === "ai" && !msg.content && loading) return null;

            return (
              <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                {/* Avatar icon — Bot for AI, User for the human */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === "user" ? "bg-teal-500/20 text-teal-400" : "bg-primary-500/20 text-primary-400"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message bubble */}
                <div className={`max-w-[75%] p-3 rounded-2xl text-sm ${
                  msg.role === "user"
                    ? "bg-teal-500/10 text-teal-50 rounded-tr-none border border-teal-500/20"
                    : "bg-surface-3 text-gray-200 rounded-tl-none border border-hairline"
                }`}>
                  {/* Render markdown (bold, lists, headings, etc.) */}
                  <div className="space-y-2 leading-relaxed">
                    <ReactMarkdown
                      components={{
                        p:          ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                        ul:         ({node, ...props}) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                        ol:         ({node, ...props}) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                        li:         ({node, ...props}) => <li {...props} />,
                        strong:     ({node, ...props}) => <strong className="font-semibold text-ink" {...props} />,
                        h1:         ({node, ...props}) => <h1 className="text-xl font-bold text-ink mb-2 mt-4 first:mt-0" {...props} />,
                        h2:         ({node, ...props}) => <h2 className="text-lg font-bold text-ink mb-2 mt-4 first:mt-0" {...props} />,
                        h3:         ({node, ...props}) => <h3 className="text-base font-semibold text-ink mb-2 mt-3 first:mt-0" {...props} />,
                        h4:         ({node, ...props}) => <h4 className="text-sm font-semibold text-ink mb-2 mt-3 first:mt-0" {...props} />,
                        hr:         ({node, ...props}) => <hr className="border-hairline-strong my-4" {...props} />,
                        blockquote: ({node, ...props}) => <blockquote className="border-l-2 border-primary-500 pl-4 py-1 text-ink-mute italic my-2" {...props} />,
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            );
          })}

          {/* "Thinking" indicator shown while waiting for the first chunk */}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="max-w-[75%] p-3 rounded-2xl bg-surface-3 border border-hairline rounded-tl-none flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-primary-400 animate-spin" />
                <span className="text-sm text-ink-mute">CardioBot is thinking...</span>
              </div>
            </div>
          )}

          {/* Invisible anchor div — scrollIntoView() is called on this to scroll down */}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Input area ───────────────────────────────────────────────────────── */}
        <div className="p-4 border-t border-hairline bg-surface-2">
          <div className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()} // send on Enter key
              placeholder="Ask anything..."
              className="w-full bg-surface-3 border border-hairline rounded-xl py-3 pl-4 pr-12 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-primary-500/50 transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              title="Send Message"
              aria-label="Send Message"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-primary-400 hover:text-primary-300 disabled:opacity-50 disabled:hover:text-primary-400 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="text-center mt-2">
            <span className="text-[10px] text-gray-600">AI can make mistakes. Consider verifying important information.</span>
          </div>
        </div>
      </div>

      {/* ── MOBILE BACKDROP ──────────────────────────────────────────────────── */}
      {/* Tap outside the chat panel to close it (mobile only) */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 sm:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
