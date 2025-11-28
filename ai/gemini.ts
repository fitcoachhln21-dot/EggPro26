
import { GoogleGenAI, Type } from "@google/genai";
import { Teacher, TimeSlot, DailySchedule } from "../database/models";
import { TEACHERS } from "../database/data";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const suggestSubstitute = async (absentTeacher: Teacher, currentSlot: TimeSlot, availableTeachers: Teacher[]): Promise<{ substituteId: string; reason: string }> => {
  const ai = getClient();
  if (!ai) return { substituteId: availableTeachers[0]?.id || 'NONE', reason: 'API Key missing.' };

  const prompt = `Context: Division ${currentSlot.division} usually has ${currentSlot.subjectCode} with ${absentTeacher.name}. Problem: ${absentTeacher.name} is ABSENT. Task: Choose best substitute. Available: ${JSON.stringify(availableTeachers.map(t => ({ id: t.id, name: t.name, subject: t.subjectCode })))}.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { substituteId: { type: Type.STRING }, reason: { type: Type.STRING } } } }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    return { substituteId: availableTeachers[0]?.id || 'NONE', reason: "AI fallback." };
  }
};

export const identifyTeacherFromFaces = async (inputBase64: string, enrolledFaces: Record<string, string>): Promise<{ teacherId: string | null; confidence: string }> => {
  const ai = getClient();
  if (!ai) return { teacherId: null, confidence: "No API Key" };
  const cleanBase64 = (b64: string) => b64.replace(/^data:image\/\w+;base64,/, "");
  const parts: any[] = Object.keys(enrolledFaces).map(id => ({ inlineData: { mimeType: "image/jpeg", data: cleanBase64(enrolledFaces[id]) } }));
  parts.push({ inlineData: { mimeType: "image/jpeg", data: cleanBase64(inputBase64) } });
  parts.push({ text: `Reference IDs: ${JSON.stringify(Object.keys(enrolledFaces))}. Match input image (last one) to reference. Return JSON { "teacherId": string | null, "confidence": "High" }.` });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts },
      config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { teacherId: { type: Type.STRING, nullable: true }, confidence: { type: Type.STRING } } } }
    });
    const result = JSON.parse(response.text || '{}');
    return { teacherId: result.teacherId || null, confidence: result.confidence || "Low" };
  } catch { return { teacherId: null, confidence: "Error" }; }
};

export const chatWithScheduler = async (message: string, schedule: DailySchedule[]): Promise<string> => {
  const ai = getClient();
  if (!ai) return "API Key missing.";
  const prompt = `You are the "Smart Scheduler AI". User Query: "${message}". Context: College timetable. Keep answer short.`;
  try {
    const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
    return response.text || "No response.";
  } catch { return "Connection error."; }
};
