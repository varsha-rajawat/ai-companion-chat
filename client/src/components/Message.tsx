import React from 'react';
import type { ChatMessage } from '../types';

interface MessageProps {
  message: ChatMessage;
}

const styles = {
  wrapper: (role: ChatMessage['role']): React.CSSProperties => ({
    display: 'flex',
    justifyContent: role === 'user' ? 'flex-end' : 'flex-start',
    marginBottom: '12px',
    padding: '0 16px',
    animationName: 'fadeUp',
    animationDuration: '0.2s',
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  }),
  bubble: (role: ChatMessage['role']): React.CSSProperties => ({
    maxWidth: '72%',
    padding: '10px 14px',
    borderRadius: role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
    background: role === 'user' ? '#5865f2' : '#1e1e2a',
    color: '#e8e8f0',
    fontSize: '15px',
    lineHeight: '1.55',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
  }),
  cursor: {
    display: 'inline-block',
    width: '2px',
    height: '14px',
    background: '#a0a0c0',
    marginLeft: '2px',
    verticalAlign: 'middle',
    animationName: 'blink',
    animationDuration: '0.9s',
    animationIterationCount: 'infinite',
  } as React.CSSProperties,
};

export function Message({ message }: MessageProps): React.ReactElement {
  return (
    <div style={styles.wrapper(message.role)}>
      <div style={styles.bubble(message.role)}>
        {message.content || (message.streaming ? '' : '…')}
        {message.streaming && <span style={styles.cursor} aria-hidden="true" />}
      </div>
    </div>
  );
}
