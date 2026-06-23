import { NextResponse } from "next/server";

const DEFAULT_MODEL = "gemini-2.5-flash-image";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      imageBase64,
      mimeType = "image/jpeg",
      prompt,
      apiKey: userKey,
      model,
    } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: "Image data is required." }, { status: 400 });
    }

    const apiKey = userKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "No API key configured. Please configure it or enter your key in settings.",
        },
        { status: 401 }
      );
    }

    const enhancePrompt =
      prompt ||
      "Professionally enhance this photograph: fix exposure, improve color and clarity, keep composition and subjects identical. Realistic photo output only.";

    const modelId = model || process.env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL;

    const geminiRes = await fetch(
      `${API_BASE}/models/${modelId}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: enhancePrompt },
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["IMAGE"],
          },
        }),
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      const message =
        data?.error?.message ||
        data?.error?.status ||
        `API error (${geminiRes.status})`;
      return NextResponse.json({ error: message }, { status: geminiRes.status });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart) {
      const textPart = parts.find((p) => p.text)?.text;
      return NextResponse.json(
        {
          error:
            textPart ||
            "Could not process image. Try a different photo or prompt.",
        },
        { status: 422 }
      );
    }

    const outMime = imagePart.inlineData.mimeType || "image/png";
    const dataUrl = `data:${outMime};base64,${imagePart.inlineData.data}`;

    return NextResponse.json({ success: true, dataUrl, model: modelId });
  } catch (err) {
    console.error("[enhance]", err);
    return NextResponse.json(
      { error: err.message || "Enhancement failed." },
      { status: 500 }
    );
  }
}
