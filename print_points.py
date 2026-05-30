import re
import json

with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's locate the array of navDestinations
start_idx = content.find('const navDestinations = [')
end_idx = content.find('];', start_idx)
array_text = content[start_idx:end_idx+2]

# Let's extract each object in the array
# We can use regex to split objects, but let's parse using python's json or custom regex
# Let's find each object by tracking braces
braces_count = 0
current_obj = []
objects = []

for char in array_text[len('const navDestinations = '):]:
    if char == '{':
        braces_count += 1
    if braces_count > 0:
        current_obj.append(char)
    if char == '}':
        braces_count -= 1
        if braces_count == 0:
            objects.append(''.join(current_obj))
            current_obj = []

for idx, obj in enumerate(objects):
    # Get name
    name_match = re.search(r'name:\s*"([^"]+)"', obj)
    name = name_match.group(1) if name_match else "Unknown"
    
    # Get pathPointsFast
    fast_match = re.search(r'pathPointsFast:\s*\[([^\]]+)\]', obj)
    fast_points = []
    if fast_match:
        points_str = fast_match.group(1)
        # Parse points: { x: 500, y: 300 }
        pts = re.findall(r'\{\s*x:\s*(\d+),\s*y:\s*(\d+)\s*\}', points_str)
        fast_points = [(int(x), int(y)) for x, y in pts]
    
    print(f"{idx}: {name} - {len(fast_points)} points. First: {fast_points[0] if fast_points else 'None'}, Last: {fast_points[-1] if fast_points else 'None'}")
