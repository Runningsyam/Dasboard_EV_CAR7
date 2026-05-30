import re

with open('styles.css', 'r', encoding='utf-8') as f:
    css = f.read()

# Find and replace relative url(...) patterns
def replacer_css(match):
    path = match.group(1).strip('"\'')
    if path.startswith('http') or path.startswith('/'):
        return match.group(0)
    if path.startswith('./'):
        new_path = '/' + path[2:]
    else:
        new_path = '/' + path
    print(f"styles.css replacement: {match.group(0)} -> url(\"{new_path}\")")
    return f'url("{new_path}")'

pattern_css = r'url\(([^)]+)\)'
css_updated = re.sub(pattern_css, replacer_css, css)

with open('styles.css', 'w', encoding='utf-8') as f:
    f.write(css_updated)

print("Done updating styles.css!")
