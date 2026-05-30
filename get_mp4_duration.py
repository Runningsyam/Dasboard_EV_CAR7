import struct
import os

def get_mp4_duration(file_path):
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return
        
    with open(file_path, 'rb') as f:
        while True:
            header = f.read(8)
            if len(header) < 8:
                break
            size, atom_type = struct.unpack('>I4s', header)
            if atom_type == b'moov':
                # Don't skip, go inside moov
                continue
            elif atom_type == b'mvhd':
                # Read mvhd box content
                # Version (1 byte), Flags (3 bytes)
                version_flags = f.read(4)
                version = version_flags[0]
                if version == 0:
                    # Creation time (4 bytes), Modification time (4 bytes), Timescale (4 bytes), Duration (4 bytes)
                    mvhd_data = f.read(16)
                    timescale, duration = struct.unpack('>II', mvhd_data[8:])
                else:
                    # Creation time (8 bytes), Modification time (8 bytes), Timescale (4 bytes), Duration (8 bytes)
                    mvhd_data = f.read(28)
                    timescale, duration = struct.unpack('>IQ', mvhd_data[16:])
                
                duration_seconds = duration / timescale
                print(f"Timescale: {timescale}")
                print(f"Duration: {duration} units")
                print(f"Duration (seconds): {duration_seconds}")
                print(f"Duration (formatted): {int(duration_seconds // 60)}:{int(duration_seconds % 60):02d}")
                return duration_seconds
            else:
                # Skip atom content
                if size == 1:
                    # 64-bit size
                    large_size_bytes = f.read(8)
                    size = struct.unpack('>Q', large_size_bytes)[0]
                    f.seek(size - 16, 1)
                elif size == 0:
                    # Last atom extending to EOF
                    break
                else:
                    f.seek(size - 8, 1)

if __name__ == '__main__':
    mp4_path = r"c:\Users\user\OneDrive\Desktop\Human computer interaction\CODE HCI\HOME_SCREEN_ELEMENT\All-I-Ask-Adele-Lyrics-1.mp4"
    get_mp4_duration(mp4_path)
