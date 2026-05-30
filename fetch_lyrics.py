import urllib.request
import urllib.parse
import json

def fetch_synced_lyrics():
    artist = "Adele"
    track = "All I Ask"
    query = urllib.parse.urlencode({"artist_name": artist, "track_name": track})
    url = f"https://lrclib.net/api/search?{query}"
    
    print(f"Fetching from: {url}")
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            if data:
                # Find the one with synced lyrics
                for item in data:
                    if item.get("syncedLyrics"):
                        print("Found synced lyrics!")
                        print(item["syncedLyrics"])
                        with open("scratch/all_i_ask_lyrics.lrc", "w", encoding="utf-8") as f:
                            f.write(item["syncedLyrics"])
                        return
                print("No synced lyrics found in search results.")
            else:
                print("No results found.")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    fetch_synced_lyrics()
