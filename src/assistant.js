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
    return { text: 'Open Image reader and choose a photo with clear writing. Select Extract text to turn the words into editable text.', route: 'image' };
  }
  if (/read aloud|read something|speak|transcri|speech|listen/.test(input)) {
    return { text: 'Open Speech tools. Type or paste your text and choose Play, or switch to Speech to text to use your microphone.', route: 'speech' };
  }
  if (/contrast|text size|setting|accessib/.test(input)) {
    return { text: 'Open Settings to change text size, turn on high contrast, or choose accessibility preferences.', route: 'settings' };
  }
  return { text: simplified
    ? 'I can help read text, read a photo, or simplify a notice. Choose a tool below.'
    : 'This demo can guide you to tools for reading aloud, transcribing speech, reading text in photos, and simplifying instructions. Try a suggested question or open Tools.', route: 'tools' };
}

export async function askBrowser(input, simplified) {
  const model = globalThis.LanguageModel;
  if (!model || await model.availability() !== 'available') return null;
  let session;
  const signal = AbortSignal.timeout(12000);
  try {
    session = await model.create({ signal, initialPrompts: [{
      role: 'system',
      content: 'You are Sahaay, an accessibility companion. Use plain text with short paragraphs. ' +
        (simplified ? 'Use very simple words and short numbered steps. ' : '') +
        'Do not claim you can control devices, access other apps, or see images.',
    }] });
    return (await session.prompt(input, { signal })).trim() || null;
  } finally {
    session?.destroy();
  }
}
