"""Draw the pixel tile backgrounds that match the profile photo.

usage: python scripts/background.py

Writes tiles-top.svg, tiles-bottom.svg and tiles-small.svg to public/bg.
"""
import random
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public" / "bg"
TILE = 32
COLORS = ["#e4502f", "#e9b44c", "#2f7f77", "#f2efe8"]
DARKS = ["#121215", "#16161a", "#1b1b20", "#212127"]


def tiles(cols, rows, seed, color_cols, tile=TILE, flip=False):
    """Return an SVG of square tiles that thin out away from one corner.

    cols (int): Tile columns.
    rows (int): Tile rows.
    seed (int): Random seed so the art is the same on every run.
    color_cols (int): Columns next to the page edge that may hold bright tiles.
    tile (int): Tile size in pixels.
    flip (bool): Put the dense corner at the bottom left instead of the top right.
    """
    rng = random.Random(seed)
    parts = []
    for row in range(rows):
        for col in range(cols):
            edge = 1 - col / cols
            down = 1 - row / rows
            if rng.random() > edge ** 1.5 * down ** 0.8 * 1.05:
                continue
            bright = col < color_cols and rng.random() < 0.42 * down
            fill = rng.choice(COLORS if bright else DARKS)
            x = col if flip else cols - 1 - col
            y = rows - 1 - row if flip else row
            parts.append(f'<path fill="{fill}" d="M{x * tile} {y * tile}h{tile}v{tile}h-{tile}z"/>')
    width, height = cols * tile, rows * tile
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" shape-rendering="crispEdges">{"".join(parts)}</svg>\n'
    )


def main():
    """Write every background file."""
    OUT.mkdir(parents=True, exist_ok=True)
    files = {
        "tiles-top.svg": tiles(14, 30, 7, 4),
        "tiles-bottom.svg": tiles(12, 18, 11, 4, flip=True),
        "tiles-small.svg": tiles(10, 16, 5, 0, tile=20),
    }
    for name, svg in files.items():
        (OUT / name).write_text(svg, encoding="utf-8", newline="\n")
        print("wrote", name, len(svg))


if __name__ == "__main__":
    main()
