/**
 * useChat Hook
 * 
 * Manages chat state, message sending, rate limiting, and error handling.
 * Stores sessionId in sessionStorage for backend conversation continuity.
 */

import { useState, useRef, useCallback } from 'react';
import type { ChatMessage } from './chat.types';
import api from '@/lib/api';

// Generate unique tab ID to scope sessionStorage per tab
const TAB_ID = crypto.randomUUID();
const SESSION_ID_KEY = `ecostep_chat_session_id_${TAB_ID}`;
const RATE_LIMIT_MS = 1500; // 1.5 seconds between messages

interface UseChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  hasSession: boolean;
  sendMessage: (text: string, turnstileToken?: string) => Promise<void>;
  retryLastMessage: (turnstileToken?: string) => Promise<void>;
  clearChat: () => void;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'greeting',
  role: 'bot',
  text: "🌿 **Welcome to EcoGuide!** I'm your EcoStep Learning Assistant. Ask me how footstep energy works, what today's numbers mean, or how close we are to our goals.",
  timestamp: new Date(),
};

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const lastSendTimeRef = useRef<number>(0);
  const lastUserMessageRef = useRef<string>('');
  const sessionIdRef = useRef<string | null>(
    sessionStorage.getItem(SESSION_ID_KEY)
  );
  const [hasSession, setHasSession] = useState<boolean>(
    Boolean(sessionIdRef.current)
  );

  const sendMessage = useCallback(async (text: string, turnstileToken?: string) => {
    const trimmedText = text.trim();
    if (!trimmedText) return;

    // Client-side rate limiting
    const now = Date.now();
    const timeSinceLastSend = now - lastSendTimeRef.current;
    if (timeSinceLastSend < RATE_LIMIT_MS) {
      setError(`Please wait ${Math.ceil((RATE_LIMIT_MS - timeSinceLastSend) / 1000)} seconds before sending another message.`);
      return;
    }

    // Clear any previous error
    setError(null);

    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmedText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    lastSendTimeRef.current = now;
    lastUserMessageRef.current = trimmedText;

    try {
      const response = await api.chat.sendMessage(
        trimmedText,
        sessionIdRef.current || undefined,
        turnstileToken
      );

      // Store sessionId for continuity
      if (response.sessionId) {
        sessionIdRef.current = response.sessionId;
        sessionStorage.setItem(SESSION_ID_KEY, response.sessionId);
        setHasSession(true);
      }

      // Add bot response
      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        text: response.response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      
      // Check for specific error patterns
      if (errorMessage.includes('Too many messages')) {
        setError('Too many messages, try again in a moment.');
      } else if (errorMessage.toLowerCase().includes('human verification')) {
        sessionIdRef.current = null;
        sessionStorage.removeItem(SESSION_ID_KEY);
        setHasSession(false);
        setError(errorMessage);
      } else if (errorMessage.includes('Failed to connect') || errorMessage.includes("couldn't reach")) {
        setError("I couldn't reach EcoStep right now. Check your connection and try again.");
      } else {
        setError("I couldn't reach EcoStep right now. Check your connection and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const retryLastMessage = useCallback(async (turnstileToken?: string) => {
    if (lastUserMessageRef.current) {
      await sendMessage(lastUserMessageRef.current, turnstileToken);
    }
  }, [sendMessage]);

  const clearChat = useCallback(() => {
    setMessages([INITIAL_GREETING]);
    setError(null);
    setIsLoading(false);
    sessionIdRef.current = null;
    sessionStorage.removeItem(SESSION_ID_KEY);
    setHasSession(false);
  }, []);

  return {
    messages,
    isLoading,
    error,
    hasSession,
    sendMessage,
    retryLastMessage,
    clearChat,
  };
}
