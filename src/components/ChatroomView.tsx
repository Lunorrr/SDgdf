import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  CornerUpLeft,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { extractChatDisplayName } from '../utils/chatAuthHelpers';
import type { ChatMessageItem, CloudSyncStatus } from '../utils/firebaseSync';

interface ChatroomViewProps {
  messages: ChatMessageItem[];
  chatLocked: boolean;
  firebaseUser: User | null;
  isCloudAdmin: boolean;
  cloudStatus: CloudSyncStatus;
  onSignInUser: (username: string, password: string) => Promise<void>;
  onSignUpUser: (username: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSendMessage: (handle: string, text: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
}

const HANDLE_STORAGE_KEY = 'lux_chat_handle_v1';
const COOLDOWN_MS = 1500;
const QUICK_EMOJIS = ['🔥', '🎮', '🚀', '💀', '👀', '✅'];

const AVATAR_SWATCHES = [
  'bg-sky-500/20 text-sky-300 border-sky-400/25',
  'bg-emerald-500/20 text-emerald-300 border-emerald-400/25',
  'bg-amber-500/20 text-amber-300 border-amber-400/25',
  'bg-rose-500/20 text-rose-300 border-rose-400/25',
  'bg-indigo-500/20 text-indigo-300 border-indigo-400/25',
  'bg-cyan-500/20 text-cyan-300 border-cyan-400/25',
];

function avatarStyleForHandle(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_SWATCHES[Math.abs(hash) % AVATAR_SWATCHES.length];
}

function readSavedHandle(): string {
  try {
    return localStorage.getItem(HANDLE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function formatMessageTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ChatroomView({
  messages,
  chatLocked,
  firebaseUser,
  isCloudAdmin,
  cloudStatus,
  onSignInUser,
  onSignUpUser,
  onSignOut,
  onSendMessage,
  onDeleteMessage,
}: ChatroomViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState<string>(() => readSavedHandle());
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const feedEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLInputElement>(null);

  const accountName = firebaseUser ? extractChatDisplayName(firebaseUser) : '';

  const activeParticipantsCount = useMemo(() => {
    const names = new Set<string>();
    for (const m of messages) {
      if (m.handle) names.add(m.handle.toLowerCase());
    }
    return names.size;
  }, [messages]);

  useEffect(() => {
    if (firebaseUser && accountName && !handle) {
      setHandle(accountName);
      try {
        localStorage.setItem(HANDLE_STORAGE_KEY, accountName);
      } catch {
        // ignore
      }
    }
  }, [firebaseUser, accountName, handle]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    if (!lastSentAt) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current - lastSentAt >= COOLDOWN_MS) {
        window.clearInterval(id);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [lastSentAt]);

  const cooldownRemainingMs = Math.max(0, COOLDOWN_MS - (nowMs - lastSentAt));

  const handleSaveHandle = (next: string) => {
    const trimmed = next.slice(0, 24);
    setHandle(trimmed);
    setErrorMsg(null);
    try {
      localStorage.setItem(HANDLE_STORAGE_KEY, trimmed);
    } catch {
      // ignore
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setAuthBusy(true);
    try {
      if (authMode === 'signup') {
        await onSignUpUser(username, password);
      } else {
        await onSignInUser(username, password);
      }
      const cleanName = username.trim().slice(0, 24);
      if (cleanName) {
        handleSaveHandle(cleanName);
      }
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (chatLocked && !isCloudAdmin) {
      setErrorMsg('Chatroom is currently locked by an operator.');
      return;
    }
    if (!firebaseUser) {
      setErrorMsg('Log in or create an account below to send messages.');
      return;
    }
    const cleanHandle = (handle.trim() || accountName).slice(0, 24);
    const cleanDraft = draft.trim();
    if (!cleanHandle) {
      setErrorMsg('Enter a nickname before sending a message.');
      return;
    }
    if (!cleanDraft) {
      setErrorMsg('Message cannot be empty.');
      return;
    }
    if (cooldownRemainingMs > 0) {
      setErrorMsg(`Wait ${(cooldownRemainingMs / 1000).toFixed(1)}s before sending again.`);
      return;
    }

    setSending(true);
    try {
      await onSendMessage(cleanHandle, cleanDraft);
      setDraft('');
      setLastSentAt(Date.now());
      setNowMs(Date.now());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleReplyMention = (targetHandle: string) => {
    const tag = `@${targetHandle} `;
    setDraft((prev) => (prev.startsWith(tag) ? prev : `${tag}${prev}`).slice(0, 400));
    composerRef.current?.focus();
  };

  const handleCopyMessage = async (msg: ChatMessageItem) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId((cur) => (cur === msg.id ? null : cur)), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const statusText = chatLocked
    ? 'Chat Locked'
    : cloudStatus.connected
      ? 'Live · Connected'
      : 'Connecting...';

  return (
    <section
      aria-label="Lux Live Chatroom"
      className="lux-enter flex-1 w-full max-w-[980px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-4"
    >
      {/* Header & Account Status */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-semibold tracking-tight text-[#F4F4F6]">
              Chatroom
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#787882]">
              · {statusText}
            </span>
          </div>
          <p className="text-xs text-[#787882] mt-1">
            Real-time room. Sign up or log in with a handle to chat, mention friends, and share links.
          </p>
        </div>

        {firebaseUser && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#A1A1AA] font-mono-tabular">
              @{accountName}
            </span>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Obsidian Chat Frame */}
      <div className="lux-card rounded-2xl flex flex-col flex-1 min-h-[550px] max-h-[73vh] overflow-hidden shadow-[0_18px_60px_rgba(0,0,0,0.45)]">
        {/* Channel Bar */}
        <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-black/30">
          <div className="flex items-center gap-3 text-xs text-[#F4F4F6]">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 lux-accent-text" />
              <span className="font-semibold"># general</span>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#787882]">
              {messages.length} msgs · {activeParticipantsCount} active
            </span>
            {isCloudAdmin && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-sky-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Operator
              </span>
            )}
          </div>

          {firebaseUser && (
            <div className="flex items-center gap-2">
              <label htmlFor="chat-handle-input" className="text-[11px] text-[#787882]">
                Display Name
              </label>
              <input
                id="chat-handle-input"
                type="text"
                maxLength={24}
                value={handle}
                onChange={(e) => handleSaveHandle(e.target.value)}
                placeholder={accountName || 'Nickname...'}
                className="w-36 rounded-lg px-2.5 py-1 bg-black/45 border border-white/[0.08] text-xs text-[#F4F4F6] placeholder:text-[#787882] focus:outline-none focus:border-white/25"
              />
            </div>
          )}
        </div>

        {/* Message Feed */}
        <div
          data-testid="chat-message-feed"
          className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-1"
        >
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 py-12">
              <p className="text-sm font-medium text-[#F4F4F6]">
                No messages yet
              </p>
              <p className="text-xs text-[#787882]">
                Start the conversation below. Messages update live in real time.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const isGrouped = Boolean(
                prev &&
                  prev.authorUid === msg.authorUid &&
                  prev.handle === msg.handle &&
                  Math.abs(msg.createdAtMs - prev.createdAtMs) < 150000,
              );
              const isMine = Boolean(firebaseUser && msg.authorUid === firebaseUser.uid);
              const canDelete = isMine || isCloudAdmin;
              const initials = (msg.handle || '?').slice(0, 2).toUpperCase();

              return (
                <div
                  key={msg.id}
                  className={`group relative rounded-xl px-3 py-1.5 hover:bg-white/[0.03] transition-colors flex items-start gap-3 ${
                    isGrouped ? 'mt-0' : 'mt-2.5'
                  }`}
                >
                  {isGrouped ? (
                    <div className="w-8 shrink-0 text-right pt-0.5">
                      <span className="opacity-0 group-hover:opacity-100 font-mono-tabular text-[10px] text-[#787882] transition-opacity">
                        {formatMessageTime(msg.createdAtMs)}
                      </span>
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[11px] font-semibold shrink-0 mt-0.5 ${
                        msg.role === 'operator'
                          ? 'bg-white/15 text-white border-white/30'
                          : avatarStyleForHandle(msg.handle)
                      }`}
                    >
                      {initials}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {!isGrouped && (
                      <div className="flex flex-wrap items-baseline gap-2 mb-0.5">
                        <span
                          className={`text-xs font-semibold ${
                            msg.role === 'operator' ? 'text-white' : 'text-[#F4F4F6]'
                          }`}
                        >
                          {msg.handle}
                        </span>
                        {msg.role === 'operator' && (
                          <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-sky-300">
                            Operator
                          </span>
                        )}
                        <span className="font-mono-tabular text-[10px] text-[#787882]">
                          {formatMessageTime(msg.createdAtMs)}
                        </span>
                      </div>
                    )}

                    <p className="text-[13.5px] text-[#E4E4E7] leading-relaxed break-words">
                      {msg.text}
                    </p>
                  </div>

                  {/* Message Hover Actions */}
                  <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                    {firebaseUser && (
                      <button
                        type="button"
                        onClick={() => handleReplyMention(msg.handle)}
                        title={`Mention @${msg.handle}`}
                        aria-label={`Mention ${msg.handle}`}
                        className="lux-btn-ghost w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <CornerUpLeft className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(msg)}
                      title="Copy message"
                      aria-label={`Copy message from ${msg.handle}`}
                      className="lux-btn-ghost w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                    >
                      {copiedMsgId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void onDeleteMessage(msg.id)}
                        title="Delete message"
                        aria-label={`Delete message from ${msg.handle}`}
                        className="lux-btn-ghost w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={feedEndRef} />
        </div>

        {/* Auth Gate or Message Composer */}
        <div className="p-3 sm:p-4 border-t border-white/[0.08] bg-black/35 flex flex-col gap-2.5">
          {chatLocked && !isCloudAdmin ? (
            <div className="rounded-xl px-3.5 py-2.5 bg-black/40 border border-white/[0.08] flex items-center gap-2 text-xs text-[#A1A1AA]">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Chatroom is currently locked by an operator.</span>
            </div>
          ) : !firebaseUser ? (
            <form onSubmit={handleAuthSubmit} className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Chat authentication mode"
                  className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-black/45 border border-white/[0.07]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMsg(null);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      authMode === 'login'
                        ? 'lux-btn-primary font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signup'}
                    onClick={() => {
                      setAuthMode('signup');
                      setErrorMsg(null);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      authMode === 'signup'
                        ? 'lux-btn-primary font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                <span className="text-[11px] text-[#787882]">
                  {authMode === 'signup'
                    ? 'Pick a handle & password (6+ chars) to join live chat'
                    : 'Sign in with your chatroom handle'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-4">
                  <label htmlFor="chat-auth-username" className="sr-only">
                    Username
                  </label>
                  <input
                    id="chat-auth-username"
                    type="text"
                    autoComplete="username"
                    maxLength={24}
                    disabled={authBusy}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Username"
                    className="w-full rounded-xl px-3.5 py-2 bg-black/45 border border-white/[0.08] text-xs text-[#F4F4F6] placeholder:text-[#787882] focus:outline-none focus:border-white/25"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor="chat-auth-password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="chat-auth-password"
                    type="password"
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    disabled={authBusy}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Password (min 6 chars)"
                    className="w-full rounded-xl px-3.5 py-2 bg-black/45 border border-white/[0.08] text-xs text-[#F4F4F6] placeholder:text-[#787882] focus:outline-none focus:border-white/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="sm:col-span-3 lux-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {authMode === 'signup' ? (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{authBusy ? 'Creating...' : 'Create Account'}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{authBusy ? 'Logging in...' : 'Log In'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSendSubmit} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-1">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => `${prev}${em}`.slice(0, 400));
                        composerRef.current?.focus();
                      }}
                      className="rounded-md px-1.5 py-0.5 text-xs hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <span className="font-mono-tabular text-[10px] text-[#787882]">
                  {draft.length}/400
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="chat-message-input" className="sr-only">
                  Chat message
                </label>
                <input
                  ref={composerRef}
                  id="chat-message-input"
                  type="text"
                  maxLength={400}
                  disabled={sending}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={`Message #general as ${handle.trim() || accountName || 'member'}...`}
                  className="flex-1 rounded-xl px-3.5 py-2.5 bg-black/45 border border-white/[0.08] text-sm text-[#F4F4F6] placeholder:text-[#787882] focus:outline-none focus:border-white/25"
                />
                <button
                  type="submit"
                  disabled={sending || cooldownRemainingMs > 0}
                  className="lux-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {cooldownRemainingMs > 0
                      ? `${(cooldownRemainingMs / 1000).toFixed(1)}s`
                      : sending
                        ? 'Sending'
                        : 'Send'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs text-red-400 px-1">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
