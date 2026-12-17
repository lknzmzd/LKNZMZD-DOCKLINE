import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from simulation_scenarios import matrix
class MatrixTests(unittest.TestCase):
    def test_product(self):
        self.assertEqual(matrix([2,0,2],[1,0]),[(0,0),(0,1),(2,0),(2,1)])
    def test_invalid(self):
        for x,y in [([], [0]),([-1],[0]),([6],[0]),([0],[13]),([True],[0])]:
            with self.assertRaises(ValueError):matrix(x,y)
if __name__=="__main__":unittest.main()
