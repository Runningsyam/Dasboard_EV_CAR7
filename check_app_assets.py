import re

with open('app.js', 'r', encoding='utf-8') as f:
    js = f.read()

# Find strings starting with './' or containing png/jpeg/jpg
pattern = r'["\'](?:\./)?([^"\']+\.(?:png|jpeg|jpg|css|js))["\']'
matches = re.findall(pattern, js)
for m in sorted(list(set(matches))):
    print("Found asset reference in app.js:", m)
