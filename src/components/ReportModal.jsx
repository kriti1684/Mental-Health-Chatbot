import React, { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import './ReportModal.css';

const EMOTION_COLORS = {
  happy: '#22c55e',
  sad: '#3b82f6',
  angry: '#ef4444',
  anxious: '#fb923c',
  excited: '#f472b6',
  calm: '#2dd4bf',
};

// Map emotions to a numeric score for the timeline chart
const EMOTION_SCORES = {
  excited: 1.5,
  happy: 1,
  calm: 0.5,
  sad: -1,
  anxious: -1.5,
  angry: -2,
};

export default function ReportModal({ isOpen, onClose, reportData, isLoading, messages = [], isWeekly = false }) {
  // Generate data for the charts from the conversation history
  const { pieData, lineData } = useMemo(() => {
    let counts = { happy: 0, sad: 0, angry: 0, anxious: 0, excited: 0, calm: 0 };
    const timeline = [];

    // Filter messages that have an emotion attached (usually the assistant's reply contains the detected emotion)
    messages.forEach((msg, index) => {
      if (msg.emotion) {
        if (counts[msg.emotion] !== undefined) {
          counts[msg.emotion]++;
        }

        timeline.push({
          name: `Msg ${timeline.length + 1}`,
          emotion: msg.emotion,
          score: EMOTION_SCORES[msg.emotion] || 0,
        });
      }
    });

    const pie = [
      { name: 'Excited', value: counts.excited, color: EMOTION_COLORS.excited },
      { name: 'Happy', value: counts.happy, color: EMOTION_COLORS.happy },
      { name: 'Calm', value: counts.calm, color: EMOTION_COLORS.calm },
      { name: 'Anxious', value: counts.anxious, color: EMOTION_COLORS.anxious },
      { name: 'Sad', value: counts.sad, color: EMOTION_COLORS.sad },
      { name: 'Angry', value: counts.angry, color: EMOTION_COLORS.angry },
    ].filter(entry => entry.value > 0); // only show emotions that occurred

    return { pieData: pie, lineData: timeline };
  }, [messages]);

  if (!isOpen) return null;

  // Custom generic tooltip for Recharts
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="chart-tooltip">
          <span style={{ color: EMOTION_COLORS[data.emotion] || '#fff' }}>
            {data.emotion ? data.emotion.toUpperCase() : data.name}
          </span>
        </div>
      );
    }
    return null;
  };

  const handleDownload = () => {
    if (!reportData) return;
    
    // Format the report as text
    const textContent = `🧠 EmotiChat ${isWeekly ? 'Weekly ' : ''}Mental Health Summary 🧠
Date: ${new Date().toLocaleDateString()}

== OVERALL ASSESSMENT ==
${reportData.overallMood}

== KEY THEMES / STRESSORS ==
${reportData.keyStressors?.map(s => `• ${s}`).join('\n')}

== SUGGESTIONS & ADVICE ==
${reportData.advice?.map(a => `• ${a}`).join('\n')}

Note: Emotion Timeline data (graphs) are only visible in the app dashboard.
`;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mental-health-${isWeekly ? 'weekly-' : ''}report-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="modal-close" onClick={onClose}>×</button>
        
        <h2 className="modal-title">
          <span className="modal-icon">🧠</span> {isWeekly ? 'Weekly Mental Insights' : 'Mental Health Report'}
        </h2>

        {isLoading ? (
          <div className="modal-loading">
            <div className="spinner"></div>
            <p>{isWeekly ? 'Aggregating 7 days of conversations...' : 'Analyzing conversation and generating report...'}</p>
          </div>
        ) : reportData ? (
          <div className="modal-body">
            
            {/* Visual Charts Section */}
            {pieData.length > 0 && (
              <div className="report-section charts-container">
                <h3>Emotional Analytics</h3>
                
                <div className="charts-grid">
                  <div className="chart-box">
                    <h4>Emotion Distribution</h4>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={60}
                          innerRadius={40}
                          paddingAngle={3}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="chart-box">
                    <h4>Emotional Timeline</h4>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={10} />
                        <YAxis 
                          domain={[-2, 1.5]} 
                          ticks={[-2, -1.5, -1, 0.5, 1, 1.5]} 
                          stroke="rgba(255,255,255,0.2)"
                          tickFormatter={(val) => {
                            if (val === 1.5) return "Excited";
                            if (val === 1) return "Happy";
                            if (val === 0.5) return "Calm";
                            if (val === -1) return "Sad";
                            if (val === -1.5) return "Anxious";
                            if (val === -2) return "Angry";
                            return "";
                          }}
                          fontSize={9}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#a78bfa"
                          strokeWidth={2}
                          dot={{ r: 4, fill: '#8b5cf6', strokeWidth: 0 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Assessment Section */}
            <div className="report-section">
              <h3>Overall Assessment</h3>
              <p>{reportData.overallMood}</p>
            </div>

            <div className="report-section">
              <h3>Key Themes / Stressors</h3>
              <ul>
                {reportData.keyStressors?.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="report-section">
              <h3>Suggestions & Advice</h3>
              <ul>
                {reportData.advice?.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            
            <div className="modal-actions">
              <button className="download-btn" onClick={handleDownload}>
                📥 Download Report (.txt)
              </button>
            </div>
          </div>
        ) : (
          <div className="modal-error">
            <p>Failed to load the report. Please try again.</p>
          </div>
        )}
      </div>
    </div>
  );
}
