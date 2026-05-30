import urllib.request
import json
import urllib.parse

start_lat, start_lng = 1.464, 110.428
end_lat, end_lng = 1.4576, 110.4236

url = f"http://router.project-osrm.org/route/v1/driving/{start_lng},{start_lat};{end_lng},{end_lat}?overview=false&steps=true"

headers = {
    'User-Agent': 'SmartVehicleDashboardMockup/1.0 (contact: student-project-contact@unimas.my)'
}

req = urllib.request.Request(url, headers=headers)

try:
    print("Fetching route steps from OSRM...")
    with urllib.request.urlopen(req, timeout=10) as response:
        result = json.loads(response.read().decode('utf-8'))
        routes = result.get('routes', [])
        if routes:
            route = routes[0]
            legs = route.get('legs', [])
            steps = legs[0].get('steps', [])
            print(f"Success! Found {len(steps)} steps.")
            for idx, step in enumerate(steps):
                maneuver = step.get('maneuver', {})
                location = maneuver.get('location', [])
                name = step.get('name', 'Unnamed')
                m_type = maneuver.get('type', 'none')
                print(f"  Step {idx+1}: {m_type} onto {name} at [{location[1]}, {location[0]}]")
        else:
            print("No routes found in response.")
except Exception as e:
    print("Error fetching OSRM steps:", e)
