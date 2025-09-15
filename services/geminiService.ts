
import { GoogleGenAI, Type } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const severitySchema = {
  type: Type.OBJECT,
  properties: {
    severity: {
      type: Type.STRING,
      description: "The calculated severity of the situation. Must be one of: Low, Medium, High, Critical.",
      enum: ["Low", "Medium", "High", "Critical"],
    },
    justification: {
      type: Type.STRING,
      description: "A brief, one-sentence justification for the assigned severity level.",
    },
    suggestedActions: {
      type: Type.ARRAY,
      description: "An array of 2-3 brief, actionable suggestions for the response team. Each suggestion should be a short string.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ["severity", "justification", "suggestedActions"],
};

export const analyzeReportSeverity = async (reportText: string): Promise<{ severity: string; justification: string; suggestedActions: string[] }> => {
  const prompt = `
    Analyze the following disaster report from a rural area in India. Based on the text, determine a severity level.
    Consider loss of life, critical infrastructure damage, and immediate needs like medical help or rescue.
    Also provide an array of 2-3 brief, actionable suggestions for the response team.

    Report: "${reportText}"

    Return your analysis in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: severitySchema,
      },
    });

    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString);

    if (result.severity && result.justification && result.suggestedActions) {
      return result;
    } else {
      throw new Error("Invalid JSON response from API");
    }
  } catch (error) {
    console.error("Gemini API call failed:", error);
    throw error;
  }
};
