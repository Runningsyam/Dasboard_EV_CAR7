import urllib.request
import json
import math

def projectPixelToLatLng(x, y):
    lng = 110.428 + (x - 500) * 0.00008
    lat = 1.464 - (y - 300) * 0.00008
    return lat, lng

def projectLatLngToPixel(lat, lng):
    x = (lng - 110.428) / 0.00008 + 500
    y = 300 - (lat - 1.464) / 0.00008
    return round(x), round(y)

def distance_point_to_line(point, line_start, line_end):
    y0, x0 = point
    y1, x1 = line_start
    y2, x2 = line_end
    numerator = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
    denominator = math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2)
    if denominator == 0:
        return math.sqrt((y0 - y1) ** 2 + (x0 - x1) ** 2)
    return numerator / denominator

def rdp(coords, epsilon):
    if len(coords) < 3:
        return coords
    dmax = 0.0
    index = 0
    end = len(coords) - 1
    for i in range(1, end):
        d = distance_point_to_line(coords[i], coords[0], coords[end])
        if d > dmax:
            index = i
            dmax = d
    if dmax > epsilon:
        results1 = rdp(coords[:index+1], epsilon)
        results2 = rdp(coords[index:], epsilon)
        return results1[:-1] + results2
    else:
        return [coords[0], coords[end]]

start_coords = (1.464, 110.428)
target_coords = (1.4600, 110.4308) # Shell Recharge Samarahan

url = f"http://router.project-osrm.org/route/v1/driving/{start_coords[1]},{start_coords[0]};{target_coords[1]},{target_coords[0]}?overview=full&geometries=geojson&alternatives=true"
headers = {
    'User-Agent': 'SmartVehicleDashboardMockup/3.0 (contact: student-project-contact@unimas.my)'
}
req = urllib.request.Request(url, headers=headers)
try:
    with urllib.request.urlopen(req, timeout=10) as response:
        res = json.loads(response.read().decode('utf-8'))
        routes = res.get('routes', [])
        print(f"OSRM returned {len(routes)} routes.")
        for idx, route in enumerate(routes):
            geom = route.get('geometry', {}).get('coordinates', [])
            latlngs = [(c[1], c[0]) for c in geom]
            simplified = rdp(latlngs, epsilon=0.00005)
            pixels = [projectLatLngToPixel(lat, lng) for lat, lng in simplified]
            print(f"Route {idx}: OSRM nodes={len(geom)}, RDP nodes={len(simplified)}")
            print(f"  Coordinates: {pixels}")
except Exception as e:
    print(f"Error: {e}")
