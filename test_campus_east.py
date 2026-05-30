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

def get_osrm_route_points(points_list):
    coords_str = ";".join([f"{lng},{lat}" for lat, lng in points_list])
    url = f"http://router.project-osrm.org/route/v1/driving/{coords_str}?overview=full&geometries=geojson"
    headers = {
        'User-Agent': 'SmartVehicleDashboardMockup/5.0 (contact: student-project-contact@unimas.my)'
    }
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res = json.loads(response.read().decode('utf-8'))
            routes = res.get('routes', [])
            if routes:
                geom = routes[0].get('geometry', {}).get('coordinates', [])
                return [(c[1], c[0]) for c in geom]
    except Exception as e:
        print(f"Error fetching OSRM: {e}")
    return []

# Starting from campus east road segment
start_east = (1.46064, 110.43088) # pixels around (536, 342)
east_gate = (1.4550, 110.4430)
shell_recharge = (1.4600, 110.4308)

print("Querying route from East Campus -> East Gate -> Shell Recharge...")
route = get_osrm_route_points([start_east, east_gate, shell_recharge])
print(f"Route has {len(route)} nodes.")

if route:
    simplified = rdp(route, epsilon=0.00005)
    pixels = [projectLatLngToPixel(lat, lng) for lat, lng in simplified]
    print(f"Simplified pixels ({len(pixels)}):")
    print(pixels)
