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

# Ramer-Douglas-Peucker polyline simplification algorithm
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
        'User-Agent': 'SmartVehicleDashboardMockup/2.0 (contact: student-project-contact@unimas.my)'
    }
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res = json.loads(response.read().decode('utf-8'))
            return res.get('routes', [])
    except Exception as e:
        print(f"Error fetching OSRM: {e}")
        return []

# Metadata for all 12 stations
stations_meta = [
    # 1. JomCharge - Jalan Uni Academia
    {
        "name": "JomCharge - Jalan Uni Academia",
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
        "name": "Shell Recharge Samarahan",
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
        "name": "BMW Charging - Lorong Seladah",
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
        "name": "ChargeSINI - 24, Q5A",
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
        "name": "ChargeSINI - The Podium",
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
        "name": "ChargeSINI - Jalan Petanak",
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
        "name": "BMW Charging - Kuching",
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
        "name": "ChargeSINI - ZUS Coffee DT",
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
        "name": "BMW Destination - Jalan Sungai Tapang",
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
        "name": "JomCharge - 15, Jalan Bukit Mata Kuching",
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
    # 11 (NEW). JomCharge - UNIMAS East Gate
    {
        "name": "JomCharge - UNIMAS East Gate",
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
    # 12 (NEW). Gentari - Samarahan Golf Club
    {
        "name": "Gentari - Samarahan Golf Club",
        "distance": 5.2, "timeFast": 11, "timeEco": 14, "icon": "🔌", "speedLimit": 60,
        "weather": "☀️ 31°C Sunny", "charger": "🔌 DC 120kW (CCS2 Dual)", "slots": "2/4 slots available",
        "price": "RM 0.80/kWh", "address": "Samarahan Country Club, Kota Samarahan", "saved": False,
        "streets": [
            { "dist": "3.5km", "street": "Jalan Tualang", "arrow": "↑", "speed": 60 },
            { "dist": "1.5km", "street": "Jalan Detar", "arrow": "↰", "speed": 50 },
            { "dist": "200m", "street": "Clubhouse Way", "arrow": "🏁", "speed": 20 }
        ],
        "target_latlng": (1.4680, 110.4410)
    }
]

start_coords = (1.464, 110.428) # center starting point

print("Generating road-following coordinate arrays using OSRM & RDP (epsilon=0.00005)...")

for idx, meta in enumerate(stations_meta):
    name = meta["name"]
    target_coords = meta["target_latlng"]
    print(f"Route {idx+1}: {name} -> target: {target_coords}")
    
    # Query OSRM
    routes = get_osrm_routes(start_coords, target_coords)
    time.sleep(0.5) # respect rate limit
    
    if not routes:
        print(f"  Warning: No routes found for {name}. Using fallback straight line.")
        # Fallback to straight line
        fast_pixels = [projectLatLngToPixel(start_coords[0], start_coords[1]), projectLatLngToPixel(target_coords[0], target_coords[1])]
        eco_pixels = fast_pixels
    else:
        # Route 0 (Fast Route)
        fast_geom = routes[0].get('geometry', {}).get('coordinates', [])
        fast_latlngs = [(c[1], c[0]) for c in fast_geom]
        
        # Apply RDP simplification (epsilon = 0.00005 degrees ~ 5.5 meters accuracy)
        fast_simplified = rdp(fast_latlngs, epsilon=0.00005)
        print(f"  Fast: OSRM {len(fast_geom)} nodes -> RDP {len(fast_simplified)} nodes")
        
        # Translate to pixel coordinates
        fast_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in fast_simplified]
        
        # Route 1 (Eco Route if available, else tweak fast route)
        eco_geom = routes[1].get('geometry', {}).get('coordinates', []) if len(routes) > 1 else []
        if eco_geom:
            eco_latlngs = [(c[1], c[0]) for c in eco_geom]
            eco_simplified = rdp(eco_latlngs, epsilon=0.00005)
            print(f"  Eco: OSRM {len(eco_geom)} nodes -> RDP {len(eco_simplified)} nodes")
            eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_simplified]
        else:
            # Shift slightly to simulate eco route
            eco_simplified = fast_simplified[:2] + fast_simplified[3:-1:2] + fast_simplified[-1:]
            eco_simplified = rdp(eco_simplified, epsilon=0.00005)
            print(f"  Eco (Tweaked): RDP {len(eco_simplified)} nodes")
            eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_simplified]
            
    # Add pixel arrays to metadata dict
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

# Format the new JavaScript array code block
obj_lines = []
for m in stations_meta:
    fast_pts_str = ",\n".join([f"      {{ x: {p[0]}, y: {p[1]} }}" for p in m["fast_pixels"]])
    eco_pts_str = ",\n".join([f"      {{ x: {p[0]}, y: {p[1]} }}" for p in m["eco_pixels"]])
    
    streets_json = json.dumps(m["streets"], indent=6)
    # clean JSON spacing to fit JS styling
    streets_js_str = streets_json.replace("\n", "\n  ").strip()
    
    obj_str = f"""  {{
    name: "{m["name"]}",
    distance: {m["distance"]},
    timeFast: {m["timeFast"]},
    timeEco: {m["timeEco"]},
    icon: "{m["icon"]}",
    speedLimit: {m["speedLimit"]},
    weather: "{m["weather"]}",
    charger: "{m["charger"]}",
    slots: "{m["slots"]}",
    price: "{m["price"]}",
    address: "{m["address"]}",
    saved: {"true" if m["saved"] else "false"},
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

# Replace the block
new_js_content = js_content.replace(array_block, new_array_block)

# Let's adjust interpolatePath's step count in startNavSimulation() to keep simulation smooth and fast!
# Locate where state.navPointsArray = interpolatePath(basePoints, 35);
# Change the stepsPerSegment to 8, because RDP simplified paths already have enough coordinates to curve correctly!
# 8 steps per segment is perfect to keep simulation frames around 150-200.
new_js_content = new_js_content.replace(
    "state.navPointsArray = interpolatePath(basePoints, 35);",
    "state.navPointsArray = interpolatePath(basePoints, 8);"
)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_js_content)

print("\nSuccessfully updated app.js with OSRM + RDP routes and added 2 new stations!")
