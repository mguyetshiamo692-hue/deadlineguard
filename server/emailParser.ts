import { GoogleGenAI, Type } from '@google/genai';
import { EmailParseResult, DeadlineType } from '../src/types';

export async function parseReceiptEmail(emailText: string): Promise<EmailParseResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const todayStr = new Date().toISOString().split('T')[0];

      const prompt = `
You are an expert financial receipt and email subscription parser.
Analyze the following email or receipt text and extract key details about any reversible deadline (return window, free trial end, subscription cancellation cutoff, or warranty claim window).

Today's date is ${todayStr}.

Email Content:
"""
${emailText}
"""

Instructions:
1. Extract the Vendor/Merchant/App name.
2. Extract the Purchase/Start Date (YYYY-MM-DD format). If not mentioned, estimate based on context or today (${todayStr}).
3. Determine the Deadline Type: MUST be one of 'return', 'trial-end', 'cancellation', or 'warranty'.
4. Calculate or extract the exact Deadline Date (YYYY-MM-DD format). For example, if it says "30-day return window" starting 2026-08-01, deadline date is 2026-08-31.
5. Extract the Estimated Value at Risk ($ amount float, e.g. 59.99 or 0 if free trial with unknown recurring price).
6. Provide a brief explanation of how you derived the deadline and window duration.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vendor_name: { type: Type.STRING },
              purchase_date: { type: Type.STRING, description: 'YYYY-MM-DD' },
              deadline_type: {
                type: Type.STRING,
                description: "Must be 'return', 'trial-end', 'cancellation', or 'warranty'",
              },
              deadline_date: { type: Type.STRING, description: 'YYYY-MM-DD' },
              value_at_risk: { type: Type.NUMBER },
              detected_window_days: { type: Type.NUMBER },
              explanation: { type: Type.STRING },
              confidence: { type: Type.NUMBER, description: '0.0 to 1.0' },
            },
            required: ['vendor_name', 'purchase_date', 'deadline_type', 'deadline_date', 'value_at_risk', 'explanation'],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        let deadlineType: DeadlineType = 'return';
        if (['return', 'trial-end', 'cancellation', 'warranty'].includes(parsed.deadline_type)) {
          deadlineType = parsed.deadline_type as DeadlineType;
        }

        return {
          vendor_name: parsed.vendor_name || 'Extracted Vendor',
          purchase_date: parsed.purchase_date || todayStr,
          deadline_type: deadlineType,
          deadline_date: parsed.deadline_date || todayStr,
          value_at_risk: Math.max(0, Number(parsed.value_at_risk) || 0),
          detected_window_days: parsed.detected_window_days || 30,
          explanation: parsed.explanation || 'Extracted via Gemini AI parsing.',
          confidence: Math.min(1, Math.max(0.5, parsed.confidence || 0.95)),
        };
      }
    } catch (err) {
      console.warn('[EmailParser] Gemini API failed or unavailable, using fallback pattern matcher:', err);
    }
  }

  // Fallback Rule-Based Pattern Matcher
  return fallbackRegexParser(emailText);
}

function fallbackRegexParser(text: string): EmailParseResult {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  let vendor = 'Unknown Vendor';
  let deadlineType: DeadlineType = 'return';
  let valueAtRisk = 0;
  let windowDays = 30;
  let explanationParts: string[] = [];

  // Vendor extraction heuristics
  const vendorMatch = text.match(/(?:from|seller|vendor|merchant|store|order from|subscription for|welcome to)\s*:?\s*([A-Za-z0-9\s&'-]+)(?:\n|\r|\.|,|$)/i);
  if (vendorMatch && vendorMatch[1]) {
    vendor = vendorMatch[1].trim().split('\n')[0].substring(0, 40);
  } else if (/amazon/i.test(text)) {
    vendor = 'Amazon';
  } else if (/adobe/i.test(text)) {
    vendor = 'Adobe Creative Cloud';
  } else if (/apple|itunes|app store/i.test(text)) {
    vendor = 'Apple Services';
  } else if (/best buy/i.test(text)) {
    vendor = 'Best Buy';
  } else if (/netflix/i.test(text)) {
    vendor = 'Netflix';
  }

  // Price extraction ($XX.XX)
  const priceMatch = text.match(/\$\s*(\d+(?:\.\d{2})?)/);
  if (priceMatch) {
    valueAtRisk = parseFloat(priceMatch[1]);
    explanationParts.push(`Extracted price $${valueAtRisk.toFixed(2)}.`);
  }

  // Type & Window extraction
  if (/trial|free trial|trial period|converts to paid|cancel anytime during/i.test(text)) {
    deadlineType = 'trial-end';
    windowDays = 7;
    const trialDaysMatch = text.match(/(\d+)\s*-\s*day free trial|trial for (\d+) days|(\d+) days free/i);
    if (trialDaysMatch) {
      windowDays = parseInt(trialDaysMatch[1] || trialDaysMatch[2] || trialDaysMatch[3]);
    }
    explanationParts.push(`Detected Free Trial (${windowDays}-day trial period).`);
  } else if (/cancel|cancellation|auto-renew|billing cycle|membership/i.test(text)) {
    deadlineType = 'cancellation';
    windowDays = 30;
    explanationParts.push(`Detected Cancellation cutoff (estimated 30-day billing cycle).`);
  } else if (/warranty|guarantee|protection plan/i.test(text)) {
    deadlineType = 'warranty';
    windowDays = 365;
    explanationParts.push(`Detected Warranty claim window (1 year coverage).`);
  } else {
    deadlineType = 'return';
    const returnDaysMatch = text.match(/(\d+)\s*-\s*day return|return window of (\d+) days|eligible for return within (\d+) days/i);
    if (returnDaysMatch) {
      windowDays = parseInt(returnDaysMatch[1] || returnDaysMatch[2] || returnDaysMatch[3]);
    } else {
      windowDays = 30;
    }
    explanationParts.push(`Detected Return Window (${windowDays} days eligibility).`);
  }

  // Calculate deadline date
  const deadlineDt = new Date();
  deadlineDt.setDate(today.getDate() + windowDays);
  const deadlineDateStr = deadlineDt.toISOString().split('T')[0];

  return {
    vendor_name: vendor,
    purchase_date: todayStr,
    deadline_type: deadlineType,
    deadline_date: deadlineDateStr,
    value_at_risk: valueAtRisk,
    detected_window_days: windowDays,
    explanation: explanationParts.join(' ') || 'Pattern-matched from order receipt details.',
    confidence: 0.82,
  };
}
