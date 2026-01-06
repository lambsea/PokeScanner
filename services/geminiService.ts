import { GoogleGenAI, Type } from "@google/genai";
import { PokemonCardData, CardLanguage, BoundingBox } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// MODEL CONFIGURATION
const MODEL_NAME = "gemini-2.5-flash";

/**
 * Step 1: Detect where the card is in the image to remove background noise.
 */
export const detectCardBoundingBox = async (base64Image: string): Promise<BoundingBox | null> => {
  const prompt = `
    Analyze this image. Locate the single most prominent Pokémon Trading Card.
    Return the bounding box coordinates for the card.
    The coordinates should be on a scale of 0 to 1000.
    
    If no card is clearly visible, return null.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            box: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER },
              },
              required: ["ymin", "xmin", "ymax", "xmax"],
            },
            found: { type: Type.BOOLEAN }
          },
        },
      },
    });

    const text = response.text;
    if (!text) return null;
    
    const result = JSON.parse(text);
    if (!result.found || !result.box) return null;

    return result.box as BoundingBox;

  } catch (error) {
    console.error("Error detecting card bounds:", error);
    return null; 
  }
};

/**
 * Step 2: Identify details from the cropped image with CHINESE localization instructions.
 */
export const identifyPokemonCard = async (base64Image: string): Promise<PokemonCardData> => {
  const prompt = `
    你是一位专业的宝可梦卡牌鉴定专家。
    请分析这张【裁剪过】的宝可梦卡牌图片，并提取以下信息。
    
    **重要原则**：
    1. 所有文本内容请尽可能翻译成【中文】（简体）。
    2. 如果卡牌本身是日文或英文，请给出其对应的中文官方译名（例如 Charizard -> 喷火龙）。
    
    请严格提取以下字段：
    
    1. **Name**: 宝可梦的名字 (中文，例如：皮卡丘)。如果是训练家卡或道具卡，也请提供中文名。
    2. **HP**: 血量 (数字，例如 "60")。如果是训练家卡则留空。
    3. **Types**: 属性 (中文，例如：火，水，雷，超能)。
    4. **Rarity**: 稀有度 (请识别符号并返回：普通，罕见，稀有，AR，SAR，UR 等)。
    5. **Series**: 系列名称 (中文，例如：朱紫，剑盾，日月)。
    6. **SetName**: 扩展包/卡包名称 (中文，例如：151，黑炎支配者，迷途深渊)。如果无法确定中文名，用通用的英文缩写或原名。
    7. **CardNumber**: 卡牌编号 (例如 "025/165")。
    8. **Language**: 识别卡面文字的语言 (English, Japanese, Chinese, Other)。
    9. **Artist**: 画师名字 (如果是日文/英文，保留原名即可)。
    
    **Price Estimate**: 
    请根据卡牌的稀有度、版本和当前市场行情，给出一个**人民币 (CNY)** 的估价范围。
    参考中国二级市场（如集换社、闲鱼）的价格。
    格式必须包含货币符号，例如 "¥10-20" 或 "¥500+"。
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            hp: { type: Type.STRING },
            types: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            rarity: { type: Type.STRING },
            series: { type: Type.STRING },
            setName: { type: Type.STRING },
            cardNumber: { type: Type.STRING },
            language: { 
              type: Type.STRING,
              enum: [CardLanguage.ENGLISH, CardLanguage.JAPANESE, CardLanguage.CHINESE, CardLanguage.OTHER]
            },
            artist: { type: Type.STRING },
            marketPriceEstimate: { type: Type.STRING }
          },
          required: ["name", "series", "setName", "cardNumber", "language"],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini");
    }

    const data = JSON.parse(text) as PokemonCardData;
    
    // Quick normalization
    if (data.name === "Unknown") {
        throw new Error("Could not identify card");
    }

    return data;

  } catch (error) {
    console.error("Error identifying card:", error);
    throw error;
  }
};