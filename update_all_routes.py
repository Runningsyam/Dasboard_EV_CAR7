import urllib.request
import urllib.parse
import json
import re
import sys
import time

def projectPixelToLatLng(x, y):
    lng = 110.428 + (x - 500) * 0.00008
    lat = 1.464 - (y - 300) * 0.00008
    return lat, lng

def projectLatLngToPixel(lat, lng):
    x = (lng - 110.428) / 0.00008 + 500
    y = 300 - (lat - 1.464) / 0.00008
    return round(x), round(y)

def downsample(coords, num_points=12):
    if len(coords) <= num_points:
        return coords
    indices = [int(i * (len(coords) - 1) / (num_points - 1)) for i in range(num_points)]
    return [coords[idx] for idx in indices]

def get_osrm_routes(start, end):
    # start, end are (lat, lng) tuples
    url = f"http://router.project-osrm.org/route/v1/driving/{start[1]},{start[0]};{end[1]},{end[0]}?overview=full&geometries=geojson&alternatives=true"
    headers = {
        'User-Agent': 'SmartVehicleDashboardMockup/1.0 (contact: student-project-contact@unimas.my)'
    }
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res = json.loads(response.read().decode('utf-8'))
            return res.get('routes', [])
    except Exception as e:
        print(f"Error fetching OSRM: {e}")
        return []

# Load app.js
file_path = "app.js"
with open(file_path, "r", encoding="utf-8") as f:
    js_content = f.read()

# Let's locate the navDestinations array text block
start_keyword = "const navDestinations = ["
start_idx = js_content.find(start_keyword)
end_idx = js_content.find("];", start_idx)

if start_idx == -1 or end_idx == -1:
    print("Could not locate navDestinations array in app.js")
    sys.exit(1)

array_block = js_content[start_idx:end_idx+2]

# Let's parse each destination object in the array block
braces_count = 0
current_obj = []
objects = []

for char in array_block[len(start_keyword)-1:]:
    if char == '{':
        braces_count += 1
    if braces_count > 0:
        current_obj.append(char)
    if char == '}':
        braces_count -= 1
        if braces_count == 0:
            objects.append(''.join(current_obj))
            current_obj = []

print(f"Parsed {len(objects)} destination objects.")

start_coords = (1.464, 110.428) # center / starting point

updated_objects = []

for idx, obj in enumerate(objects):
    name_match = re.search(r'name:\s*"([^"]+)"', obj)
    name = name_match.group(1) if name_match else f"Destination {idx}"
    print(f"\nProcessing: {name}")
    
    # Extract the original last point of pathPointsFast to get target coordinates
    fast_match = re.search(r'pathPointsFast:\s*\[([^\]]+)\]', obj)
    if not fast_match:
        print(f"Skipping {name}: pathPointsFast not found.")
        updated_objects.append(obj)
        continue
    
    pts = re.findall(r'\{\s*x:\s*(\d+),\s*y:\s*(\d+)\s*\}', fast_match.group(1))
    if not pts:
        print(f"Skipping {name}: No points found in pathPointsFast.")
        updated_objects.append(obj)
        continue
        
    last_pixel = (int(pts[-1][0]), int(pts[-1][1]))
    target_coords = projectPixelToLatLng(last_pixel[0], last_pixel[1])
    print(f"  Target Lat/Lng: {target_coords} derived from pixel: {last_pixel}")
    
    # Query OSRM
    routes = get_osrm_routes(start_coords, target_coords)
    # Be polite to OSRM API
    time.sleep(0.5)
    
    if not routes:
        print("  OSRM returned no routes. Skipping updates.")
        updated_objects.append(obj)
        continue
        
    # Get fast route geometry (Route 0)
    fast_geom = routes[0].get('geometry', {}).get('coordinates', [])
    fast_latlngs = [(c[1], c[0]) for c in fast_geom]
    fast_sampled = downsample(fast_latlngs, num_points=12)
    fast_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in fast_sampled]
    
    # Get eco route geometry (Route 1 if available, otherwise slightly tweak fast route)
    eco_geom = routes[1].get('geometry', {}).get('coordinates', []) if len(routes) > 1 else []
    if eco_geom:
        eco_latlngs = [(c[1], c[0]) for c in eco_geom]
        eco_sampled = downsample(eco_latlngs, num_points=12)
        eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_sampled]
    else:
        # Tweak slightly: remove some intermediate vertices to simulate a different path
        eco_sampled = fast_sampled[:2] + fast_sampled[3:-1:2] + fast_sampled[-1:]
        eco_sampled = downsample(eco_sampled, num_points=12)
        eco_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in eco_sampled]
        
    # Format points strings
    def format_pixels(pixels):
        lines = []
        for p in pixels:
            lines.append(f"      {{ x: {p[0]}, y: {p[1]} }}")
        return "[\n" + ",\n".join(lines) + "\n    ]"
        
    fast_str = format_pixels(fast_pixels)
    eco_str = format_pixels(eco_pixels)
    
    # Replace in object string
    # We replace pathPointsFast: [...], pathPointsEco: [...], pathPoints: [...]
    new_obj = obj
    
    # Replace pathPointsFast
    fast_pattern = r'pathPointsFast:\s*\[[^\]]+\]'
    new_obj = re.sub(fast_pattern, f'pathPointsFast: {fast_str}', new_obj)
    
    # Replace pathPointsEco
    eco_pattern = r'pathPointsEco:\s*\[[^\]]+\]'
    new_obj = re.sub(eco_pattern, f'pathPointsEco: {eco_str}', new_obj)
    
    # Replace pathPoints
    path_pattern = r'pathPoints:\s*\[[^\]]+\]'
    new_obj = re.sub(path_pattern, f'pathPoints: {fast_str}', new_obj)
    
    updated_objects.append(new_obj)

# Build the new array block
new_array_block = "const navDestinations = [\n" + ",\n".join(updated_objects) + "\n];"

# Replace the array block in app.js
new_js_content = js_content.replace(array_block, new_array_block)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_js_content)

print("\nSuccessfully updated all routes in app.js to follow real roads!")
