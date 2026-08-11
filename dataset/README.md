# Travel Chacha — India Travel Dataset

## Overview
Production-ready travel dataset for the Travel Chacha AI Trip Planner.  
**10 destinations** fully covered with rich, research-backed data across all 13 data files.

---

## Covered Destinations

| # | ID | Name | State |
|---|-----|------|-------|
| 1 | goa | Goa | Goa |
| 2 | manali | Manali | Himachal Pradesh |
| 3 | jaipur | Jaipur | Rajasthan |
| 4 | varanasi | Varanasi | Uttar Pradesh |
| 5 | udaipur | Udaipur | Rajasthan |
| 6 | leh-ladakh | Leh Ladakh | Ladakh (UT) |
| 7 | delhi | Delhi | Delhi (NCT) |
| 8 | rishikesh | Rishikesh | Uttarakhand |
| 9 | munnar | Munnar | Kerala |
| 10 | agra | Agra | Uttar Pradesh |

---

## File Structure

```
dataset/
├── destinations.json      # 10 destinations (master records)
├── route_costs.json       # 12 inter-city travel cost estimates
├── hotels.csv             # 89 hotels (budget → luxury)
├── restaurants.csv        # 71 restaurants per destination
├── attractions.csv        # 63 tourist attractions
├── activities.csv         # 62 activities with pricing
├── hidden_gems.json       # 5–6 hidden gems per destination
├── weather.json           # 12-month weather data per destination
├── packing_guides.json    # Season-specific packing lists
├── shopping.json          # Markets, souvenirs, tips per destination
├── local_food.json        # Traditional dishes, street food, sweets
├── festivals.json         # Local festivals and events with dates
├── faqs.json              # 15–20 FAQs per destination
└── importDataset.js       # MongoDB import script
```

---

## Quick Start

```bash
# 1. Install dependencies
cd dataset
npm install mongoose csv-parser dotenv

# 2. Set MongoDB URI in .env (project root)
# MONGODB_URI=mongodb://localhost:27017/travel-chacha

# 3. Run import
node importDataset.js
```

---

## Schema Reference

### destinations.json
```json
{
  "id": "goa",
  "slug": "goa",
  "name": "Goa",
  "state": "Goa",
  "district": "North Goa / South Goa",
  "country": "India",
  "tagline": "Beaches, Cafes, and Sunset Forts",
  "description": "...",
  "history": "...",
  "why_visit": "...",
  "best_time_to_visit": "November to February",
  "peak_season": "December–January",
  "off_season": "June–September",
  "ideal_trip_duration": "4–7 days",
  "climate": "...",
  "languages": ["Konkani", "Marathi", "Hindi"],
  "nearest_airport": "...",
  "nearest_railway_station": "...",
  "nearest_bus_stand": "...",
  "latitude": 15.2993,
  "longitude": 74.1240,
  "safety_rating": 4.2,
  "family_friendly": true,
  "couple_friendly": true,
  "solo_friendly": true,
  "friends_friendly": true,
  "senior_citizen_friendly": true,
  "wheelchair_friendly": false,
  "internet_availability": "...",
  "mobile_network": "...",
  "emergency_contacts": { "police": "100", "medical": "108" },
  "cover_image": "https://...",
  "gallery_images": ["https://..."],
  "tags": ["Beach", "Heritage"],
  "daily_costs": {
    "budget": {
      "hotel_per_day": 600,
      "food_per_day": 400,
      "activities_per_day": 300,
      "local_transport_per_day": 200,
      "suggested_shopping_per_day": 300
    },
    "mid_range": { ... },
    "luxury": { ... }
  },
  "data_version": 1,
  "last_updated": "2025-01"
}
```

### hotels.csv columns
`id, destination_id, name, category, stars, price_per_night_inr, address, phone, website, rating, total_rooms, facilities, check_in, check_out, pet_friendly, images, description`

### restaurants.csv columns
`id, destination_id, name, cuisine, avg_cost_per_person_inr, veg_friendly, non_veg, rating, address, opening_time, closing_time, must_try, price_category, description`

### attractions.csv columns
`id, destination_id, name, type, description, entry_fee_inr_indian, entry_fee_inr_foreign, opening_time, closing_time, visit_duration_hrs, latitude, longitude, rating, suitable_for, best_time_to_visit, nearby_attractions`

### activities.csv columns
`id, destination_id, name, category, price_per_person_inr, difficulty, duration_hrs, min_age, best_season, includes`

---

## Budget Calculation Formula

```
Essential Trip Cost =
  route_costs (one-way or return flight/train/bus)
  + hotel_per_day × number_of_days
  + food_per_day × number_of_days
  + activities_per_day × number_of_days
  + local_transport_per_day × number_of_days

Optional (shown separately, NEVER added automatically):
  + suggested_shopping_per_day × number_of_days
  + entertainment
  + nightlife
  + premium experiences
  + souvenirs
```

---

## AI Workflow

1. User inputs: origin city, destination, dates, travelers, budget, trip type
2. Backend fetches all dataset records for the destination
3. AI generates day-wise itinerary using ONLY dataset data (no hallucination)
4. AI calculates essential cost and optional shopping budget separately
5. AI returns: itinerary, hotel recommendations, restaurants, packing list, weather, FAQs

---

## Data Quality Notes

- All hotel prices are approximate 2024–2025 estimates in INR
- Entry fees are as of 2024–2025 (subject to change — check official sources)
- Route costs are estimates based on typical market rates
- Weather data is long-term historical average (not forecasts)
- Image URLs use Unsplash (free, no attribution required for web use)
- Where exact data was unavailable, realistic estimates are used and noted

---

## Adding More Destinations

1. Add destination object to `destinations.json`
2. Add hotel rows to `hotels.csv`
3. Add restaurant rows to `restaurants.csv`
4. Add attraction rows to `attractions.csv`
5. Add activity rows to `activities.csv`
6. Add objects to: `weather.json`, `hidden_gems.json`, `packing_guides.json`, `shopping.json`, `local_food.json`, `festivals.json`, `faqs.json`
7. Run `node importDataset.js`

---

## MongoDB Collections Created

| Collection | Index Fields |
|-----------|-------------|
| destinations | id (unique), state, tags, lat/lon |
| hotels | destination_id, category, rating |
| restaurants | destination_id, rating |
| attractions | destination_id, rating |
| activities | destination_id, category |
| route_costs | from_city + to_city |
| weather | destination_id |
| hidden_gems | destination_id |
| packing_guides | destination_id |
| shopping | destination_id |
| local_food | destination_id |
| festivals | destination_id |
| faqs | destination_id |
