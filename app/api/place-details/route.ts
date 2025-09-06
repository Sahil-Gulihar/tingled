import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { query } = await request.json();

  const url =
    "https://google-map-places-new-v2.p.rapidapi.com/v1/places:searchText";

  const rapidApiHost = process.env.NEXT_PUBLIC_GOOGLE_MAPS_RAPIDAPI_HOST;
  const rapidApiKey = process.env.NEXT_PUBLIC_RAPIDAPI_KEY;

  if (!rapidApiHost || !rapidApiKey) {
    console.error("Missing RapidAPI credentials");
    return NextResponse.json(
      { error: "Server misconfiguration" },
      { status: 500 }
    );
  }

  const options: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask": "*",
      "x-rapidapi-host": rapidApiHost,
      "x-rapidapi-key": rapidApiKey,
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: 1, // We only need the top result
    }),
  };

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    const location =
      data.places && data.places[0] ? data.places[0].location : null;
    if (location) {
      return NextResponse.json(location);
    } else {
      return NextResponse.json(
        { error: "Location not found" },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error("Failed to fetch place details:", error);
    return NextResponse.json(
      { error: (error as TypeError).message },
      { status: 500 }
    );
  }
}
