import React, { useState } from "react";
import Image from "next/image";

interface Rating {
  ratingValue?: number;
  reviewCount?: number;
}

interface Location {
  currencyCode?: string;
}

interface CatalogItem {
  uuid: string;
  title: string;
  titleBadge?: string;
  imageUrl?: string;
  itemDescription?: string;
  price: number;
  priceTagline?: string;
  isPopular?: boolean;
}

interface CatalogSection {
  catalogSectionUUID: string;
  catalogName: string;
  catalogItems: CatalogItem[];
}

interface Menu {
  heroImageUrl?: string;
  uuid?: string;
  url?: string;
  catalogSections?: CatalogSection[];
}

interface Restaurant {
  id: string;
  title: string;
  sanitizedTitle: string;
  phoneNumber?: string;
  cuisineList?: string[];
  location?: Location;
  rating?: Rating;
  storeAvailabilityStatus?: string;
  isOpen?: boolean;
  closedMessage?: string;
  etaRange?: string;
  hours?: unknown[];
  categories?: unknown[];
  categoriesLink?: unknown[];
  menu?: Menu;
  distance?: unknown;
  supportedDiningModes?: unknown[];
  storeReviews?: unknown[];
  featuredReviews?: unknown[];
}

interface Dish {
  id: string;
  title: string;
  description?: string;
  price: number;
  priceDisplay: string;
  imageUrl?: string;
  restaurantName: string;
  restaurantId: string;
  cuisineList: string[];
  etaRange?: string;
  rating?: Rating;
  isPopular?: boolean;
  relevanceScore: number;
}

interface DishSearchProps {
  address?: string;
}

