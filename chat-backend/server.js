require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ── Connect to MongoDB Atlas ──────────────────────────────
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri || mongoUri.includes('youruser:yourpassword')) {
  console.warn('⚠️ WARNING: MongoDB URI is not configured correctly in .env file!');
}

mongoose.connect(mongoUri)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// ── Schema ────────────────────────────────────────────────
// Each document = one full conversation session
const conversationSchema = new mongoose.Schema({
  sessionId:  { type: String, required: true },
  messages: [
    {
      role:      String,   // 'user' or 'assistant'
      content:   String,   // the message text
      emotion:   String,   // 'happy', 'sad', 'angry', or null for user messages
      timestamp: { type: Date, default: Date.now }
    }
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Conversation = mongoose.model('Conversation', conversationSchema);

// ── Routes ────────────────────────────────────────────────

// Save or update a conversation
app.post('/api/conversation', async (req, res) => {
  try {
    const { sessionId, messages } = req.body;

    const conversation = await Conversation.findOneAndUpdate(
      { sessionId },
      { messages, updatedAt: new Date() },
      { upsert: true, new: true }   // create if doesn't exist, return updated doc
    );

    res.json({ success: true, id: conversation._id });
  } catch (error) {
    console.error('Error saving conversation:', error);
    res.status(500).json({ success: false, error: 'Failed to save conversation' });
  }
});

// Get a conversation by sessionId
app.get('/api/conversation/:sessionId', async (req, res) => {
  try {
    const conversation = await Conversation.findOne({ sessionId: req.params.sessionId });
    res.json(conversation || { messages: [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve conversation' });
  }
});

// Get all conversations (history)
app.get('/api/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find({}, 'sessionId updatedAt messages')
                                            .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching all conversations:', error);
    res.status(500).json({ error: 'Failed to retrieve conversation history' });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
