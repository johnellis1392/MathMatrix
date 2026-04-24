import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function validateEquation(latex: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are a mathematical validation assistant. Examine the following LaTeX equation and determine if it is mathematically valid, consistent, and well-formed. Explain your reasoning. 
    Equation: ${latex}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValid: { type: Type.BOOLEAN },
          explanation: { type: Type.STRING },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["isValid", "explanation", "suggestions"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function categorizeEquation(latex: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Classify the following math equation into a high-level topic (e.g. Algebra, Calculus) and a specific type (e.g. Identity, Formula). Also estimate a difficulty level (Beginner, Intermediate, Advanced).
    Equation: ${latex}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          type: { type: Type.STRING },
          difficulty: { type: Type.STRING },
        },
        required: ["topic", "type", "difficulty"],
      },
    },
  });

  return JSON.parse(response.text);
}
