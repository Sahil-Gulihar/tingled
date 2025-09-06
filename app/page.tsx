"use client";

import { useState } from "react";
import RapidApiPlacesAutocomplete from "./components/RapidApiPlacesAutocomplete";
import RestaurantSearch from "./components/RestaurantSearch";

interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export default function Home() {
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(
    null
  );
  const [showRestaurants, setShowRestaurants] = useState(false);

  const handleLocationSelect = (location: Location) => {
    setSelectedLocation(location);
    setShowRestaurants(true);
  };

  const resetSearch = () => {
    setSelectedLocation(null);
    setShowRestaurants(false);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-8">
      <div className="z-10 w-full max-w-4xl items-center justify-between">
        <div className="w-full">
          <h1 className="text-4xl font-bold text-center mb-8">
            🍕 Tingled - Food Delivery Explorer
          </h1>

          {!showRestaurants ? (
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-6">
                Where would you like food delivered?
              </h2>
              <div className="max-w-md mx-auto">
                {/* //@ts-ignore */}
                <RapidApiPlacesAutocomplete
                  setSelectedLocation={handleLocationSelect}
                />
              </div>

              {selectedLocation && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-700">
                    Selected:{" "}
                    {selectedLocation.address ||
                      `${selectedLocation.latitude}, ${selectedLocation.longitude}`}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold">
                    Restaurants near you
                  </h2>
                  <p className="text-gray-600">
                    {selectedLocation?.address ||
                      `${selectedLocation?.latitude}, ${selectedLocation?.longitude}`}
                  </p>
                </div>
                <button
                  onClick={resetSearch}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Change Location
                </button>
              </div>

              <RestaurantSearch
                address={
                  selectedLocation?.address ||
                  `${selectedLocation?.latitude}, ${selectedLocation?.longitude}`
                }
              />
            </div>
          )}
        </div>
      </div>

      <footer className="text-center text-gray-500 text-sm mt-8">
        <p>Powered by Uber Eats API</p>
      </footer>
    </main>
  );
}
