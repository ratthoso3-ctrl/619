import { GoogleGenAI, Type } from "@google/genai";
import { QuestionCard } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey });

export const generateInsight = async (question: string, reflection: string): Promise<string> => {
    try {
        const model = 'gemini-2.5-flash';
        const prompt = `
            你是一位充满智慧、极具同理心且温柔的心理咨询师或精神导师。
            用户抽取了这个问题："${question}"。
            用户写下了这样的感悟："${reflection}"。
            
            请给出一个非常温暖、治愈且有深度的回应。
            1. 肯定并接纳他们的情绪。
            2. 提供一个简短的哲学视角或温柔的鼓励。
            3. 字数控制在100字以内。
            4. 语气：像老朋友一样温暖，像星空一样宁静，抚慰人心。
            5. 请务必使用中文回答。
        `;

        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });

        return response.text || "星辰此刻沉默不语，但你的内心已知晓答案。";
    } catch (error) {
        console.error("Error generating insight:", error);
        return "暂时无法连接到宇宙的智慧，请相信你自己的直觉。";
    }
};

export const generateNewQuestion = async (): Promise<QuestionCard> => {
    try {
        const model = 'gemini-2.5-flash';
        const prompt = "生成一个用于自我反思的深刻问题。请用中文返回。Return ONLY the JSON object.";

        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        text: { type: Type.STRING, description: "The deep question in Chinese" },
                        category: { type: Type.STRING, description: "Category: self, relationships, career, past, or future" }
                    },
                    required: ["text", "category"]
                }
            }
        });

        const jsonText = response.text;
        if (!jsonText) throw new Error("No text returned");

        const data = JSON.parse(jsonText);
        
        return {
            id: `ai-${Date.now()}`,
            text: data.text,
            category: data.category || 'self',
            isAiGenerated: true
        };
    } catch (error) {
        console.error("Error generating question:", error);
        // Fallback
        return {
            id: `fallback-${Date.now()}`,
            text: "这一年你学到的最重要的一课是什么？",
            category: 'self'
        };
    }
};