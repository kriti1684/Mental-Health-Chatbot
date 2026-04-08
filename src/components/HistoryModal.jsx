import React, { useEffect, useState } from 'react';
import { getAllConversations } from '../services/db';
import './HistoryModal.css';

export default function HistoryModal({ isOpen, onClose, onSelectSession, onGenerateWeekly }) {
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      getAllConversations()
        .then(data => {
          setConversations(data);
        })
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content history-modal">
        <button className="modal-close" onClick={onClose}>×</button>
        
        <h2 className="modal-title">
          <span className="modal-icon">🕒</span> Chat History
        </h2>

        {conversations.length > 0 && (
          <div className="history-actions">
            <button className="gen-report-btn weekly-btn" onClick={() => onGenerateWeekly(conversations)}>
              📊 Generate 7-Day Weekly Insights
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="modal-loading">
            <div className="spinner"></div>
            <p>Loading past conversations...</p>
          </div>
        ) : conversations.length > 0 ? (
          <div className="history-list">
            {conversations.map(conv => {
              const dateObj = new Date(conv.updatedAt);
              const dateStr = dateObj.toLocaleDateString();
              const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              
              // Get an excerpt of the first user message
              const firstUserMsg = conv.messages.find(m => m.role === 'user')?.content || 'No messages';
              const excerpt = firstUserMsg.length > 50 ? firstUserMsg.substring(0, 50) + '...' : firstUserMsg;

              return (
                <div 
                  key={conv.sessionId} 
                  className="history-item"
                  onClick={() => onSelectSession(conv.sessionId, conv.messages)}
                >
                  <div className="history-item-header">
                    <span className="history-date">📅 {dateStr} at {timeStr}</span>
                    <span className="history-msg-count">{conv.messages.length} messages</span>
                  </div>
                  <p className="history-excerpt">"{excerpt}"</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="modal-error">
            <p>No past conversations found. Start chatting to save some!</p>
          </div>
        )}
      </div>
    </div>
  );
}
