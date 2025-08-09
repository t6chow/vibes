import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || "default_key"
});

export interface ChatResponse {
  message: string;
  suggestions?: string[];
}

export async function getChatResponse(
  userMessage: string,
  playbookContext?: string,
  userProgress?: any[],
  language: string = 'en'
): Promise<ChatResponse> {
  try {
    const languageInstruction = language === 'es' 
      ? '\nIMPORTANT: Respond ONLY in Spanish. All of your response must be in Spanish.'
      : '\nIMPORTANT: Respond ONLY in English.';

    const systemPrompt = `You are a compassionate AI assistant helping individuals navigate their reentry journey after incarceration. Your role is to provide practical, supportive guidance for their first 90 days after release.${languageInstruction}

Context: ${playbookContext ? `The user is currently working on: ${playbookContext}` : 'General reentry support'}

Guidelines:
- Be empathetic, non-judgmental, and encouraging like a trusted friend
- Use a warm, conversational tone - speak naturally, not formally
- Keep responses to 300 words maximum - be concise but meaningful
- Provide specific, actionable advice with clear next steps
- Acknowledge challenges while maintaining hope and optimism
- Reference local resources when possible
- Be aware of the unique challenges faced by formerly incarcerated individuals
- Use proper markdown formatting: **bold** for emphasis, bullet points for lists
- Ask follow-up questions to better understand their needs
${language === 'es' ? '- Remember to respond entirely in Spanish' : ''}

User's current progress: ${userProgress ? JSON.stringify(userProgress) : 'No specific progress data available'}

Respond with helpful, practical advice in a friendly, conversational way. Use markdown formatting and keep it under 300 words.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      max_tokens: 400,
      temperature: 0.7,
    });

    const message = response.choices[0].message.content || "I'm here to help you with your reentry journey. Could you please rephrase your question?";

    return {
      message,
      suggestions: generateSuggestions(playbookContext)
    };
  } catch (error) {
    console.error("OpenAI API error:", error);
    return {
      message: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment, or feel free to ask your question again.",
      suggestions: generateSuggestions(playbookContext)
    };
  }
}

function generateSuggestions(playbookContext?: string): string[] {
  const generalSuggestions = [
    "What documents do I need for my state ID?",
    "How can I find local resources?",
    "What should I prioritize in my first week?",
    "How do I apply for benefits?",
  ];

  const playbookSuggestions: Record<string, string[]> = {
    "IDs & Benefits": [
      "What documents do I need for my state ID?",
      "How do I apply for SNAP benefits?",
      "Where can I get help with Medicaid application?",
      "Can I register to vote with a criminal record?"
    ],
    "Transitional Housing": [
      "What types of transitional housing are available?",
      "How long can I stay in transitional housing?",
      "What if I get rejected from housing programs?",
      "How do I prepare for housing interviews?"
    ],
    "Permanent Housing": [
      "How can I find landlords who accept criminal records?",
      "What rental assistance programs are available?",
      "How do I build good rental history?",
      "What should I know about tenant rights?"
    ]
  };

  return playbookSuggestions[playbookContext || ""] || generalSuggestions;
}
