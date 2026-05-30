import re
import json
import sys

def analyze():
    # Set stdout to UTF-8 to avoid encoding crashes
    sys.stdout.reconfigure(encoding='utf-8')
    
    with open("app.js", "r", encoding="utf-8") as f:
        content = f.read()
    
    # Locate navDestinations array
    start_match = re.search(r"const navDestinations = \[", content)
    if not start_match:
        print("Could not find const navDestinations = [")
        return
        
    start_pos = start_match.end() - 1
    # Count brackets to find the end of the array
    brace_count = 1
    pos = start_pos + 1
    while brace_count > 0 and pos < len(content):
        char = content[pos]
        if char == '[':
            brace_count += 1
        elif char == ']':
            brace_count -= 1
        pos += 1
        
    array_str = content[start_pos:pos]
    
    # Preprocess JavaScript object to Python dictionary
    # Replace true/false/null
    py_str = array_str.replace("true", "True").replace("false", "False").replace("null", "None")
    # Remove single line comments
    py_str = re.sub(r"//.*", "", py_str)
    # Quote object keys: match word characters followed by colon, but not inside strings
    # A simple way for this specific array is to match `\b(\w+)\s*:` and replace with `"\1":`
    # We must be careful not to match things like "https:" but in this data keys are simple words at start of line/whitespace.
    py_str = re.sub(r"\b([a-zA-Z_]\w*)\s*:", r'"\1":', py_str)
    
    # Clean up double quotes on already quoted keys if any
    py_str = re.sub(r'""(\w+)""', r'"\1"', py_str)
    
    output_lines = []
    try:
        destinations = eval(py_str)
        output_lines.append(f"Successfully loaded {len(destinations)} destinations.\n")
        
        for idx, dest in enumerate(destinations):
            output_lines.append(f"\nItem {idx}: {dest.get('name')}")
            output_lines.append(f"  Type: {dest.get('type')}")
            
            # Check fields
            missing_fields = []
            if 'type' not in dest:
                missing_fields.append('type')
            if 'name' not in dest:
                missing_fields.append('name')
            if 'distance' not in dest:
                missing_fields.append('distance')
            if 'address' not in dest:
                missing_fields.append('address')
            
            if dest.get('type') == 'poi':
                for fld in ['category', 'rating', 'hours', 'popularity']:
                    if fld not in dest:
                        missing_fields.append(fld)
            elif dest.get('type') == 'charger':
                for fld in ['weather', 'charger', 'slots', 'price']:
                    if fld not in dest:
                        missing_fields.append(fld)
            else:
                missing_fields.append('invalid_type')
                
            if missing_fields:
                output_lines.append(f"  Missing fields: {missing_fields}")
            else:
                output_lines.append("  All typical fields present.")
                
            # Check path points
            pts_fast = dest.get('pathPointsFast', [])
            pts_eco = dest.get('pathPointsEco', [])
            pts = dest.get('pathPoints', [])
            output_lines.append(f"  pathPointsFast length: {len(pts_fast)}")
            output_lines.append(f"  pathPointsEco length: {len(pts_eco)}")
            output_lines.append(f"  pathPoints length: {len(pts)}")
            
    except Exception as e:
        output_lines.append(f"Failed to evaluate navDestinations: {e}")
        output_lines.append("Snippet of cleaned string around error:")
        output_lines.append(py_str[:1500])
        
    with open("scratch/dest_analysis.txt", "w", encoding="utf-8") as out:
        out.write("\n".join(output_lines))
    print("Analysis finished. Written to scratch/dest_analysis.txt")

if __name__ == "__main__":
    analyze()

