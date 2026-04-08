import { EMOTIONS, DEFAULT_EMOTION_STATE } from '../constants/emotions';
import './EmotionIndicator.css';

export default function EmotionIndicator({ currentEmotion }) {
  const emotionData = currentEmotion
    ? EMOTIONS[currentEmotion]
    : DEFAULT_EMOTION_STATE;

  return (
    <div className="emotion-indicator" id="emotion-indicator">
      <div
        className="emotion-indicator__glow"
        style={{ background: emotionData.glow }}
      />
      <div
        className="emotion-indicator__badge"
        style={{
          background: emotionData.background,
          borderColor: emotionData.color,
        }}
      >
        <span className="emotion-indicator__emoji" key={emotionData.emoji}>
          {emotionData.emoji}
        </span>
        <span
          className="emotion-indicator__label"
          style={{ color: emotionData.color }}
        >
          {emotionData.label}
        </span>
      </div>
    </div>
  );
}
