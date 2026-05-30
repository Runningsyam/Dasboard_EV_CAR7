import json

log_path = r"C:\Users\user\.gemini\antigravity-ide\brain\6ace4902-933b-48a4-80be-3556e6ce910e\.system_generated\logs\transcript.jsonl"

with open(log_path, "r", encoding="utf-8") as f:
    for line in f:
        try:
            data = json.loads(line)
            tool_calls = data.get("tool_calls", [])
            for call in tool_calls:
                args = call.get("args", {})
                args_str = json.dumps(args)
                if "styles.css" in args_str:
                    print(f"Step {data.get('step_index')}: {call.get('name')}")
                    print("StartLine:", args.get("StartLine"), "EndLine:", args.get("EndLine"))
                    print("Description:", args.get("Description"))
                    print("-" * 50)
        except Exception as e:
            pass
