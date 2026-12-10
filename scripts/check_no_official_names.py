#!/usr/bin/env python3
"""Fail when official club names appear in UI code.

Default mode scans UI source only. --strict also scans data and built output.
"""

import json
import pathlib
import re
import sys
from collections.abc import Iterable

ROOT = pathlib.Path(__file__).resolve().parent.parent
NWSL_DATA = ROOT / "src" / "data" / "futbolx_data.json"
DAMALLSVENSKAN_DATA = ROOT / "src" / "data" / "damallsvenskanData.ts"
WSL_DATA = ROOT / "src" / "data" / "wslData.ts"
LIGAF_DATA = ROOT / "src" / "data" / "ligaFData.ts"
PREMIERE_LIGUE_NAMES = {
    "OL Lyonnes",
    "Paris Saint-Germain",
    "Paris FC",
    "Marseille",
    "Nantes",
    "Fleury 91",
    "Strasbourg",
    "Montpellier",
    "Le Havre",
    "Toulouse",
    "Saint-Malo",
    "Lens",
}
LIGA_F_NAMES = {
    "Barcelona",
    "Real Madrid",
    "Atlético Madrid",
    "Athletic Bilbao",
    "Real Sociedad",
    "Valencia",
    "Sevilla",
    "Espanyol",
    "Granada",
    "Tenerife",
    "Deportivo La Coruña",
    "Madrid CFF",
    "Alavés",
    "Badalona",
    "Eibar",
    "Logroño",
}
WSL_NAMES = {
    "Chelsea",
    "Manchester City",
    "London City Lionesses",
    "Manchester United",
    "Tottenham Hotspur",
    "Arsenal",
    "Brighton & Hove Albion",
    "Aston Villa",
    "West Ham United",
    # Liverpool is also an approved city label in the club's display name.
    "Everton",
    "Birmingham City",
    "Crystal Palace",
    "Charlton Athletic",
}
DAMALLSVENSKAN_NAMES = {
    "BK Häcken FF",
    "Hammarby Fotboll",
    "Malmö FF",
    "AIK Fotboll",
    "Kristianstads DFF",
    "Vittsjö GIK",
    "IF Brommapojkarna",
    "Djurgårdens IF",
    "Eskilstuna United DFF",
    "Piteå IF DFF",
    "IFK Norrköping",
    "FC Rosengård",
    "IF Elfsborg",
    "IFK Göteborg",
}
LIGA_MX_NAMES = {
    "América",
    "Tigres UANL",
    "Pachuca",
    "Monterrey",
    "Toluca",
    "Guadalajara",
    "Cruz Azul",
    "Juárez",
    "Atlético San Luis",
    "Pumas UNAM",
    "León",
    "Tijuana",
    "Atlas",
    "Santos Laguna",
    "Mazatlán",
    "Querétaro",
    "Puebla",
    "Necaxa",
}
BRASIL_NAMES = {
    "São Paulo",
    "Corinthians",
    "Palmeiras",
    "Flamengo",
    "Bahia",
    "Cruzeiro",
    "Internacional",
    "Grêmio",
    "Fluminense",
    "Santos",
    "Atlético Mineiro",
    "Vasco da Gama",
    "Ferroviária",
    "Red Bull Bragantino",
    "Juventude",
    "Mixto",
    "América Mineiro",
    "Minas Brasília",
    "Piauí",
}
A_LEAGUE_NAMES = {
    "Melbourne City",
    "Melbourne Victory",
    "Sydney FC",
    "Wellington Phoenix",
    "Brisbane Roar",
    "Western Sydney Wanderers",
    "Adelaide United",
    "Perth Glory",
    "Central Coast Mariners",
    "Newcastle Jets",
    "Canberra United",
}
STRICT = "--strict" in sys.argv
UI_TARGETS = ["src/components", "src/screens", "src/App.tsx", "index.html"]
STRICT_TARGETS = ["public", "dist", "index.html"]
EXTS = {".ts", ".tsx", ".js", ".jsx", ".json", ".css", ".html", ".sql", ".md"}
TS_NAME = re.compile(r"\bname\s*:\s*(['\"])(.*?)\1")


def _ts_values(path: pathlib.Path, field: str) -> set[str]:
    text = path.read_text(encoding="utf-8")
    if field == "name":
        return {match.group(2) for match in TS_NAME.finditer(text)}
    return set()


def load_official_names(strict: bool = False) -> set[str]:
    if not NWSL_DATA.exists():
        raise FileNotFoundError(f"Missing NWSL names source: {NWSL_DATA}")

    nwsl = json.loads(NWSL_DATA.read_text(encoding="utf-8"))
    terms = {club.get("name", "") for club in nwsl["clubs"]}

    terms.update(DAMALLSVENSKAN_NAMES)
    terms.update(WSL_NAMES)
    terms.update(LIGA_F_NAMES)
    for source in (DAMALLSVENSKAN_DATA, WSL_DATA, LIGAF_DATA):
        if source.exists():
            terms.update(_ts_values(source, "name"))
    terms.update(PREMIERE_LIGUE_NAMES)
    terms.update(LIGA_MX_NAMES)
    terms.update(BRASIL_NAMES)
    terms.update(A_LEAGUE_NAMES)

    if strict:
        for club in nwsl["clubs"]:
            terms.update(player.get("name", "") for player in club.get("players", []))

    return {term.strip() for term in terms if len(term.strip()) >= 5}


def _is_test_file(path: pathlib.Path) -> bool:
    return ".test." in path.name or ".spec." in path.name


def iter_target_files(targets: Iterable[pathlib.Path], strict: bool = False) -> Iterable[pathlib.Path]:
    for target in targets:
        if target.is_file():
            candidates = [target]
        elif target.is_dir():
            candidates = target.rglob("*")
        else:
            continue
        for candidate in candidates:
            if (
                candidate.is_file()
                and candidate.suffix in EXTS
                and "node_modules" not in candidate.parts
                and (strict or not _is_test_file(candidate))
                and candidate.name != "futbolx_data.json"
            ):
                yield candidate


def find_hits(
    terms: Iterable[str],
    targets: Iterable[pathlib.Path],
    strict: bool = False,
) -> list[tuple[str, str]]:
    normalized_terms = [(term, term.lower()) for term in terms]
    hits = []
    for file_path in iter_target_files(targets, strict):
        text = file_path.read_text(encoding="utf-8", errors="ignore").lower()
        try:
            display_path = str(file_path.relative_to(ROOT))
        except ValueError:
            display_path = str(file_path)
        hits.extend(
            (display_path, original)
            for original, normalized in normalized_terms
            if normalized in text
        )
    return hits


def main() -> int:
    terms = load_official_names(STRICT)
    targets = STRICT_TARGETS if STRICT else UI_TARGETS
    hits = find_hits(terms, (ROOT / target for target in targets), STRICT)
    if hits:
        print(f"FAIL: {len(hits)} official name(s) found:")
        for file_path, term in hits[:50]:
            print(f"  {file_path}: {term}")
        return 1
    print(f"OK: none of {len(terms)} official names found in {', '.join(targets)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
