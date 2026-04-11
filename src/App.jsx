import { useState, useCallback } from 'react';
import ChatWindow from './components/ChatWindow';
import InputBar from './components/InputBar';
import { sendMessage, generateMentalReport } from './services/openai';
import { saveConversation, getSessionId, setSessionId } from './services/db';
import { getUser, logout } from './services/auth';
import AuthScreen from './components/AuthScreen';
import ReportModal from './components/ReportModal';
import HistoryModal from './components/HistoryModal';
import EmotionIndicator from './components/EmotionIndicator';
import './App.css';

const GREETING = {
  role: 'assistant',
  content: "Hey! 👋 Tell me how you're feeling or what's on your mind.",
  emotion: null,
  timestamp: new Date().toISOString()
};

export default function App() {
  const [user, setUser] = useState(() => getUser());
  
  const [messages, setMessages] = useState([GREETING]);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [currentEmotion, setCurrentEmotion] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [isWeeklyReport, setIsWeeklyReport] = useState(false);
  const [weeklyMessagesToGraph, setWeeklyMessagesToGraph] = useState([]);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const handleGenerateReport = async () => {
    setIsReportModalOpen(true);
    setIsGeneratingReport(true);
    setIsWeeklyReport(false);
    setReportData(null);
    try {
      const report = await generateMentalReport(conversationHistory);
      setReportData(report);
    } catch (err) {
      console.error(err);
      setReportData(null); // triggers error state in modal
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleGenerateWeekly = async (allConversations) => {
    setIsHistoryModalOpen(false);
    setIsReportModalOpen(true);
    setIsGeneratingReport(true);
    setIsWeeklyReport(true);
    setReportData(null);

    // Filter conversations to the last 7 days and flatten all their messages
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentConversations = allConversations.filter(
      conv => new Date(conv.updatedAt) >= sevenDaysAgo
    );

    // Extract, sort, and flatten all messages sequentially
    const aggregatedMessages = recentConversations
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .flatMap(conv => conv.messages);

    setWeeklyMessagesToGraph(aggregatedMessages);

    try {
      const report = await generateWeeklyReport(aggregatedMessages);
      setReportData(report);
    } catch (err) {
      console.error(err);
      setReportData(null);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleSelectHistorySession = (sessionId, loadedMessages) => {
    // Replace current session ID in storage
    setSessionId(sessionId);
    
    // Set UI messages
    setMessages(loadedMessages);

    // Reconstruct core conversation history used by OpenAI
    const reconstructedHistory = loadedMessages.map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content
    }));
    setConversationHistory(reconstructedHistory);

    // Set last emotion from the chat history if available
    const lastBotMsg = [...loadedMessages].reverse().find(m => m.role === 'assistant');
    setCurrentEmotion(lastBotMsg ? lastBotMsg.emotion : null);

    setIsHistoryModalOpen(false);
  };

  const handleSend = useCallback(
    async (userText) => {
      // Add user message to UI immediately
      const userMessage = { role: 'user', content: userText, emotion: null, timestamp: new Date().toISOString() };
      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      let updatedMessages = [...messages, userMessage];

      try {
        const result = await sendMessage(conversationHistory, userText);

        // Add bot response to UI
        const botMessage = {
          role: 'assistant', // Mongoose schema expects 'assistant' instead of 'bot'
          content: result.reply,
          emotion: result.emotion,
          timestamp: new Date().toISOString()
        };

        updatedMessages = [...updatedMessages, botMessage];

        setMessages(updatedMessages);
        setCurrentEmotion(result.emotion);
        setConversationHistory(result.updatedHistory);

        // Save to MongoDB
        await saveConversation(updatedMessages);

      } catch (error) {
        // Show error as bot message
        const errorMessage = {
          role: 'bot',
          content: error.message || 'Sorry, I had trouble connecting. Please try again.',
          emotion: null,
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    },
    [conversationHistory]
  );

  const handleLogout = () => {
    logout();
    setUser(null);
    setMessages([GREETING]);
    setConversationHistory([]);
  };

  if (!user) {
    return (
      <div className="app">
        <div className="app__bg-orb app__bg-orb--1" />
        <div className="app__bg-orb app__bg-orb--2" />
        <div className="app__bg-orb app__bg-orb--3" />
        <AuthScreen onAuthSuccess={setUser} />
      </div>
    );
  }

  return (
    <div className="app">
      {/* Ambient background orbs */}
      <div className="app__bg-orb app__bg-orb--1" />
      <div className="app__bg-orb app__bg-orb--2" />
      <div className="app__bg-orb app__bg-orb--3" />

      <div className="app__container">
        {/* Header */}
        <header className="app__header" id="app-header">
          <div className="app__header-left">
            <div className="app__logo">
              <span className="app__logo-icon">💬</span>
              <div>
                <h1 className="app__title">EmotiChat</h1>
                <p className="app__subtitle">Emotion-Aware AI</p>
              </div>
            </div>
          </div>
          <div className="app__header-right">
            <button className="gen-report-btn" onClick={() => setIsHistoryModalOpen(true)}>
              History 🕒
            </button>
            <button className="gen-report-btn" onClick={handleGenerateReport}>
              Generate Report
            </button>
            <button className="gen-report-btn" onClick={handleLogout} style={{background: 'rgba(239, 68, 68, 0.15)', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#fca5a5'}}>
              Logout
            </button>
            <EmotionIndicator currentEmotion={currentEmotion} />
          </div>
        </header>

        {/* Chat Area */}
        <ChatWindow messages={messages} isLoading={isLoading} />

        {/* Input */}
        <InputBar onSend={handleSend} isLoading={isLoading} />
      </div>

      {/* Report Modal */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={reportData}
        isLoading={isGeneratingReport}
        messages={isWeeklyReport ? weeklyMessagesToGraph : messages}
        isWeekly={isWeeklyReport}
      />

      {/* History Modal */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onSelectSession={handleSelectHistorySession}
        onGenerateWeekly={handleGenerateWeekly}
      />
    </div>
  );
}
