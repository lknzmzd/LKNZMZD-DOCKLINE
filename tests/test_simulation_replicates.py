import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from simulation_replicates import summarize,seeds,aggregate
class StatsTests(unittest.TestCase):
    def test_summary(self):
        r=summarize([1,2,3,None,float("nan")])
        self.assertEqual(r["n"],3)
        self.assertEqual(r["mean"],2)
        self.assertEqual(r["sd"],1)
        self.assertAlmostEqual(r["ci95"][0],2-4.303/3**.5)
    def test_missing(self):
        self.assertIsNone(summarize([None])["mean"])
        self.assertIsNone(summarize([1])["ci95"])
    def test_seed(self):
        a=seeds(4294967295,30)
        self.assertEqual(len(set(a)),30)
        self.assertTrue(all(1<=x<=4294967295 for x in a))
        self.assertEqual(a,seeds(4294967295,30))
    def test_pair(self):
        self.assertEqual(aggregate([{"optimized_minus_native":{"distance":-2}}])["distance"]["mean"],-2)
if __name__=="__main__":unittest.main()
