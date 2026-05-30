import urllib.request
import urllib.parse
import json
import re
import sys
import time
import math

def projectPixelToLatLng(x, y):
    lng = 110.428 + (x - 500) * 0.00008
    lat = 1.464 - (y - 300) * 0.00008
    return lat, lng

def projectLatLngToPixel(lat, lng):
    x = (lng - 110.428) / 0.00008 + 500
    y = 300 - (lat - 1.464) / 0.00008
    return round(x), round(y)

def distance_point_to_line(point, line_start, line_end):
    y0, x0 = point
    y1, x1 = line_start
    y2, x2 = line_end
    
    numerator = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
    denominator = math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2)
    if denominator == 0:
        return math.sqrt((y0 - y1) ** 2 + (x0 - x1) ** 2)
    return numerator / denominator

def rdp(coords, epsilon):
    if len(coords) < 3:
        return coords
    
    dmax = 0.0
    index = 0
    end = len(coords) - 1
    for i in range(1, end):
        d = distance_point_to_line(coords[i], coords[0], coords[end])
        if d > dmax:
            index = i
            dmax = d
            
    if dmax > epsilon:
        results1 = rdp(coords[:index+1], epsilon)
        results2 = rdp(coords[index:], epsilon)
        return results1[:-1] + results2
    else:
        return [coords[0], coords[end]]

def get_osrm_routes(start, end):
    url = f"http://router.project-osrm.org/route/v1/driving/{start[1]},{start[0]};{end[1]},{end[0]}?overview=full&geometries=geojson&alternatives=true"
    headers = {
        'User-Agent': 'SmartVehicleDashboardMockup/3.0 (contact: student-project-contact@unimas.my)'
    }
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res = json.loads(response.read().decode('utf-8'))
            return res.get('routes', [])
    except Exception as e:
        print(f"Error fetching OSRM: {e}")
        return []

