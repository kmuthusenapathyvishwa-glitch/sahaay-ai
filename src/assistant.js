import { createGeminiClient, formatGeminiError } from './gemini.js';

export const sampleText = 'To complete your application, submit the required documents. Verify your email address. After confirmation, you may proceed to the next stage.';
export const sampleTranscript = 'Could you tell me where the entrance is?';
export const samplePrompts = {
  simplify: 'How do I simplify a notice?',
  speak: 'How can I read something aloud?',
  image: 'How can I read text in a photo?',
};

const replacements = {
  'in order to': 'to',
  'prior to': 'before',
  'subsequent to': 'after',
  'in the event that': 'if',
  'at this time': 'now',
  'proceed to': 'go to',
  'submit': 'send',
  'verify': 'check',
  'utilize': 'use',
  'required': 'needed',
  'commence': 'start',
  'approximately': 'about',
  'assistance': 'help',
  'regarding': 'about',
  'obtain': 'get',
};

const languageNames = {
  'en-IN': 'English',
  'hi-IN': 'Hindi',
  'ta-IN': 'Tamil',
  'te-IN': 'Telugu',
};

export function simpleSteps(text) {
  const phrases = Object.keys(replacements).join('|');
  return text
    .split(/\n+|(?<=[.!?])\s+|;\s*/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => line.replace(new RegExp('\\b(' + phrases + ')\\b', 'gi'), word => {
      const replacement = replacements[word.toLowerCase()];
      return word[0] === word[0].toUpperCase()
        ? replacement[0].toUpperCase() + replacement.slice(1)
        : replacement;
    }));
}

export function demoAnswer(question, simplified) {
  const input = question.toLowerCase();
  if (/simplif|explain|plain language/.test(input)) {
    return { text: 'Paste the notice into Simplify text. Choose Make it simpler to turn it into shorter steps.', route: 'simplify' };
  }
  if (/photo|picture|image|\bocr\b/.test(input)) {
    return { text: 'Open Image reader and choose a photo with clear writing. Select Read text aloud or Describe image.', route: 'image' };
  }
  if (/read aloud|read something|speak|transcri|speech|listen/.test(input)) {
    return { text: 'Open Speech tools. Type or paste your text and choose Play, or switch to Speech to text to dictate with Wispr Flow.', route: 'speech' };
  }
  if (/contrast|text size|setting|accessib/.test(input)) {
    return { text: 'Open Settings to change text size, turn on high contrast, or add your Gemini and Wispr Flow keys.', route: 'settings' };
  }
  return {
    text: simplified
      ? 'I can help read text, describe a photo, or simplify a notice. Add a Gemini API key in Settings for AI answers.'
      : 'This local demo can guide you to tools for reading aloud, transcribing speech, reading or describing photos, and simplifying instructions. Add a Gemini API key in Accessibility settings for full AI voice assistant replies.',
    route: 'tools',
  };
}

/**
 * Ask Gemini (gemini-4-hydrogen via Interactions API) for an accessible assistant response.
 */
export async function askGeminiAssistant({
  input,
  apiKey,
  simplified = false,
  language = 'en-IN',
  previousInteractionId = '',
}) {
  const prompt = String(input || '').trim();
  if (!prompt) return null;

  const client = createGeminiClient(apiKey);
  const preferredLang = languageNames[language] || 'English';
  const systemInstruction = [
    'You are Sahaay, a friendly accessibility companion for people with visual, hearing, speech, mobility, or cognitive needs.',
    'Write plain, clear prose without heavy markdown symbols so your answer sounds natural when read aloud.',
    simplified
      ? 'Use very simple words, short sentences, and short numbered steps where helpful.'
      : 'Keep answers concise, well-structured, and easy to follow.',
    `If the user writes in ${preferredLang} or asks for it, reply in ${preferredLang}; otherwise match the user's language.`,
    'You can refer users to Sahaay tools when helpful: Live voice assistant, Speech tools (Wispr Flow speech-to-text and Gemini text-to-speech), Image reader, Simplify text, and Accessibility settings.',
  ].join(' ');

  try {
    const interaction = await client.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: systemInstruction,
      ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
    });
    const text = interaction.output_text?.trim();
    if (!text) return null;
    return {
      text,
      interactionId: interaction.id || '',
    };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function askBrowser(input, simplified) {
  const model = globalThis.LanguageModel;
  if (!model || await model.availability() !== 'available') return null;
  let session;
  const signal = AbortSignal.timeout(12000);
  try {
    session = await model.create({
      signal,
      initialPrompts: [{
        role: 'system',
        content: 'You are Sahaay, an accessibility companion. Use plain text with short paragraphs. ' +
          (simplified ? 'Use very simple words and short numbered steps. ' : '') +
          'Do not claim you can control devices, access other apps, or see images.',
      }],
    });
    return (await session.prompt(input, { signal })).trim() || null;
  } finally {
    session?.destroy();
  }
}
