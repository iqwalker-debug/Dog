import Lean
theorem bound0 (x : Int) (lo : 1 ≤ x) (hi : x ≤ 4) : (1000) * x + (0) ≤ (4000) := by omega
theorem bound1 (x : Int) (lo : 5 ≤ x) (hi : x ≤ 7) : (-1000) * x + (7000) ≥ (0) := by omega
theorem bound2 (x : Int) (lo : 1 ≤ x) (hi : x ≤ 4) : (-1000) * x + (4000) ≥ (0) := by omega
theorem twentyPercent (manual assisted : Int) (positive : 0 < manual) (elapsed : 0 ≤ assisted) :
    100 * (manual - assisted) ≥ 20 * manual ↔ 5 * assisted ≤ 4 * manual := by omega
