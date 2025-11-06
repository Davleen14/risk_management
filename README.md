# Risk Analysis Engine

## Summary

This project provides a comprehensive tool for risk assessment based on geographic data inputs. Utilizing APIs for geolocation and disaster data, it evaluates earthquake, hurricane, and flood risks for properties or businesses. The application combines the power of Flask in the backend with React in the frontend, and uses APIs like Yelp and Mapbox for extracting business and property data respectively. It's designed to inform users about potential risks associated with specific locations, aiding in informed decision-making regarding property insurance and risk management with the help of LLM-powered engine.

## Tech Stack

- **Frontend:** Next.js, Leaflet for maps
- **Backend:** Flask, Python
- **Styling:** Tailwind CSS
- **APIs:** Yelp API, Mapbox API, FEMA Flood Data API, Earthquake API via USGS, RapidAPI (GeoRisk API), Groq API

## APIs

- **Yelp API:** Business search
- **Mapbox API:** Geocoding and mapping
- **FEMA Data API:** Flood risk data
- **Earthquake API:** USGS for earthquake data
- **GeoRisk API:** RapidAPI for hurricane data
- **Groq API:** Integration with `llama-3.3-70b-versatile` LLM for risk analysis and mitigations

## Architecture Diagram

![Architecture Diagram](./readme_images/risk_arch.png)

## Working

The application integrates several APIs to fetch geographical and risk data, processes it on the backend, and visualizes risks on the frontend using React and Leaflet. Risk assessments are dynamically generated based on user interactions using LLM and are depicted on maps for easy comprehension and analysis.

## Process Flow:

- **Data Fetching:** The application gathers real-time data concerning earthquakes, hurricanes, and floods for a specified location using various APIs.
- **Risk Calculation:** Initial risk levels (Low, Medium, High) are determined based on predefined thresholds of disaster frequency and severity.
- **LLM Integration:**
  - **API Setup:** We utilize the Groq API key to authenticate requests sent to the LLM.
  - **Risk Analysis Request:** Using disaster data and property details, a structured prompt is sent to the LLM.
  - **AI-Driven Insights:** The model processes the information to assess overall risk levels, suggest appropriate insurance coverage, and recommend mitigation strategies if necessary.
- **Property search and its risk analysis:**
  ![Prop1](./readme_images/property1.png)
  ![Prop2](./readme_images/property2.png)
- **Business search and its risk analysis:**
  ![Bus1](./readme_images/business1.png)
  ![Bus2](./readme_images/business2.png)

## How Were The Risk Thresholds Determined?

Risk levels are determined using heuristic thresholds based on historical data and industry standards.

### 1️⃣ Earthquake Risk (Threshold: 5 Earthquakes)

- **Why 5 Earthquakes?** Regions with frequent seismic activities are identified to assess their impact on structures and insurance needs.
- **Source:** Global Seismic Hazard Map, USGS data, and MMI scale.

### 2️⃣ Hurricane Risk (Threshold: 3 Hurricanes)

- **Why 3 Hurricanes?** This threshold helps identify areas with high hurricane activity, influencing building codes and insurance.
- **Source:** FEMA guidelines and NOAA hurricane return period model.

### 3️⃣ Flood Risk (FEMA Zones)

- **Why Use FEMA Zones?** These classifications provide a clear framework for understanding flood probabilities and their potential impacts.
- **Zones:**
  - **"X" Zone:** Minimal risk.
  - **"A" Zone:** Moderate risk.
  - **Other Zones (AE, VE, etc.):** High risk.

## How to Run the Application

### Backend

1. **Set Up Virtual Environment**:

   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   export GROQ_API_KEY=<your_groq_api_key_here>
   ```

2. **Install Dependencies**:

   ```bash
   pip install -r requirements.txt
   ```

3. **Run the Backend Server**:

   ```bash
   python app.py
   ```

   The backend will run at `http://0.0.0.0:5000`.

---

### Frontend

1. **Navigate to the Frontend Directory**:

   ```bash
   cd frontend
   ```

2. **Install Dependencies**:

   ```bash
   npm install
   ```

3. **Start the Development Server**:

   ```bash
   npm run dev
   ```

   The frontend will run at `http://localhost:3000`.

---
