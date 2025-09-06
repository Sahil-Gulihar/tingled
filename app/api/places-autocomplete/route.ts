
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { input } = await request.json();

  const url =
    "https://google-map-places-new-v2.p.rapidapi.com/v1/places:autocomplete";

  const options: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask": "*",
      "x-rapidapi-host":
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_RAPIDAPI_HOST ?? "",
      "x-rapidapi-key": process.env.NEXT_PUBLIC_RAPIDAPI_KEY ?? "",
    },
    body: JSON.stringify({
      input: input,
    }),
  };

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch autocomplete suggestions:", error);
    return NextResponse.json(
      { error: (error as TypeError).message },
      { status: 500 }
    );
  }
}
