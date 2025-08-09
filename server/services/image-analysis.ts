import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface DemographicData {
  name?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: string;
  race?: string;
  address?: string;
  phoneNumber?: string;
  email?: string;
  ssn?: string; // Last 4 digits only for privacy
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  };
}

export interface ActivityHistory {
  documentType: string;
  date?: string;
  institution?: string;
  activities?: string[];
  achievements?: string[];
  certifications?: string[];
  employmentHistory?: {
    employer?: string;
    position?: string;
    duration?: string;
  }[];
  educationHistory?: {
    institution?: string;
    degree?: string;
    year?: string;
  }[];
}

export interface ExtractedData {
  demographics: DemographicData;
  activityHistory: ActivityHistory[];
  documentType: string;
  confidence: number;
  rawText?: string;
  suggestedFields?: string[];
}

/**
 * Analyzes an image to extract demographic data and activity history
 * @param imageUrl - URL or base64 of the image to analyze
 * @returns Extracted demographic and activity data
 */
export async function analyzeImageForData(imageUrl: string): Promise<ExtractedData> {
  try {
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert document analyzer specializing in extracting demographic data and activity history from images. 

IMPORTANT PRIVACY GUIDELINES:
- For SSN, only extract the last 4 digits if visible
- Be careful with sensitive information
- Mark confidence levels accurately

Analyze the image and extract:
1. DEMOGRAPHIC DATA: Name, DOB, age, gender, race/ethnicity, address, contact info
2. ACTIVITY HISTORY: Employment, education, certifications, programs, achievements
3. DOCUMENT TYPE: ID card, resume, certificate, form, etc.

Return structured JSON with high accuracy. If information is unclear, mark confidence as low.

Response format: {
  "demographics": { name, dateOfBirth, age, gender, race, address, phoneNumber, email, ssn, emergencyContact },
  "activityHistory": [{ documentType, date, institution, activities, achievements, certifications, employmentHistory, educationHistory }],
  "documentType": "string",
  "confidence": 0.0-1.0,
  "rawText": "extracted text",
  "suggestedFields": ["fields that could be auto-filled"]
}`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please analyze this document/image and extract demographic data and activity history. Focus on information that would be relevant for reentry support services."
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      demographics: result.demographics || {},
      activityHistory: result.activityHistory || [],
      documentType: result.documentType || 'unknown',
      confidence: result.confidence || 0.0,
      rawText: result.rawText,
      suggestedFields: result.suggestedFields || []
    };

  } catch (error) {
    console.error('Error analyzing image:', error);
    throw new Error('Failed to analyze image for demographic data');
  }
}

/**
 * Analyzes text content for demographic and activity data
 * @param text - Text content to analyze
 * @returns Extracted data from text
 */
export async function analyzeTextForData(text: string): Promise<ExtractedData> {
  try {
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Extract demographic data and activity history from the provided text. Focus on information relevant for reentry support services.

PRIVACY GUIDELINES:
- Only extract last 4 digits of SSN if present
- Be cautious with sensitive information
- Provide accurate confidence ratings

Return structured JSON with extracted information.`
        },
        {
          role: "user",
          content: `Analyze this text for demographic and activity data: ${text}`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 1500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      demographics: result.demographics || {},
      activityHistory: result.activityHistory || [],
      documentType: result.documentType || 'text',
      confidence: result.confidence || 0.0,
      rawText: text,
      suggestedFields: result.suggestedFields || []
    };

  } catch (error) {
    console.error('Error analyzing text:', error);
    throw new Error('Failed to analyze text for demographic data');
  }
}

/**
 * Suggests form fields that could be auto-filled based on extracted data
 * @param extractedData - Data extracted from image/text
 * @returns Array of field suggestions with values
 */
export function suggestFormFields(extractedData: ExtractedData) {
  const suggestions: { field: string; value: string; confidence: number }[] = [];
  
  const { demographics, activityHistory } = extractedData;
  
  // Demographic field suggestions
  if (demographics.name) {
    suggestions.push({ field: 'fullName', value: demographics.name, confidence: extractedData.confidence });
  }
  
  if (demographics.dateOfBirth) {
    suggestions.push({ field: 'dateOfBirth', value: demographics.dateOfBirth, confidence: extractedData.confidence });
  }
  
  if (demographics.gender) {
    suggestions.push({ field: 'gender', value: demographics.gender, confidence: extractedData.confidence });
  }
  
  if (demographics.race) {
    suggestions.push({ field: 'race', value: demographics.race, confidence: extractedData.confidence });
  }
  
  if (demographics.address) {
    suggestions.push({ field: 'address', value: demographics.address, confidence: extractedData.confidence });
  }
  
  if (demographics.phoneNumber) {
    suggestions.push({ field: 'phoneNumber', value: demographics.phoneNumber, confidence: extractedData.confidence });
  }
  
  // Activity history suggestions
  if (activityHistory.length > 0) {
    const employment = activityHistory.flatMap(h => h.employmentHistory || []);
    const education = activityHistory.flatMap(h => h.educationHistory || []);
    const certifications = activityHistory.flatMap(h => h.certifications || []);
    
    if (employment.length > 0) {
      suggestions.push({ 
        field: 'employmentHistory', 
        value: JSON.stringify(employment), 
        confidence: extractedData.confidence 
      });
    }
    
    if (education.length > 0) {
      suggestions.push({ 
        field: 'educationHistory', 
        value: JSON.stringify(education), 
        confidence: extractedData.confidence 
      });
    }
    
    if (certifications.length > 0) {
      suggestions.push({ 
        field: 'certifications', 
        value: certifications.join(', '), 
        confidence: extractedData.confidence 
      });
    }
  }
  
  return suggestions;
}