# Metadata for 15 destinations (12 Chargers, 3 POIs)
stations_meta = [
    # 1. JomCharge - Jalan Uni Academia
    {
        "name": "JomCharge - Jalan Uni Academia", "type": "charger",
        "distance": 2.5, "timeFast": 12, "timeEco": 15, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 AC 22kW (Type 2)", "slots": "6/8 slots available",
        "price": "RM 0.60/kWh", "address": "Jalan Uni Academia, Kota Samarahan", "saved": False,
        "streets": [
            { "dist": "1.8km", "street": "Jalan Kota Samarahan", "arrow": "↑", "speed": 60 },
            { "dist": "600m", "street": "Jalan Uni Entrance Rd", "arrow": "↖", "speed": 45 },
            { "dist": "100m", "street": "Uni Academia Way", "arrow": "↑", "speed": 30 }
        ],
        "target_latlng": (1.4576, 110.4236)
    },
    # 2. Shell Recharge Samarahan
    {
        "name": "Shell Recharge Samarahan", "type": "charger",
        "distance": 1.2, "timeFast": 6, "timeEco": 8, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 50kW (CCS2)", "slots": "2/4 slots available",
        "price": "RM 1.20/min", "address": "Shell Samarahan, Kota Samarahan", "saved": False,
        "streets": [
            { "dist": "1.0km", "street": "Jalan Kota Samarahan", "arrow": "↑", "speed": 60 },
            { "dist": "200m", "street": "Shell Bypass Link", "arrow": "➔", "speed": 35 }
        ],
        "target_latlng": (1.4600, 110.4308)
    },
    # 3. BMW Charging - Lorong Seladah
    {
        "name": "BMW Charging - Lorong Seladah", "type": "charger",
        "distance": 8.5, "timeFast": 20, "timeEco": 25, "icon": "🔌", "speedLimit": 70,
        "weather": "⛅ 29°C Cloudy", "charger": "🔌 DC 180kW (CCS2 Dual)", "slots": "1/2 slots available",
        "price": "RM 1.60/min", "address": "Lorong Seladah, Kuching", "saved": True,
        "streets": [
            { "dist": "5.0km", "street": "Kuching-Samarahan Expressway", "arrow": "↑", "speed": 70 },
            { "dist": "3.0km", "street": "Jalan Stutong", "arrow": "←", "speed": 60 },
            { "dist": "500m", "street": "Lorong Seladah 1", "arrow": "↱", "speed": 35 }
        ],
        "target_latlng": (1.4720, 110.4264)
    },
    # 4. ChargeSINI - 24, Q5A
    {
        "name": "ChargeSINI - 24, Q5A", "type": "charger",
        "distance": 4.1, "timeFast": 10, "timeEco": 13, "icon": "🔌", "speedLimit": 80,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 60kW (CCS2)", "slots": "3/4 slots available",
        "price": "RM 0.80/kWh", "address": "Lot 24, Q5A Expressway, Samarahan", "saved": False,
        "streets": [
            { "dist": "3.5km", "street": "Q5A Expressway", "arrow": "↑", "speed": 80 },
            { "dist": "600m", "street": "Expressway Service Rd", "arrow": "↴", "speed": 40 }
        ],
        "target_latlng": (1.4632, 110.4184)
    },
    # 5. ChargeSINI - The Podium
    {
        "name": "ChargeSINI - The Podium", "type": "charger",
        "distance": 9.2, "timeFast": 18, "timeEco": 22, "icon": "🔌", "speedLimit": 70,
        "weather": "🌧️ 27°C Heavy Rain", "charger": "🔌 DC 120kW (CCS2 Dual)", "slots": "4/4 slots available",
        "price": "RM 1.00/kWh", "address": "The Podium, Jalan Keretapi, Kuching", "saved": False,
        "streets": [
            { "dist": "1.2km", "street": "Jalan Stutong Bypass", "arrow": "↱", "speed": 70 },
            { "dist": "7.8km", "street": "Jalan Tun Jugah", "arrow": "↑", "speed": 60 },
            { "dist": "200m", "street": "The Podium Loop", "arrow": "🏁", "speed": 30 }
        ],
        "target_latlng": (1.4704, 110.4224)
    },
    # 6. ChargeSINI - Jalan Petanak
    {
        "name": "ChargeSINI - Jalan Petanak", "type": "charger",
        "distance": 11.5, "timeFast": 24, "timeEco": 28, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 AC 11kW (Type 2)", "slots": "2/2 slots available",
        "price": "RM 0.40/kWh", "address": "Jalan Petanak, Kuching", "saved": False,
        "streets": [
            { "dist": "8.0km", "street": "Jalan Datuk Mohammad Musa", "arrow": "↑", "speed": 60 },
            { "dist": "3.0km", "street": "Jalan Padungan", "arrow": "←", "speed": 50 },
            { "dist": "500m", "street": "Jalan Petanak", "arrow": "↑", "speed": 35 }
        ],
        "target_latlng": (1.4472, 110.4488)
    },
    # 7. BMW Charging - Kuching
    {
        "name": "BMW Charging - Kuching", "type": "charger",
        "distance": 7.8, "timeFast": 15, "timeEco": 19, "icon": "🔌", "speedLimit": 70,
        "weather": "⛅ 30°C Cloudy", "charger": "🔌 DC 180kW (CCS2 Dual)", "slots": "0/2 slots available",
        "price": "RM 1.60/min", "address": "Regas Premium Auto, Jalan Tun Jugah", "saved": False,
        "streets": [
            { "dist": "6.0km", "street": "Kuching-Samarahan Highway", "arrow": "↑", "speed": 70 },
            { "dist": "1.5km", "street": "Jalan Tun Jugah", "arrow": "↖", "speed": 60 },
            { "dist": "300m", "street": "BMW Showroom Entrance", "arrow": "🏁", "speed": 25 }
        ],
        "target_latlng": (1.4728, 110.4248)
    },
    # 8. ChargeSINI - ZUS Coffee DT
    {
        "name": "ChargeSINI - ZUS Coffee DT", "type": "charger",
        "distance": 5.8, "timeFast": 12, "timeEco": 15, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 40kW (CCS2)", "slots": "1/2 slots available",
        "price": "RM 0.90/kWh", "address": "ZUS Coffee Drive-Thru, Samarahan", "saved": True,
        "streets": [
            { "dist": "5.0km", "street": "Jalan Datuk Mohammad Musa", "arrow": "↑", "speed": 60 },
            { "dist": "800m", "street": "Commercial Loop Rd", "arrow": "↱", "speed": 40 }
        ],
        "target_latlng": (1.4512, 110.4208)
    },
    # 9. BMW Destination - Jalan Sungai Tapang
    {
        "name": "BMW Destination - Jalan Sungai Tapang", "type": "charger",
        "distance": 10.2, "timeFast": 22, "timeEco": 26, "icon": "🔌", "speedLimit": 70,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 AC 11kW (Type 2)", "slots": "2/2 slots available",
        "price": "RM 0.50/kWh", "address": "Jalan Sungai Tapang, Kuching", "saved": False,
        "streets": [
            { "dist": "7.0km", "street": "Expressway Link", "arrow": "↑", "speed": 70 },
            { "dist": "2.8km", "street": "Jalan Sungai Tapang", "arrow": "↰", "speed": 50 },
            { "dist": "400m", "street": "Destination Driveway", "arrow": "↑", "speed": 30 }
        ],
        "target_latlng": (1.4472, 110.4144)
    },
    # 10. JomCharge - 15, Jalan Bukit Mata Kuching
    {
        "name": "JomCharge - 15, Jalan Bukit Mata Kuching", "type": "charger",
        "distance": 12.0, "timeFast": 25, "timeEco": 30, "icon": "🔌", "speedLimit": 60,
        "weather": "⛅ 30°C Cloudy", "charger": "🔌 DC 100kW (CCS2 Dual)", "slots": "3/4 slots available",
        "price": "RM 1.00/kWh", "address": "15, Jalan Bukit Mata Kuching, Kuching", "saved": False,
        "streets": [
            { "dist": "9.0km", "street": "Jalan Datuk Mohammad Musa", "arrow": "↑", "speed": 60 },
            { "dist": "2.5km", "street": "Jalan Tun Abang Haji Openg", "arrow": "↖", "speed": 50 },
            { "dist": "500m", "street": "Jalan Bukit Mata", "arrow": "↑", "speed": 30 }
        ],
        "target_latlng": (1.4448, 110.4520)
    },
    # 11. JomCharge - UNIMAS East Gate
    {
        "name": "JomCharge - UNIMAS East Gate", "type": "charger",
        "distance": 3.8, "timeFast": 8, "timeEco": 10, "icon": "🔌", "speedLimit": 70,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 60kW (CCS2)", "slots": "4/4 slots available",
        "price": "RM 0.60/kWh", "address": "Jalan Datuk Mohammad Musa, Kota Samarahan", "saved": False,
        "streets": [
            { "dist": "2.5km", "street": "Jalan Datuk Mohammad Musa", "arrow": "↑", "speed": 70 },
            { "dist": "1.0km", "street": "Jalan Meranti", "arrow": "↱", "speed": 45 },
            { "dist": "300m", "street": "Campus Loop Rd", "arrow": "↑", "speed": 30 }
        ],
        "target_latlng": (1.4550, 110.4430)
    },
    # 12. Gentari - Samarahan Golf Club
    {
        "name": "Gentari - Samarahan Golf Club", "type": "charger",
        "distance": 5.2, "timeFast": 11, "timeEco": 14, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 120kW (CCS2 Dual)", "slots": "2/4 slots available",
        "price": "RM 0.80/kWh", "address": "Samarahan Country Club, Kota Samarahan", "saved": False,
        "streets": [
            { "dist": "3.5km", "street": "Jalan Tualang", "arrow": "↑", "speed": 60 },
            { "dist": "1.5km", "street": "Jalan Detar", "arrow": "↰", "speed": 50 },
            { "dist": "200m", "street": "Clubhouse Way", "arrow": "🏁", "speed": 20 }
        ],
        "target_latlng": (1.4680, 110.4410)
    },
    # 13 (NEW POI). UNIMAS PeTARY Library
    {
        "name": "UNIMAS PeTARY Library", "type": "poi", "icon": "📖",
        "distance": 0.8, "timeFast": 3, "timeEco": 4, "speedLimit": 40,
        "category": "Education & Library", "rating": "4.8 (1,200 reviews)",
        "hours": "8:00 AM - 10:00 PM", "popularity": "Very Busy (Exams)",
        "address": "Jalan Tualang, UNIMAS Campus, Samarahan", "saved": False,
        "streets": [
            { "dist": "600m", "street": "Jalan Tualang", "arrow": "↑", "speed": 40 },
            { "dist": "200m", "street": "Library Campus Way", "arrow": "↰", "speed": 25 }
        ],
        "target_latlng": (1.4648, 110.4210)
    },
    # 14 (NEW POI). Samarahan Lake Park
    {
        "name": "Samarahan Lake Park", "type": "poi", "icon": "🌳",
        "distance": 2.2, "timeFast": 6, "timeEco": 7, "speedLimit": 60,
        "category": "Recreation & Parks", "rating": "4.5 (450 reviews)",
        "hours": "6:00 AM - 8:00 PM", "popularity": "Moderate (Jogging)",
        "address": "Jalan Datuk Mohammad Musa, Samarahan", "saved": False,
        "streets": [
            { "dist": "1.8km", "street": "Jalan Datuk Mohammad Musa", "arrow": "↑", "speed": 60 },
            { "dist": "400m", "street": "Lake Park Driveway", "arrow": "↱", "speed": 35 }
        ],
        "target_latlng": (1.4740, 110.4280)
    },
    # 15 (NEW POI). The Spring Shopping Mall
    {
        "name": "The Spring Shopping Mall", "type": "poi", "icon": "🛍️",
        "distance": 8.8, "timeFast": 16, "timeEco": 20, "speedLimit": 70,
        "category": "Shopping & Mall", "rating": "4.6 (12.4k reviews)",
        "hours": "10:00 AM - 10:00 PM", "popularity": "Very Crowded",
        "address": "Jalan Tun Jugah, Kuching", "saved": True,
        "streets": [
            { "dist": "5.5km", "street": "Kuching-Samarahan Highway", "arrow": "↑", "speed": 70 },
            { "dist": "3.0km", "street": "Jalan Tun Jugah", "arrow": "↖", "speed": 60 },
            { "dist": "300m", "street": "The Spring Loop", "arrow": "🏁", "speed": 30 }
        ],
        "target_latlng": (1.5350, 110.3580)
    }
]

