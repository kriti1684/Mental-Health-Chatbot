import { EMOTIONS } from '../constants/emotions';
import './MessageBubble.css';

export default function MessageBubble({ role, content, emotion }) {
  const isUser = role === 'user';
  const emotionData = emotion ? EMOTIONS[emotion] : null;

  return (
    <div className={`message ${isUser ? 'message--user' : 'message--bot'}`}>
      {!isUser && (
        <div className="message__avatar">🤖</div>
      )}

      <div className="message__content-wrapper">
        <div
          className={`message__bubble ${
            isUser ? 'message__bubble--user' : 'message__bubble--bot'
          }`}
        >
          <p className="message__text">{content}</p>
        </div>

        {!isUser && emotionData && (
          <div
            className="message__emotion-badge"
            style={{
              background: emotionData.background,
              borderColor: `${emotionData.color}44`,
            }}
          >
            <span className="message__emotion-emoji">{emotionData.emoji}</span>
            <span
              className="message__emotion-label"
              style={{ color: emotionData.color }}
            >
              Feeling {emotionData.label}
            </span>
          </div>
        )}
      </div>

      {isUser && (
        <div className="message__avatar message__avatar--user">👤</div>
      )}
    </div>
  );
}
