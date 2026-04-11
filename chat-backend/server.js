require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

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

// ── Models ────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// Each document = one full conversation session
const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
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

// ── Auth Middleware ────────────────────────────────────────────────
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ── Auth Routes ────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(400).json({ error: 'Username already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'fallback_secret_key');
    res.json({ success: true, token, user: { id: user._id, username: user.username } });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'fallback_secret_key');
    res.json({ success: true, token, user: { id: user._id, username: user.username } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// ── Routes ────────────────────────────────────────────────

// Save or update a conversation
app.post('/api/conversation', authenticateToken, async (req, res) => {
  try {
    const { sessionId, messages } = req.body;

    const conversation = await Conversation.findOneAndUpdate(
      { sessionId, userId: req.user.id },
      { messages, updatedAt: new Date(), userId: req.user.id },
      { upsert: true, new: true }   // create if doesn't exist, return updated doc
    );

    res.json({ success: true, id: conversation._id });
  } catch (error) {
    console.error('Error saving conversation:', error);
    res.status(500).json({ success: false, error: 'Failed to save conversation' });
  }
});

// Get a conversation by sessionId
app.get('/api/conversation/:sessionId', authenticateToken, async (req, res) => {
  try {
    const conversation = await Conversation.findOne({ sessionId: req.params.sessionId, userId: req.user.id });
    res.json(conversation || { messages: [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve conversation' });
  }
});

// Get all conversations (history) for the logged in user
app.get('/api/conversations', authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user.id }, 'sessionId updatedAt messages')
                                            .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching all conversations:', error);
    res.status(500).json({ error: 'Failed to retrieve conversation history' });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
