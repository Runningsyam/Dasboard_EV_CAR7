import re

def main():
    # 1. Update index.html
    with open("index.html", "r", encoding="utf-8") as f:
        html = f.read()

    # Find the nav block at the top
    nav_pattern = r'(<!-- LEFT SIDEBAR NAVIGATION: Scrollable Tab List -->\s*<nav class="settings-sidebar scrollable-tabs" id="settings-sidebar">.*?</nav>)'
    match = re.search(nav_pattern, html, flags=re.DOTALL)
    if not match:
        print("Could not find the LEFT SIDEBAR NAVIGATION block at the top of index.html")
        return

    nav_block = match.group(1)
    
    # Relabel the comment to RIGHT SIDEBAR NAVIGATION
    right_nav_block = nav_block.replace(
        "<!-- LEFT SIDEBAR NAVIGATION: Scrollable Tab List -->",
        "<!-- RIGHT SIDEBAR NAVIGATION: Scrollable Tab List -->"
    )

    # Remove the block from the top
    html_without_nav = html.replace(nav_block, "")

    # Now, find the end of the settings-main-area.
    # The panels end, then we have </div> <!-- end of last tab or settings-main-area -->
    # Let's find:
    #             </div>
    #           </div>
    #         </div>
    #       </div>
    # Let's view the end of index.html settings modal:
    # It has:
    #             </div>
    #           </div>
    #         </div>
    #       </div>
    #       
    #     </div>
    # Let's target the exact closing tag of settings-main-area:
    # We can search for the end of the settings-main-area div.
    # We saw in index.html:
    # 1575:           </div>
    # 1576:         </div>
    # 1577:         
    # 1578:       </div>
    # 1579:       
    # 1580:       
    # 1581:       
    # 1582:     
    # 1583:       
    # 1584:     </div>
    
    main_area_close = "<!-- Rear Right -->\n                <div class=\"tire-control-card\">\n                  <div class=\"tire-control-info\">\n                    <span class=\"tire-label\">Rear Right</span>\n                    <span class=\"tire-val-display\" id=\"tire-val-rr-settings\">25</span>\n                  </div>\n                  <div class=\"tire-adjust-btns\">\n                    <button class=\"tire-adjust-btn\" onclick=\"modifyTireVal('rr', -1)\">-</button>\n                    <button class=\"tire-adjust-btn\" onclick=\"modifyTireVal('rr', 1)\">+</button>\n                  </div>\n                </div>\n              </div>\n            </div>\n          </div>\n        </div>\n        \n      </div>"
    
    if main_area_close in html_without_nav:
        replacement = main_area_close + "\n      \n      " + right_nav_block
        new_html = html_without_nav.replace(main_area_close, replacement)
        print("Found exact closing marker, inserting sidebar after it")
    else:
        # Fallback: search for closing settings-main-area and settings-modal
        print("Target close tag not found exactly. Running fallback...")
        # Find </div>\n        \n      </div>\n      \n    </div>
        target_close = "</div>\n        \n      </div>\n      \n      \n      \n    \n      \n    </div>"
        if target_close in html_without_nav:
            replacement = "</div>\n        \n      </div>\n      \n      " + right_nav_block + "\n    \n      \n    </div>"
            new_html = html_without_nav.replace(target_close, replacement)
            print("Inserted via fallback 1")
        else:
            # General fallback using regex
            new_html = re.sub(
                r'(</div>\s*</div>\s*</div>\s*</div>\s*)(</div>\s*<!--\s*Volume HUD)',
                r'\1\n      ' + right_nav_block.replace('\\', '\\\\') + r'\n    \2',
                html_without_nav,
                flags=re.DOTALL
            )
            print("Inserted via fallback regex")

    with open("index.html", "w", encoding="utf-8") as f:
        f.write(new_html)
    print("Successfully relocated settings sidebar in index.html from left to right!")

    # 2. Update styles.css
    with open("styles.css", "r", encoding="utf-8") as f:
        css = f.read()

    # Revert .settings-sidebar.scrollable-tabs border rules back to right sidebar position
    old_border_rule = """  border-right: 1px solid rgba(0, 0, 0, 0.06) !important; /* separating border on right side */
  border-left: none !important;"""
    
    new_border_rule = """  border-left: 1px solid rgba(0, 0, 0, 0.06) !important; /* separating border on left side */
  border-right: none !important;"""

    if old_border_rule in css:
        css = css.replace(old_border_rule, new_border_rule)
        print("Successfully updated scrollable-tabs border in styles.css to be on the left side!")
    else:
        print("Warning: Could not find old_border_rule in styles.css")

    # Revert dark theme border overrides
    old_dark_border = """#dashboard.dark-theme .settings-sidebar.scrollable-tabs {
  background-color: #16171a !important;
  border-right-color: rgba(255, 255, 255, 0.08) !important;
  border-left: none !important;
}"""

    new_dark_border = """#dashboard.dark-theme .settings-sidebar.scrollable-tabs {
  background-color: #16171a !important;
  border-left-color: rgba(255, 255, 255, 0.08) !important;
  border-right: none !important;
}"""

    if old_dark_border in css:
        css = css.replace(old_dark_border, new_dark_border)
        print("Successfully updated dark theme scrollable-tabs border in styles.css to be on the left side!")
    else:
        print("Warning: Could not find old_dark_border in styles.css")

    with open("styles.css", "w", encoding="utf-8") as f:
        f.write(css)
    print("Done moving sidebar layout and styles to the right!")

if __name__ == "__main__":
    main()
