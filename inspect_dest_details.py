import re

with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const navDestinations = [')
end_idx = content.find('];', start_idx)
array_text = content[start_idx:end_idx+2]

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
    type_match = re.search(r'type:\s*"([^"]+)"', obj)
    dest_type = type_match.group(1) if type_match else "None"
    print(f"Index {idx}: Name='{name}', Type='{dest_type}'")
