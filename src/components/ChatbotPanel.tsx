import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, CornerDownRight, Send, Trash2, Wrench } from 'lucide-react';
import { CompilerDiagnostic, LanguageMode } from '../compiler/types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface ChatbotPanelProps {
  mode: LanguageMode;
  code: string;
  diagnostics: CompilerDiagnostic[];
  lastOutput: string[];
  onApplyCode: (newCode: string) => void;
  externalPromptRequest: { id: number; prompt: string } | null;
}

interface ParsedSegment {
  type: 'text' | 'code';
  content: string;
  lang?: string;
}

function parseMessageSegments(text: string): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ type: 'text', content: text.slice(lastIdx, match.index) });
    }
    segments.push({
      type: 'code',
      lang: match[1] || 'zaban',
      content: match[2].replace(/\n$/, ''),
    });
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    segments.push({ type: 'text', content: text.slice(lastIdx) });
  }

  return segments;
}

function containsUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export const ChatbotPanel: React.FC<ChatbotPanelProps> = ({
  mode,
  code,
  diagnostics,
  lastOutput,
  onApplyCode,
  externalPromptRequest,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Salam! I am your real-time SYNTAX BRIDGE coding and syntax debugging assistant. Ask me to write code in Roman Urdu or Pure Urdu, explain logic, or fix any compiler errors in your editor.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [includeContext, setIncludeContext] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastExternalIdRef = useRef<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const assistantId = `a-${Date.now() + 1}`;
    const historySnapshot = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    setInput('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          mode,
          code: includeContext ? code : '',
          diagnostics: includeContext ? diagnostics : [],
          lastOutput: includeContext ? lastOutput : [],
        }),
      });

      if (!response.ok || !response.body) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const clean = line.trim();
          if (!clean.startsWith('data:')) continue;
          const jsonStr = clean.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              text?: string;
              error?: string;
              done?: boolean;
            };
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.text) {
              accumulated += payload.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
              );
            }
          } catch (innerErr) {
            if (innerErr instanceof SyntaxError) continue;
            throw innerErr;
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach AI debugging assistant.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: msg, isError: true } : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (
      externalPromptRequest &&
      externalPromptRequest.id !== lastExternalIdRef.current
    ) {
      lastExternalIdRef.current = externalPromptRequest.id;
      void sendMessage(externalPromptRequest.prompt);
    }
  }, [externalPromptRequest]);

  const handleCopy = (blockId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(blockId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const quickActions = [
    {
      label: diagnostics.length > 0 ? 'Fix Syntax Errors' : 'Check My Syntax',
      prompt:
        diagnostics.length > 0
          ? `Debug and fix the ${diagnostics.length} syntax/runtime error(s) in my current ${
              mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'
            } code and provide the complete corrected code.`
          : `Review my current ${
              mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'
            } code for edge cases or syntax improvements.`,
    },
    {
      label: 'Explain Code',
      prompt: `Explain what my current ${
        mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'
      } code does line by line.`,
    },
    {
      label: mode === 'urdu' ? 'Write Loop Example' : 'Write Loop Example',
      prompt:
        mode === 'urdu'
          ? 'خالص اردو میں پائتھون طرز پر ہر...میں (for loop) اور اگر/ورنہ کی ایک آسان مثال لکھیں۔'
          : 'Write a clean Python-style Roman Urdu Zaban example using kaam, har ... mein tak(...), and agar/warna.',
    },
  ];

  return (
    <aside className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#2B2E33] border border-[#D1D5DB] dark:border-[#454A52] rounded-lg overflow-hidden">
      {/* Chatbot Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F9FAFB] dark:bg-[#26292E] border-b border-[#D1D5DB] dark:border-[#454A52]">
        <div className="min-w-0">
          <h2 className="font-display font-semibold text-sm text-[#111827] dark:text-[#ECEFF4] truncate">
            Real-Time Code &amp; Syntax Debugger
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
            Aware of your {mode === 'urdu' ? 'Pure Urdu' : 'Roman Urdu'} buffer
            {diagnostics.length > 0 ? ` · ${diagnostics.length} error(s)` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: 'welcome',
                role: 'assistant',
                content:
                  'Conversation cleared. Share any Roman Urdu or Pure Urdu coding question or compiler error to debug.',
              },
            ])
          }
          title="Clear conversation"
          className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#E5E7EB] dark:text-[#9CA3AF] dark:hover:text-[#ECEFF4] dark:hover:bg-[#32363C] transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Action Bar */}
      <div className="flex items-center gap-1.5 px-3 py-2 bg-[#F9FAFB] dark:bg-[#2B2E33] border-b border-[#E5E7EB] dark:border-[#3A3F47] overflow-x-auto">
        {quickActions.map((qa) => (
          <button
            key={qa.label}
            type="button"
            disabled={isStreaming}
            onClick={() => void sendMessage(qa.prompt)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] hover:bg-[#F3F4F6] text-[#111827] border-[#D1D5DB] dark:bg-[#32363C] dark:hover:bg-[#3D4249] dark:text-[#ECEFF4] border dark:border-[#454A52] rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Wrench className="w-3 h-3 text-[#D97706] dark:text-[#F59E0B]" />
            <span>{qa.label}</span>
          </button>
        ))}
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const segments = parseMessageSegments(msg.content);

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1 px-1">
                {isUser ? 'You' : 'SYNTAX BRIDGE Assistant'}
              </span>
              <div
                className={`max-w-[94%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed border ${
                  msg.isError
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] dark:bg-[#32292B] dark:border-[#7F3D42] dark:text-[#FCA5A5]'
                    : isUser
                    ? 'bg-[#E5E7EB] border-[#D1D5DB] text-[#111827] dark:bg-[#383D45] dark:border-[#4B515B] dark:text-[#ECEFF4]'
                    : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#1F2937] dark:bg-[#26292E] dark:border-[#3F444C] dark:text-[#E5E9F0]'
                }`}
              >
                {msg.content === '' && isStreaming ? (
                  <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Analyzing code...</span>
                ) : (
                  <div className="space-y-2.5">
                    {segments.map((seg, i) => {
                      if (seg.type === 'code') {
                        const blockId = `${msg.id}-code-${i}`;
                        const isCodeRtl = containsUrduScript(seg.content);
                        return (
                          <div
                            key={blockId}
                            className="my-1.5 rounded-md border border-[#D1D5DB] dark:border-[#454A52] bg-[#FFFFFF] dark:bg-[#32363C] overflow-hidden"
                          >
                            <div className="flex items-center justify-between px-3 py-1.5 bg-[#F3F4F6] dark:bg-[#2B2E33] border-b border-[#D1D5DB] dark:border-[#454A52] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                              <span className="font-mono">{seg.lang}</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCopy(blockId, seg.content)}
                                  className="inline-flex items-center gap-1 text-xs text-[#4B5563] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-[#ECEFF4] transition-colors"
                                >
                                  {copiedId === blockId ? (
                                    <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#6EE7B7]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedId === blockId ? 'Copied' : 'Copy'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onApplyCode(seg.content)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-[#F59E0B] text-[#181A1D] rounded hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
                                >
                                  <CornerDownRight className="w-3 h-3" />
                                  <span>Apply to Editor</span>
                                </button>
                              </div>
                            </div>
                            <pre
                              dir={isCodeRtl ? 'rtl' : 'ltr'}
                              className={`p-3 text-xs overflow-x-auto text-[#111827] dark:text-[#ECEFF4] leading-relaxed ${
                                isCodeRtl ? 'text-right' : 'text-left'
                              }`}
                              style={{
                                fontFamily: isCodeRtl
                                  ? '"Noto Naskh Arabic", "JetBrains Mono", monospace'
                                  : '"JetBrains Mono", monospace',
                              }}
                            >
                              <code>{seg.content}</code>
                            </pre>
                          </div>
                        );
                      }

                      const isTextRtl = containsUrduScript(seg.content);
                      return (
                        <div
                          key={`${msg.id}-txt-${i}`}
                          dir={isTextRtl ? 'rtl' : 'ltr'}
                          className={`whitespace-pre-wrap break-words ${
                            isTextRtl ? 'text-right' : 'text-left'
                          }`}
                        >
                          {seg.content}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Chat Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 bg-[#F9FAFB] dark:bg-[#26292E] border-t border-[#D1D5DB] dark:border-[#454A52] space-y-2"
      >
        <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="accent-[#F59E0B] rounded"
            />
            <span>Sync editor code &amp; compiler errors</span>
          </label>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            dir={mode === 'urdu' ? 'rtl' : 'ltr'}
            placeholder={
              mode === 'urdu'
                ? 'کوڈ لکھنے یا غلطی درست کرنے کے لیے پوچھیں...'
                : 'Ask to debug syntax, write functions, or explain code...'
            }
            className="flex-1 bg-[#FFFFFF] dark:bg-[#32363C] border border-[#D1D5DB] dark:border-[#454A52] rounded-md px-3 py-2 text-sm text-[#111827] dark:text-[#ECEFF4] placeholder-[#9CA3AF] dark:placeholder-[#8B949E] resize-none focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isStreaming}
            aria-label="Send message"
            className="h-10 px-3.5 bg-[#F59E0B] text-[#181A1D] font-semibold text-xs rounded-md hover:bg-[#FBBF24] disabled:opacity-40 transition-colors inline-flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </form>
    </aside>
  );
};
