# Pehla Kadam · Fresher jobs

A mobile-first page for browsing the fictional listings in the Beep starter repo.
Filter by city and search a job title. Listings are shown newest first.

From the repository root:

```sh
pip install pytest
pytest -q
python build_feed.py
python -m http.server 8000 --directory dist
```

Open http://localhost:8000. Run the build script again after editing the source
dataset or Python feed. For static hosting, publish the contents of `dist/`.
