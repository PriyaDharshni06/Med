import { GoogleGenAI, Type } from '@google/genai';
import type { AIResearchSynthesis, Publication } from '../src/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeMedicalResearch(
  query: string,
  matchedPublications: Publication[]
): Promise<AIResearchSynthesis> {
  const ai = getClient();

  const contextDocs = matchedPublications
    .slice(0, 6)
    .map(
      (p, idx) =>
        `[REF-${idx + 1}] Title: ${p.title}\nJournal: ${p.journal} (${p.year}) | DOI: ${p.doi} | Evidence: ${p.evidenceLevel}\nAbstract: ${p.abstract}\nKey Findings: ${p.keyFindings.join('; ')}`
    )
    .join('\n\n');

  const systemInstruction = `You are MEDINEXUS Research Synthesis Engine, an academic medical literature intelligence assistant for physicians and biomedical researchers.
STRICT SCIENTIFIC INTEGRITY RULES:
1. Never fabricate citations, DOIs, PMIDs, clinical trial names, or numerical outcomes.
2. Anchor key findings strictly to the provided verified [REF-n] publications or established textbook medical consensus (clearly labeled as "General Clinical Consensus — external PubMed verification advised" when outside the provided references).
3. Identify genuine methodological research gaps, population generalizability limits, and emerging translational trends.
4. Maintain objective, concise scientific prose suitable for an international medical journal editorial board.
5. Never issue patient-specific diagnoses or treatment prescriptions.`;

  const prompt = `Research Query: "${query}"

Verified Indexed Literature Context:
${contextDocs || 'No direct match in the local curated index; provide a general scientific overview of known consensus and explicitly note that local index matches were absent so external PubMed review is required.'}

Synthesize the current evidence, key findings with citation references (using DOI or [REF-n] when citing provided literature), unresolved research gaps, emerging research trends, and methodological limitations.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: {
            type: Type.STRING,
            description: 'Concise 2-3 sentence scientific synthesis answering the research query.',
          },
          keyFindings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                claim: { type: Type.STRING },
                evidenceGrade: { type: Type.STRING },
                citationRef: { type: Type.STRING },
              },
              required: ['claim', 'evidenceGrade', 'citationRef'],
            },
          },
          researchGaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          emergingTrends: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          limitationsNote: {
            type: Type.STRING,
          },
        },
        required: [
          'executiveSummary',
          'keyFindings',
          'researchGaps',
          'emergingTrends',
          'limitationsNote',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    executiveSummary: string;
    keyFindings: Array<{ claim: string; evidenceGrade: string; citationRef: string }>;
    researchGaps: string[];
    emergingTrends: string[];
    limitationsNote: string;
  };

  return {
    query,
    modelUsed: 'gemini-4-hydrogen',
    executiveSummary: parsed.executiveSummary || 'Synthesis completed.',
    keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
    researchGaps: Array.isArray(parsed.researchGaps) ? parsed.researchGaps : [],
    emergingTrends: Array.isArray(parsed.emergingTrends) ? parsed.emergingTrends : [],
    limitationsNote:
      parsed.limitationsNote ||
      'Synthesized from curated MEDINEXUS baseline records. Verify primary full-text manuscripts prior to clinical application.',
    matchedPublications,
  };
}

export async function askResearchFollowUp(
  question: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  matchedPublications: Publication[]
): Promise<string> {
  const ai = getClient();

  const contextSnippet = matchedPublications
    .slice(0, 4)
    .map((p) => `- ${p.title} (${p.journal}, ${p.year}, DOI: ${p.doi})`)
    .join('\n');

  const conversationTranscript = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Researcher' : 'MEDINEXUS AI'}: ${m.text}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${conversationTranscript ? `Prior context:\n${conversationTranscript}\n\n` : ''}Indexed references:\n${contextSnippet || 'None'}\n\nResearcher question: ${question}`,
    config: {
      systemInstruction:
        'You are MEDINEXUS AI Research Assistant. Answer medical research methodology, biomarker, and literature questions with precision. Never fabricate citations, DOIs, or clinical statistics. Never provide individualized patient diagnoses or treatment orders.',
    },
  });

  return response.text ?? 'No synthesis response was returned.';
}
