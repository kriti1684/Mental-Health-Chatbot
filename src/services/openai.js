import { SYSTEM_PROMPT } from '../constants/systemPrompt';

const MAX_HISTORY_LENGTH = 20;

export async function sendMessage(conversationHistory, userText) {
  // 1. Add user message to history
  const updatedHistory = [
    ...conversationHistory,
    { role: 'user', content: userText },
  ];

  // 2. Trim history to last N messages to stay within token limits
  const trimmedHistory = updatedHistory.slice(-MAX_HISTORY_LENGTH);

  // 3. Build request payload
  const payload = {
    model: 'gpt-4o',
    response_format: { type: 'json_object' },
    max_tokens: 500,
    temperature: 0.7,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...trimmedHistory,
    ],
  };

  // 4. Get API key
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here') {
    throw new Error('API key is not configured. Please add your OpenAI API key to the .env.local file.');
  }

  // 5. Fire the API request
  let response;
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error('Connection failed. Check your internet and try again.');
  }

  // 6. Handle HTTP errors
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('API key is invalid. Please check your configuration.');
    } else if (response.status === 429) {
      throw new Error('Too many requests. Please wait a moment and try again.');
    } else if (response.status >= 500) {
      throw new Error('OpenAI is having issues. Please try again shortly.');
    }
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'API request failed.');
  }

  // 7. Parse the OpenAI response envelope
  const data = await response.json();
  const rawContent = data.choices[0].message.content;

  // 8. Parse our structured JSON from within the content
  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    parsed = {
      emotion: 'sad',
      reply: "I had trouble understanding that. Can you try again?",
    };
  }

  // 9. Validate emotion field
  const validEmotions = ['happy', 'sad', 'angry', 'anxious', 'excited', 'calm'];
  if (!validEmotions.includes(parsed.emotion)) {
    parsed.emotion = 'sad';
  }

  // 10. Validate reply field
  if (!parsed.reply || parsed.reply.trim() === '') {
    parsed.reply = "I didn't quite catch that. Could you rephrase?";
  }

  // 11. Return data for the UI
  return {
    emotion: parsed.emotion,
    reply: parsed.reply,
    rawContent,
    updatedHistory: [
      ...trimmedHistory,
      { role: 'assistant', content: rawContent },
    ],
  };
}

export async function generateMentalReport(conversationHistory) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here') {
    throw new Error('API key is not configured.');
  }

  const REPORT_PROMPT = `
You are an expert clinical psychologist analyzing a chat log. 
Based ONLY on the provided conversation history between the user and the assistant, generate a mental health summary report.

Return your response ONLY as valid JSON matching exactly this structure:
{
  "overallMood": "A short 1-2 sentence summary of their emotional state throughout the chat.",
  "keyStressors": ["Point 1", "Point 2", "Point 3"],
  "advice": ["Actionable advice 1", "Actionable advice 2"]
}
No extra text, no markdown, just JSON.
  `;

  // We only care about the user messages for analysis, but the whole context helps
  const historyString = conversationHistory
    .filter(msg => msg.role !== 'system')
    .map(msg => `[${msg.role.toUpperCase()}]: ${msg.content}`)
    .join('\n');

  const payload = {
    model: 'gpt-4o',
    response_format: { type: 'json_object' },
    max_tokens: 600,
    temperature: 0.5,
    messages: [
      { role: 'system', content: REPORT_PROMPT },
      { role: 'user', content: `Here is the conversation log:\n\n${historyString}` }
    ]
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('Failed to generate report.');
  }

  const data = await response.json();
  const rawContent = data.choices[0].message.content;

  try {
    return JSON.parse(rawContent);
  } catch {
    throw new Error('Could not parse report format.');
  }
}

export async function generateWeeklyReport(weeklyMessages) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here') {
    throw new Error('API key is not configured.');
  }

  const REPORT_PROMPT = `
You are an expert clinical psychologist analyzing a whole week's worth of chat logs between a user and an AI.
Based ONLY on the provided combined conversation history, generate a high-level weekly mental health summary report.

Look for long-term trends, recurring stressors across different days, and overall emotional trajectories.

Return your response ONLY as valid JSON matching exactly this structure:
{
  "overallMood": "A 2-3 sentence macro-level summary of their emotional trends over the week.",
  "keyStressors": ["Recurring Stressor 1", "Recurring Stressor 2"],
  "advice": ["Macro-level Actionable advice 1", "Macro-level Actionable advice 2"]
}
No extra text, no markdown, just JSON.
  `;

  // We only care about the user messages and assistant emotions for analysis
  const historyString = weeklyMessages
    .filter(msg => msg.role !== 'system')
    .map(msg => {
      let line = `[${msg.role.toUpperCase()}]`;
      if (msg.emotion) line += ` (Emotion: ${msg.emotion})`;
      line += `: ${msg.content}`;
      return line;
    })
    .join('\n');

  const payload = {
    model: 'gpt-4o',
    response_format: { type: 'json_object' },
    max_tokens: 800,
    temperature: 0.6,
    messages: [
      { role: 'system', content: REPORT_PROMPT },
      { role: 'user', content: `Here is the aggregated 7-day conversation log:\n\n${historyString}` }
    ]
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('Failed to generate weekly report.');
  }

  const data = await response.json();
  const rawContent = data.choices[0].message.content;

  try {
    return JSON.parse(rawContent);
  } catch {
    throw new Error('Could not parse weekly report format.');
  }
}
