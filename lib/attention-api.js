export const ATTENTION_RANDOM_THEMES = [
  { key: "living-room", label: "Гостиная", query: "living room" },
  { key: "kitchen", label: "Кухня", query: "kitchen" },
  { key: "bookshelf", label: "Книжная полка", query: "bookshelf" },
  { key: "market", label: "Рынок", query: "market" },
  { key: "workshop", label: "Мастерская", query: "workshop" },
  { key: "street", label: "Улица", query: "street" },
  { key: "park", label: "Парк", query: "park" },
  { key: "desk", label: "Рабочий стол", query: "desk" },
  { key: "museum", label: "Музей", query: "museum" },
  { key: "cafe", label: "Кафе", query: "cafe" },
];

export async function handleDescribeImageRequest(request) {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, {
      error: "OPENAI_API_KEY is missing. Add it to your environment before starting the server.",
    });
  }

  const formData = await request.formData();
  const image = formData.get("image");

  if (!isUploadedImage(image)) {
    return jsonResponse(400, { error: "Поле image с файлом обязательно." });
  }

  if (!image.type.startsWith("image/")) {
    return jsonResponse(400, { error: "Можно загружать только изображения." });
  }

  const imageDataUrl = await fileToDataUrl(image);
  let payload;
  try {
    payload = await requestOpenAI(apiKey, {
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: "Опиши, что видно на изображении. Ответ дай на русском языке, кратко и по делу, 2-4 предложения без домыслов.",
            },
            {
              type: "input_image",
              image_url: imageDataUrl,
            },
          ],
        },
      ],
    });
  } catch (error) {
    return openAIErrorResponse(error);
  }

  const description = extractDescription(payload);
  if (!description) {
    console.error("OpenAI response without description:", payload);
    return jsonResponse(502, {
      error: "Модель не вернула текстовое описание изображения.",
    });
  }

  return jsonResponse(200, { description });
}

export async function handleCompareAttentionRequest(request) {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, {
      error: "OPENAI_API_KEY is missing. Add it to your environment before starting the server.",
    });
  }

  const formData = await request.formData();
  const image = formData.get("image");
  const notes = String(formData.get("notes") || "").trim();
  const difficulty = normalizeAttentionDifficulty(formData.get("difficulty"));

  if (!isUploadedImage(image)) {
    return jsonResponse(400, { error: "Поле image с файлом обязательно." });
  }
  if (!notes) {
    return jsonResponse(400, { error: "Нужно описать, что ты заметил на фото." });
  }

  const imageDataUrl = await fileToDataUrl(image);
  let payload;
  try {
    payload = await requestOpenAI(apiKey, {
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                `Сравни описание пользователя с изображением для уровня сложности «${difficulty.label}». ${difficulty.guidance} ` +
                "Верни только JSON без markdown. " +
                "Формат: {\"matchedDetails\": [строки], \"missedDetails\": [строки], " +
                "\"uncertainDetails\": [строки], \"extraDetails\": [строки], \"summary\": \"строка\"}. " +
                "Считай только конкретные, однозначно видимые визуальные детали. Не делай выводов о размере тела, " +
                "возрасте, происхождении или иных свойствах, которые нельзя уверенно установить по фото. " +
                "Спорные, субъективные или плохо различимые детали добавляй только в uncertainDetails: " +
                "не включай их ни в missedDetails, ни в подсчёт результата. matchedDetails и missedDetails — " +
                "полные списки деталей, по которым можно объективно оценить ответ. Все строки на русском языке, короткие. " +
                "Каждую деталь, которую пользователь явно назвал и которая есть на фото, добавляй в matchedDetails, " +
                "никогда не добавляй ее в missedDetails. В missedDetails обязательно перечисли конкретные детали, " +
                "которые отчетливо видны на фото, но пользователь их не назвал. Перед ответом проверь, что " +
                "спорные детали находятся только в uncertainDetails, а matchedDetails и missedDetails не содержат " +
                "их и не противоречат ответу пользователя. " +
                `Ответ пользователя: ${notes}`,
            },
            {
              type: "input_image",
              image_url: imageDataUrl,
            },
          ],
        },
      ],
    });
  } catch (error) {
    return openAIErrorResponse(error);
  }

  const comparisonRaw = extractDescription(payload);
  const comparison = parseJsonObject(comparisonRaw);
  if (!comparison) {
    console.error("OpenAI comparison response without JSON:", payload);
    return jsonResponse(502, {
      error: "Модель не вернула корректный JSON для сравнения.",
    });
  }

  const matchedDetails = normalizeStringArray(comparison.matchedDetails);
  const missedDetails = normalizeStringArray(comparison.missedDetails);
  const uncertainDetails = normalizeStringArray(comparison.uncertainDetails);
  const reconciledDetails = reconcileMentionedDetails(notes, matchedDetails, missedDetails, uncertainDetails);
  const scoredTotal = reconciledDetails.matchedDetails.length + reconciledDetails.missedDetails.length;

  return jsonResponse(200, {
    totalDetails: scoredTotal,
    rememberedDetails: reconciledDetails.matchedDetails.length,
    matchedDetails: reconciledDetails.matchedDetails,
    missedDetails: reconciledDetails.missedDetails,
    uncertainDetails: reconciledDetails.uncertainDetails,
    extraDetails: normalizeStringArray(comparison.extraDetails),
    summary: String(comparison.summary || "").trim(),
  });
}

