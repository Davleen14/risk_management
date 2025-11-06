from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import requests
from groq import Groq
import sys
import os

# Force UTF-8 Encoding Globally
os.environ["PYTHONUTF8"] = "1"
sys.stdin.reconfigure(encoding="utf-8")
sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")


app = Flask(__name__)
CORS(app)

client = Groq()

YELP_API_KEY = "YOUR_YELP_API_KEY"
MAP_BOX_API_KEY = "YOUR_MAP_BOX_API_KEY"
FLOOD_API_KEY = "YOUR_FLOOD_API_KEY"
RAPIDAPI_KEY = "YOUR_RAPIDAPI_KEY"


@app.route("/assessRiskWithLLM", methods=["POST"])
def assess_risk_llm():
    """Fetches disaster data, evaluates risks, and recommends coverage using Llama-3.3-70B."""
    data = request.get_json()

    latitude = data.get("latitude")
    longitude = data.get("longitude")
    property_type = data.get("type", "property")

    if not latitude or not longitude:
        return jsonify({"error": "Missing latitude or longitude"}), 400

    earthquake_data = fetch_earthquake_data_from_api(latitude, longitude, 1.2)
    hurricane_data = fetch_hurricane_data_from_api(latitude, longitude)
    flood_data = fetch_flood_data_from_api(latitude, longitude)

    risk_levels = calculate_risk_levels(earthquake_data, hurricane_data, flood_data)

    llm_response = generate_risk_report_with_llm(
        latitude, longitude, property_type, risk_levels
    )

    return jsonify({"risk_levels": risk_levels, "risk_report": llm_response})


def calculate_risk_levels(earthquake_data, hurricane_data, flood_data):
    """Determines risk levels based on disaster data."""
    earthquake_risk = (
        "Low"
        if len(earthquake_data.get("features", [])) == 0
        else "Medium" if len(earthquake_data["features"]) < 5 else "High"
    )

    hurricane_risk = (
        "Low"
        if not hurricane_data.get("results")
        else ("Medium" if len(hurricane_data["results"]) < 3 else "High")
    )
    flood_zone = flood_data.get("result", {}).get(
        "flood.s_fld_haz_ar", [{"fld_zone": "Unknown"}]
    )[0]["fld_zone"]
    flood_risk = (
        "Low" if flood_zone == "X" else "Medium" if "A" in flood_zone else "High"
    )

    return {
        "earthquake_risk": earthquake_risk,
        "hurricane_risk": hurricane_risk,
        "flood_risk": flood_risk,
    }


def generate_risk_report_with_llm(latitude, longitude, property_type, risk_levels):
    """Uses Groq's Llama-3.3-70B to generate a risk analysis report."""

    prompt = f"""
    A {property_type} is located at latitude {latitude}, longitude {longitude}. 
    Based on the following data, assess the risks and recommend necessary insurance coverage:

    - **Earthquake Risk:** {risk_levels['earthquake_risk']}
    - **Hurricane Risk:** {risk_levels['hurricane_risk']}
    - **Flood Risk:** {risk_levels['flood_risk']}

    1. Assess the **overall risk level** (low, medium, high).
    2. Suggest **insurance coverage** required for this {property_type}.
    3. If applicable, recommend **mitigation strategies**.
    """

    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are an expert in disaster risk assessment and insurance recommendations.",
                },
                {"role": "user", "content": prompt},
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.7,
            max_tokens=1024,
            top_p=1,
            stop=None,
            stream=False,
        )

        response_text = chat_completion.choices[0].message.content
        return response_text

    except Exception as e:
        return f"Error generating risk report: {str(e)}"


@app.route("/getFloodData", methods=["GET"])
def get_flood_data():
    latitude = request.args.get("latitude")
    longitude = request.args.get("longitude")
    if not latitude or not longitude:
        return jsonify({"error": "Missing latitude or longitude"}), 400

    return fetch_flood_data_from_api(latitude, longitude)


def fetch_flood_data_from_api(latitude, longitude):
    api_key = FLOOD_API_KEY
    url = f"https://api.nationalflooddata.com/v3/data?lat={latitude}&lng={longitude}&searchtype=coord"
    headers = {"x-api-key": api_key}

    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        return jsonify({"error": str(e)}), 500


@app.route("/getEarthquakeData", methods=["GET"])
def get_earthquake_data():
    latitude = request.args.get("latitude")
    longitude = request.args.get("longitude")
    min_magnitude = request.args.get("min_magnitude", "1.2")

    if not latitude or not longitude:
        return jsonify({"error": "Missing latitude or longitude"}), 400

    return fetch_earthquake_data_from_api(latitude, longitude, min_magnitude)


def fetch_earthquake_data_from_api(latitude, longitude, min_magnitude):
    url = f"https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude={latitude}&longitude={longitude}&maxradiuskm=100&minmagnitude={min_magnitude}"
    try:
        response = requests.get(url)
        response.raise_for_status()
        return response.json()

    except requests.RequestException as e:
        return jsonify({"error": str(e)}), 500


def fetch_hurricane_data_from_api(latitude, longitude):
    """Calls GeoRisk API to fetch hurricane data."""

    if not latitude or not longitude:
        return {"error": "Latitude and Longitude are required"}

    url = "https://georiskservices.p.rapidapi.com/usdistance2hurr"

    headers = {
        "Content-Type": "application/json",
        "x-rapidapi-host": "georiskservices.p.rapidapi.com",
        "x-rapidapi-key": RAPIDAPI_KEY,
    }

    # Prepare API Request Payload
    payload = {
        "lat": float(latitude),
        "lon": float(longitude),
        "season_start_year": 1950,
        "season_end_year": 2024,
        "dist_lines": True,
        "hurr_lines": True,
        "max_distance": 100000,
        "perf": True,
        "anno": True,
    }

    try:
        response = requests.post(url, json=payload, headers=headers)
        response.raise_for_status()
        data = response.json()

        print(f"Hurricane API Response: {data}")

        return data

    except requests.RequestException as e:
        print(f"Error fetching hurricane data: {e}")
        return {"error": f"Failed to fetch hurricane data: {str(e)}"}


@app.route("/getHurricaneData", methods=["GET"])
def get_hurricane_data():
    """Flask route that fetches hurricane data via the helper function."""
    latitude = request.args.get("latitude")
    longitude = request.args.get("longitude")

    if not latitude or not longitude:
        return jsonify({"error": "Latitude and Longitude are required"}), 400

    hurricane_data = fetch_hurricane_data_from_api(latitude, longitude)

    return jsonify(hurricane_data)


if __name__ == "__main__":
    app.run(debug=True)
