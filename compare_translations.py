import json
import os

locales = ['en', 'it', 'es', 'fr', 'de', 'ja', 'zh']
base_dir = r'c:\Users\rober\Desktop\ZiQu-Next\messages'

def get_keys(data, prefix=''):
    keys = set()
    for k, v in data.items():
        if isinstance(v, dict):
            keys.update(get_keys(v, prefix + k + '.'))
        else:
            keys.add(prefix + k)
    return keys

with open(os.path.join(base_dir, 'en.json'), 'r', encoding='utf-8') as f:
    en_keys = get_keys(json.load(f))

results = {}
for locale in locales:
    if locale == 'en': continue
    path = os.path.join(base_dir, f'{locale}.json')
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            try:
                data = json.load(f)
                locale_keys = get_keys(data)
                missing = en_keys - locale_keys
                extra = locale_keys - en_keys
                results[locale] = {
                    'missing': sorted(list(missing)),
                    'extra': sorted(list(extra))
                }
            except Exception as e:
                results[locale] = f"Error: {str(e)}"

print(json.dumps(results, indent=2))
