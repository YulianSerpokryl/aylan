import { NextResponse } from "next/server";

// ИИ-помощник AYLAN (Groq).
// action = "pick"    — выбрать места из каталога по дням и объяснить выбор
// action = "catalog" — предложить места для города без каталога (помечаются как непроверенные)

// Модель можно сменить через GROQ_MODEL в .env.local
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

async function askGroq(apiKey: string, system: string, user: string) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey.trim()}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Groq ${res.status}`);
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("ИИ вернул пустой ответ");
  return JSON.parse(content);
}

export async function POST(req: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 503 });

  try {
    const body = await req.json();

    if (body.action === "catalog") {
      const city = String(body.city || "").slice(0, 60);
      const out = await askGroq(
        apiKey,
        "Ты — эксперт по туризму в Казахстане. Отвечай только JSON. Указывай только реально существующие места; если не уверен — не включай.",
        `Составь каталог из 10–14 мест города ${city}: достопримечательности, музеи, парки, развлечения, театры и 4–5 мест для еды (столовая, кафе национальной кухни, кофейня, стрит-фуд).
Формат: {"places":[{"id":"латиница-без-пробелов","name":"...","category":"sight|museum|nature|fun|culture|food","price":цена_на_человека_в_тенге,"rating":оценка_по_отзывам_из_5,"hours":часы,"interests":["history"|"nature"|"fun"|"food"|"art"],"reviews":"коротко что пишут в отзывах","history":"историческая справка или пусто","meals":["breakfast","lunch","dinner"] только для еды}]}`,
      );
      return NextResponse.json(out);
    }

    if (body.action === "pick") {
      const { input, limits, catalog } = body;
      const out = await askGroq(
        apiKey,
        `Ты — ИИ-помощник путешественника AYLAN. Ты составляешь программу развлечений по дням строго из переданного каталога (используй только id из каталога).
Учитывай: интересы пользователя, рейтинг по отзывам, цену на группу (price × people), лимит на развлечения, длительность (не больше ~8 часов в день; место с hours ≥ 8 занимает весь день), разнообразие и логичность маршрута. Бесплатные места помогают экономить.
Отвечай только JSON.`,
        `Город: ${input.city}. Дней: ${input.days}. Человек: ${input.people}. Общий бюджет: ${input.budget} ₸.
Лимит на развлечения на всю поездку: ${limits.activities} ₸ (на группу).
Интересы: ${(input.interests || []).join(", ") || "любые"}.
Каталог (без еды): ${JSON.stringify(catalog)}

Верни:
{"days":[["id","id"],["id"]] — ровно ${input.days} массивов, по 1–3 места в день, без повторов, суммарная стоимость (price × ${input.people}) не больше ${limits.activities};
"reasons":{"id":"1–2 предложения: почему это место — по отзывам, цене и истории"};
"advice":["3–4 коротких совета по бюджету и маршруту для этого города"]}`,
      );
      return NextResponse.json(out);
    }

    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  } catch (error: any) {
    console.error("AYLAN planner AI error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
