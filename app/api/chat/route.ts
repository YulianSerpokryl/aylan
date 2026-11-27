import { NextResponse } from "next/server";

// Три программы отдыха для главной страницы.
// ИИ выбирает места ТОЛЬКО из переданного каталога (по id) — стоимость считает клиент по каталогу.

export async function POST(req: Request) {
  try {
    const { toCity, days, travellers, catalog } = await req.json();
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "no_key" }, { status: 503 });
    if (!Array.isArray(catalog) || catalog.length < 3) return NextResponse.json({ error: "no_catalog" }, { status: 400 });

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey.trim()}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: `Ты — помощник путешественника по Казахстану. Ты составляешь программы отдыха СТРОГО из переданного каталога: используй только id из каталога, не придумывай новых мест. Отвечай только JSON.`,
          },
          {
            role: "user",
            content: `Город: ${String(toCity).slice(0, 60)}. Дней: ${Number(days) || 1}. Человек: ${Number(travellers) || 1}.
Каталог мест (цена на человека, ₸): ${JSON.stringify(catalog)}

Составь 3 программы:
- "Эконом": в основном бесплатные и дешёвые места;
- "Стандарт": лучшие по отзывам места средней цены;
- "Премиум": самые впечатляющие места, цена не важна.
В каждой 2–${Math.min(8, Math.max(2, (Number(days) || 1) * 2))} мест. Стоимость должна расти от Эконома к Премиуму.

Формат:
{"plans":[{"type":"Эконом","placeIds":["id","id"],"description":"1–2 предложения, почему такой набор","savingTips":["конкретный совет"]},{"type":"Стандарт",...},{"type":"Премиум",...}]}`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      }),
    });

    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data.error?.message || "Groq Error" }, { status: response.status });
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("ИИ вернул пустой ответ");
    return NextResponse.json(JSON.parse(content));
  } catch (error: any) {
    console.error("AYLAN chat error:", error.message);
    return NextResponse.json({ error: "Server error: " + error.message }, { status: 500 });
  }
}