start_coords = (1.464, 110.428)

print("Querying routes for all 15 destinations (with 3 POIs) via OSRM...")

for idx, meta in enumerate(stations_meta):
    name = meta["name"]
    target_coords = meta["target_latlng"]
    print(f"[{idx+1}/15] {name} -> target: {target_coords}")
    
    routes = get_osrm_routes(start_coords, target_coords)
    time.sleep(0.5) # rate limit politeness
    
    if not routes:
        print("  Warning: No routes found. Using fallback straight line.")
        fast_pixels = [projectLatLngToPixel(start_coords[0], start_coords[1]), projectLatLngToPixel(target_coords[0], target_coords[1])]
        eco_pixels = fast_pixels
    else:
        # Route 0 (Fast Route)
        fast_geom = routes[0].get('geometry', {}).get('coordinates', [])
        fast_latlngs = [(c[1], c[0]) for c in fast_geom]
        fast_simplified = rdp(fast_latlngs, epsilon=0.00005)
        print(f"  Fast: OSRM {len(fast_geom)} nodes -> RDP {len(fast_simplified)} nodes")
        fast_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in fast_simplified]
        
        # Route 1 (Eco Route)
        eco_geom = routes[1].get('geometry', {}).get('coordinates', []) if len(routes) > 1 else []
        if eco_geom:
            eco_latlngs = [(c[1], c[0]) for c in eco_geom]
            eco_simplified = rdp(eco_latlngs, epsilon=0.00005)
            print(f"  Eco: OSRM {len(eco_geom)} nodes -> RDP {len(eco_simplified)} nodes")
            eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_simplified]
        else:
            eco_simplified = fast_simplified[:2] + fast_simplified[3:-1:2] + fast_simplified[-1:]
            eco_simplified = rdp(eco_simplified, epsilon=0.00005)
            print(f"  Eco (Tweaked): RDP {len(eco_simplified)} nodes")
            eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_simplified]
            
    meta["fast_pixels"] = fast_pixels
    meta["eco_pixels"] = eco_pixels

