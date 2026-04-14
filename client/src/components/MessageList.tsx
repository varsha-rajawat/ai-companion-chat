import React, { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';
import { Message } from './Message';

interface MessageListProps {
  messages: ChatMessage[];
}

export function MessageList({ messages }: MessageListProps): React.ReactElement {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const containerStyle: React.CSSProperties = {
    flex: 1,
    overflowY: 'auto',
    paddingTop: '16px',
    paddingBottom: '8px',
    scrollbarWidth: 'thin',
    scrollbarColor: '#3a3a4a transparent',
  };

  const emptyStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: '12px',
    color: '#6060a0',
    userSelect: 'none',
  };

  if (messages.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={emptyStyle}>
          <span style={{ fontSize: '40px' }}>💬</span>
          <p style={{ margin: 0, fontSize: '15px' }}>Start a conversation…</p>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {messages.map((m) => (
        <Message key={m.id} message={m} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
