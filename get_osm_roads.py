import urllib.request
import json
import urllib.parse
import sys

overpass_url = "https://lz4.overpass-api.de/api/interpreter"
# Bounding box covering UNIMAS campus: [1.450, 110.420, 1.470, 110.445]
overpass_query = """[out:json];
(
  way["highway"](1.450,110.420,1.470,110.445);
);
out geom;"""

url = f"{overpass_url}?data={urllib.parse.quote(overpass_query)}"

headers = {
    'User-Agent': 'SmartVehicleDashboardMockup/1.0 (contact: student-project-contact@unimas.my)',
    'Accept': 'application/json'
}

req = urllib.request.Request(url, headers=headers)

try:
    print("Fetching roads in UNIMAS area...")
    with urllib.request.urlopen(req, timeout=20) as response:
        result = json.loads(response.read().decode('utf-8'))
        
        # Save to a file for parsing
        with open("scratch/osm_roads.json", "w", encoding="utf-8") as out:
            json.dump(result, out, indent=2)
            
        elements = result.get('elements', [])
        print(f"Success! Found {len(elements)} road elements.")
        
        # Print details about a few interesting roads with names
        named_roads = 0
        for idx, el in enumerate(elements):
            tags = el.get('tags', {})
            name = tags.get('name')
            if name:
                named_roads += 1
                geom = el.get('geometry', [])
                if named_roads <= 30: # Limit output print
                    print(f"Road: {name} (Type: {tags.get('highway')}) - {len(geom)} coords. Start: [{geom[0]['lat']}, {geom[0]['lon']}]")
        print(f"Total named roads found: {named_roads}")
            
except Exception as e:
    print(f"Error fetching data: {e}")
