import re

def restore_html():
    file_path = "index.html"
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Match href="/..." where it does not start with http or //
    # href="/styles.css" -> href="./styles.css"
    # href="https://fonts..." -> ignored
    def replace_href(match):
        path = match.group(2)
        if path.startswith("http://") or path.startswith("https://") or path.startswith("//"):
            return match.group(0)
        return f'{match.group(1)}="./{path}"'

    content = re.sub(r'(href)="\/([^/][^"]*)"', replace_href, content)

    # Match src="/..."
    # src="/app.js" -> src="./app.js"
    def replace_src(match):
        path = match.group(2)
        if path.startswith("http://") or path.startswith("https://") or path.startswith("//"):
            return match.group(0)
        return f'{match.group(1)}="./{path}"'

    content = re.sub(r'(src)="\/([^/][^"]*)"', replace_src, content)

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Restored relative paths in index.html")

def restore_css():
    file_path = "styles.css"
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Match url("/...") or url('/...') or url(/...)
    # url("/Map Background.png") -> url("./Map Background.png")
    def replace_url(match):
        quote = match.group(1) or ""
        path = match.group(2)
        if path.startswith("http://") or path.startswith("https://") or path.startswith("//"):
            return match.group(0)
        return f'url({quote}./{path}{quote})'

    content = re.sub(r'url\((["\'])?\/([^/][^)"\']+)\1?\)', replace_url, content)

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Restored relative paths in styles.css")

def restore_js(file_path):
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Match JS strings like "/Album Art.png" or "/app.js"
    # Match: "..." or '...' starting with / and ending with extension
    pattern = r'(["\'])\/([^/][^"\']+\.(?:png|jpeg|jpg|css|js))\1'
    
    def replace_js_path(match):
        quote = match.group(1)
        path = match.group(2)
        print(f"Replacing JS asset string in {file_path}: {match.group(0)} -> {quote}./{path}{quote}")
        return f"{quote}./{path}{quote}"

    content = re.sub(pattern, replace_js_path, content)

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Restored relative paths in {file_path}")

def main():
    restore_html()
    restore_css()
    restore_js("app.js")
    restore_js("router.js")
    print("All relative paths restored successfully!")

if __name__ == "__main__":
    main()
