with open('app.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

queries = ["filterNavSuggestions", "renderDefaultSuggestions", "selectDestination", "search", "Where to"]

for q in queries:
    print(f"--- Query: {q} ---")
    for idx, line in enumerate(lines):
        if q in line:
            print(f"Line {idx+1}: {line.strip()}")
