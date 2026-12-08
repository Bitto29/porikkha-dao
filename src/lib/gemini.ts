type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

export async function askGemini(parts: GeminiPart[], systemInstruction: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_NOT_CONFIGURED");

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.15,
          maxOutputTokens: 8192
        }
      }),
      cache: "no-store"
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data && data.error && data.error.message ? data.error.message : "Gemini request failed.";
    throw new Error("GEMINI_ERROR: " + message);
  }

  const candidates = data && data.candidates ? data.candidates : [];
  const responseParts = candidates[0] && candidates[0].content ? candidates[0].content.parts : [];
  const text = responseParts.map((part: { text?: string }) => part.text || "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  return text;
}

export function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("AI returned invalid JSON.");
  return JSON.parse(cleaned.slice(first, last + 1)) as T;
}