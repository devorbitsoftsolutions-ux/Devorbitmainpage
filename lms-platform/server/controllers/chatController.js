import OpenAI from 'openai';
import config from '../config/index.js';

let openai = null;
if (config.openaiApiKey) {
  openai = new OpenAI({ apiKey: config.openaiApiKey });
}

export const chatWithAI = async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({ message: 'AI not configured' });
    }
    const { messages, systemPrompt } = req.body;

    const apiMessages = [{ role: 'system', content: systemPrompt || 'You are a helpful tutor assistant for an internship program.' }];
    if (messages && Array.isArray(messages)) {
      const last10 = messages.slice(-10);
      last10.forEach(msg => apiMessages.push({ role: msg.role, content: msg.content }));
    }

    const completion = await openai.chat.completions.create({
      model: config.openaiModel,
      messages: apiMessages,
      temperature: 0.7,
      max_tokens: 1024,
    });

    res.json({ reply: completion.choices[0]?.message?.content || '' });
  } catch (error) {
    console.error('[AI Chat Error]', error.message);
    res.status(500).json({ message: 'Failed to get AI response' });
  }
};
