import sys
import unittest
from main import apply_thresholds

class TestThresholds(unittest.TestCase):
    def test_engaged(self):
        # engaged > 0.5
        probs = {'engaged': 0.6, 'not_engaged': 0.4}
        self.assertEqual(apply_thresholds(probs), 'engaged')

    def test_not_engaged(self):
        # not_engaged > 0.8
        probs = {'engaged': 0.1, 'not_engaged': 0.9}
        self.assertEqual(apply_thresholds(probs), 'not_engaged')

    def test_uncertain_gap(self):
        # engaged <= 0.5 AND not_engaged <= 0.8
        # e.g., engaged=0.3, not_engaged=0.7
        probs = {'engaged': 0.3, 'not_engaged': 0.7}
        self.assertEqual(apply_thresholds(probs), 'uncertain')

    def test_engaged_edge(self):
        # engaged = 0.51 -> engaged
        probs = {'engaged': 0.51, 'not_engaged': 0.49}
        self.assertEqual(apply_thresholds(probs), 'engaged')

    def test_not_engaged_edge(self):
        # not_engaged = 0.81 -> not_engaged
        probs = {'engaged': 0.19, 'not_engaged': 0.81}
        self.assertEqual(apply_thresholds(probs), 'not_engaged')
        
    def test_uncertain_edge(self):
         # engaged = 0.5, not_engaged = 0.5 -> uncertain (since engaged needs > 0.5)
        probs = {'engaged': 0.5, 'not_engaged': 0.5}
        self.assertEqual(apply_thresholds(probs), 'uncertain')
        
        # engaged = 0.2, not_engaged = 0.8 -> uncertain (since not_engaged needs > 0.8)
        probs = {'engaged': 0.2, 'not_engaged': 0.8}
        self.assertEqual(apply_thresholds(probs), 'uncertain')

if __name__ == '__main__':
    unittest.main()