# Load app.js
file_path = "app.js"
with open(file_path, "r", encoding="utf-8") as f:
    js_content = f.read()

# Locate navDestinations block
start_keyword = "const navDestinations = ["
start_idx = js_content.find(start_keyword)
end_idx = js_content.find("];", start_idx)

if start_idx == -1 or end_idx == -1:
    print("Could not locate navDestinations array in app.js")
    sys.exit(1)

array_block = js_content[start_idx:end_idx+2]

# Format array block
obj_lines = []
for m in stations_meta:
    fast_pts_str = ",\n".join([f"      {{ x: {p[0]}, y: {p[1]} }}" for p in m["fast_pixels"]])
    eco_pts_str = ",\n".join([f"      {{ x: {p[0]}, y: {p[1]} }}" for p in m["eco_pixels"]])
    
    # We include charger/slots/price fields only if it's a charger, else include category/rating/hours/popularity
    detail_fields = ""
    if m["type"] == "charger":
        detail_fields = f"""charger: "{m["charger"]}",
    slots: "{m["slots"]}",
    price: "{m["price"]}",
    weather: "{m["weather"]}",
    type: "charger","""
    else:
        detail_fields = f"""category: "{m["category"]}",
    rating: "{m["rating"]}",
    hours: "{m["hours"]}",
    popularity: "{m["popularity"]}",
    type: "poi","""
        
    streets_json = json.dumps(m["streets"], indent=6)
    streets_js_str = streets_json.replace("\n", "\n  ").strip()
    
    obj_str = f"""  {{
    name: "{m["name"]}",
    distance: {m["distance"]},
    timeFast: {m["timeFast"]},
    timeEco: {m["timeEco"]},
    icon: "{m["icon"]}",
    speedLimit: {m["speedLimit"]},
    address: "{m["address"]}",
    saved: {"true" if m["saved"] else "false"},
    {detail_fields}
    streets: {streets_js_str},
    pathPointsFast: [
{fast_pts_str}
    ],
    pathPointsEco: [
{eco_pts_str}
    ],
    pathPoints: [
{fast_pts_str}
    ]
  }}"""
    obj_lines.append(obj_str)

new_array_block = "const navDestinations = [\n" + ",\n".join(obj_lines) + "\n];"

# Replace block
new_js_content = js_content.replace(array_block, new_array_block)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_js_content)

print("\nSuccessfully updated all 15 destinations in app.js!")