function reconcileMentionedDetails(notes, matchedDetails, missedDetails, uncertainDetails) {
  const explicitlyUncertain = missedDetails.filter(isUncertainAttentionDetail);
  const allUncertainDetails = [...new Set([...uncertainDetails, ...explicitlyUncertain])];
  const objectiveMissedDetails = missedDetails.filter((detail) => !isUncertainAttentionDetail(detail));
  const normalizedNotes = ` ${normalizeComparisonText(notes)} `;
  const mentionedUnmatchedDetails = [...objectiveMissedDetails, ...allUncertainDetails].filter((detail) => {
    const normalizedDetail = normalizeComparisonText(detail);
    if (!normalizedDetail) return false;
    if (normalizedNotes.includes(` ${normalizedDetail} `)) return true;

    return false;
  });

  return {
    matchedDetails: [...new Set([...matchedDetails, ...mentionedUnmatchedDetails])],
    missedDetails: objectiveMissedDetails.filter((detail) => !mentionedUnmatchedDetails.includes(detail)
      && !allUncertainDetails.some((uncertain) => normalizeComparisonText(uncertain) === normalizeComparisonText(detail))),
    uncertainDetails: allUncertainDetails.filter((detail) => !mentionedUnmatchedDetails.includes(detail)),
  };
}

function isUncertainAttentionDetail(detail) {
  return /не указано|неизвестно|неясно|не видно|спорно|неоднозначно|неразличимо|невозможно определить|нельзя определить/i.test(detail);
}

function normalizeComparisonText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^а-яa-z0-9]+/gi, " ")
    .trim();
}

