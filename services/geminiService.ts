
import { GoogleGenAI } from "@google/genai";

// Function to analyze adoption strategy using a more powerful model for complex reasoning
export const analyzeAdoptionStrategy = async (appName: string) => {
  // Always initialize with process.env.API_KEY directly as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      // Use gemini-3-pro-preview for complex reasoning tasks like academic strategy analysis
      model: "gemini-3-pro-preview",
      contents: `Analyse la stratégie d'adoption pour une application nommée "${appName}" à l'École Polytechnique de Ouagadougou (EPO). Utilise les modèles TAM (Technology Acceptance Model) et UTAUT. Explique comment maximiser l'Utilité Perçue et la Facilité d'Utilisation Perçue. Réponds en français de manière structurée et académique.`,
    });
    // Property access .text is correct (not a method)
    return response.text;
  } catch (error) {
    console.error("AI Error:", error);
    return "Désolé, l'assistant IA est temporairement indisponible.";
  }
};

// Function to suggest schedule optimizations using a fast model for general text tasks
export const suggestScheduleOptimization = async (items: any[]) => {
  // Always initialize with process.env.API_KEY directly
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      // Use gemini-3-flash-preview for basic text and summarization tasks
      model: "gemini-3-flash-preview",
      contents: `Voici l'emploi du temps actuel : ${JSON.stringify(items)}. Analyse les conflits potentiels ou suggère des optimisations pour le bien-être des étudiants de l'EPO. Réponds en français de manière concise.`,
    });
    return response.text;
  } catch (error) {
    console.error("AI Error:", error);
    return "Impossible d'analyser l'emploi du temps pour le moment.";
  }
};