export default function DishSearch({ address = "" }: DishSearchProps) {
  const [query, setQuery] = useState("");
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(6); // Display 6 dishes per page

  const calculateRelevanceScore = (dish: Dish, searchQuery: string): number => {
    const queryLower = searchQuery.toLowerCase();
    let score = 0;

    if (dish.title.toLowerCase().includes(queryLower)) {
      score += 10;
    }

    if (dish.description?.toLowerCase().includes(queryLower)) {
      score += 5;
    }

    if (
      dish.cuisineList.some((cuisine) =>
        cuisine.toLowerCase().includes(queryLower)
      )
    ) {
      score += 3;
    }

    if (dish.isPopular) {
      score += 2;
    }

    if (dish.rating?.ratingValue) {
      score += dish.rating.ratingValue * 0.5;
    }

    return score;
  };

  const searchDishes = async () => {
    if (!query.trim() || !address.trim()) {
      setError("Please provide both a search query and address");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/price-estimate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: query.trim(),
          address: address.trim(),
          maxRows: 15,
          locale: "en-US",
          page: 1,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch dishes");
      }

      const data = await response.json();
      console.log("API Response:", data);

      // Handle different response states
      if (data.status === "processing") {
        setError(
          "Restaurant data is still loading. Please try again in a moment."
        );
        return;
      }

      // Transform the API response to extract dishes from all restaurants
      const allDishes: Dish[] = [];

      data.restaurants?.forEach(
        (restaurant: Record<string, unknown>, restaurantIndex: number) => {
          const restaurantName =
            (restaurant.title as string) || "Unknown Restaurant";
          const restaurantId =
            (restaurant.uuid as string) ||
            (restaurant.id as string) ||
            `restaurant-${restaurantIndex}`;
          const cuisineList = (restaurant.cuisineList as string[]) || [];
          const etaRange = restaurant.etaRange as string;
          const rating = restaurant.rating as Rating;

          // Extract dishes from menu catalog sections
          const menu = restaurant.menu as unknown;
          if (menu && Array.isArray(menu)) {
            menu.forEach(
              (menuSection: Record<string, unknown>, sectionIndex: number) => {
                if (
                  menuSection.catalogItems &&
                  Array.isArray(menuSection.catalogItems)
                ) {
                  menuSection.catalogItems.forEach(
                    (item: Record<string, unknown>, itemIndex: number) => {
                      // Create a truly unique ID by combining restaurant, section, and item indices
                      const uniqueId = `${restaurantId}-${sectionIndex}-${itemIndex}-${
                        (item.uuid as string) || "no-uuid"
                      }`;

                      const dish: Dish = {
                        id: uniqueId,
                        title: (item.title as string) || "Unknown Dish",
                        description: item.itemDescription as string,
                        price: (item.price as number) || 0,
                        priceDisplay:
                          (item.priceTagline as string) ||
                          `$${((item.price as number) / 100).toFixed(2)}`,
                        imageUrl: item.imageUrl as string,
                        restaurantName,
                        restaurantId,
                        cuisineList,
                        etaRange,
                        rating,
                        isPopular: (item.isPopular as boolean) || false,
                        relevanceScore: 0, // Will be calculated below
                      };

                      // Calculate relevance score
                      dish.relevanceScore = calculateRelevanceScore(
                        dish,
                        query
                      );

                      allDishes.push(dish);
                    }
                  );
                }
              }
            );
          }
        }
      );

      // Sort dishes by relevance score (highest first)
      const sortedDishes = allDishes.sort(
        (a, b) => b.relevanceScore - a.relevanceScore
      );

      setDishes(sortedDishes);
      setCurrentPage(1);

      // Temporary debug: log the first restaurant object to understand the structure
      if (data.restaurants && data.restaurants.length > 0) {
        console.log("First restaurant object:", data.restaurants[0]);
        console.log("Available keys:", Object.keys(data.restaurants[0]));
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("Error searching restaurants:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchDishes();
  };

  // Pagination calculations
  const totalPages = Math.ceil(dishes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentDishes = dishes.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of results
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToPrevious = () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      const startPage = Math.max(1, currentPage - 2);
      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }

    return pages;
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="query"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Search for dishes (e.g., &ldquo;Pizza&rdquo;, &ldquo;Sushi&rdquo;,
              &ldquo;Burgers&rdquo;)
            </label>
            <input
              id="query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What dish are you craving?"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>

          <div>
            <label
              htmlFor="address"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Delivery Address
            </label>
            <input
              id="address"
              type="text"
              value={address}
              placeholder="Enter your delivery address"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800 bg-gray-50"
              disabled
            />
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim() || !address.trim()}
            className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {loading ? "Searching..." : "            Find Dishes"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {dishes.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800">
              Found {dishes.length} dishes
            </h2>
            {totalPages > 1 && (
              <div className="text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </div>
            )}
          </div>

          <div className="grid gap-4">
            {currentDishes.map((dish) => (
              <div
                key={dish.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg text-green-200 hover:text-white">
                        {dish.title}
                      </h3>
                      {dish.isPopular && (
                        <span className="bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full">
                          Popular
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-gray-600 mb-2">
                      from{" "}
                      <span className="font-medium">{dish.restaurantName}</span>
                    </p>

                    {dish.description && (
                      <p className="text-gray-600 text-sm mb-2">
                        {dish.description}
                      </p>
                    )}

                    {dish.cuisineList.length > 0 && (
                      <p className="text-gray-500 text-xs mb-2">
                        {dish.cuisineList.join(", ")}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span className="font-semibold text-lg text-green-600">
                        {dish.priceDisplay}
                      </span>

                      {dish.rating?.ratingValue && (
                        <span>⭐ {dish.rating.ratingValue}</span>
                      )}

                      {dish.rating?.reviewCount && (
                        <span>({dish.rating.reviewCount} reviews)</span>
                      )}

                      {dish.etaRange && <span>🕒 {dish.etaRange}</span>}

                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        Relevance: {dish.relevanceScore.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  {dish.imageUrl && (
                    <img
                      src={dish.imageUrl}
                      alt={dish.title}
                      width={80}
                      height={80}
                      className="object-cover rounded-lg ml-4"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-8">
              {/* Previous Button */}
              <button
                onClick={goToPrevious}
                disabled={currentPage === 1}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {/* Page Numbers */}
              <div className="flex space-x-1">
                {getPageNumbers().map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => goToPage(pageNum)}
                    className={`px-3 py-2 text-sm font-medium rounded-lg ${
                      currentPage === pageNum
                        ? "bg-green-600 text-white"
                        : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              {/* Next Button */}
              <button
                onClick={goToNext}
                disabled={currentPage === totalPages}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {!loading && dishes.length === 0 && query && (
        <div className="text-center py-8 text-gray-500">
          <p>No dishes found. Try a different search term or location.</p>
        </div>
      )}
    </div>
  );
}
