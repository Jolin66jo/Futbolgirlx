import pathlib
import tempfile
import unittest

from check_no_official_names import find_hits, load_official_names


class OfficialNameScannerTests(unittest.TestCase):
    def test_default_scanner_covers_every_league_source(self) -> None:
        names = load_official_names()
        examples = {"Angel City FC", "BK Häcken FF", "Chelsea"}
        self.assertTrue(examples.issubset(names))

        with tempfile.TemporaryDirectory() as directory:
            ui_file = pathlib.Path(directory) / "ExampleScreen.tsx"
            ui_file.write_text(" ".join(sorted(examples)), encoding="utf-8")
            hits = find_hits(names, [pathlib.Path(directory)])

        self.assertEqual({name for _, name in hits}, examples)

    def test_strict_scan_checks_players_but_allows_stadium_names(self) -> None:
        names = load_official_names(strict=True)
        self.assertIn("Sveindís Jónsdóttir", names)
        self.assertNotIn("BMO Stadium", names)


if __name__ == "__main__":
    unittest.main()
