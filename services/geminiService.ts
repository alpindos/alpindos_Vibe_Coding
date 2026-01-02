
import { GoogleGenAI, Type } from "@google/genai";
import { InsightReport } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getCSVInsights = async (
  headers: string[],
  sampleRows: Record<string, string>[],
  filter?: { column: string; value: string }
): Promise<InsightReport> => {
  const prompt = `
    Analyze this CSV data structure and content.
    Headers: ${headers.join(", ")}
    Sample Data (first 5 rows): ${JSON.stringify(sampleRows)}
    ${filter ? `User is currently filtering for ${filter.column} = "${filter.value}"` : ""}
    
    Provide a concise summary of what this data likely represents, any interesting trends, and a recommendation.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            trends: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendation: { type: Type.STRING }
          },
          required: ["summary", "trends", "recommendation"]
        },
      },
    });

    const text = response.text || "{}";
    return JSON.parse(text) as InsightReport;
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return {
      summary: "Could not generate AI insights at this time.",
      trends: [],
      recommendation: "Check your data for consistency."
    };
  }
};
