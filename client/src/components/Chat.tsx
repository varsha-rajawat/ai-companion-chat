import React from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import type { ConnectionStatus } from '../types';

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connecting: '⏳ Connecting…',
  connected: '🟢 Connected',
  disconnected: '🔴 Disconnected',
  error: '⚠️ Connection failed',
};

const STATUS_COLORS: Record<ConnectionStatus, string> = {
  connecting: '#888',
  connected: '#4caf50',
  disconnected: '#f44336',
  error: '#ff9800',
};

export function Chat(): React.ReactElement {
  const { messages, status, isStreaming, sendMessage, startNewSession } =
    useWebSocket();

  const isInputDisabled =
    status !== 'connected' || isStreaming;

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 20px',
    borderBottom: '1px solid #2a2a3a',
    background: '#15151e',
    flexShrink: 0,
  };

  const titleStyle: React.CSSProperties = {
    fontSize: '17px',
    fontWeight: 600,
    color: '#e8e8f0',
    margin: 0,
  };

  const statusStyle: React.CSSProperties = {
    fontSize: '12px',
    color: STATUS_COLORS[status],
    fontWeight: 500,
  };

  const newChatBtnStyle: React.CSSProperties = {
    background: 'transparent',
    border: '1px solid #3a3a4a',
    borderRadius: '8px',
    color: '#a0a0c0',
    cursor: 'pointer',
    fontSize: '13px',
    padding: '6px 12px',
    transition: 'border-color 0.15s, color 0.15s',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        maxWidth: '800px',
        margin: '0 auto',
        width: '100%',
      }}
    >
      {/* Header */}
      <header style={headerStyle}>
        <h1 style={titleStyle}>AI Companion</h1>
        <span style={statusStyle}>{STATUS_LABELS[status]}</span>
        <button
          style={newChatBtnStyle}
          onClick={startNewSession}
          disabled={status !== 'connected'}
          title="Start a new conversation"
        >
          + New Chat
        </button>
      </header>

      {/* Message list */}
      <MessageList messages={messages} />

      {/* Input area */}
      <MessageInput onSend={sendMessage} disabled={isInputDisabled} />

      {/* Global keyframe styles */}
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
        textarea:focus {
          border-color: #5865f2 !important;
          box-shadow: 0 0 0 2px rgba(88, 101, 242, 0.25);
        }
      `}</style>
    </div>
  );
}
