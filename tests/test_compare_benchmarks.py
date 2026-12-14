import unittest
from scripts.compare_benchmarks import analyze

def report(i, routing, value):
    return {"schema": 1, "version": "3.6.8", "status": "complete", "routing": routing,
            "replication": str(i), "site": "1", "requestedHours": 1, "warmupHours": .25,
            "initialClock": 0, "startClock": 75, "endClock": 375, "elapsed": 300,
            "initialSeed": i, "maintenanceSeed": i+100, "initialScenario": str(i),
            "initialConfig": "same-config", "configEndpointMatch": True,
            "metrics": {"customerItemsPerHour": value}}

class PairedTests(unittest.TestCase):
    def test_matched(self):
        rows = [report(i, r, 10+(i if r == "optimized" else 0))
                for i in (1, 2, 3) for r in ("native", "optimized")]
        result = analyze(rows, "customerItemsPerHour")
        self.assertEqual(result["mean_difference"], 2)
        self.assertEqual(result["n"], 3)
        self.assertAlmostEqual(result["standard_error"], 1/(3**.5))
        self.assertAlmostEqual(result["interval_95"][0], 2-4.303/(3**.5))
    def test_one_pair(self):
        result = analyze([report(1, "native", 0), report(1, "optimized", 0)], "customerItemsPerHour")
        self.assertIsNone(result["interval_95"])
    def test_bad_pair(self):
        a,b = report(1, "native", 1),report(1, "optimized", 2)
        for k,v in [("gameRelease","3.6.9"),("initialScenario","wrong"),("status","invalid"),("configEndpointMatch",False),("elapsed",1),("initialSeed",42)]:
            with self.subTest(field=k),self.assertRaises(ValueError):
                analyze([a,{**b,k:v}],"customerItemsPerHour")
        with self.assertRaises(ValueError):
            analyze([a,b,b],"customerItemsPerHour")
        with self.assertRaises(ValueError):
            analyze([a],"customerItemsPerHour")
    def test_repeated_seed(self):
        a,b = report(1,"native",1),report(1,"optimized",2)
        with self.assertRaises(ValueError):
            analyze([a,b,{**a,"replication":"2"},{**b,"replication":"2"}],"customerItemsPerHour")

if __name__ == "__main__":
    unittest.main()