export async function handleRandomAttentionImageRequest(request) {
  if (request.method !== "GET") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const difficulty = normalizeAttentionDifficulty(new URL(request.url).searchParams.get("difficulty"));
  let theme = ATTENTION_RANDOM_THEMES[Math.floor(Math.random() * ATTENTION_RANDOM_THEMES.length)];

  if (apiKey) {
    try {
      const payload = await requestOpenAI(apiKey, {
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text:
                  `Выбери одну тему для тренировки внимания уровня «${difficulty.label}». ${difficulty.guidance} ` +
                  "Верни только JSON без markdown в формате " +
                  "{\"themeKey\":\"...\"}. Разрешенные themeKey: " +
                  ATTENTION_RANDOM_THEMES.map((item) => item.key).join(", "),
              },
            ],
          },
        ],
      });

      const raw = extractDescription(payload);
      const parsed = parseJsonObject(raw);
      const matchedTheme = ATTENTION_RANDOM_THEMES.find((item) => item.key === parsed?.themeKey);
      if (matchedTheme) theme = matchedTheme;
    } catch (error) {
      console.error("Random attention image theme fallback:", error);
    }
  }

  const imageResponse = await fetch(
    `https://picsum.photos/seed/${encodeURIComponent(`attention-${theme.key}-${Date.now()}`)}/1200/800`,
  );
  if (!imageResponse.ok) {
    return jsonResponse(502, { error: "Не удалось получить случайное фото." });
  }

  const imageType = imageResponse.headers.get("content-type") || "image/jpeg";
  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  return jsonResponse(200, {
    themeKey: theme.key,
    themeLabel: theme.label,
    imageDataUrl: `data:${imageType};base64,${buffer.toString("base64")}`,
    difficulty: difficulty.key,
  });
}

function normalizeAttentionDifficulty(value) {
  const key = ["easy", "medium", "hard"].includes(String(value)) ? String(value) : "easy";
  const levels = {
    easy: { label: "Лёгкая", guidance: "Выбирай спокойную сцену с небольшим числом крупных и хорошо различимых объектов." },
    medium: { label: "Средняя", guidance: "Выбирай сцену с несколькими объектами, разными цветами и заметными деталями." },
    hard: { label: "Высокая", guidance: "Выбирай насыщенную сцену с множеством объектов, цветов, мелких деталей и взаимным расположением предметов." },
  };
  return { key, ...levels[key] };
}

export function nodeRequestToWebRequest(req, baseUrl = "http://localhost") {
  const url = new URL(req.url || "/", baseUrl);
  const init = {
    method: req.method,
    headers: req.headers,
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = req;
    init.duplex = "half";
  }

  return new Request(url, init);
}

export async function sendWebResponseToNode(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  if (!response.body) {
    res.end();
    return;
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}

function jsonResponse(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function requestOpenAI(apiKey, { input }) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4.1-mini",
      input,
    }),
  });

  const payload = await response.json();
  if (!response.ok) {
    console.error("OpenAI API error:", payload);
    throw new OpenAIRequestError(payload?.error?.message || "OpenAI request failed.", {
      code: payload?.error?.code,
      status: response.status,
      type: payload?.error?.type,
    });
  }

  return payload;
}

class OpenAIRequestError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "OpenAIRequestError";
    this.code = details.code;
    this.status = details.status;
    this.type = details.type;
  }
}

function openAIErrorResponse(error) {
  if (error?.code === "invalid_api_key") {
    return jsonResponse(401, {
      error: "Неверный OpenAI API ключ. Обнови OPENAI_API_KEY в .env и перезапусти сервер.",
    });
  }

  if (error?.status === 429) {
    return jsonResponse(429, {
      error: "OpenAI временно отклонил запрос: лимит или баланс. Проверь аккаунт и попробуй позже.",
    });
  }

  return jsonResponse(502, {
    error: "Не удалось получить ответ от OpenAI. Проверь ключ, модель и подключение.",
  });
}

async function fileToDataUrl(file) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${buffer.toString("base64")}`;
}

function extractDescription(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  if (!Array.isArray(payload?.output)) return "";

  const parts = [];
  payload.output.forEach((item) => {
    if (!Array.isArray(item?.content)) return;
    item.content.forEach((contentItem) => {
      if (typeof contentItem?.text === "string" && contentItem.text.trim()) {
        parts.push(contentItem.text.trim());
      }
    });
  });

  return parts.join("\n\n").trim();
}

function parseJsonObject(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {}

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

function normalizePositiveInt(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.round(number));
}

function isUploadedImage(value) {
  return Boolean(
    value
      && typeof value === "object"
      && typeof value.arrayBuffer === "function"
      && typeof value.type === "string"
      && typeof value.name === "string",
  );
}
