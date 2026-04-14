import React, { useCallback, useRef, useState } from 'react';

interface MessageInputProps {
  onSend: (content: string) => void;
  disabled: boolean;
}

export function MessageInput({ onSend, disabled }: MessageInputProps): React.ReactElement {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value, disabled, onSend]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setValue(e.target.value);
      // Auto-grow textarea
      const ta = e.target;
      ta.style.height = 'auto';
      ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
    },
    []
  );

  const formStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    padding: '12px 16px',
    borderTop: '1px solid #2a2a3a',
    background: '#15151e',
  };

  const textareaStyle: React.CSSProperties = {
    flex: 1,
    resize: 'none',
    background: '#1e1e2a',
    border: '1px solid #3a3a4a',
    borderRadius: '12px',
    color: '#e8e8f0',
    fontSize: '15px',
    lineHeight: '1.5',
    padding: '10px 14px',
    outline: 'none',
    fontFamily: 'inherit',
    minHeight: '44px',
    maxHeight: '180px',
    overflowY: 'auto',
    transition: 'border-color 0.15s',
  };

  const buttonStyle: React.CSSProperties = {
    flexShrink: 0,
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    border: 'none',
    cursor: disabled || !value.trim() ? 'not-allowed' : 'pointer',
    background: disabled || !value.trim() ? '#2a2a3a' : '#5865f2',
    color: '#e8e8f0',
    fontSize: '18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.15s, transform 0.1s',
    transform: 'scale(1)',
  };

  return (
    <div style={formStyle}>
      <textarea
        ref={textareaRef}
        style={textareaStyle}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder={disabled ? 'Connecting…' : 'Type a message… (Enter to send, Shift+Enter for newline)'}
        disabled={disabled}
        rows={1}
        aria-label="Message input"
      />
      <button
        style={buttonStyle}
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        title="Send (Enter)"
      >
        ↑
      </button>
    </div>
  );
}
