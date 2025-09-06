import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { query, address, maxRows = 15, locale = "en-US", page = 1 } = body;

    if (!query || !address) {
      return NextResponse.json(
        { error: "Missing required parameters: query and address" },
        { status: 400 }
      );
    }

    const url = "https://uber-eats-scraper-api.p.rapidapi.com/api/job";

    const requestBody = {
      scraper: {
        maxRows,
        query,
        address,
        locale,
        page,
      },
    };

    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-rapidapi-host": "uber-eats-scraper-api.p.rapidapi.com",
        "x-rapidapi-key":
          process.env.RAPIDAPI_KEY ||
          "bd3875bf5fmshda7614fd0e82360p1c7738jsn82df17db271a",
      },
      body: JSON.stringify(requestBody),
    };

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Raw error response from RapidAPI:", errorText);

      let errorMessage = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.message || errorText;
      } catch {
        // Not a JSON error, use the raw text.
      }

      throw new Error(
        `API request failed with status ${response.status}: ${errorMessage}`
      );
    }

    const data = await response.json();
    console.log("Fetched restaurant data:", data);

    // Extract the actual restaurant data from the response
    if (
      data.state === "completed" &&
      data.returnvalue &&
      data.returnvalue.data
    ) {
      const restaurants = data.returnvalue.data;
      const hasMorePages = data.returnvalue.hasMorePage || false;
      const currentPage = data.returnvalue.currentPage || 1;

      return NextResponse.json({
        restaurants,
        hasMorePages,
        currentPage,
        totalResults: restaurants.length,
      });
    } else if (data.state === "waiting" || data.state === "active") {
      // Job is still processing
      return NextResponse.json(
        {
          status: "processing",
          message: "Job is still processing, please try again in a moment",
          jobId: data.id,
        },
        { status: 202 }
      );
    } else {
      // Job failed or unexpected state
      return NextResponse.json(
        {
          error: "Failed to retrieve restaurant data",
          state: data.state,
        },
        { status: 500 }
      );
    }
  } catch (error: unknown) {
    console.error("Failed to fetch restaurant data:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
