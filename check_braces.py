def check_braces(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    stack = []
    pairs = {')': '(', '}': '{', ']': '['}
    
    # We should skip contents inside comments and string literals to avoid false positives
    in_string = False
    string_char = None
    in_single_line_comment = False
    in_multi_line_comment = False
    
    i = 0
    while i < len(content):
        char = content[i]
        
        if in_single_line_comment:
            if char == '\n':
                in_single_line_comment = False
            i += 1
            continue
            
        if in_multi_line_comment:
            if char == '*' and i + 1 < len(content) and content[i+1] == '/':
                in_multi_line_comment = False
                i += 2
            else:
                i += 1
            continue
            
        if in_string:
            if char == '\\':
                # Skip escaped character
                i += 2
                continue
            if char == string_char:
                in_string = False
            i += 1
            continue
            
        # Check comments
        if char == '/' and i + 1 < len(content):
            if content[i+1] == '/':
                in_single_line_comment = True
                i += 2
                continue
            elif content[i+1] == '*':
                in_multi_line_comment = True
                i += 2
                continue
                
        # Check strings
        if char in ["'", '"', '`']:
            in_string = True
            string_char = char
            i += 1
            continue
            
        # Check brackets
        if char in '({[':
            ctx = content[max(0, i-40):i+40].replace('\n', ' ')
            stack.append((char, i, ctx))
        elif char in ')}]':
            if not stack:
                print(f"Error: Excess closing '{char}' at position {i}")
                print(f"Context: {content[max(0, i-40):i+40].replace(chr(10), ' ')}")
                return False
            top, pos, ctx = stack.pop()
            if top != pairs[char]:
                print(f"Error: Mismatched '{char}' at position {i} for '{top}' opened at {pos}")
                print(f"Opened context: {ctx}")
                print(f"Closed context: {content[max(0, i-40):i+40].replace(chr(10), ' ')}")
                return False
        i += 1
        
    if stack:
        print(f"Error: Unclosed brackets left in stack:")
        for char, pos, ctx in stack:
            print(f"Unclosed '{char}' at position {pos}. Context: {ctx}")
        return False
        
    print("Success: All braces, brackets, and parentheses are perfectly balanced!")
    return True

check_braces("./app.js")
