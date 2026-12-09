"""Export the starter project's cleaned fresher feed for static hosting."""

import json
from pathlib import Path

from jobfeed.feed import fresher_feed, load


ROOT = Path(__file__).resolve().parent


if __name__ == "__main__":
    jobs = fresher_feed(load(ROOT / "data" / "jobs.json"))
    jobs.sort(key=lambda job: job["posted_on"], reverse=True)
    (ROOT / "dist" / "jobs.json").write_text(
        json.dumps(jobs, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
