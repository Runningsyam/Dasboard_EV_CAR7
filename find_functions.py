import re

file_path = r"c:\Users\user\OneDrive\Desktop\Human computer interaction\CODE%20HCI\HOME_SCREEN_ELEMENT\app.js"
# Wait, let's decode the url-like spaces in path if any, but the list_dir showed it with space:
file_path = r"c:\Users\user\OneDrive\Desktop\Human computer interaction\CODE HCI\HOME_SCREEN_ELEMENT\app.js"

with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

queries = ["zoomMap", "resetMapOrientation", "zoomNavMap", "resetNavMapOrientation", "drawRouteLine", "simulateNavigation", "setDashboardTheme", "initLeafletMaps", "navSimulationTimer"]

for q in queries:
    print(f"--- Query: {q} ---")
    for idx, line in enumerate(lines):
        if q in line:
            print(f"Line {idx+1}: {line.strip()}")
