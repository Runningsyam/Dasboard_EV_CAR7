import re

with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find matches for name: "..." inside navDestinations list
# Let's find the navDestinations array text first
start_idx = content.find('const navDestinations = [')
end_idx = content.find('];', start_idx)
if start_idx != -1 and end_idx != -1:
    array_text = content[start_idx:end_idx+2]
    names = re.findall(r'name:\s*"([^"]+)"', array_text)
    for idx, name in enumerate(names):
        print(f"{idx}: {name}")
else:
    print("Could not find navDestinations array")
