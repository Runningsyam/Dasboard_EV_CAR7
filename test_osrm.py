import urllib.request
import json
import urllib.parse

# Start: [1.464, 110.428]
# End: [1.4576, 110.4236]
start_lat, start_lng = 1.464, 110.428
end_lat, end_lng = 1.4576, 110.4236

url = f"http://router.project-osrm.org/route/v1/driving/{start_lng},{start_lat};{end_lng},{end_lat}?overview=full&geometries=geojson"

headers = {
    'User-Agent': 'SmartVehicleDashboardMockup/1.0 (contact: student-project-contact@unimas.my)'
}

req = urllib.request.Request(url, headers=headers)

try:
    print("Fetching route from OSRM...")
    with urllib.request.urlopen(req, timeout=10) as response:
        result = json.loads(response.read().decode('utf-8'))
        routes = result.get('routes', [])
        if routes:
            route = routes[0]
            geometry = route.get('geometry', {})
            coordinates = geometry.get('coordinates', [])
            print(f"Success! Found route with {len(coordinates)} coordinates.")
            print("First 5 coordinates (lng, lat):")
            for c in coordinates[:5]:
                print(f"  [{c[1]}, {c[0]}]")
        else:
            print("No routes found in response.")
except Exception as e:
    print("Error fetching OSRM route:", e)
