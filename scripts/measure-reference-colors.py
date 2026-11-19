from __future__ import annotations
import json, math, sys
from pathlib import Path
from PIL import Image

source = Path(sys.argv[1])
out = Path(sys.argv[2])
image = Image.open(source).convert('RGB')
scale = min(1.0, math.sqrt(160_000 / (image.width * image.height)))
sampled = image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))), Image.Resampling.NEAREST)
quantized = sampled.quantize(colors=8, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
counts = quantized.getcolors(sampled.width * sampled.height) or []
palette = quantized.getpalette() or []
entries = []
for count, idx in sorted(counts, reverse=True):
    rgb = palette[idx * 3:idx * 3 + 3]
    entries.append({'hex': '#%02X%02X%02X' % tuple(rgb), 'coverage': round(count / (sampled.width * sampled.height), 6), 'rgb': rgb})
def luma(rgb):
    vals = [v / 255 for v in rgb]
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in vals]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
if entries:
    entries[0]['role'] = 'largest-area background sample'
    light = max(range(1, len(entries)), key=lambda i: (luma(entries[i]['rgb']), entries[i]['coverage']), default=None)
    if light is not None:
        entries[light]['role'] = 'highest-luminance foreground sample'
    for entry in entries:
        entry.pop('rgb', None)
result = {'source': {'file': str(source.resolve()), 'width': image.width, 'height': image.height}, 'measurement': {'method': 'Pillow deterministic median-cut quantization', 'sampleWidth': sampled.width, 'sampleHeight': sampled.height, 'colors': 8, 'dither': 'none'}, 'palette': entries, 'note': 'This screenshot includes portal-video imagery. Treat the sampled palette as evidence for the media blend, not as a replacement for the committed neutral UI tokens.'}
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(result, ensure_ascii=False, indent=2))
