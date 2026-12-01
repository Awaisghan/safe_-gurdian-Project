/**
 * AI Emergency Classifier — Phase 6
 *
 * Two classification engines:
 *   1. Google Gemini API  — real LLM-based classification (primary)
 *   2. Local Keyword model — offline heuristic fallback
 *
 * The exported `classifyEmergency()` tries Gemini first; if the API key
 * is missing or the call fails it transparently falls back to the local
 * classifier so SOS always works even without internet.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ClassificationResult {
  confidence: 'High' | 'Medium' | 'Low';
  confidenceScore: number;
  reasoning: string;
  engine: 'gemini' | 'local';
}

// ───────────────────────────── GEMINI CLASSIFIER ─────────────────────────────

const GEMINI_SYSTEM_PROMPT = `You are an emergency alert classification AI for the Safe Guardian app — an AI-Based Emergency Alert System for personal safety.

Your job is to analyze an emergency alert and classify its severity.

**Classification Rules (from SRS Decision Table):**
- **High** (score 85-100): Clear danger indicators. Keywords: attack, assault, follow, stalk, threat, weapon, gun, knife, bleeding, unconscious, accident, crash, fire, shooting, kidnap, robbery, rape, murder, bomb, violence, scream, help me, dying, can't breathe, heart attack, stroke, seizure, emergency, 911, ambulance, police.
- **Medium** (score 55-84): Ambiguous or uncertain situation. Keywords: suspicious, uncomfortable, nervous, worried, uneasy, strange, lost, alone, dark, late night, unsafe area, feeling scared, someone watching, bad feeling, not sure, might need help.
- **Low** (score 0-54): Likely not a real emergency. Keywords: test, testing, practice, drill, false alarm, accidental, mistake, oops, ignore, cancel, never mind, just checking, demo.

**Additional Context Factors:**
- "Silent Mode" trigger source → bump score +10 (silent = user can't talk = more serious)
- Late-Night Commute or Campus Threat category → bump score +5
- Short or empty descriptions with SOS Button → still Medium minimum (user pressed panic button)
- Medical Emergency category → bump score +5

**You MUST respond with ONLY valid JSON in this exact format, no markdown, no extra text:**
{"confidence":"High","confidenceScore":92,"reasoning":"Clear danger indicators detected: attack, help me"}`;

async function classifyWithGemini(
  alertType: string,
  triggerSource: string,
  description: string,
): Promise<ClassificationResult | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('[ai-classifier] No GEMINI_API_KEY set, skipping Gemini.');
    return null;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const userPrompt = `Classify this emergency alert:

Alert Type: ${alertType}
Trigger Source: ${triggerSource}
Description: ${description || '(no description provided — user pressed SOS button)'}

Respond with JSON only.`;

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ text: GEMINI_SYSTEM_PROMPT + '\n\n' + userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 200,
      },
    });

    const responseText = result.response.text().trim();

    // Strip markdown code fences if Gemini wraps it
    const cleanJson = responseText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanJson) as {
      confidence?: string;
      confidenceScore?: number;
      reasoning?: string;
    };

    const validLevels = ['High', 'Medium', 'Low'] as const;
    const confidence = validLevels.includes(parsed.confidence as typeof validLevels[number])
      ? (parsed.confidence as 'High' | 'Medium' | 'Low')
      : 'Medium';

    const score = typeof parsed.confidenceScore === 'number'
      ? Math.min(100, Math.max(0, Math.round(parsed.confidenceScore)))
      : 70;

    return {
      confidence,
      confidenceScore: score,
      reasoning: parsed.reasoning || 'Classified by Gemini AI.',
      engine: 'gemini',
    };
  } catch (err) {
    console.error('[ai-classifier] Gemini classification failed:', err);
    return null;
  }
}

// ────────────────────────── LOCAL KEYWORD CLASSIFIER ──────────────────────────

const HIGH_KEYWORDS = [
  'attack', 'assault', 'follow', 'following me', 'stalk', 'stalking',
  'threat', 'threaten', 'weapon', 'gun', 'knife', 'bleeding', 'blood',
  'unconscious', 'accident', 'crash', 'fire', 'shooting', 'shot',
  'kidnap', 'abduct', 'robbery', 'robbed', 'rape', 'murder', 'kill',
  'bomb', 'violence', 'violent', 'scream', 'screaming',
  'help me', 'help', 'dying', 'die', "can't breathe", 'cant breathe',
  'heart attack', 'stroke', 'seizure', 'emergency', '911', 'ambulance',
  'police', 'choking', 'drowning', 'trapped', 'hostage', 'danger',
  'hurt', 'injured', 'wound', 'broken', 'fracture', 'poison',
  'madad', 'bachao', 'khoon', 'hamla', // Urdu keywords
];

const MEDIUM_KEYWORDS = [
  'suspicious', 'uncomfortable', 'nervous', 'worried', 'uneasy',
  'strange', 'lost', 'alone', 'dark', 'late night', 'late-night',
  'unsafe', 'feeling scared', 'scared', 'afraid', 'someone watching',
  'bad feeling', 'not sure', 'might need help', 'concerned',
  'creepy', 'sketchy', 'weird', 'risky', 'harass', 'harassment',
  'dar', 'akela', 'raat', 'pareshaan', // Urdu keywords
];

const LOW_KEYWORDS = [
  'test', 'testing', 'practice', 'drill', 'false alarm', 'accidental',
  'mistake', 'oops', 'ignore', 'cancel', 'never mind', 'nevermind',
  'just checking', 'demo', 'demonstration', 'try', 'trying out',
  'check kar raha', 'jaanch', // Urdu keywords
];

function classifyLocally(
  alertType: string,
  triggerSource: string,
  description: string,
): ClassificationResult {
  const text = `${alertType} ${description}`.toLowerCase();

  let highHits = 0;
  let medHits = 0;
  let lowHits = 0;
  const matchedKeywords: string[] = [];

  for (const kw of HIGH_KEYWORDS) {
    if (text.includes(kw)) {
      highHits++;
      matchedKeywords.push(kw);
    }
  }
  for (const kw of MEDIUM_KEYWORDS) {
    if (text.includes(kw)) {
      medHits++;
      matchedKeywords.push(kw);
    }
  }
  for (const kw of LOW_KEYWORDS) {
    if (text.includes(kw)) {
      lowHits++;
      matchedKeywords.push(kw);
    }
  }

  // Base score calculation
  let score: number;
  let confidence: 'High' | 'Medium' | 'Low';

  if (lowHits > 0 && highHits === 0 && medHits === 0) {
    // Clearly a test / false alarm
    score = 25 + lowHits * 5;
    confidence = 'Low';
  } else if (highHits > 0) {
    // Danger keywords found
    score = Math.min(100, 80 + highHits * 4);
    confidence = 'High';
  } else if (medHits > 0) {
    // Ambiguous situation
    score = Math.min(84, 55 + medHits * 6);
    confidence = 'Medium';
  } else {
    // No recognizable keywords — SOS button press with no description
    // Still Medium because user actively pressed the panic button
    score = 60;
    confidence = 'Medium';
  }

  // Context bumps
  if (triggerSource === 'Silent Mode') {
    score = Math.min(100, score + 10);
    if (confidence === 'Low') confidence = 'Medium';
  }
  if (alertType === 'Late-Night Commute' || alertType === 'Campus Threat') {
    score = Math.min(100, score + 5);
  }
  if (alertType === 'Medical Emergency') {
    score = Math.min(100, score + 5);
    if (confidence === 'Low') confidence = 'Medium';
  }

  // Align confidence band with score
  if (score >= 85) confidence = 'High';
  else if (score >= 55) confidence = 'Medium';
  else confidence = 'Low';

  const reasoning = matchedKeywords.length > 0
    ? `Local keyword match: ${matchedKeywords.slice(0, 5).join(', ')}. Score adjusted for context.`
    : 'No specific keywords detected. Classified based on alert context and trigger source.';

  return { confidence, confidenceScore: score, reasoning, engine: 'local' };
}

// ──────────────────────────── PUBLIC API ──────────────────────────────────────

/**
 * Classify an emergency alert description.
 * Tries Gemini API first, falls back to local keyword classifier.
 */
export async function classifyEmergency(
  alertType: string,
  triggerSource: string,
  description: string,
): Promise<ClassificationResult> {
  // Try Gemini first
  const geminiResult = await classifyWithGemini(alertType, triggerSource, description);
  if (geminiResult) {
    return geminiResult;
  }

  // Fallback to local classifier
  console.log('[ai-classifier] Using local keyword classifier as fallback.');
  return classifyLocally(alertType, triggerSource, description);
}
