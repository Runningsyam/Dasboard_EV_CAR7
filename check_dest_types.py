import re
import json

with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const navDestinations = [')
end_idx = content.find('];', start_idx)
if start_idx != -1 and end_idx != -1:
    array_text = content[start_idx:end_idx+2]
    # Let's count occurrences of "name:"
    names = re.findall(r'name:\s*"([^"]+)"', array_text)
    types = re.findall(r'type:\s*"([^"]+)"', array_text)
    print(f"Total names: {len(names)}, Total types: {len(types)}")
    if len(names) != len(types):
        print("Warning: names and types count mismatch!")
        # Let's find each item individually
        # We can find blocks between { and }
        matches = re.finditer(r'\{([^{}]+)\}', array_text)
        for idx, match in enumerate(matches):
            body = match.group(1)
            name_m = re.search(r'name:\s*"([^"]+)"', body)
            type_m = re.search(r'type:\s*"([^"]+)"', body)
            name = name_m.group(1) if name_m else "Unknown"
            type_val = type_m.group(1) if type_m else "MISSING"
            print(f"{idx}: {name} -> {type_val}")
else:
    print("Could not find navDestinations array")
