#!/usr/bin/env python3
"""
Build StoryCraft Studio's Pixel Art sprite pack:
  1. Custom ultra-low-res 8-bit classic sprites (12x16 to 16x16 grids, 2-4 flat colors)
  2. Curated CC0 16-bit RPG sprites from Tiddybub/2d-assets (0x72 DungeonTileset II)
  3. Curated CC0 pixel vehicles/chars/props from shorepine/kenney (Pixel Vehicle Pack)

Outputs:
  - public/stickers/pixel-bundle.json   { "<id>": "<svg ... shape-rendering=\"crispEdges\">...</svg>" }
  - src/data/pixelCatalog.json          [ StickerCatalogEntry, ... ]
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_BUNDLE = ROOT / "public" / "stickers" / "pixel-bundle.json"
OUT_CATALOG = ROOT / "src" / "data" / "pixelCatalog.json"

# ---------------------------------------------------------------------------
# SVG helper: horizontal run-length merged crisp pixel rects
# ---------------------------------------------------------------------------

def grid_to_svg(
    rows: List[List[Optional[str]]],
    trim: bool = True,
    pad: int = 0,
) -> str:
    h = len(rows)
    w = max((len(r) for r in rows), default=0)
    if h == 0 or w == 0:
        raise ValueError("Empty pixel grid")

    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y, row in enumerate(rows):
        for x, col in enumerate(row):
            if col is not None:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y

    if max_x < min_x:
        raise ValueError("All-transparent pixel grid")

    if trim:
        cropped = [
            row[min_x : max_x + 1] if len(row) > max_x else row[min_x:] + [None] * (max_x + 1 - len(row))
            for row in rows[min_y : max_y + 1]
        ]
    else:
        cropped = [row + [None] * (w - len(row)) for row in rows]

    ch = len(cropped)
    cw = len(cropped[0])
    vw = cw + pad * 2
    vh = ch + pad * 2

    # Group horizontal runs by color to shrink SVG size dramatically
    by_color: Dict[str, List[Tuple[int, int, int]]] = {}
    for y, row in enumerate(cropped):
        x = 0
        while x < cw:
            col = row[x]
            if col is None:
                x += 1
                continue
            run_start = x
            while x < cw and row[x] == col:
                x += 1
            run_len = x - run_start
            by_color.setdefault(col.upper(), []).append((run_start + pad, y + pad, run_len))

    parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw} {vh}" shape-rendering="crispEdges">'
    ]
    # Emit dominant colors first so color extractor shows main body colors first
    for color, rects in sorted(by_color.items(), key=lambda kv: -sum(r[2] for r in kv[1])):
        rects_str = "".join(
            f'<rect x="{x}" y="{y}" width="{rl}" height="1"/>' for (x, y, rl) in rects
        )
        parts.append(f'<g fill="{color}">{rects_str}</g>')
    parts.append("</svg>")
    return "".join(parts)


def ascii_to_svg(art: List[str], palette: Dict[str, str]) -> str:
    rows: List[List[Optional[str]]] = []
    for line in art:
        row: List[Optional[str]] = []
        for ch in line:
            if ch in (".", " "):
                row.append(None)
            else:
                if ch not in palette:
                    raise ValueError(f"Unknown palette char {ch!r} in line {line!r}")
                row.append(palette[ch].upper())
        rows.append(row)
    return grid_to_svg(rows, trim=True, pad=0)


def png_to_svg(path: Path, max_dim: int = 32) -> Optional[str]:
    img = Image.open(path).convert("RGBA")
    w, h = img.size
    if w > max_dim or h > max_dim:
        # Keep crisp nearest-neighbor downscale only if unusually large
        scale = max_dim / max(w, h)
        nw = max(1, round(w * scale))
        nh = max(1, round(h * scale))
        img = img.resize((nw, nh), Image.NEAREST)
        w, h = img.size

    px = img.load()
    rows: List[List[Optional[str]]] = []
    has_pixel = False
    for y in range(h):
        row: List[Optional[str]] = []
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128:
                row.append(None)
            else:
                has_pixel = True
                row.append(f"#{r:02X}{g:02X}{b:02X}")
        rows.append(row)

    if not has_pixel:
        return None
    return grid_to_svg(rows, trim=True, pad=0)


# ---------------------------------------------------------------------------
# 1. Custom Ultra-Low-Res 8-Bit Classic Pack (inspired by Atari/NES RPGs)
# ---------------------------------------------------------------------------

def custom_8bit_sprites() -> List[Tuple[str, str, str, str, List[str], str]]:
    """Return (id, name, category, subcategory, tags, svg_markup)."""
    specs: List[dict] = [
        # --- Classic RPG Heroes & Villains (12x16 bold flat style) ---
        {
            "id": "px8-horned-knight",
            "name": "8-Bit Horned Knight",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["knight", "warrior", "horn", "sword", "shield", "rpg", "hero", "armor"],
            "pal": {"W": "#FFFFFF", "R": "#DC2626", "K": "#1E293B"},
            "art": [
                "..R....R..R.",
                "..RRRRRR..R.",
                "..RKRRKR..R.",
                "..RKRRKR..R.",
                "..RRRRRR..R.",
                ".WWWWWWWWWWR",
                "RWWWWWWWWWWR",
                "RRWWWWWWWWW.",
                "RRWWWWWW..R.",
                "RR.WWWW...R.",
                ".R.WW.WW....",
                "...WW.WW....",
                "...WW.WW....",
                "...WW..W....",
            ],
        },
        {
            "id": "px8-purple-bishop",
            "name": "8-Bit Purple Bishop",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["bishop", "cleric", "wizard", "mage", "staff", "purple", "rpg", "magic"],
            "pal": {"P": "#9333EA", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                ".........W..",
                "........WWW.",
                "...PP....W..",
                "..PWWP...W..",
                "..PWWP...W..",
                ".PPPPPP..W..",
                ".WWWWWW..W..",
                ".WKWWKW..W..",
                ".WWWWWW..W..",
                "..PPPP...W..",
                ".PPPPPP..W..",
                "WPPPPPPW.W..",
                "WPPPPPPW.W..",
                ".PPPPPP..W..",
                ".PP..PP..W..",
                ".PP..PP..W..",
            ],
        },
        {
            "id": "px8-forest-elf",
            "name": "8-Bit Forest Elf",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["elf", "archer", "fairy", "green", "red", "rpg", "fantasy", "forest"],
            "pal": {"G": "#65A30D", "R": "#DC2626", "K": "#14532D"},
            "art": [
                "...RRRRR....",
                "..RRRRRRR...",
                "GGGKGGGKGGG.",
                ".GG.GGG.GG..",
                "..GGRRRGG...",
                "...RRRRR....",
                "..GG.R.GG...",
                ".GG.RRR.GG..",
                ".G.RRRRR.G..",
                "...RR.RR....",
                "...GG.GG....",
                "...GG..GG...",
                "...RR..RR...",
                "...RR..RR...",
            ],
        },
        {
            "id": "px8-blue-wizard",
            "name": "8-Bit Blue Wizard",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["wizard", "mage", "hat", "blue", "beard", "magic", "rpg", "sorcerer"],
            "pal": {"B": "#3B82F6", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "...BBBB.....",
                "...BBBB.....",
                "...BBBB.....",
                ".BBBBBBBB...",
                "..WWWWWW....",
                "..WKWWKW....",
                "..WWWWWW....",
                "...WWWW.....",
                "..BBBBBB....",
                "WBBBBBBBBW..",
                "WBBBBBBBBW..",
                ".BBBBBBBB...",
                ".BBBBBBBB...",
                "..BB..BB....",
                "..WW..WW....",
            ],
        },
        {
            "id": "px8-snow-robot",
            "name": "8-Bit Snow Robot",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["robot", "bot", "snow", "cute", "blue", "white", "sci-fi", "rpg"],
            "pal": {"W": "#FFFFFF", "B": "#3B82F6", "K": "#1E293B"},
            "art": [
                "..BBBBBB....",
                ".BBBBBBBB...",
                "..WWWWWW....",
                "..WKWWKW....",
                "..WKKKKW....",
                "..WWWWWW....",
                ".WWBWWWWWW..",
                ".WWWWWWBWW..",
                ".WWWWWWBWW..",
                ".WWWWWWWW...",
                "..WW..WW....",
                "..WW..WW....",
                "..BB..BB....",
            ],
        },
        {
            "id": "px8-gold-villager",
            "name": "8-Bit Gold Villager",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["villager", "hero", "monk", "gold", "red", "person", "rpg"],
            "pal": {"Y": "#FACC15", "R": "#DC2626", "K": "#1E293B"},
            "art": [
                "...YYYY.....",
                "..YYYYYY....",
                "..YKYYKY....",
                "..YKKKKY....",
                "..YYYYYY....",
                "...RRRR.....",
                ".RRRRRRRR...",
                ".RRRRRRRR...",
                ".YRRRRRRY...",
                "..RRRRRR....",
                "..YY..YY....",
                "..YY..YY....",
                "..YY..YY....",
            ],
        },
        {
            "id": "px8-hammer-berserker",
            "name": "8-Bit Hammer Hero",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["berserker", "hammer", "warrior", "knight", "axe", "strong", "rpg"],
            "pal": {"W": "#FFFFFF", "R": "#DC2626", "K": "#1E293B"},
            "art": [
                "RRR.RRRR.RRR",
                "RRR.RKRR.RRR",
                ".R.WRKRRW.R.",
                ".RWWWWWWWWR.",
                ".RWWWWWWWWR.",
                "..WWWWWWWW..",
                "..WWWWWWWW..",
                "..WWW..WWW..",
                "..WWW..WW...",
                "..WW...WW...",
                "..WW........",
            ],
        },
        {
            "id": "px8-goblin-scout",
            "name": "8-Bit Goblin Scout",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["goblin", "orc", "monster", "yellow", "green", "rpg", "villain"],
            "pal": {"Y": "#EAB308", "G": "#65A30D", "K": "#1E293B"},
            "art": [
                "..YYYYYY....",
                "G.YGGGGY.G..",
                "GGYGKKGYGG..",
                "..YGGGGY....",
                "...YYYY.....",
                "..GYYYYG....",
                ".GGYYYYGG...",
                "..GYYYYG....",
                "..YYYYYY....",
                "..YY..YY....",
                "..GG..YY....",
                "..GG..GG....",
            ],
        },
        {
            "id": "px8-trench-spy",
            "name": "8-Bit Detective",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["detective", "spy", "hat", "coat", "purple", "mystery", "noir", "rpg"],
            "pal": {"P": "#9333EA", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "..PPPP......",
                "..PPPP......",
                "..PPPP......",
                ".PPPPPP.....",
                "..PKPKP.....",
                "..PPPPP.....",
                "..PPPPP..W..",
                ".PPPPPPPPW..",
                "WPPWWWWWPPW.",
                ".PPPPPPP.W..",
                ".PPPPPP.....",
                "..PP.PP.....",
                "..WW.WW.....",
            ],
        },
        {
            "id": "px8-shadow-rogue",
            "name": "8-Bit Shadow Rogue",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["rogue", "thief", "assassin", "dagger", "purple", "hat", "rpg"],
            "pal": {"P": "#9333EA", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "..PPPP...W..",
                "..PPPP...W..",
                "..PPPP...W..",
                ".PPPPPP..W..",
                "..PKPKP..W..",
                "..PPPPP..W..",
                "..PPPPPPWWW.",
                "..PPPPPP.W..",
                "..PPPPP.....",
                "..PPPPP.....",
                "..PP.PP.....",
                "..WW.WW.....",
            ],
        },
        {
            "id": "px8-red-adventurer",
            "name": "8-Bit Red Heroine",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["girl", "heroine", "red", "dress", "adventurer", "person", "rpg"],
            "pal": {"R": "#DC2626", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "...RRRR.....",
                "..RRRRRR....",
                "..RRWKKR....",
                "..RRWWWR....",
                "..RRWRRR....",
                ".WWRRRWW....",
                "W..RRRR..W..",
                "...RRRR.....",
                "...RRRR.....",
                "...W..W.....",
                "...W..W.....",
                "...R..R.....",
                "...R..R.....",
            ],
        },
        {
            "id": "px8-mech-knight",
            "name": "8-Bit Mech Knight",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["mech", "robot", "armor", "copter", "red", "white", "sci-fi", "rpg"],
            "pal": {"W": "#FFFFFF", "R": "#DC2626", "K": "#1E293B"},
            "art": [
                ".WWWWWWWWW..",
                ".....R......",
                "....RRR.....",
                "...RRRRR....",
                "..WWWWWWW...",
                ".WWKWWWKWW..",
                ".WWRRRRRWW..",
                "WWRKRKRKRWW.",
                ".WWRRRRRWW..",
                ".WWWWWWWWW..",
                ".RRRRRRRRR..",
                ".RWWWRWWWR..",
                ".RWRWRWRWR..",
                ".WWWRRWWWW..",
                ".RR.....RR..",
            ],
        },
        {
            "id": "px8-golden-healer",
            "name": "8-Bit Golden Healer",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["healer", "cleric", "shepherd", "staff", "gold", "white", "rpg"],
            "pal": {"W": "#FFFFFF", "Y": "#FACC15", "K": "#1E293B"},
            "art": [
                "...YYYY..YYY",
                "..YYYYYY.Y.Y",
                "..YKYYKY...Y",
                "..YKKKKY...Y",
                "..YYYYYY...Y",
                ".WWWWWWWW..Y",
                "YWWWWWWWWY.Y",
                "YWWWWWWWWY.Y",
                ".WWWWWWWW..Y",
                ".WWWWWWWW..Y",
                ".WW.WW.WW..Y",
                ".WW....WW..Y",
            ],
        },
        {
            "id": "px8-frost-warrior",
            "name": "8-Bit Frost Warrior",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["frost", "ice", "blue", "mace", "viking", "warrior", "rpg"],
            "pal": {"B": "#3B82F6", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "....W..W....",
                ".W..W..W..W.",
                "WWW.WWWW.WWW",
                ".W.BKKKKB.W.",
                ".W.BKWWKB.W.",
                ".BBBBBBBBBW.",
                ".WBBBBBBBBW.",
                "..BBBBBBBB..",
                "..BBB..BBB..",
                "..BBB..BB...",
                "..BB...BB...",
            ],
        },
        {
            "id": "px8-green-paladin",
            "name": "8-Bit Green Paladin",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["paladin", "bug", "knight", "green", "sword", "shield", "rpg"],
            "pal": {"G": "#65A30D", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "....G..G....",
                "....G..G....",
                "W...GGGG....",
                "W..GKGGKG...",
                "W...GGGG....",
                "W.WWWWWW.GG.",
                "W.WWWWWWGGGG",
                "GGWWWWWGGGGG",
                "W.WWWWWGGGGG",
                "W..WWWW.GGGG",
                "...WW.W..GG.",
                "...WW.W.....",
            ],
        },
        {
            "id": "px8-blonde-princess",
            "name": "8-Bit Princess",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["princess", "royal", "gold", "blonde", "heroine", "girl", "rpg"],
            "pal": {"Y": "#FACC15", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "...YYYY.....",
                "..YYYYYY....",
                "..YYKWWY....",
                "..YYWWKY....",
                "..YWWWWYY...",
                ".W.YYYY.W...",
                "W..YYYY..W..",
                "...YYYY.....",
                "...W..W.....",
                "...Y..Y.....",
                "...Y..Y.....",
            ],
        },
        {
            "id": "px8-viking",
            "name": "8-Bit Viking",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["viking", "axe", "beard", "helmet", "orange", "warrior", "rpg"],
            "pal": {"O": "#F97316", "W": "#FFFFFF", "G": "#94A3B8", "K": "#1E293B"},
            "art": [
                ".W..GGGG..W.",
                ".WWGGGGGGWW.",
                "..GWWWWWWG..",
                "..WKWWWWKW..",
                "..OOOOOOOO..",
                "..OOOOOOOO..",
                ".WWOOOOOOWW.",
                ".GOOOOOOOOG.",
                "GG.OOOOOO...",
                "...OO..OO...",
                "...KK..KK...",
            ],
        },
        {
            "id": "px8-ninja",
            "name": "8-Bit Ninja",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["ninja", "stealth", "sword", "red", "black", "action", "rpg"],
            "pal": {"K": "#1E293B", "R": "#EF4444", "W": "#FDE68A", "G": "#CBD5E1"},
            "art": [
                "..KKKKKK....",
                ".KKKKKKKK...",
                ".RRRRRRRRRR.",
                ".KKWWWWKK.R.",
                ".KKKWWKKK...",
                ".KKKKKKKK.G.",
                "WKKKKKKKKGG.",
                "..KKKKKK.G..",
                "..KK..KK.G..",
                "..KK..KK....",
                "..RR..RR....",
            ],
        },
        {
            "id": "px8-pirate",
            "name": "8-Bit Pirate",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["pirate", "captain", "hat", "sword", "ocean", "adventure", "rpg"],
            "pal": {"K": "#1E293B", "W": "#FFFFFF", "R": "#DC2626", "Y": "#FACC15", "S": "#FCD34D"},
            "art": [
                "...KKKKKK...",
                ".KKKWKKWKKK.",
                "KKKKKKKKKKKK",
                "..SSKSSSS...",
                "..SSSSSSS...",
                "..RRRRRRR...",
                ".WWRRRRRWW..",
                "..KKKKKKK...",
                "..KK.KK.K...",
                "..KK..W.....",
                "..RR..W.....",
            ],
        },
        {
            "id": "px8-space-ranger",
            "name": "8-Bit Space Ranger",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["astronaut", "space", "ranger", "sci-fi", "laser", "cyan", "hero"],
            "pal": {"W": "#FFFFFF", "C": "#06B6D4", "B": "#1D4ED8", "O": "#F97316"},
            "art": [
                "..WWWWWW....",
                ".WWCCCCWW...",
                ".WCCCCCCW...",
                ".WWCCCCWW...",
                "..WWWWWW....",
                ".BWWWWWBB...",
                ".WWWOOWWW.O.",
                "..WWWWWW..O.",
                "..WW..WW....",
                "..WW..WW....",
                "..BB..BB....",
            ],
        },
        {
            "id": "px8-bard",
            "name": "8-Bit Pixel Bard",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["bard", "music", "lute", "hat", "feather", "green", "rpg"],
            "pal": {"G": "#16A34A", "R": "#EF4444", "Y": "#FACC15", "S": "#FDE68A", "B": "#92400E", "K": "#1E293B"},
            "art": [
                ".......R....",
                "..GGGGGRR...",
                ".GGGGGGGG...",
                "..SSSSSS....",
                "..SKSSKS....",
                "..GGGGGG..B.",
                ".SGGYYGGGBB.",
                "..GGGGGBBY..",
                "..GG..GG.B..",
                "..BB..BB....",
            ],
        },
        {
            "id": "px8-vampire",
            "name": "8-Bit Vampire",
            "category": "characters",
            "sub": "8-Bit RPG",
            "tags": ["vampire", "dracula", "cape", "spooky", "halloween", "monster", "rpg"],
            "pal": {"K": "#1E293B", "R": "#DC2626", "W": "#F8FAFC", "P": "#6D28D9"},
            "art": [
                "..KKKKKK....",
                ".KKKKKKKK...",
                "KKWWWWWWKK..",
                "KKWKWWKWKK..",
                "KKWRWWRWKK..",
                ".RRRRRRRR...",
                "KKPPPPPPKK..",
                "KKPPPPPPKK..",
                "KK.PPPP.KK..",
                "...KK.KK....",
                "...RR.RR....",
            ],
        },
        # --- 8-Bit Animals & Monsters ---
        {
            "id": "px8-dragon",
            "name": "8-Bit Red Dragon",
            "category": "animals",
            "sub": "8-Bit Monsters",
            "tags": ["dragon", "fire", "monster", "boss", "wings", "fantasy", "rpg"],
            "pal": {"R": "#EF4444", "D": "#991B1B", "Y": "#FACC15", "W": "#FFFFFF", "K": "#1E293B"},
            "art": [
                "Y.....RR..D.",
                "YR...RRRRDD.",
                ".RR.RWRKRRR.",
                "..RRRRRRRRD.",
                "DD.YYYYRR.D.",
                "DDRRRRRRR...",
                ".RRRRYYRR...",
                ".DRR.RR.R...",
                "..R..R..R...",
                "..Y..Y..Y...",
            ],
        },
        {
            "id": "px8-slime",
            "name": "8-Bit Slime Buddy",
            "category": "animals",
            "sub": "8-Bit Monsters",
            "tags": ["slime", "blob", "cute", "monster", "cyan", "rpg"],
            "pal": {"C": "#22D3EE", "B": "#0284C7", "W": "#FFFFFF", "K": "#0F172A"},
            "art": [
                "....CCCC....",
                "..CCWCCCCC..",
                ".CCWCCCCCCC.",
                ".CCKCCCCKCC.",
                "CCCCCCCCCCCC",
                "CCBBBBBBBBCC",
                "BCCCCCCCCCCB",
                ".BBBBBBBBBB.",
            ],
        },
        {
            "id": "px8-ghost",
            "name": "8-Bit Ghost",
            "category": "animals",
            "sub": "8-Bit Monsters",
            "tags": ["ghost", "spooky", "halloween", "boo", "white", "monster", "rpg"],
            "pal": {"W": "#FFFFFF", "C": "#BAE6FD", "K": "#0F172A"},
            "art": [
                "..WWWWWW....",
                ".WWWWWWWW...",
                ".WWKWWKWW...",
                ".WWWWWWWW...",
                ".WWWKKWWW...",
                "WWWWWWWWWW..",
                "WCCCCCCCCW..",
                "W.WW..WW.W..",
            ],
        },
        {
            "id": "px8-skeleton-king",
            "name": "8-Bit Skeleton King",
            "category": "animals",
            "sub": "8-Bit Monsters",
            "tags": ["skeleton", "skull", "king", "crown", "spooky", "monster", "rpg"],
            "pal": {"W": "#FFFFFF", "Y": "#FACC15", "K": "#1E293B", "R": "#DC2626"},
            "art": [
                "..Y.YY.Y....",
                "..YYYYYY....",
                "..WWWWWW....",
                "..WKWWKW....",
                "...WWWW.....",
                "..WKKKKW....",
                ".R.WWWW.R...",
                "RRWWWWWWWR..",
                "R.WWWWWW.R..",
                "...W..W.....",
                "...W..W.....",
            ],
        },
        {
            "id": "px8-bat",
            "name": "8-Bit Cave Bat",
            "category": "animals",
            "sub": "8-Bit Monsters",
            "tags": ["bat", "cave", "night", "wings", "spooky", "animal", "rpg"],
            "pal": {"P": "#4C1D95", "L": "#7C3AED", "Y": "#FACC15"},
            "art": [
                "P...P..P...P",
                "PP..PPPP..PP",
                "PPPLPYPYLPPP",
                "PPPPPPPPPPPP",
                ".PP.PPPP.PP.",
                "....P..P....",
            ],
        },
        {
            "id": "px8-owl",
            "name": "8-Bit Forest Owl",
            "category": "animals",
            "sub": "8-Bit Animals",
            "tags": ["owl", "bird", "night", "forest", "wise", "animal"],
            "pal": {"B": "#92400E", "L": "#D97706", "W": "#FEF3C7", "Y": "#FACC15", "K": "#1E293B"},
            "art": [
                ".B......B...",
                ".BBBBBBBB...",
                "BWWKBBKWWB..",
                "BWWYBBYWWB..",
                "BLLLLLLLLB..",
                ".BWWWWWWB...",
                ".BWWLLWWB...",
                "..BBBBBB....",
                "..Y....Y....",
            ],
        },
        {
            "id": "px8-cat",
            "name": "8-Bit Pixel Cat",
            "category": "animals",
            "sub": "8-Bit Animals",
            "tags": ["cat", "kitty", "pet", "cute", "orange", "animal"],
            "pal": {"O": "#F97316", "C": "#FED7AA", "K": "#1E293B", "P": "#F472B6"},
            "art": [
                ".O....O...O.",
                ".OO..OO...O.",
                ".OOOOOO...O.",
                ".OKOKOO...O.",
                ".OOPOOO..OO.",
                "..OOOOOOOO..",
                "..OCCCCCCO..",
                "..OO....OO..",
            ],
        },
        {
            "id": "px8-corgi",
            "name": "8-Bit Corgi Dog",
            "category": "animals",
            "sub": "8-Bit Animals",
            "tags": ["dog", "puppy", "corgi", "pet", "cute", "animal"],
            "pal": {"O": "#EA580C", "W": "#FFFFFF", "K": "#1E293B", "P": "#FB7185"},
            "art": [
                ".O...O......",
                ".OO.OO......",
                ".OOWOO......",
                ".OKWKO......",
                ".OWKWO......",
                "..OWWWOOOOO.",
                "..OWWWWWOOO.",
                "..OOW...OOO.",
                "...W.....W..",
            ],
        },
        {
            "id": "px8-frog",
            "name": "8-Bit Green Frog",
            "category": "animals",
            "sub": "8-Bit Animals",
            "tags": ["frog", "toad", "pond", "green", "cute", "animal"],
            "pal": {"G": "#22C55E", "D": "#15803D", "Y": "#FEF08A", "K": "#0F172A"},
            "art": [
                "..GG..GG....",
                ".GWKGGKWG...".replace("W", "Y"),
                ".GGGGGGGG...",
                ".GDGGGGDG...",
                "GGYYYYYYGG..",
                "GGDDDDDDGG..",
                ".GG....GG...",
            ],
        },
        {
            "id": "px8-mushroom",
            "name": "8-Bit Mushroom Buddy",
            "category": "nature",
            "sub": "8-Bit Nature",
            "tags": ["mushroom", "toadstool", "forest", "nature", "cute", "rpg"],
            "pal": {"R": "#EF4444", "W": "#FFFFFF", "C": "#FEF3C7", "K": "#1E293B"},
            "art": [
                "...RRRRRR...",
                ".RRWWRRWWRR.",
                "RRRRRRRRRRRR",
                "RRWWRRRRRWRR",
                "RRRRRRRRRRRR",
                "..CCCCCCCC..",
                "..CKCCCCKC..",
                "..CCCCCCCC..",
                "...CCCCCC...",
            ],
        },
        # --- 8-Bit Buildings, Vehicles & Props ---
        {
            "id": "px8-castle",
            "name": "8-Bit Pixel Castle",
            "category": "buildings",
            "sub": "8-Bit Buildings",
            "tags": ["castle", "fortress", "tower", "kingdom", "fantasy", "rpg"],
            "pal": {"G": "#94A3B8", "D": "#475569", "R": "#DC2626", "Y": "#FACC15", "K": "#1E293B"},
            "art": [
                "R.....Y.....",
                "RR...RRR....",
                "G.G.G.G.G.G.",
                "GGGGGGGGGGGG",
                "GDDGGGGGGDDG",
                "GGGGGGGGGGGG",
                "GGGDKKKKDGGG",
                "GGGGKYYKGGGG",
                "GGGGKKKKGGGG",
                "GGGGKKKKGGGG",
            ],
        },
        {
            "id": "px8-pine-tree",
            "name": "8-Bit Pine Tree",
            "category": "nature",
            "sub": "8-Bit Nature",
            "tags": ["tree", "pine", "forest", "woods", "nature", "green"],
            "pal": {"G": "#16A34A", "D": "#14532D", "L": "#4ADE80", "B": "#78350F"},
            "art": [
                ".....L......",
                "....GGG.....",
                "...GGGGG....",
                "..DGGGGGD...",
                "...LGGGL....",
                "..GGGGGGG...",
                ".DGGGGGGGD..",
                "GGGLGGGLGGG.",
                "DDDDDDDDDDD.",
                "....BBB.....",
                "....BBB.....",
            ],
        },
        {
            "id": "px8-rocket",
            "name": "8-Bit Rocket Ship",
            "category": "vehicles",
            "sub": "8-Bit Vehicles",
            "tags": ["rocket", "spaceship", "space", "sci-fi", "launch", "vehicle"],
            "pal": {"W": "#FFFFFF", "R": "#EF4444", "C": "#38BDF8", "Y": "#FACC15", "O": "#F97316"},
            "art": [
                "....R.......",
                "...RRR......",
                "...WWW......",
                "..WWCWW.....",
                "..WCCCW.....",
                "..WWCWW.....",
                "..WWWWW.....",
                ".RWWWWWR....",
                "RRWWWWWRR...",
                ".R.OYO.R....",
                "...OYO......",
                "....Y.......",
            ],
        },
        {
            "id": "px8-sword",
            "name": "8-Bit Hero Sword",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["sword", "blade", "weapon", "hero", "rpg", "knight"],
            "pal": {"C": "#E2E8F0", "S": "#94A3B8", "Y": "#FACC15", "B": "#92400E"},
            "art": [
                ".........CC.",
                "........CCS.",
                ".......CCS..",
                "......CCS...",
                ".Y...CCS....",
                "..Y.CCS.....",
                "...YCS......",
                "..B.Y.......",
                ".B...Y......",
                "Y...........",
            ],
        },
        {
            "id": "px8-shield",
            "name": "8-Bit Knight Shield",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["shield", "armor", "guard", "knight", "rpg"],
            "pal": {"B": "#2563EB", "Y": "#FACC15", "W": "#FFFFFF", "D": "#1E3A8A"},
            "art": [
                ".YYYYYYYY...",
                "YBBBBBBBBY..",
                "YBBBWBBBBY..",
                "YBBWWBBBBY..",
                "YBBBBBBBBY..",
                "YDDBBBBDDY..",
                ".YDDDDDDY...",
                "..YDDDDY....",
                "...YYYY.....",
            ],
        },
        {
            "id": "px8-treasure-chest",
            "name": "8-Bit Treasure Chest",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["treasure", "chest", "gold", "loot", "box", "rpg"],
            "pal": {"B": "#92400E", "D": "#451A03", "Y": "#FACC15", "W": "#FEF08A"},
            "art": [
                ".YYYYYYYYYY.",
                "YBBBBBBBBBBY",
                "YBBBBBBBBBBY",
                "YYYYYWWYYYYY",
                "YDDDDWWDDDDY",
                "YBBBBYYBBBBY",
                "YBBBBBBBBBBY",
                ".YYYYYYYYYY.",
            ],
        },
        {
            "id": "px8-magic-potion",
            "name": "8-Bit Magic Potion",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["potion", "flask", "magic", "heal", "bottle", "rpg"],
            "pal": {"B": "#92400E", "W": "#E2E8F0", "R": "#EC4899", "L": "#F9A8D4"},
            "art": [
                "...BBBB.....",
                "...WWWW.....",
                "....WW......",
                "...WLLW.....",
                "..WRRRRW....",
                ".WRRLLRRW...",
                ".WRRRRRRW...",
                ".WRRRRRRW...",
                "..WWWWWW....",
            ],
        },
        {
            "id": "px8-crown",
            "name": "8-Bit Royal Crown",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["crown", "king", "queen", "gold", "royal", "rpg"],
            "pal": {"Y": "#FACC15", "O": "#D97706", "R": "#EF4444", "C": "#38BDF8"},
            "art": [
                "Y...Y..Y...Y",
                "YY..YY.YY.YY",
                "YYY.YYYY.YYY",
                "YRYYYYCYYRYY",
                "YYYYYYYYYYYY",
                "OOOOOOOOOOOO",
            ],
        },
        {
            "id": "px8-campfire",
            "name": "8-Bit Campfire",
            "category": "items",
            "sub": "8-Bit Items",
            "tags": ["fire", "campfire", "camp", "warm", "wood", "nature", "rpg"],
            "pal": {"Y": "#FACC15", "O": "#F97316", "R": "#DC2626", "B": "#78350F"},
            "art": [
                "....R.......",
                "...ROR..R...",
                "..ROYYRRR...",
                "..OYYYYYO...",
                ".ROYYYYYOR..",
                ".RRROOORRR..",
                "BBBB...BBBB.",
                "..BBBBBBB...",
            ],
        },
        {
            "id": "px8-heart",
            "name": "8-Bit Pixel Heart",
            "category": "arrows-shapes",
            "sub": "8-Bit Icons",
            "tags": ["heart", "love", "life", "hp", "health", "rpg", "red"],
            "pal": {"R": "#EF4444", "D": "#991B1B", "W": "#FFFFFF"},
            "art": [
                ".RRR...RRR..",
                "RRWRR.RRRRR.",
                "RWWRRRRRRRR.",
                "RRRRRRRRRRR.",
                ".RRRRRRRRR..",
                "..RRRRRRR...",
                "...RRRRD....",
                "....DDD.....",
            ],
        },
        {
            "id": "px8-star",
            "name": "8-Bit Power Star",
            "category": "arrows-shapes",
            "sub": "8-Bit Icons",
            "tags": ["star", "gold", "power", "magic", "sparkle", "rpg"],
            "pal": {"Y": "#FACC15", "O": "#F59E0B", "W": "#FFFFFF"},
            "art": [
                ".....Y......",
                "....YWY.....",
                "YYYYYWYYYYY.",
                ".YYYYYYYYY..",
                "..YYOYYOY...",
                "..YYYYYYY...",
                ".YYY...YYY..",
                ".YY.....YY..",
            ],
        },
        {
            "id": "px8-arrow",
            "name": "8-Bit Quest Arrow",
            "category": "arrows-shapes",
            "sub": "8-Bit Icons",
            "tags": ["arrow", "right", "sign", "pointer", "quest", "rpg"],
            "pal": {"Y": "#FACC15", "O": "#EA580C", "W": "#FEF08A"},
            "art": [
                ".......Y....",
                ".......YY...",
                "WWWWWWWWYY..",
                "YYYYYYYYYYY.",
                "OOOOOOOOOO..",
                ".......OO...",
                ".......O....",
            ],
        },
        {
            "id": "px8-lighthouse",
            "name": "8-Bit Lighthouse",
            "category": "buildings",
            "sub": "8-Bit Buildings",
            "tags": ["lighthouse", "beacon", "tower", "ocean", "coast", "sea", "night", "building"],
            "pal": {"R": "#DC2626", "W": "#FFFFFF", "Y": "#FACC15", "K": "#1E293B", "G": "#64748B", "B": "#38BDF8"},
            "art": [
                ".....RR.....",
                "....RRRR....",
                "YYY.KYYK.YYY",
                "...KYYYYK...",
                "...GGGGGG...",
                "....WWWW....",
                "....WWWW....",
                "....RRRR....",
                "....RRRR....",
                "...WWWWWW...",
                "...WWKKWW...",
                "...RRRRRR...",
                "..GRRRRRRG..",
                ".BBGGGGGGGB.",
            ],
        },
        {
            "id": "px8-pirate-ship",
            "name": "8-Bit Pirate Ship",
            "category": "vehicles",
            "sub": "8-Bit Vehicles",
            "tags": ["ship", "pirate", "boat", "sail", "ocean", "sea", "vehicle"],
            "pal": {"W": "#FFFFFF", "R": "#DC2626", "B": "#78350F", "D": "#451A03", "K": "#1E293B", "C": "#38BDF8"},
            "art": [
                "......KKR...",
                ".....KWWKR..",
                ".....KKKK...",
                "...WWWWWW...",
                "..WWWWWWWW..",
                "..WWWRRWWW..",
                "...WWWWWW...",
                ".....DD.....",
                ".BBBBBBBBBBB",
                "BDDDDDDDDDDB",
                ".BBDDBBDDBB.",
                "CCCCCCCCCCCC",
            ],
        },
    ]

    results = []
    for s in specs:
        svg = ascii_to_svg(s["art"], s["pal"])
        tags = sorted(set(s["tags"] + ["pixel", "8-bit", "8bit", "retro"]))
        results.append((s["id"], s["name"], s["category"], s["sub"], tags, svg))
    return results


# ---------------------------------------------------------------------------
# 2. Fetch & Convert CC0 0x72 DungeonTileset II + Kenney Pixel Vehicle Pack
# ---------------------------------------------------------------------------

def clean_title(stem: str) -> str:
    s = stem
    s = re.sub(r"_idle_anim_f\d+$", "", s)
    s = re.sub(r"_anim_f\d+$", "", s)
    s = re.sub(r"_f\d+$", "", s)
    s = s.replace("wizzard", "wizard")
    s = s.replace("skelet", "skeleton")
    s = s.replace("_m$", "_male").replace("_f$", "_female")
    s = re.sub(r"_m_", "_male_", s)
    s = re.sub(r"_f_", "_female_", s)
    s = re.sub(r"^weapon_", "", s)
    s = re.sub(r"^flask_", "potion_", s)
    s = re.sub(r"^ui_", "", s)
    s = re.sub(r"^wall_banner_", "banner_", s)
    s = re.sub(r"^doors_leaf_", "door_", s)
    s = s.replace("_", " ").strip()
    return " ".join(w.capitalize() for w in s.split())


def include_0x72_file(name: str) -> bool:
    if not name.endswith(".png"):
        return False
    stem = name[:-4]
    # Skip animation dupes (keep _f0 and zombie_anim_f10)
    if re.search(r"_f([1-9]|\d{2,})$", stem) and stem != "zombie_anim_f10":
        return False
    if "_run_anim_" in stem or "_hit_anim_" in stem:
        return False
    # Skip structural dungeon walls/floors
    skip_prefixes = (
        "floor_1", "floor_2", "floor_3", "floor_4", "floor_5", "floor_6", "floor_7", "floor_8",
        "wall_edge", "wall_outer", "wall_top", "wall_left", "wall_right", "wall_mid",
        "wall_hole", "wall_goo", "wall_fountain", "edge_", "column", "doors_frame", "hole",
    )
    if stem.startswith(skip_prefixes):
        return False
    return True


def classify_0x72(stem: str) -> Tuple[str, str, List[str]]:
    low = stem.lower()
    if low.startswith("weapon_"):
        return "items", "16-Bit Weapons", ["weapon", "sword", "battle", "rpg", "fantasy", "loot"]
    if low.startswith("flask_"):
        return "items", "16-Bit Potions", ["potion", "flask", "magic", "heal", "bottle", "rpg"]
    if low.startswith("chest_"):
        return "items", "16-Bit Loot", ["chest", "treasure", "gold", "loot", "mimic", "rpg"]
    if low.startswith(("coin_", "bomb_", "crate", "skull", "lever_")):
        return "items", "16-Bit Props", ["item", "prop", "dungeon", "rpg"]
    if low.startswith("ui_heart"):
        return "arrows-shapes", "16-Bit Icons", ["heart", "health", "hp", "life", "love", "rpg"]
    if low.startswith(("wall_banner_", "doors_leaf_", "floor_ladder", "floor_stairs", "button_")):
        return "buildings", "16-Bit Dungeon", ["dungeon", "castle", "banner", "door", "rpg"]
    if any(k in low for k in ("demon", "zombie", "goblin", "imp", "ogre", "orc", "skelet", "slug", "swampy", "muddy", "chort", "wogol", "pumpkin", "lizard")):
        return "animals", "16-Bit Monsters", ["monster", "creature", "fantasy", "rpg", "dungeon", "villain"]
    return "characters", "16-Bit Heroes", ["hero", "character", "fantasy", "rpg", "adventure", "dungeon"]


def sparse_clone(repo_url: str, subpaths: List[str], dest: Path) -> None:
    cmd = [
        "git",
        "clone",
        "--depth",
        "1",
        "--filter=blob:none",
        "--sparse",
        repo_url,
        str(dest),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    subprocess.run(
        ["git", "-C", str(dest), "sparse-checkout", "set", *subpaths],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )


def build_pack() -> None:
    bundle: Dict[str, str] = {}
    catalog: List[dict] = []

    # 1. Custom 8-bit classic sprites
    for sid, name, cat, sub, tags, svg in custom_8bit_sprites():
        bundle[sid] = svg
        catalog.append({
            "id": sid,
            "hexcode": sid.upper(),
            "name": name,
            "category": cat,
            "subcategory": sub,
            "tags": tags,
            "style": "pixel",
            "src": f"/stickers/pixel/{sid}.svg",
        })
    print(f"Added {len(catalog)} custom 8-bit classic sprites.")

    with tempfile.TemporaryDirectory(prefix="pixel_build_") as tmp:
        tmp_path = Path(tmp)

        # 2. 0x72 DungeonTileset II (CC0)
        d_repo = tmp_path / "tiddybub"
        print("Cloning Tiddybub/2d-assets (0x72 DungeonTileset II)...")
        sparse_clone(
            "https://github.com/Tiddybub/2d-assets.git",
            ["fantasy/0x72-dungeon-tileset-ii/frames"],
            d_repo,
        )
        frames_dir = d_repo / "fantasy/0x72-dungeon-tileset-ii/frames"
        added_0x72 = 0
        for p in sorted(frames_dir.glob("*.png")):
            if not include_0x72_file(p.name):
                continue
            svg = png_to_svg(p, max_dim=32)
            if not svg:
                continue
            stem = p.stem
            sid = "px16-" + re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")
            title = clean_title(stem)
            if stem.startswith("flask_"):
                title = f"Pixel {title}"
            elif stem.startswith("weapon_"):
                title = f"Pixel {title}"
            cat, sub, extra_tags = classify_0x72(stem)
            word_tags = [w for w in re.split(r"[^a-z0-9]+", title.lower()) if len(w) > 1]
            # Add convenient search aliases
            aliases: List[str] = []
            if "wizard" in title.lower():
                aliases += ["mage", "sorcerer", "magic"]
            if "knight" in title.lower():
                aliases += ["armor", "warrior", "sword"]
            if "dwarf" in title.lower():
                aliases += ["miner", "viking"]
            if "elf" in title.lower():
                aliases += ["archer", "forest"]
            if "chest" in title.lower():
                aliases += ["treasure", "gold"]
            if "demon" in title.lower():
                aliases += ["dragon", "boss"]
            if "sword" in title.lower() or "katana" in title.lower():
                aliases += ["blade", "knight"]
            tags = sorted(set(word_tags + extra_tags + aliases + ["pixel", "16-bit", "16bit", "retro"]))
            bundle[sid] = svg
            catalog.append({
                "id": sid,
                "hexcode": sid.upper(),
                "name": title,
                "category": cat,
                "subcategory": sub,
                "tags": tags,
                "style": "pixel",
                "src": f"/stickers/pixel/{sid}.svg",
            })
            added_0x72 += 1
        print(f"Added {added_0x72} 0x72 16-bit RPG sprites.")

        # 3. Kenney Pixel Vehicle Pack (CC0)
        k_repo = tmp_path / "kenney"
        print("Cloning shorepine/kenney (Pixel Vehicle Pack)...")
        sparse_clone(
            "https://github.com/shorepine/kenney.git",
            ["2d/Pixel Vehicle Pack"],
            k_repo,
        )
        vp_dir = k_repo / "2d/Pixel Vehicle Pack"
        added_kenney = 0
        for folder, cat, sub, base_tags in [
            ("Cars", "vehicles", "Pixel Vehicles", ["vehicle", "car", "road", "city", "drive"]),
            ("Characters", "characters", "Pixel Citizens", ["person", "citizen", "city", "character"]),
            ("Props", "buildings", "Pixel City Props", ["city", "street", "road", "sign", "prop"]),
        ]:
            fdir = vp_dir / folder
            if not fdir.exists():
                continue
            for p in sorted(fdir.glob("*.png")):
                stem = p.stem
                if folder == "Characters" and any(s in stem for s in ("_walk2", "_fall", "_down")):
                    continue
                svg = png_to_svg(p, max_dim=32)
                if not svg:
                    continue
                sid = f"pxk-{folder.lower()[:3]}-" + re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")
                nice = " ".join(w.capitalize() for w in stem.replace("_", " ").split())
                title = f"Pixel {nice}"
                word_tags = [w for w in re.split(r"[^a-z0-9]+", nice.lower()) if len(w) > 1]
                aliases: List[str] = []
                if "firetruck" in stem:
                    aliases += ["fire", "truck", "emergency", "rescue"]
                if "ambulance" in stem:
                    aliases += ["emergency", "rescue", "hospital"]
                if "police" in stem:
                    aliases += ["cop", "emergency", "rescue"]
                if "school" in stem:
                    aliases += ["bus", "school"]
                if "hotdog" in stem:
                    aliases += ["food", "truck", "vendor"]
                if "tractor" in stem:
                    aliases += ["farm", "truck"]
                if "bus" in stem:
                    aliases += ["bus", "transit"]
                if "cycle" in stem or "scooter" in stem:
                    aliases += ["bike", "bicycle"]
                if "race" in stem or "formula" in stem or "sports" in stem or "kart" in stem:
                    aliases += ["race", "fast", "speed"]
                tags = sorted(set(word_tags + base_tags + aliases + ["pixel", "16-bit", "16bit", "retro"]))
                bundle[sid] = svg
                catalog.append({
                    "id": sid,
                    "hexcode": sid.upper(),
                    "name": title,
                    "category": cat,
                    "subcategory": sub,
                    "tags": tags,
                    "style": "pixel",
                    "src": f"/stickers/pixel/{sid}.svg",
                })
                added_kenney += 1
        print(f"Added {added_kenney} Kenney Pixel Vehicle Pack sprites.")

    OUT_BUNDLE.parent.mkdir(parents=True, exist_ok=True)
    OUT_CATALOG.parent.mkdir(parents=True, exist_ok=True)

    bundle_json = json.dumps(bundle, separators=(",", ":"))
    OUT_BUNDLE.write_text(bundle_json, encoding="utf-8")

    catalog_json = json.dumps(catalog, indent=2)
    OUT_CATALOG.write_text(catalog_json, encoding="utf-8")

    bundle_kb = len(bundle_json.encode("utf-8")) / 1024
    catalog_kb = len(catalog_json.encode("utf-8")) / 1024
    print(
        f"Done! {len(catalog)} total pixel sprites -> "
        f"{OUT_BUNDLE.name} ({bundle_kb:.1f} KB), {OUT_CATALOG.name} ({catalog_kb:.1f} KB)"
    )


if __name__ == "__main__":
    build_pack()
