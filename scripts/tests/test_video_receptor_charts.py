"""Optical onset regressions; optional source test reads saved original footage."""
import importlib.util
import pathlib
import unittest
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('video_charts', ROOT/'scripts/import-video-dance-charts.py')
charts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(charts)

class ReceptorCharts(unittest.TestCase):
    def test_missing_down_onset_is_supplemented(self):
        signal = np.zeros((180, 4)); signal[90:96, 1] = .95
        notes = charts.supplement_receptors([], signal, 'dad', 6)
        self.assertEqual([(n['time'], n['lane']) for n in notes], [(3., 1)])

    def test_flicker_and_dim_background_are_not_notes(self):
        signal = np.full((180, 4), .22); signal[90, 1] = 1
        self.assertEqual(charts.supplement_receptors([], signal, 'dad', 6), [])

    def test_preserves_scanline_holds_and_repeated_heads(self):
        signal = np.zeros((180, 4)); signal[90:120, 1] = 1
        original = [dict(time=3.03, lane=1, side='player', hit=True, hold=.6),
                    dict(time=3.3, lane=1, side='player', hit=True, hold=0)]
        self.assertEqual(charts.supplement_receptors(original, signal, 'player', 6), original)

    def test_separate_receptor_flashes_are_separate_notes(self):
        signal = np.zeros((180, 4)); signal[90:94, 1] = 1; signal[96:100, 1] = 1
        notes = charts.supplement_receptors([], signal, 'dad', 6)
        self.assertEqual([n['time'] for n in notes], [3., 3.2])

    def test_full_screen_flash_does_not_create_chord(self):
        signal = np.zeros((180, 4)); signal[90:96, :] = 1
        self.assertEqual(charts.supplement_receptors([], signal, 'dad', 6), [])

    @unittest.skipUnless(charts.FF.exists(), 'saved source decoder unavailable')
    def test_original_newphase_down_notes(self):
        source = ROOT/'assets/sprunki-videos/Xp0wclT7zaA.mp4'
        if not source.exists(): self.skipTest('saved original unavailable')
        samples, receptors = charts.read_source_signals(source, [394,450,506,562], [73,129,185,241], 51, 1, 12)
        for side, at in [('dad',7.1667), ('player',10.2667)]:
            notes = charts.supplement_receptors(charts.transcribe(samples[side], side, 12), receptors[side], side, 12)
            self.assertTrue(any(n['lane']==1 and abs(n['time']-at)<.08 for n in notes), (side, at))
        notes = charts.supplement_receptors(charts.transcribe(samples['player'], 'player', 12), receptors['player'], 'player', 12)
        self.assertTrue(any(n['lane']==3 and abs(n['time']-1.8)<.08 for n in notes))

if __name__ == '__main__': unittest.main()
