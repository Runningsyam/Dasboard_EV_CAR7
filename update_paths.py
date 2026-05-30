import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Let's find all href="..." and src="..."
# We want to replace paths that don't start with http, https, or /
# e.g., src="./ECO ICON.png" -> src="/ECO ICON.png"
# src="fanblades.png" -> src="/fanblades.png"

def replacer(match):
    attr = match.group(1)
    path = match.group(2)
    
    # If it is a external link (http/https) or already absolute (/), keep it
    if path.startswith('http://') or path.startswith('https://') or path.startswith('/'):
        return f'{attr}="{path}"'
    
    # If it starts with ./, strip it and prepend /
    if path.startswith('./'):
        new_path = '/' + path[2:]
    else:
        new_path = '/' + path
        
    print(f"Replacing: {match.group(0)} -> {attr}=\"{new_path}\"")
    return f'{attr}="{new_path}"'

# Match href="..." or src="..."
pattern = r'(href|src)="([^"]+)"'
new_html = re.sub(pattern, replacer, html)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(new_html)

print("Done updating paths!")
