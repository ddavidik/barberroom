"""Derive a CSS SVG silhouette from border-connected black matte; keep raster unchanged."""
import struct
import zlib
import sys
from collections import deque
from pathlib import Path

prefix = sys.argv[1] if len(sys.argv) > 1 else 'filas'
source = Path(f'public/images/{prefix}-sprite.png').read_bytes()
pos = 8
compressed = bytearray()
while pos < len(source):
    length = struct.unpack('>I', source[pos:pos + 4])[0]
    kind = source[pos + 4:pos + 8]
    chunk = source[pos + 8:pos + 8 + length]
    if kind == b'IHDR':
        width, height, depth, color, _, _, interlace = struct.unpack('>IIBBBBB', chunk)
    elif kind == b'IDAT':
        compressed.extend(chunk)
    pos += length + 12
assert depth == 8 and color in (2, 6) and interlace == 0
channels = 3 if color == 2 else 4
stride = width * channels
raw = zlib.decompress(compressed)
pixels = bytearray(height * stride)
for y in range(height):
    mode = raw[y * (stride + 1)]
    for x in range(stride):
        index = y * stride + x
        left = pixels[index - channels] if x >= channels else 0
        above = pixels[index - stride] if y else 0
        corner = pixels[index - stride - channels] if y and x >= channels else 0
        if mode == 0: predictor = 0
        elif mode == 1: predictor = left
        elif mode == 2: predictor = above
        elif mode == 3: predictor = (left + above) // 2
        else:
            estimate = left + above - corner
            distances = (abs(estimate - left), abs(estimate - above), abs(estimate - corner))
            predictor = (left, above, corner)[distances.index(min(distances))]
        pixels[index] = (raw[y * (stride + 1) + 1 + x] + predictor) & 255

background = bytearray(width * height)
queue = deque()
def add(x, y):
    i = y * width + x
    if not background[i] and max(pixels[i * channels:i * channels + 3]) <= 24:
        background[i] = 1
        queue.append((x, y))
for x in range(width):
    add(x, 0)
    add(x, height - 1)
for y in range(height):
    add(0, y)
    add(width - 1, y)
while queue:
    x, y = queue.popleft()
    if x: add(x - 1, y)
    if x + 1 < width: add(x + 1, y)
    if y: add(x, y - 1)
    if y + 1 < height: add(x, y + 1)

# Fill the silhouette's interior instead of treating dark clothing as transparency.
# Below the shorts, keep each leg separate so the central gap stays transparent.
segments = []
for y in range(height):
    ranges = [(0, width)] if y < height * .67 else [(0, width // 2), (width // 2, width)]
    for lo, hi in ranges:
        visible = [x for x in range(lo, hi) if not background[y * width + x]]
        if visible:
            start, end = min(visible), max(visible) + 1
            segments.append(f'M{start} {y}h{end-start}v1H{start}z')
Path(f'public/images/{prefix}-silhouette.svg').write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}"><path fill="white" d="'+''.join(segments)+'"/></svg>')
print(f'{width}x{height}; background removed from mask: {sum(background)} pixels')
