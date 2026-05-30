import re

with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const navDestinations = [')
end_idx = content.find('];', start_idx)
array_text = content[start_idx:end_idx+2]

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
    name_match = re.search(r'name:\s*"([^"]+)"', obj)
    name = name_match.group(1) if name_match else "Unknown"
    
    if "Golf Club" in name:
        fast_match = re.search(r'pathPointsFast:\s*\[([^\]]+)\]', obj)
        eco_match = re.search(r'pathPointsEco:\s*\[([^\]]+)\]', obj)
        print("Fast:")
        print(fast_match.group(1).strip() if fast_match else "None")
        print("Eco:")
        print(eco_match.group(1).strip() if eco_match else "None")
