import urllib.request
import urllib.parse

overpass_url = "https://lz4.overpass-api.de/api/interpreter"
overpass_query = "[out:json]; node(1.46,110.42,1.47,110.43); out;"
url = f"{overpass_url}?data={urllib.parse.quote(overpass_query)}"

req = urllib.request.Request(url)
# Custom, descriptive User-Agent identifying the project
req.add_header('User-Agent', 'SmartVehicleDashboardMockup/1.0 (contact: student-project-contact@unimas.my)')

try:
    with urllib.request.urlopen(req, timeout=10) as response:
        print("Success! Response Code:", response.getcode())
        data = response.read()
        print("Response content (first 200 chars):")
        print(data.decode('utf-8')[:200])
except urllib.error.HTTPError as e:
    print("HTTPError Code:", e.code)
    print("Headers:", e.headers)
    try:
        error_content = e.read().decode('utf-8')
        print("Error content (first 500 chars):")
        print(error_content[:500])
    except Exception as read_err:
        print("Could not read error body:", read_err)
except Exception as e:
    print("Other error:", e)
