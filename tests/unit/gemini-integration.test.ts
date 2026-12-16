import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { Type } from '@google/genai';
import { UserProfile } from '../../src/types/profile';
import { VerifiedScheme } from '../../src/types/scheme';

const generateContentMock = vi.fn();

vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  return {
    ...actual,
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      models: {
        generateContent: generateContentMock
      }
    }))
  };
});

import {
  DEFAULT_GEMINI_MODELS,
  generateGeminiSchemeInsights,
  generateGeminiSchemeInsightsWithMeta
} from '../../src/lib/gemini';
import { POST as matchPost } from '../../src/app/api/match/route';

const sampleProfile: UserProfile = {
  age: 44,
  gender: 'male',
  state: 'Madhya Pradesh',
  area: 'rural',
  socialCategory: 'general',
  annualFamilyIncome: 85000,
  occupation: 'farmer',
  isStudent: false,
  isDifferentlyAbled: false,
  landHoldingAcres: 1.8,
  hasBPLCard: false,
  specificNeeds: ['crop_insurance', 'credit_support'],
  preferredLanguage: 'en'
};

const sampleSchemes: VerifiedScheme[] = [
  {
    id: 'pm-kisan',
    name: 'PM Kisan Samman Nidhi (PM-KISAN)',
    nameHi: 'प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)',
    category: 'agriculture',
    targetPersonas: ['farmer'],
    summary: 'Financial support of ₹6,000 per year to farmer families.',
    summaryHi: 'किसान परिवारों को ₹6,000 प्रति वर्ष की सहायता।',
    benefits: ['₹6,000 per year DBT'],
    benefitsHi: ['₹6,000 प्रति वर्ष डीबीटी'],
    hardRules: { allowedOccupations: ['farmer'] },
    specificConditions: [],
    specificConditionsHi: [],
    documents: [
      {
        name: 'Aadhaar Card',
        nameHi: 'आधार कार्ड',
        isMandatory: true,
        helpTip: 'Must be linked with bank account',
        helpTipHi: 'बैंक खाते से लिंक होना चाहिए'
      }
    ],
    applicationSteps: [
      { stepNumber: 1, instruction: 'Apply on portal', instructionHi: 'पोर्टल पर आवेदन करें' }
    ],
    verifiedSource: {
      sourceName: 'Ministry of Agriculture',
      officialPortalUrl: 'https://pmkisan.gov.in',
      lastVerifiedDate: '2026-03-01'
    }
  },
  {
    id: 'pm-fasal-bima',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    nameHi: 'प्रधानमंत्री फसल बीमा योजना',
    category: 'agriculture',
    targetPersonas: ['farmer'],
    summary: 'Crop insurance against natural calamities.',
    summaryHi: 'प्राकृतिक आपदाओं से फसल बीमा।',
    benefits: ['Crop loss coverage'],
    benefitsHi: ['फसल नुकसान कवरेज'],
    hardRules: { allowedOccupations: ['farmer'] },
    specificConditions: [],
    specificConditionsHi: [],
    documents: [
      {
        name: 'Land Record',
        nameHi: 'भूमि अभिलेख',
        isMandatory: true,
        helpTip: 'Updated Khatauni',
        helpTipHi: 'अद्यतन खतौनी'
      }
    ],
    applicationSteps: [
      { stepNumber: 1, instruction: 'Register on PMFBY portal', instructionHi: 'पोर्टल पर पंजीकरण करें' }
    ],
    verifiedSource: {
      sourceName: 'Ministry of Agriculture',
      officialPortalUrl: 'https://pmfby.gov.in',
      lastVerifiedDate: '2026-03-01'
    }
  }
];

function buildValidInsight(schemeId: string) {
  return {
    schemeId,
    whyRelevant: `Based on the profile information provided, this scheme appears potentially relevant because it supports agricultural households. Final eligibility and approval are determined exclusively by the relevant government authority.`,
    whyRelevantHi: `उपलब्ध प्रोफ़ाइल जानकारी के आधार पर, यह योजना संभावित रूप से प्रासंगिक प्रतीत होती है क्योंकि यह कृषि परिवारों को सहायता प्रदान करती है।`,
    keyConsiderations: ['Ensure Aadhaar is bank-seeded.', 'Verify land records before applying.'],
    keyConsiderationsHi: ['सुनिश्चित करें कि आधार बैंक से जुड़ा है।', 'आवेदन से पहले भूमि रिकॉर्ड सत्यापित करें।'],
    recommendedNextSteps: ['1. Gather mandatory documents.', '2. Apply on the official portal.'],
    recommendedNextStepsHi: ['1. आवश्यक दस्तावेज एकत्र करें।', '2. आधिकारिक पोर्टल पर आवेदन करें।']
  };
}

