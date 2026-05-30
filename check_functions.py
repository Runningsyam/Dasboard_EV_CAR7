import re

def check():
    with open("app.js", "r", encoding="utf-8") as f:
        content = f.read()
        
    funcs_to_check = [
        "initClock",
        "initMapDrag",
        "initNavMapDrag",
        "initNavClickHandlers",
        "renderMapPins",
        "updateTirePressureUI",
        "updateGlobalBatteryUI",
        "adjustChargeLimit",
        "initNotifications",
        "renderNotificationPanelList",
        "updateNotificationBadge",
        "initControlCenter",
        "initLeafletMaps"
    ]
    
    for func in funcs_to_check:
        pattern = rf"function\s+{func}\b"
        match = re.search(pattern, content)
        if match:
            print(f"Function {func} is defined.")
        else:
            print(f"WARNING: Function {func} is NOT defined!")

if __name__ == "__main__":
    check()
