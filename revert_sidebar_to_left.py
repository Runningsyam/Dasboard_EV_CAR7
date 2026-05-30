import re

def main():
    # 1. Update index.html
    with open("index.html", "r", encoding="utf-8") as f:
        html = f.read()

    # Find the nav block at the bottom
    nav_pattern = r'(<!-- RIGHT SIDEBAR NAVIGATION: Scrollable Tab List -->\s*<nav class="settings-sidebar scrollable-tabs" id="settings-sidebar">.*?</nav>)'
    match = re.search(nav_pattern, html, flags=re.DOTALL)
    if not match:
        print("Could not find the RIGHT SIDEBAR NAVIGATION block at the bottom of index.html")
        return

    nav_block = match.group(1)
    
    # Relabel the comment to LEFT SIDEBAR NAVIGATION
    left_nav_block = nav_block.replace(
        "<!-- RIGHT SIDEBAR NAVIGATION: Scrollable Tab List -->",
        "<!-- LEFT SIDEBAR NAVIGATION: Scrollable Tab List -->"
    )

    # Remove the block from the bottom
    html_without_nav = html.replace(nav_block, "")

    # Find the start of the settings modal
    # We want to insert the nav block right after:
    # <div class="modal-window settings-modal" id="settings-modal">
    # which we saw is followed by some empty lines and then <!-- LEFT AREA: Car Graphic & Options Controls -->
    modal_start = '<div class="modal-window settings-modal" id="settings-modal">'
    
    if modal_start not in html_without_nav:
        print("Could not find settings-modal start div in index.html")
        return

    # Insert it
    replacement_str = modal_start + "\n      " + left_nav_block
    new_html = html_without_nav.replace(modal_start, replacement_str)

    with open("index.html", "w", encoding="utf-8") as f:
        f.write(new_html)
    print("Successfully relocated settings sidebar in index.html from right to left!")

    # 2. Update styles.css
    with open("styles.css", "r", encoding="utf-8") as f:
        css = f.read()

    # Revert .settings-sidebar.scrollable-tabs border rules
    old_border_rule = """  border-left: 1px solid rgba(0, 0, 0, 0.06) !important; /* separating border on left side */
  border-right: none !important;"""
    
    new_border_rule = """  border-right: 1px solid rgba(0, 0, 0, 0.06) !important; /* separating border on right side */
  border-left: none !important;"""

    if old_border_rule in css:
        css = css.replace(old_border_rule, new_border_rule)
        print("Successfully updated scrollable-tabs border in styles.css to be on the right side!")
    else:
        print("Warning: Could not find old_border_rule in styles.css")

    # Revert dark theme border overrides
    old_dark_border = """#dashboard.dark-theme .settings-sidebar.scrollable-tabs {
  background-color: #16171a !important;
  border-left-color: rgba(255, 255, 255, 0.08) !important;
  border-right: none !important;
}"""

    new_dark_border = """#dashboard.dark-theme .settings-sidebar.scrollable-tabs {
  background-color: #16171a !important;
  border-right-color: rgba(255, 255, 255, 0.08) !important;
  border-left: none !important;
}"""

    if old_dark_border in css:
        css = css.replace(old_dark_border, new_dark_border)
        print("Successfully updated dark theme scrollable-tabs border in styles.css to be on the right side!")
    else:
        print("Warning: Could not find old_dark_border in styles.css")

    with open("styles.css", "w", encoding="utf-8") as f:
        f.write(css)
    print("Done reverting sidebar layout and styles!")

if __name__ == "__main__":
    main()
