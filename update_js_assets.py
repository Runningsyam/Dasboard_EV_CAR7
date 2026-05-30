import re

# Update app.js
with open('app.js', 'r', encoding='utf-8') as f:
    js = f.read()

# Replace './Album Art.png' with '/Album Art.png'
# and also check other parts of app.js
def replacer_js(match):
    quote = match.group(1)
    path = match.group(2)
    if path.startswith('http') or path.startswith('/'):
        return match.group(0)
    if path.startswith('./'):
        new_path = '/' + path[2:]
    else:
        new_path = '/' + path
    print(f"app.js replacement: {match.group(0)} -> {quote}{new_path}{quote}")
    return f"{quote}{new_path}{quote}"

# Replace relative paths matching image filenames in js strings
pattern_js = r'(["\'])(\./[^"\']+\.(?:png|jpeg|jpg))(["\'])'
js_updated = re.sub(pattern_js, lambda m: replacer_js(re.match(r'(["\'])([^"\']+)(["\'])', m.group(0))), js)

with open('app.js', 'w', encoding='utf-8') as f:
    f.write(js_updated)


# Let's check router.js too
with open('router.js', 'r', encoding='utf-8') as f:
    rjs = f.read()

rjs_updated = re.sub(pattern_js, lambda m: replacer_js(re.match(r'(["\'])([^"\']+)(["\'])', m.group(0))), rjs)

with open('router.js', 'w', encoding='utf-8') as f:
    f.write(rjs_updated)

print("Done absolute-izing app.js and router.js assets!")