describe('Gemini Integration & Diagnostic Fallback Handling', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  });

  it('uses deterministic fallback immediately when GEMINI_API_KEY is missing or placeholder', async () => {
    process.env.GEMINI_API_KEY = 'your_gemini_api_key_here';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const result = await generateGeminiSchemeInsightsWithMeta(sampleProfile, sampleSchemes);

    expect(generateContentMock).not.toHaveBeenCalled();
    expect(result.usedFallback).toBe(true);
    expect(result.fallbackReason).toBe('missing_or_placeholder_api_key');
    expect(result.insightsMap.get('pm-kisan')?.isFallbackGenerated).toBe(true);
    expect(result.insightsMap.get('pm-fasal-bima')?.isFallbackGenerated).toBe(true);
    expect(warnSpy).toHaveBeenCalledTimes(1);

    warnSpy.mockRestore();
  });

  it('calls an available Gemini model with Type enum schema and returns non-fallback insights', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        insights: [buildValidInsight('pm-kisan'), buildValidInsight('pm-fasal-bima')]
      })
    });

    const result = await generateGeminiSchemeInsightsWithMeta(sampleProfile, sampleSchemes);

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    const callArg = generateContentMock.mock.calls[0][0];
    expect(callArg.model).toBe(DEFAULT_GEMINI_MODELS[0]);
    expect(callArg.config.responseMimeType).toBe('application/json');
    expect(callArg.config.responseSchema.type).toBe(Type.OBJECT);
    expect(callArg.config.abortSignal).toBeDefined();

    expect(result.usedFallback).toBe(false);
    expect(result.model).toBe(DEFAULT_GEMINI_MODELS[0]);
    expect(result.insightsMap.get('pm-kisan')?.isFallbackGenerated).toBe(false);
    expect(result.insightsMap.get('pm-kisan')?.model).toBe(DEFAULT_GEMINI_MODELS[0]);
    expect(result.insightsMap.get('pm-fasal-bima')?.isFallbackGenerated).toBe(false);

    infoSpy.mockRestore();
  });

  it('parses JSON wrapped in markdown code fences cleanly', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    vi.spyOn(console, 'info').mockImplementation(() => {});

    generateContentMock.mockResolvedValueOnce({
      text: '```json\n' + JSON.stringify({ insights: [buildValidInsight('pm-kisan')] }) + '\n```'
    });

    const insights = await generateGeminiSchemeInsights(sampleProfile, [sampleSchemes[0]]);
    expect(insights.get('pm-kisan')?.isFallbackGenerated).toBe(false);
  });

  it('falls back to backup model when primary model fails with 404/503', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});

    const err404 = Object.assign(new Error('Model not found for key=AIzaSecretShouldBeRedacted1234567890'), {
      status: 404
    });
    generateContentMock.mockRejectedValueOnce(err404);
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        insights: [buildValidInsight('pm-kisan'), buildValidInsight('pm-fasal-bima')]
      })
    });

    const result = await generateGeminiSchemeInsightsWithMeta(sampleProfile, sampleSchemes);

    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[1][0].model).toBe(DEFAULT_GEMINI_MODELS[1]);
    expect(result.usedFallback).toBe(false);
    expect(result.model).toBe(DEFAULT_GEMINI_MODELS[1]);

    // Ensure diagnostic log never prints the API key or user PII
    const loggedString = JSON.stringify(errorSpy.mock.calls);
    expect(loggedString).not.toContain('AIzaSecretShouldBeRedacted');
    expect(loggedString).not.toContain('AIzaFakeTestKeyValue');
    expect(loggedString).not.toContain('Madhya Pradesh');

    errorSpy.mockRestore();
  });

  it('falls back gracefully without breaking scheme discovery when all Gemini calls fail', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    generateContentMock.mockRejectedValue(
      Object.assign(new Error('Service unavailable'), { status: 503 })
    );

    const request = new NextRequest('http://localhost:3000/api/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleProfile)
    });

    const response = await matchPost(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.deterministicPassedCount).toBeGreaterThan(0);
    expect(body.aiMetadata).toEqual({
      status: 'fallback',
      geminiCount: 0,
      fallbackCount: body.matchedSchemes.length
    });
    expect(body.matchedSchemes.every((m: { aiInsights: { isFallbackGenerated: boolean } }) => m.aiInsights.isFallbackGenerated)).toBe(true);

    errorSpy.mockRestore();
  });

  it('reports gemini active status in POST /api/match when Gemini succeeds for all candidates', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    vi.spyOn(console, 'info').mockImplementation(() => {});

    generateContentMock.mockImplementation(async ({ contents }: { contents: string }) => {
      // Extract scheme IDs from the prompt JSON block dynamically
      const matches = [...contents.matchAll(/"id":\s*"([^"]+)"/g)].map(m => m[1]);
      return {
        text: JSON.stringify({
          insights: matches.map(id => buildValidInsight(id))
        })
      };
    });

    const request = new NextRequest('http://localhost:3000/api/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleProfile)
    });

    const response = await matchPost(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.deterministicPassedCount).toBeGreaterThan(0);
    expect(body.aiMetadata).toEqual({
      status: 'gemini',
      model: DEFAULT_GEMINI_MODELS[0],
      geminiCount: body.matchedSchemes.length,
      fallbackCount: 0
    });
    expect(body.matchedSchemes.every((m: { aiInsights: { isFallbackGenerated: boolean } }) => !m.aiInsights.isFallbackGenerated)).toBe(true);
  });

  it('handles invalid schema output gracefully and marks fallback without false Gemini claim', async () => {
    process.env.GEMINI_API_KEY = 'AIzaFakeTestKeyValue1234567890123456789';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    generateContentMock.mockResolvedValue({
      text: JSON.stringify({ insights: [{ schemeId: 'pm-kisan', whyRelevant: 'short' }] })
    });

    const result = await generateGeminiSchemeInsightsWithMeta(sampleProfile, sampleSchemes);

    expect(result.usedFallback).toBe(true);
    expect(result.fallbackReason).toBe('schema_validation_failed');
    expect(result.insightsMap.get('pm-kisan')?.isFallbackGenerated).toBe(true);
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
