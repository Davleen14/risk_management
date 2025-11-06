"use client";
import React, { useState, useEffect } from "react";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import ReactMarkdown from "react-markdown";
import dynamic from "next/dynamic";

const MapboxAutocomplete = () => {
  const MapComponentNo = dynamic(() => import("./MapComponent"), {
    ssr: false,
  });
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedType, setSelectedType] = useState("property");
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const [floodData, setFloodData] = useState(null);
  const [earthquakeData, setearthquakeData] = useState(null);
  const [hurricaneData, setHurricaneData] = useState(null);
  const [riskLevels, setRiskLevels] = useState(null);
  const [riskReport, setRiskReport] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) {
    return null;
  }

  const accessToken = "your_mapbox_access_token";
  const yelpApiKey = "your_yelp_api_key";

  
  const handleInputChange = async (event) => {
    setInput(event.target.value);

    if (!event.target.value) {
      setSuggestions([]);
      return;
    }

    const query = encodeURIComponent(event.target.value);
    const types = selectedType === "property" ? "address" : "poi";
    let url;

    if (selectedType === "property") {
      url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${accessToken}&autocomplete=true&types=${types}&country=US`;
    } else {
      url = new URL("https://api.yelp.com/v3/businesses/search");
      url.searchParams.append("term", event.target.value);
      url.searchParams.append("location", "United States");
      url.searchParams.append("limit", 5);
    }

    try {
      const response = await fetch(
        url,
        selectedType === "business"
          ? {
              headers: {
                Authorization: `Bearer ${yelpApiKey}`,
                "Content-Type": "application/json",
              },
            }
          : {}
      );
      const data = await response.json();
      setSuggestions(
        selectedType === "property" ? data.features : data.businesses
      );
    } catch (error) {
      console.error(`Error fetching ${selectedType} data:`, error);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    if (selectedType === "property") {
      setInput(suggestion.place_name); // For property
    } else {
      //for business
      const address = suggestion.location
        ? `${suggestion.name} - ${suggestion.location.address1}`
        : suggestion.name;
      setInput(address);
    }

    setSelectedSuggestion(suggestion);
    setInput(
      selectedType === "property"
        ? suggestion.place_name
        : `${suggestion.name} - ${suggestion.location.address1}`
    );
    setSuggestions([]);

    const coordinates =
      selectedType === "property"
        ? suggestion.geometry.coordinates
        : [suggestion.coordinates.longitude, suggestion.coordinates.latitude];
    setLoading(true);
    setSelectedLocation([coordinates[1], coordinates[0]]);
    fetchFloodDetails(coordinates[1], coordinates[0]);
    fetchEarthquakeDetails(coordinates[1], coordinates[0]);
    fetchHurricaneDetails(coordinates[1], coordinates[0]);
    fetchRiskAssessment(coordinates[1], coordinates[0]);
    setTimeout(() => {
      setLoading(false);
    }, 3000);
  };
  const fetchRiskAssessment = async (latitude, longitude) => {
    try {
      const response = await fetch("http://0.0.0.0:5000/assessRiskWithLLM", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          latitude: latitude,
          longitude: longitude,
          type: selectedType, // "property" or "business"
        }),
      });

      const data = await response.json();
      console.log(data);
      setRiskLevels(data.risk_levels);
      setRiskReport(data.risk_report);

      console.log("Risk Levels:", data.risk_levels);
      console.log("Risk Report:", data.risk_report);
    } catch (error) {
      console.error("Error fetching risk assessment:", error);
    }
  };

  const fetchFloodDetails = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `http://0.0.0.0:5000/getFloodData?latitude=${latitude}&longitude=${longitude}`
      );
      const data = await response.json();
      setFloodData(data);
      console.log("Flood Data:", data);
    } catch (error) {
      console.error("Error fetching flood data:", error);
    }
  };
  const fetchEarthquakeDetails = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `http://0.0.0.0:5000/getEarthquakeData?latitude=${latitude}&longitude=${longitude}&min_magnitude=1.2`
      );
      const data = await response.json();

      setearthquakeData(data);
      console.log("Earthquake Data:", data);
    } catch (error) {
      console.error("Error fetching earthquake data:", error);
    }
  };
  const fetchHurricaneDetails = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `http://0.0.0.0:5000/getHurricaneData?latitude=${latitude}&longitude=${longitude}`
      );
      if (!response.ok) throw new Error("Failed to fetch hurricane data");
      const data = await response.json();
      setHurricaneData(data);
      console.log("Hurricane Data:", data);
    } catch (error) {
      console.error("Error fetching hurricane data:", error);
    }
  };

  const handleTypeChange = (event) => {
    setSelectedType(event.target.value);
    setInput("");
    setSuggestions([]);
    setRiskReport("");
    setRiskLevels(null);
    setSelectedLocation(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    console.log("Selected Suggestion:", selectedSuggestion);
  };

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center px-2 pb-20 sm:px-20 font-[family-name:var(--font-geist-sans)]">
      <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start w-full">
        <div className="p-6 w-full">
          <h1 className="text-2xl font-bold mb-4 text-center">
            Search and Risk Analysis
          </h1>
          <form onSubmit={handleSubmit} className="mb-4 w-full">
            <div className="flex flex-col gap-4">
              <select
                value={selectedType}
                onChange={handleTypeChange}
                className="border p-2 w-full text-black"
              >
                <option value="property">Property</option>
                <option value="business">Business</option>
              </select>
              <input
                type="text"
                value={input}
                onChange={handleInputChange}
                placeholder="Type to search"
                className="border p-2 w-full text-black"
              />
              {suggestions.length > 0 && (
                <ul className="bg-white border border-gray-200 w-full mt-1 rounded shadow-lg max-h-40 overflow-y-auto">
                  {suggestions.map((suggestion) => (
                    <li
                      key={suggestion.id || suggestion.alias}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="p-2 hover:bg-gray-100 cursor-pointer text-black"
                    >
                      {selectedType === "property"
                        ? suggestion.place_name
                        : `${suggestion.name} - ${suggestion.location.address1}`}
                    </li>
                  ))}
                </ul>
              )}
              {selectedLocation && (
                <MapComponentNo
                  selectedLocation={selectedLocation}
                ></MapComponentNo>
              )}
              <button
                type="submit"
                className="bg-blue-500 text-white px-4 py-2"
                disabled={loading}
              >
                {loading ? "Processing..." : "Search"}
              </button>
            </div>
          </form>

          {loading && (
            <div className="mt-6 text-center">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="mt-2 text-gray-500">Fetching recommendations...</p>
            </div>
          )}

          {riskReport && (
            <div className="risk-management mt-6">
              <h3 className="text-lg font-semibold">AI-Powered Risk Report:</h3>
              <ReactMarkdown>{riskReport}</ReactMarkdown>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
export default MapboxAutocomplete;
