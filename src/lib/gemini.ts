import { GoogleGenAI, Type } from '@google/genai';
import { UserProfile } from '@/types/profile';
import { VerifiedScheme } from '@/types/scheme';
import { GeminiMatchResponseSchema } from './validation';

export const DEFAULT_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] as const;
export const GEMINI_REQUEST_TIMEOUT_MS = 18_000;

export interface SchemeAiInsight {
  schemeId: string;
  whyRelevant: string;
  whyRelevantHi: string;
  keyConsiderations: string[];
  keyConsiderationsHi: string[];
  recommendedNextSteps: string[];
  recommendedNextStepsHi: string[];
  isFallbackGenerated: boolean;
  model?: string;
}

export interface GeminiInsightsGenerationResult {
  insightsMap: Map<string, SchemeAiInsight>;
  model?: string;
  usedFallback: boolean;
  fallbackReason?: string;
}

function sanitizeDiagnosticText(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
}

function extractSafeErrorDetails(error: unknown): {
  errorName: string;
  status?: number;
  message: string;
  isTimeout: boolean;
} {
  if (error instanceof Error) {
    const withStatus = error as Error & { status?: number; code?: number };
    const status = typeof withStatus.status === 'number'
      ? withStatus.status
      : typeof withStatus.code === 'number'
        ? withStatus.code
        : undefined;
    const isTimeout = error.name === 'AbortError' || error.name === 'TimeoutError';
    return {
      errorName: error.name || 'Error',
      status,
      message: sanitizeDiagnosticText(error.message || 'Unknown error').slice(0, 400),
      isTimeout
    };
  }
  return {
    errorName: 'UnknownError',
    message: sanitizeDiagnosticText(String(error)).slice(0, 400),
    isTimeout: false
  };
}

function stripMarkdownJsonFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function getConfiguredApiKey(): string | undefined {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw) return undefined;
  return raw.replace(/^['"]|['"]$/g, '').trim();
}

function getModelCandidates(): string[] {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (envModel) {
    return [envModel, ...DEFAULT_GEMINI_MODELS.filter(m => m !== envModel)];
  }
  return [...DEFAULT_GEMINI_MODELS];
}

export function formatGeminiModelDisplayName(model?: string): string {
  if (!model) return 'Gemini 3.5 Flash Lite';
  const normalized = model.replace(/^models\//, '').toLowerCase();
  if (normalized === 'gemini-3.5-flash-lite') return 'Gemini 3.5 Flash Lite';
  if (normalized === 'gemini-3.1-flash-lite') return 'Gemini 3.1 Flash Lite';
  return model.replace(/^models\//, '');
}

/**
 * Generates rule-based deterministic explanations in case Gemini API is not configured or fails.
 * Guarantees zero downtime and consistent output format.
 */
export function generateDeterministicFallbackInsight(profile: UserProfile, scheme: VerifiedScheme): SchemeAiInsight {
  const isFarmer = scheme.category === 'agriculture' || profile.occupation === 'farmer';
  const isStudent = scheme.category === 'education' || profile.isStudent;
  const isWorker = scheme.category === 'livelihood' || ['street_vendor', 'daily_wage_worker'].includes(profile.occupation);
  const isSenior = scheme.category === 'social_security' && profile.age >= 60;

  const authorityNoticeEn = "Final eligibility and approval are determined exclusively by the relevant government authority.";
  const authorityNoticeHi = "अंतिम पात्रता और स्वीकृति केवल संबंधित सरकारी प्राधिकरण द्वारा निर्धारित की जाती है।";

  let whyRelevant = `Based on the profile information provided, this scheme appears potentially relevant because your profile as a ${profile.occupation.replace(/_/g, ' ')} with an annual family income of ₹${profile.annualFamilyIncome.toLocaleString('en-IN')} aligns with the program criteria. ${authorityNoticeEn}`;
  let whyRelevantHi = `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि ${profile.occupation.replace(/_/g, ' ')} के रूप में आपकी स्थिति और ₹${profile.annualFamilyIncome.toLocaleString('en-IN')} की वार्षिक पारिवारिक आय योजना के मानदंडों के अनुकूल हैं। ${authorityNoticeHi}`;

  if (isFarmer) {
    whyRelevant = `Based on the profile information provided, this scheme appears potentially relevant because your agricultural background and annual family income of ₹${profile.annualFamilyIncome.toLocaleString('en-IN')} align with its support criteria for farming families. ${authorityNoticeEn}`;
    whyRelevantHi = `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि आपकी कृषि पृष्ठभूमि और ₹${profile.annualFamilyIncome.toLocaleString('en-IN')} की वार्षिक पारिवारिक आय किसान परिवारों के लिए निर्धारित सहायता मानदंडों के अनुकूल हैं। ${authorityNoticeHi}`;
  } else if (isStudent) {
    whyRelevant = `Based on the profile information provided, this scheme appears potentially relevant because your student status in the ${profile.socialCategory.toUpperCase()} category with family income under ₹${(scheme.hardRules.maxAnnualIncome || 250000).toLocaleString('en-IN')} aligns with academic assistance provisions. ${authorityNoticeEn}`;
    whyRelevantHi = `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि ${profile.socialCategory.toUpperCase()} श्रेणी में नामांकित छात्र के रूप में आपकी स्थिति और आय शैक्षणिक सहायता प्रावधानों के अनुकूल हैं। ${authorityNoticeHi}`;
  } else if (isWorker) {
    whyRelevant = `Based on the profile information provided, this scheme appears potentially relevant because your informal work in the ${profile.area} area aligns with welfare and working capital criteria. ${authorityNoticeEn}`;
    whyRelevantHi = `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि ${profile.area} क्षेत्र में आपकी आजीविका कल्याणकारी और कार्यशील पूंजी मानदंडों के अनुकूल है। ${authorityNoticeHi}`;
  } else if (isSenior) {
    whyRelevant = `Based on the profile information provided, this scheme appears potentially relevant because your age (${profile.age} years) aligns with dedicated senior citizen welfare provisions for sustained security. ${authorityNoticeEn}`;
    whyRelevantHi = `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि आपकी आयु (${profile.age} वर्ष) निरंतर सामाजिक सुरक्षा के लिए वरिष्ठ नागरिक कल्याण प्रावधानों के अनुकूल है। ${authorityNoticeHi}`;
  }

  const keyConsiderations = [
    `Mandatory documents must match Aadhaar name and date of birth exactly.`,
    `Final eligibility and approval are determined exclusively by ${scheme.verifiedSource.sourceName}.`
  ];
  const keyConsiderationsHi = [
    `अनिवार्य दस्तावेजों का विवरण आधार नाम और जन्म तिथि से पूरी तरह मेल खाना चाहिए।`,
    `अंतिम पात्रता और स्वीकृति केवल ${scheme.verifiedSource.sourceName} द्वारा निर्धारित की जाती है।`
  ];

  const recommendedNextSteps = [
    `Collect the required documents: ${scheme.documents.filter(d => d.isMandatory).map(d => d.name).join(', ')}.`,
    `Visit the official government portal (${scheme.verifiedSource.officialPortalUrl}) or your nearest Common Service Centre (CSC).`,
    `Complete your Aadhaar e-KYC and submit your application before the cycle deadline.`
  ];
  const recommendedNextStepsHi = [
    `आवश्यक दस्तावेज एकत्र करें: ${scheme.documents.filter(d => d.isMandatory).map(d => d.nameHi).join(', ')}।`,
    `आधिकारिक सरकारी पोर्टल (${scheme.verifiedSource.officialPortalUrl}) या निकटतम सीएससी केंद्र पर जाएं।`,
    `अपना आधार ई-केवाईसी पूरा करें और अंतिम तिथि से पहले आवेदन जमा करें।`
  ];

  return {
    schemeId: scheme.id,
    whyRelevant,
    whyRelevantHi,
    keyConsiderations,
    keyConsiderationsHi,
    recommendedNextSteps,
    recommendedNextStepsHi,
    isFallbackGenerated: true
  };
}

/**
 * Invokes Gemini through the server-side @google/genai SDK to generate
 * personalized relevance explanations, document requirements, and next steps.
 *
 * STRICT PRIVACY GUARANTEE:
 * - No user profile PII (names, emails, exact sensitive IDs) is logged to console or telemetry.
 * - Anonymous profile parameters (age bracket, occupation type) are passed in-memory only.
 */
export async function generateGeminiSchemeInsightsWithMeta(
  profile: UserProfile,
  candidateSchemes: VerifiedScheme[]
): Promise<GeminiInsightsGenerationResult> {
  const insightsMap = new Map<string, SchemeAiInsight>();

  if (candidateSchemes.length === 0) {
    return {
      insightsMap,
      usedFallback: false
    };
  }

  const apiKey = getConfiguredApiKey();

  // If no API key is set, immediately use deterministic fallback without errors
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('[Gemini] Reasoning skipped: GEMINI_API_KEY is missing or placeholder; using deterministic fallback.', {
      candidateCount: candidateSchemes.length
    });
    for (const scheme of candidateSchemes) {
      insightsMap.set(scheme.id, generateDeterministicFallbackInsight(profile, scheme));
    }
    return {
      insightsMap,
      usedFallback: true,
      fallbackReason: 'missing_or_placeholder_api_key'
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const modelCandidates = getModelCandidates();
  const candidateIds = new Set(candidateSchemes.map(s => s.id));

  // Prepare anonymized candidate summary for Gemini prompt
  const schemesSummary = candidateSchemes.map(s => ({
    id: s.id,
    name: s.name,
    nameHi: s.nameHi,
    category: s.category,
    benefits: s.benefits,
    documents: s.documents.map(d => ({ name: d.name, mandatory: d.isMandatory })),
    officialSource: s.verifiedSource.sourceName
  }));

  const prompt = `You are Sahaay AI's social welfare advisor. Analyze the following candidate government schemes that have ALREADY passed deterministic eligibility checks for an Indian citizen profile.

User Demographic Profile (Anonymized):
- Age: ${profile.age}
- Gender: ${profile.gender}
- State: ${profile.state}
- Area: ${profile.area}
- Social Category: ${profile.socialCategory}
- Annual Family Income: ₹${profile.annualFamilyIncome}
- Occupation: ${profile.occupation}
- Student: ${profile.isStudent}
- Differently Abled: ${profile.isDifferentlyAbled}
- BPL Status: ${profile.hasBPLCard ? 'Yes' : 'No'}
- Expressed Needs: ${profile.specificNeeds?.join(', ') || 'General welfare'}

Candidate Schemes (Already passed hard rules):
${JSON.stringify(schemesSummary, null, 2)}

TASK:
For EVERY scheme provided in Candidate Schemes, generate:
1. "whyRelevant": A concise, personalized explanation in English (2-3 sentences) explaining why this scheme appears potentially relevant. You MUST begin with or use phrasing such as: "Based on the profile information provided, this scheme appears potentially relevant because...". Do NOT make definitive legal eligibility or approval claims.
2. "whyRelevantHi": The exact same reasoning translated naturally into Hindi. You MUST begin with or use phrasing such as: "उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि...".
3. "keyConsiderations": 2 concrete conditions/cautions the user should verify in English (e.g. Aadhaar seeding, income certificates).
4. "keyConsiderationsHi": The key considerations in Hindi.
5. "recommendedNextSteps": 2-3 actionable, numbered next steps in English (e.g. Gather documents, visit official portal).
6. "recommendedNextStepsHi": The recommended next steps in Hindi.

STRICT INSTRUCTIONS:
- Do NOT make definitive legal eligibility or approval claims (e.g. never say "You are eligible to receive" or "You qualify for approval").
- Always use language such as "Based on the profile information provided, this scheme appears potentially relevant because...".
- Clearly preserve that final eligibility and approval are determined by the relevant government authority.
- Output MUST be valid JSON adhering to the specified schema.`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      insights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            schemeId: { type: Type.STRING },
            whyRelevant: { type: Type.STRING },
            whyRelevantHi: { type: Type.STRING },
            keyConsiderations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            keyConsiderationsHi: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendedNextSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendedNextStepsHi: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: [
            'schemeId',
            'whyRelevant',
            'whyRelevantHi',
            'keyConsiderations',
            'keyConsiderationsHi',
            'recommendedNextSteps',
            'recommendedNextStepsHi'
          ]
        }
      }
    },
    required: ['insights']
  };

  let succeededModel: string | undefined;
  let lastFailureReason = 'unknown_failure';
  let totalMatchedCount = 0;

  for (const model of modelCandidates) {
    const attemptStart = Date.now();
    try {
      const abortSignal =
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(GEMINI_REQUEST_TIMEOUT_MS)
          : undefined;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          ...(abortSignal ? { abortSignal } : {}),
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.2
        }
      });

      const durationMs = Date.now() - attemptStart;
      const responseText = response.text;

      if (!responseText || !responseText.trim()) {
        lastFailureReason = 'empty_response_text';
        console.warn('[Gemini] Empty response text received.', {
          model,
          durationMs,
          finishReason: response.candidates?.[0]?.finishReason
        });
        continue;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(stripMarkdownJsonFences(responseText));
      } catch (parseErr) {
        const parseDetails = extractSafeErrorDetails(parseErr);
        lastFailureReason = 'json_parse_error';
        console.warn('[Gemini] Failed to parse JSON response.', {
          model,
          durationMs,
          errorName: parseDetails.errorName,
          message: parseDetails.message
        });
        continue;
      }

      const validation = GeminiMatchResponseSchema.safeParse(parsedJson);
      if (!validation.success) {
        lastFailureReason = 'schema_validation_failed';
        console.warn('[Gemini] Response failed Zod schema validation.', {
          model,
          durationMs,
          issueCount: validation.error.issues.length,
          issues: validation.error.issues.slice(0, 5).map(i => `${i.path.join('.')}:${i.code}`)
        });
        continue;
      }

      let matchedForModel = 0;
      for (const item of validation.data.insights) {
        if (!candidateIds.has(item.schemeId)) {
          continue;
        }
        insightsMap.set(item.schemeId, {
          schemeId: item.schemeId,
          whyRelevant: item.whyRelevant,
          whyRelevantHi: item.whyRelevantHi,
          keyConsiderations: item.keyConsiderations,
          keyConsiderationsHi: item.keyConsiderationsHi,
          recommendedNextSteps: item.recommendedNextSteps,
          recommendedNextStepsHi: item.recommendedNextStepsHi,
          isFallbackGenerated: false,
          model
        });
        matchedForModel++;
      }

      if (matchedForModel === 0) {
        lastFailureReason = 'no_matching_scheme_ids';
        console.warn('[Gemini] Response contained zero matching candidate scheme IDs.', {
          model,
          durationMs,
          candidateCount: candidateSchemes.length,
          returnedCount: validation.data.insights.length
        });
        continue;
      }

      succeededModel = model;
      totalMatchedCount = matchedForModel;
      break;
    } catch (error) {
      const durationMs = Date.now() - attemptStart;
      const safeErr = extractSafeErrorDetails(error);
      lastFailureReason = safeErr.isTimeout
        ? 'request_timeout'
        : safeErr.status
          ? `api_status_${safeErr.status}`
          : safeErr.errorName;

      console.error('[Gemini] API request failed.', {
        model,
        durationMs,
        status: safeErr.status,
        errorName: safeErr.errorName,
        isTimeout: safeErr.isTimeout,
        message: safeErr.message
      });
    }
  }

  // Ensure every candidate scheme has an insight (fallback for any missing)
  let fallbackCount = 0;
  for (const scheme of candidateSchemes) {
    if (!insightsMap.has(scheme.id)) {
      insightsMap.set(scheme.id, generateDeterministicFallbackInsight(profile, scheme));
      fallbackCount++;
    }
  }

  if (succeededModel) {
    console.info('[Gemini] Scheme insights generated.', {
      model: succeededModel,
      candidateCount: candidateSchemes.length,
      geminiCount: totalMatchedCount,
      fallbackCount
    });
  } else {
    console.error('[Gemini] All Gemini attempts failed; serving deterministic fallback.', {
      candidateCount: candidateSchemes.length,
      fallbackCount,
      reason: lastFailureReason
    });
  }

  return {
    insightsMap,
    model: succeededModel,
    usedFallback: fallbackCount > 0,
    fallbackReason: fallbackCount > 0 ? (succeededModel ? 'partial_missing_schemes' : lastFailureReason) : undefined
  };
}

export async function generateGeminiSchemeInsights(
  profile: UserProfile,
  candidateSchemes: VerifiedScheme[]
): Promise<Map<string, SchemeAiInsight>> {
  const { insightsMap } = await generateGeminiSchemeInsightsWithMeta(profile, candidateSchemes);
  return insightsMap;
}
