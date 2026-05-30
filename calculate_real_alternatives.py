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
    # points_list is a list of (lat, lng) tuples
    coords_str = ";".join([f"{lng},{lat}" for lat, lng in points_list])
    url = f"http://router.project-osrm.org/route/v1/driving/{coords_str}?overview=full&geometries=geojson"
    headers = {
        'User-Agent': 'SmartVehicleDashboardMockup/4.0 (contact: student-project-contact@unimas.my)'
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

# Test for Shell Recharge Samarahan
start_latlng = (1.464, 110.428)
shell_latlng = (1.4600, 110.4308)
east_gate_latlng = (1.4550, 110.4430)
west_gate_latlng = (1.4644, 110.4186)

print("Querying default route...")
default_route = get_osrm_route_points([start_latlng, shell_latlng])
print(f"Default route has {len(default_route)} nodes.")

print("Querying alternative route via East Gate...")
alt_route = get_osrm_route_points([start_latlng, east_gate_latlng, shell_latlng])
print(f"Alternative route has {len(alt_route)} nodes.")

if default_route and alt_route:
    # Simplify
    def_simplified = rdp(default_route, epsilon=0.00005)
    alt_simplified = rdp(alt_route, epsilon=0.00005)
    
    def_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in def_simplified]
    alt_pixels = [projectLatLngToPixel(lat, lng) for lat, lng in alt_simplified]
    
    print("\nDefault pixels:")
    print(def_pixels)
    print("\nAlternative pixels:")
    print(alt_pixels)
