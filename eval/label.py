"""Label each job against YOUR resume.

Run from the eval/ folder:  python label.py
Re-running resumes where you left off (labels.json is saved after every answer).

Scale:
  2 = good fit  - you would apply and have a real chance
  1 = partial   - related, but a stretch or only part of the role fits
  0 = not a fit - wrong field or wrong seniority
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
jobs = json.loads((HERE / "jobs.json").read_text(encoding="utf-8"))
labels_path = HERE / "labels.json"
labels = json.loads(labels_path.read_text()) if labels_path.exists() else {}

for item in jobs:
    key = str(item["id"])
    if key in labels:
        continue
    print(f"\n[{len(labels) + 1}/{len(jobs)}]  Job #{item['id']}")
    print(item["job"])
    while True:
        ans = input("Rate 0 / 1 / 2  (q to quit): ").strip().lower()
        if ans == "q":
            raise SystemExit("Saved. Run again to continue.")
        if ans in {"0", "1", "2"}:
            labels[key] = int(ans)
            labels_path.write_text(json.dumps(labels, indent=2))
            break
        print("Please type 0, 1, 2 or q.")

counts = {r: list(labels.values()).count(r) for r in (0, 1, 2)}
print(f"\nDone. good fit: {counts[2]}, partial: {counts[1]}, not a fit: {counts[0]}")
