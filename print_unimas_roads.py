import json

with open("scratch/osm_roads.json", "r", encoding="utf-8") as f:
    data = json.load(f)

elements = data.get("elements", [])

road_names = ["Jalan Tualang", "Jalan Meranti", "Jalan Detar"]
road_data = {name: [] for name in road_names}

for el in elements:
    tags = el.get("tags", {})
    name = tags.get("name")
    if name in road_names:
        geom = el.get("geometry", [])
        coords = [(pt["lat"], pt["lon"]) for pt in geom]
        road_data[name].append((el.get("id"), coords))

for name in road_names:
    print(f"=== {name} ===")
    instances = road_data[name]
    print(f"Found {len(instances)} instances.")
    for idx, (way_id, coords) in enumerate(instances):
        print(f"  Instance {idx+1} (Way ID: {way_id}) - {len(coords)} nodes:")
        for c in coords:
            print(f"    [{c[0]}, {c[1]}]")
