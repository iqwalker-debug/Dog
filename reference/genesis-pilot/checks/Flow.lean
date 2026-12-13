import Std

/-! Arithmetic for the fictional pilot fixture. The inputs below are assumptions.
The Python check compares actual JavaScript outputs with these fixed counts.
No claim here verifies record provenance, external actions or causal effects. -/
namespace Flow

abbrev Ratio := Nat × Nat
def percent10 (n d : Nat) : Option Nat :=
  if d = 0 then none else some ((2000 * n + d) / (2 * d))

theorem unknown (n : Nat) : percent10 n 0 = none := by simp [percent10]

-- This defines exact half-up rounding to tenths of a percentage point.
def valid (n d k : Nat) : Prop :=
  0 < d ∧ n ≤ d ∧ k ≤ 1000 ∧ percent10 n d = some k ∧
  (2*k)*d ≤ 2000*n + d ∧ 2000*n < (2*k + 1)*d

instance (n d k : Nat) : Decidable (valid n d k) := by
  unfold valid
  infer_instance

theorem midpoint_example : valid 1 16 63 := by decide

-- The two completed cohorts contain four and six visits. The additional
-- proposal changes service type in the solo branch but remains a proposal.
inductive Status where | completed | proposedTrip | proposedSolo
  deriving DecidableEq

def visits (solo : Bool) : List Status :=
  List.replicate 4 .completed ++ List.replicate 6 .completed ++
  [if solo then .proposedSolo else .proposedTrip]

def fixture (solo source : Bool) : List Ratio :=
  let all := visits solo
  let completed := (all.filter (· == .completed)).length
  let trained := all.length -- all visits have current staff listed
  let receipts := 4 + 6 -- one matched receipt per completed visit
  let linked := receipts + 2 -- add both linked expenses
  let ledger := linked + 4 + 1 -- four unlinked receipts and one unlinked cost
  [(3,18), (trained,all.length), (completed,all.length), (receipts,completed),
   (linked,ledger), (1,1), (if source then 1 else 0,1)]

def expected (source : Bool) : List Ratio :=
  [(3,18),(11,11),(10,11),(10,10),(12,17),(1,1),(if source then 1 else 0,1)]

theorem counts (solo source : Bool) : fixture solo source = expected source := by
  cases solo <;> cases source <;> decide

theorem bounds (solo source : Bool) (r : Ratio) (h : r ∈ fixture solo source) :
    r.1 ≤ r.2 ∧ 0 < r.2 := by
  rw [counts] at h
  cases source <;> simp [expected] at h <;>
    rcases h with rfl|rfl|rfl|rfl|rfl|rfl|rfl <;> decide

def results (source : Bool) : List Nat :=
  [167,1000,909,1000,706,1000,if source then 1000 else 0]

theorem percentages (solo source : Bool) :
    (fixture solo source).map (fun p => percent10 p.1 p.2) =
      (results source).map some := by
  cases solo <;> cases source <;> decide

theorem certificates (solo source : Bool) :
    ((fixture solo source).zip (results source)).all
      (fun x => decide (valid x.1.1 x.1.2 x.2)) = true := by
  cases solo <;> cases source <;> decide

def printRows (name : String) (solo source : Bool) : IO Unit := do
  for (p,k) in (fixture solo source).zip (results source) do
    IO.println s!"{name} {p.1} {p.2} {k}"

#eval printRows "before" false false
#eval printRows "solo" true false
#eval printRows "source" false true
#eval printRows "solo_source" true true
end Flow
