import React, { useState, useCallback, useMemo } from "react";
import { useCombobox } from "downshift";
import debounce from "lodash.debounce";

interface PlacePrediction {
  placeId: string;
  text: {
    text: string;
  };
}

interface Suggestion {
  placePrediction: PlacePrediction;
}

interface Location {
  error?: string;
  [key: string]: any;
}

interface RapidApiPlacesAutocompleteProps {
  setSelectedLocation: (location: Location) => void;
}

export default function RapidApiPlacesAutocomplete({
  setSelectedLocation,
}: RapidApiPlacesAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const fetchSuggestions = useCallback(async (inputValue: string) => {
    if (!inputValue) {
      setSuggestions([]);
      return;
    }
    try {
      const response = await fetch("/api/places-autocomplete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: inputValue }),
      });
      const data = await response.json();
      setSuggestions(data.suggestions || []);
    } catch (error) {
      console.error("Error fetching autocomplete suggestions:", error);
    }
  }, []);

  const debouncedFetchSuggestions = useMemo(
    () => debounce(fetchSuggestions, 300),
    [fetchSuggestions]
  );

  const {
    isOpen,
    getMenuProps,
    getInputProps,
    getItemProps,
    highlightedIndex,
  } = useCombobox<Suggestion>({
    items: suggestions,
    itemToString: (item) => (item ? item.placePrediction.text.text : ""),
    onInputValueChange: ({ inputValue }) => {
      debouncedFetchSuggestions(inputValue);
    },
    onSelectedItemChange: async ({ selectedItem }) => {
      if (selectedItem) {
        try {
          const response = await fetch("/api/place-details", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: selectedItem.placePrediction.text.text,
            }),
          });
          const location = await response.json();
          if (location && !location.error) {
            setSelectedLocation(location);
          }
        } catch (error) {
          console.error("Error fetching place details:", error);
        }
      }
    },
  });

  return (
    <div>
      <input
        {...getInputProps({ placeholder: "Search for a place" })}
        className="p-2 border rounded w-full"
      />
      <ul {...getMenuProps()} className="border mt-1 rounded">
        {isOpen &&
          suggestions.map((item, index) => (
            <li
              style={
                highlightedIndex === index ? { backgroundColor: "#bde4ff" } : {}
              }
              key={item.placePrediction.placeId}
              {...getItemProps({ item, index })}
              className="p-2"
            >
              {item.placePrediction.text.text}
            </li>
          ))}
      </ul>
    </div>
  );
}
