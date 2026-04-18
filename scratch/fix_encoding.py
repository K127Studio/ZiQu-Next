
def unmojibake(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Try to encode back to ISO-8859-1 (latin1) and then decode as UTF-8
        # This often fixes UTF-8 bytes that were misread as Latin-1
        restored = content.encode('iso-8859-1').decode('utf-8')
        return restored
    except Exception as e:
        return f"Error: {e}"

paths = [
    r"c:\Users\rober\Desktop\ZiQu-Next\messages\ja.json",
    r"c:\Users\rober\Desktop\ZiQu-Next\messages\ko.json",
    r"c:\Users\rober\Desktop\ZiQu-Next\messages\zh.json"
]

for p in paths:
    result = unmojibake(p)
    print(f"--- {p} ---")
    print(result[:200]) # Print first 200 chars to check
