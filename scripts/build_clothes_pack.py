#!/usr/bin/env python3
"""
Build StoryCraft Studio's dedicated Clothes Pack:
  - 40 multi-color Vector SVGs (72x72 viewBox, isolated fill regions for recoloring/patterns)
  - 36 crisp 8-bit/16-bit Pixel Art SVGs (shape-rendering="crispEdges")

Outputs:
  - public/stickers/clothes-bundle.json
  - src/data/clothesCatalog.json
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
OUT_BUNDLE = ROOT / "public" / "stickers" / "clothes-bundle.json"
OUT_CATALOG = ROOT / "src" / "data" / "clothesCatalog.json"


def vec_svg(body: str) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" '
        'stroke-linejoin="round" stroke-linecap="round">'
        f"{body}</svg>"
    )


def grid_to_svg(rows: List[List[Optional[str]]]) -> str:
    h = len(rows)
    w = max((len(r) for r in rows), default=0)
    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y, row in enumerate(rows):
        for x, col in enumerate(row):
            if col is not None:
                min_x = min(min_x, x)
                max_x = max(max_x, x)
                min_y = min(min_y, y)
                max_y = max(max_y, y)
    if max_x < min_x:
        raise ValueError("Empty pixel grid")
    cropped = [
        [row[x] if x < len(row) else None for x in range(min_x, max_x + 1)]
        for row in rows[min_y : max_y + 1]
    ]
    ch = len(cropped)
    cw = len(cropped[0])
    by_color: Dict[str, List[Tuple[int, int, int]]] = {}
    for y, row in enumerate(cropped):
        x = 0
        while x < cw:
            col = row[x]
            if col is None:
                x += 1
                continue
            rs = x
            while x < cw and row[x] == col:
                x += 1
            by_color.setdefault(col.upper(), []).append((rs, y, x - rs))
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cw} {ch}" shape-rendering="crispEdges">']
    for color, rects in sorted(by_color.items(), key=lambda kv: -sum(r[2] for r in kv[1])):
        rs = "".join(f'<rect x="{x}" y="{y}" width="{rl}" height="1"/>' for x, y, rl in rects)
        parts.append(f'<g fill="{color}">{rs}</g>')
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
                    raise ValueError(f"Unknown palette char {ch!r} in {line!r}")
                row.append(palette[ch].upper())
        rows.append(row)
    return grid_to_svg(rows)


def entry(sid: str, name: str, sub: str, style: str, tags: List[str]) -> dict:
    base_tags = ["clothes", "dressup", "costume", "wear"]
    if sub == "Hats":
        base_tags += ["hat", "headwear"]
    elif sub == "Outfits":
        base_tags += ["outfit", "uniform", "shirt"]
    else:
        base_tags += ["accessory", "gear"]
    if style == "pixel":
        base_tags += ["pixel", "8-bit", "retro"]
    return {
        "id": sid,
        "hexcode": sid.upper(),
        "name": name,
        "category": "clothes",
        "subcategory": sub,
        "tags": sorted(set(t.lower() for t in tags + base_tags)),
        "style": style,
        "src": f"/stickers/clothes/{sid}.svg",
    }


def build_vector_clothes() -> List[Tuple[dict, str]]:
    O = '#231F20'  # crisp outline
    items: List[Tuple[str, str, str, List[str], str]] = [
        # ---------------- HATS (16) ----------------
        ("clo-vec-firefighter-helmet", "Firefighter Helmet", "Hats", ["firefighter", "fireman", "fire", "helmet", "rescue", "red"],
         f'<path d="M10 46 Q10 18 36 16 Q62 18 62 46 Z" fill="#DC2626" stroke="{O}" stroke-width="3"/>'
         f'<path d="M5 47 Q36 55 67 47 L63 41 Q36 46 9 41 Z" fill="#B91C1C" stroke="{O}" stroke-width="3"/>'
         f'<rect x="33" y="13" width="6" height="20" rx="2" fill="#991B1B" stroke="{O}" stroke-width="2.2"/>'
         f'<path d="M27 24 H45 V36 L36 42 L27 36 Z" fill="#FACC15" stroke="{O}" stroke-width="2.5"/>'
         f'<circle cx="36" cy="32" r="3" fill="#DC2626"/>'),

        ("clo-vec-police-cap", "Police Cap", "Hats", ["police", "cop", "officer", "cap", "blue", "badge", "rescue"],
         f'<path d="M10 28 L36 16 L62 28 L55 44 H17 Z" fill="#1D4ED8" stroke="{O}" stroke-width="3"/>'
         f'<rect x="15" y="38" width="42" height="9" rx="2" fill="#0F172A" stroke="{O}" stroke-width="2.5"/>'
         f'<path d="M14 47 Q36 56 58 47 L55 53 Q36 60 17 53 Z" fill="#1E293B" stroke="{O}" stroke-width="2.5"/>'
         f'<polygon points="36,22 39,28 45,28 40,32 42,37 36,34 30,37 32,32 27,28 33,28" fill="#FACC15" stroke="{O}" stroke-width="1.8"/>'),

        ("clo-vec-pirate-hat", "Pirate Hat", "Hats", ["pirate", "tricorn", "captain", "ocean", "sea", "skull"],
         f'<path d="M6 48 Q12 18 36 18 Q60 18 66 48 Q36 58 6 48 Z" fill="#1E293B" stroke="{O}" stroke-width="3"/>'
         f'<path d="M6 46 Q36 30 66 46 Q36 56 6 46 Z" fill="#334155" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M14 44 Q36 32 58 44" fill="none" stroke="#FACC15" stroke-width="3"/>'
         f'<circle cx="36" cy="30" r="6" fill="#FFFFFF" stroke="{O}" stroke-width="1.8"/>'
         f'<circle cx="34" cy="29" r="1.2" fill="{O}"/><circle cx="38" cy="29" r="1.2" fill="{O}"/>'
         f'<path d="M29 36 L43 27 M29 27 L43 36" stroke="#FFFFFF" stroke-width="2.2"/>'),

        ("clo-vec-chef-hat", "Chef Hat", "Hats", ["chef", "cook", "baker", "kitchen", "food", "white"],
         f'<path d="M20 42 C8 40 8 22 22 22 C24 10 48 10 50 22 C64 22 64 40 52 42 Z" fill="#FFFFFF" stroke="{O}" stroke-width="3"/>'
         f'<rect x="19" y="40" width="34" height="16" rx="3" fill="#F1F5F9" stroke="{O}" stroke-width="3"/>'
         f'<rect x="19" y="49" width="34" height="5" fill="#EF4444"/>'),

        ("clo-vec-cowboy-hat", "Cowboy Hat", "Hats", ["cowboy", "western", "horse", "farm", "brown"],
         f'<path d="M20 42 L23 19 Q36 27 49 19 L52 42 Z" fill="#B45309" stroke="{O}" stroke-width="3"/>'
         f'<rect x="20" y="36" width="32" height="6" fill="#92400E" stroke="{O}" stroke-width="2"/>'
         f'<path d="M6 40 Q18 51 36 51 Q54 51 66 40 Q62 54 36 56 Q10 54 6 40 Z" fill="#D97706" stroke="{O}" stroke-width="3"/>'
         f'<polygon points="36,34 38,38 42,38 39,40 40,43 36,41 32,43 33,40 30,38 34,38" fill="#FACC15" stroke="{O}" stroke-width="1.2"/>'),

        ("clo-vec-wizard-hat", "Wizard Hat", "Hats", ["wizard", "magic", "witch", "fantasy", "stars", "purple"],
         f'<path d="M20 47 L38 10 L52 47 Z" fill="#6366F1" stroke="{O}" stroke-width="3"/>'
         f'<ellipse cx="36" cy="49" rx="28" ry="8" fill="#4F46E5" stroke="{O}" stroke-width="3"/>'
         f'<path d="M21 43 Q36 49 51 43" fill="none" stroke="#FACC15" stroke-width="4.5"/>'
         f'<polygon points="36,24 38,29 43,29 39,32 40,37 36,34 32,37 33,32 29,29 34,29" fill="#FDE047"/>'),

        ("clo-vec-crown", "Royal Crown", "Hats", ["crown", "king", "queen", "royal", "gold", "prince", "princess"],
         f'<path d="M12 52 L10 22 L26 35 L36 16 L46 35 L62 22 L60 52 Z" fill="#FACC15" stroke="{O}" stroke-width="3"/>'
         f'<rect x="12" y="45" width="48" height="9" rx="2" fill="#EAB308" stroke="{O}" stroke-width="2.6"/>'
         f'<circle cx="10" cy="20" r="3.5" fill="#FDE047" stroke="{O}" stroke-width="2"/>'
         f'<circle cx="36" cy="14" r="4" fill="#FDE047" stroke="{O}" stroke-width="2"/>'
         f'<circle cx="62" cy="20" r="3.5" fill="#FDE047" stroke="{O}" stroke-width="2"/>'
         f'<circle cx="24" cy="49" r="3" fill="#EF4444"/><circle cx="36" cy="49" r="3" fill="#3B82F6"/><circle cx="48" cy="49" r="3" fill="#10B981"/>'),

        ("clo-vec-tiara", "Princess Tiara", "Hats", ["tiara", "princess", "queen", "royal", "sparkle", "pink"],
         f'<path d="M12 49 Q36 39 60 49 L56 36 L44 41 L36 22 L28 41 L16 36 Z" fill="#F472B6" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M36 28 L41 35 L36 42 L31 35 Z" fill="#38BDF8" stroke="{O}" stroke-width="2"/>'
         f'<circle cx="22" cy="41" r="2.8" fill="#FDE047"/><circle cx="50" cy="41" r="2.8" fill="#FDE047"/>'),

        ("clo-vec-astronaut-helmet", "Astronaut Helmet", "Hats", ["astronaut", "space", "helmet", "rocket", "sci-fi"],
         f'<circle cx="36" cy="36" r="24" fill="#F8FAFC" stroke="{O}" stroke-width="3"/>'
         f'<path d="M18 33 Q36 18 54 33 Q54 48 36 50 Q18 48 18 33 Z" fill="#38BDF8" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M24 30 Q30 25 38 26" fill="none" stroke="#FFFFFF" stroke-width="3"/>'
         f'<rect x="10" y="31" width="6" height="12" rx="2" fill="#EF4444" stroke="{O}" stroke-width="2"/>'
         f'<rect x="56" y="31" width="6" height="12" rx="2" fill="#EF4444" stroke="{O}" stroke-width="2"/>'
         f'<rect x="20" y="54" width="32" height="7" rx="3" fill="#CBD5E1" stroke="{O}" stroke-width="2.5"/>'),

        ("clo-vec-hard-hat", "Construction Hard Hat", "Hats", ["construction", "builder", "hardhat", "helmet", "yellow", "worker"],
         f'<path d="M12 45 Q12 18 36 18 Q60 18 60 45 Z" fill="#FACC15" stroke="{O}" stroke-width="3"/>'
         f'<rect x="31" y="16" width="10" height="24" rx="4" fill="#EAB308" stroke="{O}" stroke-width="2.2"/>'
         f'<path d="M6 45 H66 Q65 52 54 52 H18 Q7 52 6 45 Z" fill="#F59E0B" stroke="{O}" stroke-width="3"/>'),

        ("clo-vec-party-hat", "Party Hat", "Hats", ["party", "birthday", "cone", "celebration", "fun"],
         f'<polygon points="36,12 14,56 58,56" fill="#EC4899" stroke="{O}" stroke-width="3"/>'
         f'<path d="M24 36 L48 36 M19 46 L53 46" stroke="#FDE047" stroke-width="4.5"/>'
         f'<circle cx="36" cy="12" r="5" fill="#38BDF8" stroke="{O}" stroke-width="2.5"/>'),

        ("clo-vec-baseball-cap", "Baseball Cap", "Hats", ["cap", "baseball", "sports", "summer", "casual"],
         f'<path d="M14 45 Q14 20 38 20 Q58 20 58 45 Z" fill="#3B82F6" stroke="{O}" stroke-width="3"/>'
         f'<path d="M14 43 Q34 50 68 48 Q64 39 42 40 Z" fill="#1D4ED8" stroke="{O}" stroke-width="3"/>'
         f'<circle cx="36" cy="20" r="3" fill="#FFFFFF" stroke="{O}" stroke-width="2"/>'),

        ("clo-vec-beanie", "Knit Beanie", "Hats", ["beanie", "winter", "snow", "warm", "knit", "cozy"],
         f'<circle cx="36" cy="16" r="6" fill="#FDE047" stroke="{O}" stroke-width="2.5"/>'
         f'<path d="M16 42 Q16 20 36 20 Q56 20 56 42 Z" fill="#10B981" stroke="{O}" stroke-width="3"/>'
         f'<rect x="13" y="40" width="46" height="14" rx="5" fill="#059669" stroke="{O}" stroke-width="3"/>'
         f'<path d="M22 40 V54 M32 40 V54 M42 40 V54 M50 40 V54" stroke="#047857" stroke-width="2"/>'),

        ("clo-vec-top-hat", "Top Hat", "Hats", ["tophat", "magic", "fancy", "gentleman", "magician"],
         f'<rect x="20" y="14" width="32" height="34" rx="2" fill="#1E293B" stroke="{O}" stroke-width="3"/>'
         f'<rect x="20" y="40" width="32" height="7" fill="#DC2626"/>'
         f'<rect x="8" y="46" width="56" height="8" rx="4" fill="#0F172A" stroke="{O}" stroke-width="3"/>'),

        ("clo-vec-sun-hat", "Sun Hat", "Hats", ["sunhat", "beach", "summer", "straw", "vacation"],
         f'<path d="M22 40 Q22 18 36 18 Q50 18 50 40 Z" fill="#FDE68A" stroke="{O}" stroke-width="3"/>'
         f'<ellipse cx="36" cy="43" rx="30" ry="9" fill="#FCD34D" stroke="{O}" stroke-width="3"/>'
         f'<path d="M22 36 Q36 42 50 36" fill="none" stroke="#F43F5E" stroke-width="4.5"/>'),

        ("clo-vec-viking-helmet", "Viking Helmet", "Hats", ["viking", "warrior", "horns", "knight", "fantasy"],
         f'<path d="M16 48 Q16 20 36 20 Q56 20 56 48 Z" fill="#94A3B8" stroke="{O}" stroke-width="3"/>'
         f'<rect x="14" y="43" width="44" height="8" rx="2" fill="#475569" stroke="{O}" stroke-width="2.5"/>'
         f'<path d="M17 34 Q4 28 8 14 Q14 22 22 25 Z" fill="#FEF3C7" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M55 34 Q68 28 64 14 Q58 22 50 25 Z" fill="#FEF3C7" stroke="{O}" stroke-width="2.8"/>'),

        # ---------------- OUTFITS (14) ----------------
        ("clo-vec-firefighter-coat", "Firefighter Coat", "Outfits", ["firefighter", "fireman", "coat", "jacket", "rescue", "fire"],
         f'<path d="M22 12 L10 26 L16 38 L22 33 V60 H50 V33 L56 38 L62 26 L50 12 L42 16 Q36 22 30 16 Z" fill="#DC2626" stroke="{O}" stroke-width="3"/>'
         f'<rect x="22" y="39" width="28" height="6" fill="#FACC15"/>'
         f'<rect x="22" y="50" width="28" height="5" fill="#FACC15"/>'
         f'<rect x="13" y="31" width="9" height="4" transform="rotate(-35 17 33)" fill="#FACC15"/>'
         f'<rect x="50" y="31" width="9" height="4" transform="rotate(35 55 33)" fill="#FACC15"/>'
         f'<rect x="34" y="18" width="4" height="42" fill="#991B1B"/>'),

        ("clo-vec-police-uniform", "Police Uniform", "Outfits", ["police", "cop", "officer", "uniform", "shirt", "blue"],
         f'<path d="M22 12 L10 24 L17 36 L22 32 V58 H50 V32 L55 36 L62 24 L50 12 L42 16 Q36 23 30 16 Z" fill="#1D4ED8" stroke="{O}" stroke-width="3"/>'
         f'<polygon points="36,18 32,24 36,36 40,24" fill="#0F172A"/>'
         f'<rect x="25" y="30" width="8" height="8" rx="1" fill="#1E3A8A" stroke="{O}" stroke-width="1.6"/>'
         f'<rect x="39" y="30" width="8" height="8" rx="1" fill="#1E3A8A" stroke="{O}" stroke-width="1.6"/>'
         f'<polygon points="43,23 44.5,26 47.5,26 45,28 46,31 43,29 40,31 41,28 38.5,26 41.5,26" fill="#FACC15"/>'
         f'<rect x="22" y="47" width="28" height="6" fill="#0F172A"/>'
         f'<rect x="32" y="47" width="8" height="6" fill="#FACC15"/>'),

        ("clo-vec-pirate-coat", "Pirate Coat", "Outfits", ["pirate", "captain", "coat", "jacket", "ocean", "adventure"],
         f'<path d="M22 12 L9 26 L16 39 L22 34 L19 60 H53 L50 34 L56 39 L63 26 L50 12 L42 18 H30 Z" fill="#991B1B" stroke="{O}" stroke-width="3"/>'
         f'<path d="M30 14 H42 L40 44 H32 Z" fill="#FFFFFF" stroke="{O}" stroke-width="2"/>'
         f'<rect x="21" y="41" width="30" height="6" fill="#1E293B"/>'
         f'<rect x="32" y="40" width="8" height="8" fill="#FACC15" stroke="{O}" stroke-width="1.8"/>'
         f'<circle cx="28" cy="24" r="2.2" fill="#FACC15"/><circle cx="44" cy="24" r="2.2" fill="#FACC15"/>'),

        ("clo-vec-lab-coat", "Lab Coat", "Outfits", ["labcoat", "lab", "scientist", "science", "coat", "white", "doctor"],
         f'<path d="M22 12 L10 25 L16 37 L22 33 V60 H50 V33 L56 37 L62 25 L50 12 L42 16 Q36 24 30 16 Z" fill="#FFFFFF" stroke="{O}" stroke-width="3"/>'
         f'<path d="M30 16 L36 34 L42 16" fill="#38BDF8" stroke="{O}" stroke-width="2"/>'
         f'<rect x="34" y="34" width="4" height="26" fill="#CBD5E1"/>'
         f'<rect x="25" y="42" width="9" height="9" rx="1" fill="#F1F5F9" stroke="{O}" stroke-width="1.8"/>'
         f'<rect x="40" y="25" width="7" height="7" rx="1" fill="#E0F2FE" stroke="{O}" stroke-width="1.6"/>'
         f'<rect x="42" y="21" width="2.2" height="6" fill="#EF4444"/><rect x="45" y="22" width="2.2" height="5" fill="#10B981"/>'),

        ("clo-vec-doctor-coat", "Doctor Coat", "Outfits", ["doctor", "nurse", "medical", "hospital", "stethoscope", "labcoat"],
         f'<path d="M22 12 L10 25 L16 37 L22 33 V60 H50 V33 L56 37 L62 25 L50 12 L42 16 Q36 24 30 16 Z" fill="#F8FAFC" stroke="{O}" stroke-width="3"/>'
         f'<path d="M30 15 Q36 28 42 15" fill="none" stroke="#14B8A6" stroke-width="3.5"/>'
         f'<path d="M28 16 C24 30 28 38 34 38 C40 38 44 30 40 16" fill="none" stroke="#334155" stroke-width="2.6"/>'
         f'<circle cx="34" cy="39" r="3.5" fill="#94A3B8" stroke="{O}" stroke-width="1.8"/>'
         f'<path d="M44 26 H50 M47 23 V29" stroke="#EF4444" stroke-width="3"/>'),

        ("clo-vec-superhero-suit", "Superhero Suit", "Outfits", ["superhero", "hero", "suit", "power", "comic", "star"],
         f'<path d="M22 12 L10 25 L17 36 L22 32 V58 H50 V32 L55 36 L62 25 L50 12 L42 16 Q36 22 30 16 Z" fill="#2563EB" stroke="{O}" stroke-width="3"/>'
         f'<polygon points="36,21 40,29 48,30 42,35 43,43 36,39 29,43 30,35 24,30 32,29" fill="#FACC15" stroke="{O}" stroke-width="2"/>'
         f'<rect x="22" y="47" width="28" height="6" fill="#EF4444" stroke="{O}" stroke-width="2"/>'
         f'<rect x="32" y="46" width="8" height="8" rx="1" fill="#FDE047" stroke="{O}" stroke-width="1.8"/>'),

        ("clo-vec-superhero-cape", "Superhero Cape", "Outfits", ["cape", "superhero", "hero", "flying", "red", "cloak"],
         f'<path d="M26 14 L46 14 L60 58 Q36 64 12 58 Z" fill="#EF4444" stroke="{O}" stroke-width="3"/>'
         f'<path d="M26 14 Q36 24 46 14" fill="none" stroke="#FACC15" stroke-width="4.5"/>'
         f'<circle cx="26" cy="15" r="4" fill="#FACC15" stroke="{O}" stroke-width="2"/>'
         f'<circle cx="46" cy="15" r="4" fill="#FACC15" stroke="{O}" stroke-width="2"/>'),

        ("clo-vec-royal-cape", "Royal Cape", "Outfits", ["cape", "royal", "king", "queen", "prince", "princess", "cloak"],
         f'<path d="M24 14 L48 14 L62 58 Q36 64 10 58 Z" fill="#9333EA" stroke="{O}" stroke-width="3"/>'
         f'<path d="M20 14 Q36 26 52 14 L50 22 Q36 32 22 22 Z" fill="#FFFFFF" stroke="{O}" stroke-width="2.5"/>'
         f'<circle cx="28" cy="19" r="1.8" fill="#1E293B"/><circle cx="36" cy="22" r="1.8" fill="#1E293B"/><circle cx="44" cy="19" r="1.8" fill="#1E293B"/>'),

        ("clo-vec-chef-apron", "Chef Apron", "Outfits", ["apron", "chef", "cook", "baker", "kitchen", "food"],
         f'<path d="M25 14 V28 H47 V14" fill="none" stroke="#EF4444" stroke-width="4"/>'
         f'<path d="M22 26 H50 V60 H22 Z" fill="#FFFFFF" stroke="{O}" stroke-width="3"/>'
         f'<path d="M12 34 H22 M50 34 H60" stroke="#EF4444" stroke-width="4"/>'
         f'<rect x="27" y="42" width="18" height="11" rx="2" fill="#FEE2E2" stroke="#EF4444" stroke-width="2"/>'),

        ("clo-vec-overalls", "Denim Overalls", "Outfits", ["overalls", "farmer", "builder", "jeans", "denim", "blue"],
         f'<rect x="24" y="14" width="6" height="16" fill="#2563EB" stroke="{O}" stroke-width="2.4"/>'
         f'<rect x="42" y="14" width="6" height="16" fill="#2563EB" stroke="{O}" stroke-width="2.4"/>'
         f'<path d="M21 26 H51 V60 H40 V44 H32 V60 H21 Z" fill="#3B82F6" stroke="{O}" stroke-width="3"/>'
         f'<rect x="29" y="30" width="14" height="9" rx="1.5" fill="#1D4ED8" stroke="{O}" stroke-width="1.8"/>'
         f'<circle cx="27" cy="28" r="2.3" fill="#FACC15"/><circle cx="45" cy="28" r="2.3" fill="#FACC15"/>'),

        ("clo-vec-princess-gown", "Princess Gown", "Outfits", ["dress", "gown", "princess", "royal", "pink", "fairy"],
         f'<path d="M26 14 L31 20 Q36 24 41 20 L46 14 L50 28 H22 Z" fill="#EC4899" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M22 28 H50 L62 60 Q36 65 10 60 Z" fill="#F472B6" stroke="{O}" stroke-width="3"/>'
         f'<path d="M28 28 L36 62 L44 28" fill="#FBCFE8"/>'
         f'<rect x="22" y="27" width="28" height="5" fill="#FDE047" stroke="{O}" stroke-width="1.6"/>'),

        ("clo-vec-tutu-dress", "Tutu Dress", "Outfits", ["tutu", "ballet", "dance", "dress", "purple", "cute"],
         f'<path d="M27 14 H45 V32 H27 Z" fill="#A855F7" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M27 32 L12 46 Q24 54 36 48 Q48 54 60 46 L45 32 Z" fill="#E879F9" stroke="{O}" stroke-width="3"/>'
         f'<rect x="27" y="30" width="18" height="5" fill="#FDE047"/>'),

        ("clo-vec-sports-jersey", "Sports Jersey", "Outfits", ["jersey", "sports", "shirt", "team", "soccer", "basketball"],
         f'<path d="M22 12 L10 24 L17 34 L22 30 V58 H50 V30 L55 34 L62 24 L50 12 L42 15 Q36 22 30 15 Z" fill="#10B981" stroke="{O}" stroke-width="3"/>'
         f'<rect x="22" y="42" width="28" height="6" fill="#FFFFFF"/>'
         f'<text x="36" y="39" text-anchor="middle" font-size="18" font-weight="900" fill="#FDE047" font-family="sans-serif">7</text>'),

        ("clo-vec-raincoat", "Yellow Raincoat", "Outfits", ["raincoat", "rain", "yellow", "coat", "jacket", "weather"],
         f'<path d="M22 12 L10 25 L16 37 L22 33 V60 H50 V33 L56 37 L62 25 L50 12 L42 17 Q36 23 30 17 Z" fill="#FACC15" stroke="{O}" stroke-width="3"/>'
         f'<rect x="34" y="18" width="4" height="42" fill="#EAB308"/>'
         f'<circle cx="36" cy="28" r="2.3" fill="{O}"/><circle cx="36" cy="39" r="2.3" fill="{O}"/><circle cx="36" cy="50" r="2.3" fill="{O}"/>'
         f'<rect x="25" y="44" width="7" height="7" rx="1" fill="#FDE047" stroke="{O}" stroke-width="1.8"/>'),

        # ---------------- ACCESSORIES (10) ----------------
        ("clo-vec-police-badge", "Police Badge", "Accessories", ["police", "badge", "sheriff", "star", "gold", "cop"],
         f'<path d="M36 10 L58 20 L54 46 L36 62 L18 46 L14 20 Z" fill="#FACC15" stroke="{O}" stroke-width="3"/>'
         f'<path d="M36 16 L51 23 L48 43 L36 54 L24 43 L21 23 Z" fill="#EAB308" stroke="{O}" stroke-width="1.8"/>'
         f'<polygon points="36,24 39,31 46,32 41,37 42,44 36,40 30,44 31,37 26,32 33,31" fill="#FEF08A" stroke="{O}" stroke-width="1.5"/>'),

        ("clo-vec-eyepatch", "Pirate Eyepatch", "Accessories", ["pirate", "eyepatch", "eye", "black", "captain"],
         f'<path d="M8 24 L64 40" stroke="{O}" stroke-width="4.5"/>'
         f'<ellipse cx="38" cy="37" rx="14" ry="12" fill="#1E293B" stroke="{O}" stroke-width="3"/>'
         f'<path d="M31 32 Q35 29 41 30" fill="none" stroke="#64748B" stroke-width="2.2"/>'),

        ("clo-vec-lab-goggles", "Lab Goggles", "Accessories", ["goggles", "lab", "science", "scientist", "glasses", "labcoat"],
         f'<rect x="8" y="28" width="56" height="16" rx="4" fill="#334155" stroke="{O}" stroke-width="2.6"/>'
         f'<circle cx="25" cy="36" r="12" fill="#FFFFFF" stroke="{O}" stroke-width="3"/>'
         f'<circle cx="47" cy="36" r="12" fill="#FFFFFF" stroke="{O}" stroke-width="3"/>'
         f'<circle cx="25" cy="36" r="8" fill="#38BDF8"/>'
         f'<circle cx="47" cy="36" r="8" fill="#38BDF8"/>'
         f'<path d="M21 32 Q25 29 29 32 M43 32 Q47 29 51 32" fill="none" stroke="#FFFFFF" stroke-width="2.4"/>'),

        ("clo-vec-glasses", "Eyeglasses", "Accessories", ["glasses", "eyeglasses", "smart", "nerd", "teacher", "science"],
         f'<circle cx="23" cy="36" r="12" fill="#E0F2FE" fill-opacity="0.7" stroke="{O}" stroke-width="3.5"/>'
         f'<circle cx="49" cy="36" r="12" fill="#E0F2FE" fill-opacity="0.7" stroke="{O}" stroke-width="3.5"/>'
         f'<path d="M35 36 Q36 31 37 36 M6 34 L11 34 M61 34 L66 34" fill="none" stroke="{O}" stroke-width="3.2"/>'),

        ("clo-vec-sunglasses", "Cool Sunglasses", "Accessories", ["sunglasses", "cool", "summer", "beach", "shades"],
         f'<path d="M10 28 H34 L31 44 Q21 48 12 42 Z" fill="#1E293B" stroke="{O}" stroke-width="3"/>'
         f'<path d="M38 28 H62 L60 42 Q51 48 41 44 Z" fill="#1E293B" stroke="{O}" stroke-width="3"/>'
         f'<path d="M34 31 H38 M6 30 H10 M62 30 H66" stroke="{O}" stroke-width="3.2"/>'
         f'<path d="M16 32 L22 40 M44 32 L50 40" stroke="#38BDF8" stroke-width="2.6"/>'),

        ("clo-vec-bowtie", "Bow Tie", "Accessories", ["bowtie", "tie", "fancy", "party", "red"],
         f'<polygon points="36,36 12,20 12,52" fill="#EF4444" stroke="{O}" stroke-width="3"/>'
         f'<polygon points="36,36 60,20 60,52" fill="#EF4444" stroke="{O}" stroke-width="3"/>'
         f'<rect x="30" y="28" width="12" height="16" rx="4" fill="#DC2626" stroke="{O}" stroke-width="2.8"/>'),

        ("clo-vec-necktie", "Necktie", "Accessories", ["tie", "necktie", "office", "work", "police", "fancy"],
         f'<polygon points="28,12 44,12 40,22 32,22" fill="#1D4ED8" stroke="{O}" stroke-width="2.8"/>'
         f'<polygon points="32,22 40,22 45,48 36,62 27,48" fill="#3B82F6" stroke="{O}" stroke-width="3"/>'
         f'<path d="M29 36 L43 30 M28 46 L44 40" stroke="#FDE047" stroke-width="3.5"/>'),

        ("clo-vec-scarf", "Cozy Scarf", "Accessories", ["scarf", "winter", "snow", "warm", "cozy"],
         f'<path d="M14 22 Q36 30 58 22 V34 Q36 42 14 34 Z" fill="#F43F5E" stroke="{O}" stroke-width="3"/>'
         f'<rect x="40" y="30" width="12" height="28" rx="2" fill="#FB7185" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M40 42 H52 M40 50 H52" stroke="#FDE047" stroke-width="3"/>'
         f'<path d="M42 58 V63 M46 58 V63 M50 58 V63" stroke="#F43F5E" stroke-width="2.4"/>'),

        ("clo-vec-rain-boots", "Rain Boots", "Accessories", ["boots", "rain", "shoes", "yellow", "puddle", "weather"],
         f'<path d="M16 18 H32 V48 H37 Q40 54 34 56 H14 V18 Z" fill="#FACC15" stroke="{O}" stroke-width="2.8"/>'
         f'<rect x="14" y="51" width="24" height="5" rx="2" fill="#0F172A"/>'
         f'<path d="M40 22 H56 V50 H61 Q64 56 58 58 H38 V22 Z" fill="#FACC15" stroke="{O}" stroke-width="2.8"/>'
         f'<rect x="38" y="53" width="24" height="5" rx="2" fill="#0F172A"/>'),

        ("clo-vec-cowboy-boots", "Cowboy Boots", "Accessories", ["boots", "cowboy", "western", "shoes", "brown"],
         f'<path d="M16 16 H32 V46 L40 52 Q40 56 34 56 H14 V16 Z" fill="#92400E" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M18 28 L24 22 L30 28" fill="none" stroke="#FDE047" stroke-width="2.2"/>'
         f'<path d="M40 16 H56 V46 L64 52 Q64 56 58 56 H38 V16 Z" fill="#92400E" stroke="{O}" stroke-width="2.8"/>'
         f'<path d="M42 28 L48 22 L54 28" fill="none" stroke="#FDE047" stroke-width="2.2"/>'),
    ]

    out: List[Tuple[dict, str]] = []
    for sid, name, sub, tags, body in items:
        out.append((entry(sid, name, sub, "vector", tags), vec_svg(body)))
    return out


def build_pixel_clothes() -> List[Tuple[dict, str]]:
    specs: List[Tuple[str, str, str, List[str], Dict[str, str], List[str]]] = [
        # ---------------- HATS (16) ----------------
        ("clo-px-firefighter-helmet", "8-Bit Firefighter Helmet", "Hats", ["firefighter", "fireman", "fire", "helmet", "rescue", "red"],
         {"R": "#DC2626", "D": "#991B1B", "Y": "#FACC15", "K": "#1E293B"},
         [
             "......DD......",
             ".....RRRR.....",
             "...RRRRRRRR...",
             "..RRYYYYYYRR..",
             "..RRYRRRRRYR..",
             ".RRRRYYYYRRRR.",
             ".RRRRRRRRRRRR.",
             "DDDDDDDDDDDDDD",
             ".DDDDDDDDDDDD.",
         ]),
        ("clo-px-police-cap", "8-Bit Police Cap", "Hats", ["police", "cop", "officer", "cap", "blue", "badge"],
         {"B": "#1D4ED8", "N": "#0F172A", "Y": "#FACC15", "S": "#3B82F6"},
         [
             "....BBBBBB....",
             "..BBSSSSSSBB..",
             ".BBBBYYYYBBBB.",
             ".BBBBYYYYBBBB.",
             ".BBBBBBBBBBBB.",
             ".NNNNNNNNNNNN.",
             "..NNNNNNNNNN..",
             "...NNNNNNNN...",
         ]),
        ("clo-px-pirate-hat", "8-Bit Pirate Hat", "Hats", ["pirate", "tricorn", "captain", "skull"],
         {"K": "#1E293B", "G": "#475569", "W": "#FFFFFF", "Y": "#FACC15"},
         [
             "....KKKKKK....",
             "..KKKKKKKKKK..",
             ".KKKKWWWWKKKK.",
             ".KKKKWKWWKKKK.",
             "KKKKKKWWKKKKKK",
             "KYYYYYYYYYYYYK",
             "GGGGGGGGGGGGGG",
             "..GGGGGGGGGG..",
         ]),
        ("clo-px-chef-hat", "8-Bit Chef Hat", "Hats", ["chef", "cook", "baker", "kitchen"],
         {"W": "#FFFFFF", "S": "#E2E8F0", "R": "#EF4444"},
         [
             "...WWWWWWWW...",
             ".WWWWWWWWWWWW.",
             "WWWWWWWWWWWWWW",
             "WWWWWWWWWWWWWW",
             ".WSSSSSSSSSSW.",
             "..WWWWWWWWWW..",
             "..RRRRRRRRRR..",
             "..WWWWWWWWWW..",
         ]),
        ("clo-px-cowboy-hat", "8-Bit Cowboy Hat", "Hats", ["cowboy", "western", "brown"],
         {"B": "#B45309", "D": "#78350F", "Y": "#FACC15", "L": "#D97706"},
         [
             "...BBB..BBB...",
             "...BBBBBBBB...",
             "...BBBBBBBB...",
             "...DDDDDDDD...",
             "...DDDYYDDD...",
             "LLBBBBBBBBBBLL",
             ".LLLLLLLLLLLL.",
             "..LLLLLLLLLL..",
         ]),
        ("clo-px-wizard-hat", "8-Bit Wizard Hat", "Hats", ["wizard", "magic", "stars"],
         {"P": "#6366F1", "D": "#4338CA", "Y": "#FACC15"},
         [
             "......PP......",
             ".....PPPP.....",
             ".....PYPP.....",
             "....PPPPPP....",
             "...PPPPPPPP...",
             "...YYYYYYYY...",
             ".DDDDDDDDDDDD.",
             "DDDDDDDDDDDDDD",
         ]),
        ("clo-px-crown", "8-Bit Crown", "Hats", ["crown", "king", "queen", "royal", "gold"],
         {"Y": "#FACC15", "D": "#CA8A04", "R": "#EF4444", "B": "#3B82F6"},
         [
             "Y....Y..Y....Y",
             "YY..YY..YY..YY",
             "YYYYYYYYYYYYYY",
             "YYYYYYYYYYYYYY",
             "DRDYDBDYDRDYDD",
             "DDDDDDDDDDDDDD",
         ]),
        ("clo-px-tiara", "8-Bit Tiara", "Hats", ["tiara", "princess", "pink", "royal"],
         {"P": "#F472B6", "B": "#38BDF8", "Y": "#FDE047"},
         [
             "......PP......",
             ".....PBBP.....",
             "P...PPBBPP...P",
             "PP.PPYPPYPP.PP",
             ".PPPPPPPPPPPP.",
         ]),
        ("clo-px-astronaut-helmet", "8-Bit Astronaut Helmet", "Hats", ["astronaut", "space", "helmet"],
         {"W": "#F8FAFC", "B": "#38BDF8", "R": "#EF4444", "G": "#94A3B8"},
         [
             "...WWWWWWWW...",
             "..WWWWWWWWWW..",
             ".WWBBBBBBBBWW.",
             "RWBBBBWWBBBBWR",
             "RWBBBBBBBBBBWR",
             ".WWBBBBBBBBWW.",
             "..WWWWWWWWWW..",
             "...GGGGGGGG...",
         ]),
        ("clo-px-hard-hat", "8-Bit Hard Hat", "Hats", ["construction", "builder", "hardhat", "yellow"],
         {"Y": "#FACC15", "O": "#D97706", "W": "#FEF08A"},
         [
             ".....YYYY.....",
             "...YYWWYYYY...",
             "..YYYYYYYYYY..",
             ".YYYYYYYYYYYY.",
             ".YYYYYYYYYYYY.",
             "OOOOOOOOOOOOOO",
             ".OOOOOOOOOOOO.",
         ]),
        ("clo-px-party-hat", "8-Bit Party Hat", "Hats", ["party", "birthday", "cone"],
         {"P": "#EC4899", "Y": "#FDE047", "B": "#38BDF8"},
         [
             "......BB......",
             ".....BBBB.....",
             "......PP......",
             ".....PPPP.....",
             "....YYYYYY....",
             "...PPPPPPPP...",
             "..YYYYYYYYYY..",
             ".PPPPPPPPPPPP.",
         ]),
        ("clo-px-baseball-cap", "8-Bit Baseball Cap", "Hats", ["cap", "baseball", "sports"],
         {"B": "#3B82F6", "D": "#1D4ED8", "W": "#FFFFFF"},
         [
             "...BBWWBB...",
             "..BBBBBBBB..",
             ".BBBBBBBBBB.",
             ".BBBBBBBBBB.",
             ".DDDDDDDDDDDDD",
             "..DDDDDDDDDDDD",
         ]),
        ("clo-px-beanie", "8-Bit Knit Beanie", "Hats", ["beanie", "winter", "snow", "warm"],
         {"G": "#10B981", "D": "#047857", "Y": "#FDE047"},
         [
             ".....YY.....",
             "...GGGGGG...",
             "..GGGGGGGG..",
             ".GGGGGGGGGG.",
             ".GGGGGGGGGG.",
             "DDDDDDDDDDDD",
             "DGDDGDDGDDGD",
             "DDDDDDDDDDDD",
         ]),
        ("clo-px-top-hat", "8-Bit Top Hat", "Hats", ["tophat", "magic", "fancy"],
         {"K": "#1E293B", "R": "#DC2626", "D": "#0F172A"},
         [
             "..KKKKKKKK..",
             "..KKKKKKKK..",
             "..KKKKKKKK..",
             "..KKKKKKKK..",
             "..KKKKKKKK..",
             "..RRRRRRRR..",
             "DDDDDDDDDDDD",
             "DDDDDDDDDDDD",
         ]),
        ("clo-px-sun-hat", "8-Bit Sun Hat", "Hats", ["sunhat", "beach", "summer"],
         {"Y": "#FDE68A", "D": "#F59E0B", "R": "#F43F5E"},
         [
             "....YYYYYY....",
             "...YYYYYYYY...",
             "...YYYYYYYY...",
             "...RRRRRRRR...",
             ".DDDDDDDDDDDD.",
             "DDDDDDDDDDDDDD",
         ]),
        ("clo-px-viking-helmet", "8-Bit Viking Helmet", "Hats", ["viking", "horns", "warrior"],
         {"G": "#94A3B8", "D": "#475569", "W": "#FEF3C7"},
         [
             "W............W",
             "WW...GGGG...WW",
             ".WWGGGGGGGGWW.",
             "..GGGGGGGGGG..",
             "..GGGGGGGGGG..",
             "..DDDDDDDDDD..",
         ]),

        # ---------------- OUTFITS (14) ----------------
        ("clo-px-firefighter-coat", "8-Bit Firefighter Coat", "Outfits", ["firefighter", "fireman", "coat", "rescue"],
         {"R": "#DC2626", "D": "#991B1B", "Y": "#FACC15"},
         [
             "..RRR..RRR..",
             ".RRRRRRRRRR.",
             "RRRRRDRRRRRR",
             "RR.RRDRRR.RR",
             "...YYDYYY...",
             "...RRDRRR...",
             "...RRDRRR...",
             "...YYDYYY...",
             "...RRDRRR...",
             "...RRDRRR...",
         ]),
        ("clo-px-police-uniform", "8-Bit Police Uniform", "Outfits", ["police", "cop", "officer", "uniform"],
         {"B": "#1D4ED8", "N": "#0F172A", "Y": "#FACC15", "S": "#3B82F6"},
         [
             "..BBB..BBB..",
             ".BBBBNNBBBB.",
             "BBBBNNBBYBBB",
             "BB.BBNBBB.BB",
             "...BBNBBB...",
             "...BBNBBB...",
             "...SSYSSS...",
             "...NNNNNN...",
             "...BBBBBB...",
             "...BBBBBB...",
         ]),
        ("clo-px-pirate-coat", "8-Bit Pirate Coat", "Outfits", ["pirate", "captain", "coat"],
         {"R": "#991B1B", "W": "#FFFFFF", "K": "#1E293B", "Y": "#FACC15"},
         [
             "..RRR..RRR..",
             ".RRRWWWWWRR.",
             "RRR.WYYW.RRR",
             "RR..WWWW..RR",
             "...RRWWWR...",
             "...RRWWWR...",
             "...KKYYKK...",
             "..RRRRRRRR..",
             "..RRR..RRR..",
             "..RRR..RRR..",
         ]),
        ("clo-px-lab-coat", "8-Bit Lab Coat", "Outfits", ["labcoat", "lab", "scientist", "science"],
         {"W": "#FFFFFF", "G": "#CBD5E1", "B": "#38BDF8", "R": "#EF4444"},
         [
             "..WWW..WWW..",
             ".WWWWBBWWWW.",
             "WWWWBWWBWWWW",
             "WW.WWGWWR.WW",
             "...WWGWWW...",
             "...WWGWWW...",
             "...GGGGGG...",
             "...WWGWWW...",
             "...WWGWWW...",
             "...WWGWWW...",
         ]),
        ("clo-px-doctor-coat", "8-Bit Doctor Coat", "Outfits", ["doctor", "nurse", "medical", "labcoat"],
         {"W": "#F8FAFC", "T": "#14B8A6", "R": "#EF4444", "K": "#334155"},
         [
             "..WWW..WWW..",
             ".WWWWTTWWWW.",
             "WWWWKWKWRWWW",
             "WW.WKKKW..WW",
             "...WWKWWW...",
             "...WWWWWW...",
             "...WWWWWW...",
             "...WWWWWW...",
             "...WWWWWW...",
             "...WWWWWW...",
         ]),
        ("clo-px-superhero-suit", "8-Bit Superhero Suit", "Outfits", ["superhero", "hero", "suit", "comic"],
         {"B": "#2563EB", "Y": "#FACC15", "R": "#EF4444"},
         [
             "..BBB..BBB..",
             ".BBBBBBBBBB.",
             "BBBBYYYYBBBB",
             "BB.BBYYBB.BB",
             "...BBBBBB...",
             "...BBBBBB...",
             "...RRYYRR...",
             "...BBBBBB...",
             "...BBBBBB...",
             "...BBBBBB...",
         ]),
        ("clo-px-superhero-cape", "8-Bit Superhero Cape", "Outfits", ["cape", "superhero", "red"],
         {"R": "#EF4444", "D": "#B91C1C", "Y": "#FACC15"},
         [
             "..YRRRRRRY..",
             "..RRRRRRRR..",
             ".RRRRDDRRRR.",
             ".RRRRDDRRRR.",
             ".RRRRDDRRRR.",
             "RRRRRDRRRRRR",
             "RRRRRRRRRRRR",
             "DRRRRRRRRRRD",
         ]),
        ("clo-px-royal-cape", "8-Bit Royal Cape", "Outfits", ["cape", "royal", "king", "queen"],
         {"P": "#9333EA", "W": "#FFFFFF", "K": "#1E293B"},
         [
             ".WKWKWKWKWW.",
             ".WWWWWWWWWW.",
             ".PPPPPPPPPP.",
             ".PPPPPPPPPP.",
             "PPPPPPPPPPPP",
             "PPPPPPPPPPPP",
             "PPPPPPPPPPPP",
             "PPPPPPPPPPPP",
         ]),
        ("clo-px-chef-apron", "8-Bit Chef Apron", "Outfits", ["apron", "chef", "cook", "baker"],
         {"W": "#FFFFFF", "R": "#EF4444", "P": "#FEE2E2"},
         [
             "...R....R...",
             "...R....R...",
             "...WWWWWW...",
             "..WWWWWWWW..",
             "RRWWWWWWWWRR",
             "..WWWWWWWW..",
             "..WWPPPPWW..",
             "..WWPPPPWW..",
             "..WWWWWWWW..",
         ]),
        ("clo-px-overalls", "8-Bit Overalls", "Outfits", ["overalls", "farmer", "jeans", "blue"],
         {"B": "#3B82F6", "D": "#1D4ED8", "Y": "#FACC15"},
         [
             "..BB....BB..",
             "..BB....BB..",
             "..BYBBBBYB..",
             "..BBDDDDBB..",
             "..BBBBBBBB..",
             "..BBBBBBBB..",
             "..BBB..BBB..",
             "..BBB..BBB..",
             "..BBB..BBB..",
         ]),
        ("clo-px-princess-gown", "8-Bit Princess Gown", "Outfits", ["dress", "gown", "princess", "pink"],
         {"P": "#EC4899", "L": "#FBCFE8", "Y": "#FDE047"},
         [
             "...PP..PP...",
             "...PPPPPP...",
             "...PPPPPP...",
             "...YYYYYY...",
             "..PPPLPPPP..",
             "..PPLLLPPP..",
             ".PPPLLLPPPP.",
             ".PPLLLLLPPP.",
             "PPPPLLLLPPPP",
         ]),
        ("clo-px-jersey", "8-Bit Sports Jersey", "Outfits", ["jersey", "sports", "shirt"],
         {"G": "#10B981", "Y": "#FDE047", "W": "#FFFFFF"},
         [
             "..GGG..GGG..",
             ".GGGGGGGGGG.",
             "GGGGYYYYGGGG",
             "GG.GGGYYG.GG",
             "...GGGYGG...",
             "...GGGGGG...",
             "...WWWWWW...",
             "...GGGGGG...",
             "...GGGGGG...",
         ]),
        ("clo-px-hoodie", "8-Bit Cozy Hoodie", "Outfits", ["hoodie", "sweater", "casual", "warm"],
         {"O": "#F97316", "D": "#C2410C", "W": "#FFFFFF"},
         [
             "...DOOOOD...",
             "..OOWWWOO...",
             ".OOOOOOOOOO.",
             "OOOOOOOOOOOO",
             "OO.OOOOOO.OO",
             "...OOOOOO...",
             "...OODDOO...",
             "...OODDOO...",
             "...DDDDDD...",
         ]),
        ("clo-px-raincoat", "8-Bit Raincoat", "Outfits", ["raincoat", "rain", "yellow", "jacket"],
         {"Y": "#FACC15", "O": "#CA8A04", "K": "#1E293B"},
         [
             "..YYY..YYY..",
             ".YYYYOYYYYY.",
             "YYYYYKOYYYYY",
             "YY.YYOYYY.YY",
             "...YYOYYY...",
             "...YYKYYY...",
             "...YYOYYY...",
             "...YYKYYY...",
             "...YYOYYY...",
         ]),

        # ---------------- ACCESSORIES (6) ----------------
        ("clo-px-police-badge", "8-Bit Police Badge", "Accessories", ["police", "badge", "sheriff", "gold"],
         {"Y": "#FACC15", "O": "#CA8A04", "W": "#FEF08A"},
         [
             "...YYYY...",
             ".YYYYYYYY.",
             "YYYOOWOYYY",
             "YYYOWWWYYY",
             "YYYOOWOYYY",
             ".YYYYYYYY.",
             "..YYYYYY..",
             "...YYYY...",
         ]),
        ("clo-px-eyepatch", "8-Bit Eyepatch", "Accessories", ["pirate", "eyepatch", "black"],
         {"K": "#1E293B", "G": "#64748B"},
         [
             "KK..........",
             "..KKGGGG....",
             "...KGGGGKK..",
             "...KKKKKK.KK",
             "...KKKKKK...",
             "....KKKK....",
         ]),
        ("clo-px-lab-goggles", "8-Bit Lab Goggles", "Accessories", ["goggles", "lab", "science", "glasses"],
         {"W": "#FFFFFF", "B": "#38BDF8", "K": "#334155"},
         [
             ".WWWW..WWWW.",
             "WWBBWWWWBBWW",
             "KBBBWKKWBBBK",
             "WWBBWWWWBBWW",
             ".WWWW..WWWW.",
         ]),
        ("clo-px-sunglasses", "8-Bit Sunglasses", "Accessories", ["sunglasses", "cool", "shades"],
         {"K": "#1E293B", "B": "#38BDF8"},
         [
             "KKKKKK..KKKKKK",
             "KBBKKK..KBBKKK",
             "KBKKKK..KBKKKK",
             ".KKKK....KKKK.",
         ]),
        ("clo-px-bowtie", "8-Bit Bow Tie", "Accessories", ["bowtie", "tie", "fancy", "red"],
         {"R": "#EF4444", "D": "#B91C1C"},
         [
             "RR......RR",
             "RRR.DD.RRR",
             "RRRRDDRRRR",
             "RRR.DD.RRR",
             "RR......RR",
         ]),
        ("clo-px-scarf", "8-Bit Cozy Scarf", "Accessories", ["scarf", "winter", "snow", "warm"],
         {"R": "#F43F5E", "Y": "#FDE047", "P": "#FB7185"},
         [
             "RRRRRRRRRRRR",
             "RRRRRRRRRRRR",
             ".......PP...",
             ".......YY...",
             ".......PP...",
             ".......YY...",
             ".......R.R..",
         ]),
    ]

    out: List[Tuple[dict, str]] = []
    for sid, name, sub, tags, pal, art in specs:
        out.append((entry(sid, name, sub, "pixel", tags), ascii_to_svg(art, pal)))
    return out


def main() -> None:
    bundle: Dict[str, str] = {}
    catalog: List[dict] = []

    vec_items = build_vector_clothes()
    px_items = build_pixel_clothes()

    for meta, svg in px_items + vec_items:
        bundle[meta["id"]] = svg
        catalog.append(meta)

    OUT_BUNDLE.parent.mkdir(parents=True, exist_ok=True)
    OUT_CATALOG.parent.mkdir(parents=True, exist_ok=True)

    bundle_json = json.dumps(bundle, separators=(",", ":"))
    OUT_BUNDLE.write_text(bundle_json, encoding="utf-8")

    catalog_json = json.dumps(catalog, indent=2)
    OUT_CATALOG.write_text(catalog_json, encoding="utf-8")

    print(
        f"Built Clothes pack: {len(vec_items)} vector + {len(px_items)} pixel = {len(catalog)} items "
        f"-> {OUT_BUNDLE.name} ({len(bundle_json)/1024:.1f} KB), {OUT_CATALOG.name} ({len(catalog_json)/1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()
