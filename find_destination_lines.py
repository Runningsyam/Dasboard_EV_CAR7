with open('app.js', 'r', encoding='utf-8') as f:
    content = f.read()

dest_names = [
    "JomCharge - Jalan Uni Academia",
    "Shell Recharge Samarahan",
    "JomCharge - UNIMAS East Gate",
    "Gentari - Samarahan Golf Club",
    "Samarahan Lake Park"
]

for name in dest_names:
    idx = content.find(f'name: "{name}"')
    if idx == -1:
        print(f"Not found: {name}")
        continue
    start_brace = content.rfind('{', 0, idx)
    brace_count = 0
    end_brace = -1
    for i in range(start_brace, len(content)):
        if content[i] == '{':
            brace_count += 1
        elif content[i] == '}':
            brace_count -= 1
            if brace_count == 0:
                end_brace = i
                break
    start_line = content[:start_brace].count('\n') + 1
    end_line = content[:end_brace].count('\n') + 1
    print(f"'{name}': lines {start_line} to {end_line}")
