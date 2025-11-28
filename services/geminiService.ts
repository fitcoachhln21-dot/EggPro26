import { GoogleGenAI, Type } from "@google/genai";
import { Teacher, TimeSlot, DailySchedule } from "../types";
import { TEACHERS } from "../constants";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const suggestSubstitute = async (
  absentTeacher: Teacher,
  currentSlot: TimeSlot,
  availableTeachers: Teacher[]
): Promise<{ substituteId: string; reason: string }> => {
  const ai = getClient();
  if (!ai) return { substituteId: availableTeachers[0]?.id || 'NONE', reason: 'API Key missing. Default selection.' };

  const prompt = `
    You are an intelligent college timetable assistant.
    Context: Division ${currentSlot.division} usually has ${currentSlot.subjectCode} with ${absentTeacher.name}.
    Problem: ${absentTeacher.name} is ABSENT.
    Task: Choose the best substitute teacher from the 'Available Teachers' list.
    Rules:
    1. Prefer same subject/department.
    2. Balance workload.
    
    Available Teachers: ${JSON.stringify(availableTeachers.map(t => ({ id: t.id, name: t.name, subject: t.subjectCode })))}
    Original Subject: ${currentSlot.subjectCode}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            substituteId: { type: Type.STRING },
            reason: { type: Type.STRING }
          }
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return {
      substituteId: result.substituteId || availableTeachers[0]?.id,
      reason: result.reason || "Selected based on availability."
    };
  } catch (error) {
    console.error("Gemini substitution error:", error);
    return {
      substituteId: availableTeachers[0]?.id || 'NONE',
      reason: "Fallback: AI service unavailable."
    };
  }
};

export const identifyTeacherFromFaces = async (
  inputBase64: string,
  enrolledFaces: Record<string, string> 
): Promise<{ teacherId: string | null; confidence: string }> => {
  const ai = getClient();
  if (!ai) return { teacherId: null, confidence: "No API Key" };

  const cleanBase64 = (b64: string) => b64.replace(/^data:image\/\w+;base64,/, "");
  const parts: any[] = [];
  const enrolledIds = Object.keys(enrolledFaces);

  if (enrolledIds.length === 0) return { teacherId: null, confidence: "No enrolled faces" };

  enrolledIds.forEach(id => {
      parts.push({ inlineData: { mimeType: "image/jpeg", data: cleanBase64(enrolledFaces[id]) } });
  });

  parts.push({ inlineData: { mimeType: "image/jpeg", data: cleanBase64(inputBase64) } });
  parts.push({ text: `
    I provided ${enrolledIds.length} reference images then 1 input image. 
    Reference IDs order: ${JSON.stringify(enrolledIds)}. 
    Match input image (last one) to reference images.
    Return JSON: { "teacherId": string | null, "confidence": "High" | "Medium" | "Low" }
  `});

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            teacherId: { type: Type.STRING, nullable: true },
            confidence: { type: Type.STRING }
          }
        }
      }
    });
    const result = JSON.parse(response.text || '{}');
    return { teacherId: result.teacherId || null, confidence: result.confidence || "Low" };
  } catch (error) {
    return { teacherId: null, confidence: "Error" };
  }
};

export const chatWithScheduler = async (
  message: string,
  schedule: DailySchedule[]
): Promise<string> => {
  const ai = getClient();
  if (!ai) return "I cannot access my brain right now (API Key missing).";

  // Create a lightweight summary of the schedule to avoid token limits
  const summary = schedule.map(d => ({
    day: d.day,
    classes: d.slots.length
  }));

  const prompt = `
    You are the "Smart Scheduler AI Assistant". You manage a college timetable.
    
    User Query: "${message}"
    
    Context:
    - There are ${TEACHERS.length} lecturers.
    - We have 6 divisions.
    - Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long' })}.
    
    Capabilities:
    - You can explain how the schedule is optimized (Hard subjects in morning).
    - You can suggest checking the Analytics tab for workload.
    - If asked to change something, say "I have noted this request. Use the dashboard to regenerate."
    
    Keep answer short, professional, and helpful.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text || "I'm not sure how to answer that.";
  } catch (error) {
    return "Sorry, I'm having trouble connecting to the server.";
  }
};