#!/usr/bin/env python3
"""
EC224 RAG ingest (v2, Nov 2026).

Builds the course AI's search index from two sources:
  1. the student pages of the site (home, week hubs, figures, slides, videos, practice);
     only those, matched by INCLUDE below, so dev pages, audits and references stay out;
  2. Naveen's student textbook, assets/textbooks/weekN-textbook.pdf, chunked so every
     passage remembers its PDF page (the course AI links straight to it).

Embeddings come from Pinecone's hosted model (llama-text-embed-v2, 1024-dim), so the
course AI has no Gemini embedding quota to run out of. Chunks whose text has not changed
since the last run are not embedded again (a hash is stored with each vector), and
vectors whose page or chapter no longer exists are deleted, so the index always matches
the repo exactly.

Secrets (environment or a local .env file): PINECONE_API_KEY

Usage:
    python rag-chatbot/ingest.py --local .        # from the site repo root (what CI runs)
    python rag-chatbot/ingest.py --local . --dry  # list what would be indexed, no API calls
"""

import os
import re
import sys
import time
import json
import hashlib
import unicodedata
from collections import deque
from urllib.parse import urljoin, urldefrag, urlparse

import requests
from bs4 import BeautifulSoup

# ─────────────────────────── config ───────────────────────────
BASE_URL       = "https://falconeconsim.github.io/"
ALLOWED_HOST   = "falconeconsim.github.io"
PINECONE_INDEX = "ec224-v2"       # the old Gemini-embedded index "ec224" is left untouched (rollback)
NAMESPACE      = "__default__"
EMBED_MODEL    = "llama-text-embed-v2"
EMBED_DIM      = 1024
PC_API         = "https://api.pinecone.io"
PC_VERSION     = "2025-04"

CHUNK_WORDS    = 400
CHUNK_OVERLAP  = 60
MAX_PAGES      = 200
REQUEST_PAUSE  = 0.3
EMBED_BATCH    = 48
UPSERT_BATCH   = 96
TEXTBOOK_DIR   = "assets/textbooks"

# Only these site pages are indexed (path relative to the site root).
INCLUDE = re.compile(r"^(index\.html|week\d+(-(viz|slides|videos|practice))?\.html)$")
HTML_SUFFIXES = (".html", "/")

PINECONE_API_KEY = None
PINECONE_HOST    = None

HEADERS_HTML = {"User-Agent": "ec224-rag-ingest/2.0 (+course site indexer)"}


# ─────────────────────── tiny .env loader (no dep) ───────────────────────
def load_dotenv(path=".env"):
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


# ─────────────────────────── crawling ───────────────────────────
def normalize(url):
    url, _ = urldefrag(url)            # drop #fragment
    if url.endswith("index.html"):
        url = url[: -len("index.html")]
    return url



def is_crawlable(url):
    p = urlparse(url)
    if p.scheme not in ("http", "https") or p.netloc != ALLOWED_HOST:
        return False
    path = p.path.lstrip("/")
    return path == "" or bool(INCLUDE.match(path))

def fetch(url):
    try:
        r = requests.get(url, headers=HEADERS_HTML, timeout=20)
    except requests.RequestException as e:
        print(f"    ! fetch error: {e}")
        return None
    if r.status_code != 200:
        print(f"    ! HTTP {r.status_code}")
        return None
    ctype = r.headers.get("Content-Type", "")
    if "text/html" not in ctype:
        return None
    return r.text


def extract(html):
    """Return (title, clean_text)."""
    soup = BeautifulSoup(html, "html.parser")

    # drop non-content elements entirely
    for tag in soup(["script", "style", "noscript", "nav", "footer", "header", "iframe", "svg"]):
        tag.decompose()
    # drop elements by class/id that are chrome, not content
    CHROME = ["top-bar", "left-nav", "sidebar", "breadcrumb", "dev-banner",
              "hub-footer", "site-footer", "footer", "nav", "skip-link"]
    for el in soup.find_all(attrs={"class": True}):
        if el.attrs is None:          # already removed as a descendant of a decomposed node
            continue
        cls = " ".join(el.get("class") or []).lower()
        if any(c in cls for c in CHROME):
            el.decompose()

    title = ""
    if soup.title and soup.title.string:
        title = soup.title.string.strip()
    elif soup.find("h1"):
        title = soup.find("h1").get_text(strip=True)

    root = soup.find("main") or soup.body or soup
    text = root.get_text(separator=" ", strip=True)
    text = re.sub(r"\s+", " ", text).strip()
    return title, text


def crawl():
    """BFS the site; return list of {url, title, text}."""
    seen, queue, pages = set(), deque([normalize(BASE_URL)]), []
    while queue and len(pages) < MAX_PAGES:
        url = queue.popleft()
        if url in seen:
            continue
        seen.add(url)
        print(f"[crawl] {url}")
        html = fetch(url)
        time.sleep(REQUEST_PAUSE)
        if not html:
            continue

        title, text = extract(html)
        if len(text.split()) >= 30:          # skip near-empty pages
            pages.append({"url": url, "title": title, "text": text})
            print(f"    + {len(text.split())} words  |  {title[:60]}")
        else:
            print(f"    - skipped (only {len(text.split())} words of content)")

        # enqueue same-site links
        for a in BeautifulSoup(html, "html.parser").find_all("a", href=True):
            link = normalize(urljoin(url, a["href"]))
            if is_crawlable(link) and link not in seen:
                queue.append(link)

    print(f"\n[crawl] done: {len(pages)} content pages\n")
    return pages


def path_to_url(rel_path):
    """Map a repo-relative HTML path to its live URL under BASE_URL.
    e.g. 'index.html' -> BASE_URL ; 'week2.html' -> BASE_URL+'week2.html'."""
    rel = rel_path.replace(os.sep, "/").lstrip("./")
    return normalize(urljoin(BASE_URL, rel))


def crawl_local(root):
    """Read the repo's own *.html from disk instead of crawling over HTTP.

    Used by CI so we embed exactly what was just pushed, no waiting for the
    GitHub Pages redeploy, no stale-content race. Applies the SAME exclude
    filters as the live crawl so the embedded set matches production."""
    pages = []
    for dirpath, dirnames, filenames in os.walk(root):
        # never descend into VCS / tooling / asset dirs
        dirnames[:] = [d for d in dirnames if d not in
                       (".git", ".github", "node_modules", "__pycache__", "assets", "media", "review")]
        for fn in sorted(filenames):
            if not fn.lower().endswith(".html"):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, root)
            url = path_to_url(rel)
            if not is_crawlable(url):          # honor EXCLUDE_PATTERNS / dev pages
                print(f"[local] skip (excluded)  {rel}")
                continue
            with open(full, "r", encoding="utf-8") as f:
                html = f.read()
            title, text = extract(html)
            if len(text.split()) >= 30:
                pages.append({"url": url, "title": title, "text": text})
                print(f"[local] + {len(text.split()):5d} words  {rel}  ->  {url}")
            else:
                print(f"[local] - skipped (only {len(text.split())} words)  {rel}")
    print(f"\n[local] done: {len(pages)} content pages from {root}\n")
    return pages


# ─────────────────────────── chunking ───────────────────────────
def chunk_words(text, size=CHUNK_WORDS, overlap=CHUNK_OVERLAP):
    words, chunks, i = text.split(), [], 0
    step = max(1, size - overlap)
    while i < len(words):
        chunks.append(" ".join(words[i: i + size]))
        if i + size >= len(words):
            break
        i += step
    return chunks


def chunk_hash(*parts):
    return hashlib.sha1("\x1f".join(str(p) for p in parts).encode("utf-8")).hexdigest()[:16]


def build_chunks(pages):
    out = []
    for pg in pages:
        for idx, ch in enumerate(chunk_words(pg["text"])):
            slug = re.sub(r"[^a-z0-9]+", "-", pg["url"].lower()).strip("-")
            vid = f"{slug}-{idx}"
            if len(vid) > 100:
                vid = hashlib.md5(pg["url"].encode()).hexdigest() + f"-{idx}"
            out.append({"id": vid, "text": ch, "meta": {
                "text": ch, "url": pg["url"], "title": pg["title"], "chunk": idx, "source_type": "page"}})
    return out


# ─────────────────────────── textbook ───────────────────────────
def clean_pdf_text(t):
    t = unicodedata.normalize("NFKC", t)          # math italic X -> X, ligatures -> letters
    t = t.replace("−", "-")
    return re.sub(r"\s+", " ", t).strip()


def textbook_chunks(root):
    """Chunk each weekN-textbook.pdf across pages; each chunk keeps the page it starts on."""
    from pypdf import PdfReader
    out = []
    folder = os.path.join(root, TEXTBOOK_DIR)
    if not os.path.isdir(folder):
        print(f"[textbook] no folder {folder}")
        return out
    for fn in sorted(os.listdir(folder), key=lambda s: int(re.sub(r"\D", "", s) or 0)):
        m = re.match(r"week(\d+)-textbook\.pdf$", fn)
        if not m:
            continue
        ch = int(m.group(1))
        words = []                       # (word, page)
        for pno, page in enumerate(PdfReader(os.path.join(folder, fn)).pages, start=1):
            for w in clean_pdf_text(page.extract_text() or "").split():
                words.append((w, pno))
        step, i, idx = CHUNK_WORDS - CHUNK_OVERLAP, 0, 0
        while i < len(words):
            seg = words[i: i + CHUNK_WORDS]
            text = " ".join(w for w, _ in seg)
            page = seg[0][1]
            url = f"{BASE_URL}{TEXTBOOK_DIR}/{fn}#page={page}"
            out.append({"id": f"textbook-w{ch:02d}-{idx}", "text": f"Textbook chapter {ch}. {text}", "meta": {
                "text": text, "url": url, "title": f"Textbook, Ch. {ch}", "chapter": ch, "page": page,
                "chunk": idx, "source_type": "textbook"}})
            idx += 1
            if i + CHUNK_WORDS >= len(words):
                break
            i += step
        print(f"[textbook] ch {ch}: {idx} chunks, {len(words)} words")
    return out


# ─────────────────────────── pinecone ───────────────────────────
def pc_headers():
    return {"Api-Key": PINECONE_API_KEY, "Content-Type": "application/json", "X-Pinecone-API-Version": PC_VERSION}


def pc(method, url, retries=6, **kw):
    for attempt in range(retries):
        r = requests.request(method, url, headers=pc_headers(), timeout=60, **kw)
        if r.status_code in (429, 500, 502, 503):
            wait = min(60, 2 ** attempt * 2)
            print(f"    ... pinecone {r.status_code}, retry in {wait}s")
            time.sleep(wait)
            continue
        return r
    return r


def ensure_index():
    r = pc("GET", f"{PC_API}/indexes/{PINECONE_INDEX}")
    if r.status_code == 404:
        print(f"[index] creating {PINECONE_INDEX} ({EMBED_DIM}-dim cosine)")
        r = pc("POST", f"{PC_API}/indexes", json={"name": PINECONE_INDEX, "dimension": EMBED_DIM, "metric": "cosine",
               "spec": {"serverless": {"cloud": "aws", "region": "us-east-1"}}})
        if r.status_code not in (200, 201, 202):
            raise RuntimeError(f"create index failed {r.status_code}: {r.text[:300]}")
        for _ in range(60):
            time.sleep(3)
            r = pc("GET", f"{PC_API}/indexes/{PINECONE_INDEX}")
            if r.ok and r.json().get("status", {}).get("ready"):
                break
    if not r.ok:
        raise RuntimeError(f"describe index failed {r.status_code}: {r.text[:300]}")
    return "https://" + r.json()["host"]


def embed_batch(texts):
    r = pc("POST", f"{PC_API}/embed", json={"model": EMBED_MODEL,
           "parameters": {"input_type": "passage", "dimension": EMBED_DIM, "truncate": "END"},
           "inputs": [{"text": t} for t in texts]})
    if not r.ok:
        raise RuntimeError(f"embed failed {r.status_code}: {r.text[:300]}")
    return [d["values"] for d in r.json()["data"]]


def existing_hashes(ids):
    """{id: stored hash} for the ids already in the index."""
    out = {}
    for i in range(0, len(ids), 100):
        part = ids[i: i + 100]
        r = pc("GET", f"{PINECONE_HOST}/vectors/fetch", params=[("ids", x) for x in part] + [("namespace", NAMESPACE)])
        if not r.ok:
            raise RuntimeError(f"fetch failed {r.status_code}: {r.text[:300]}")
        for vid, v in (r.json().get("vectors") or {}).items():
            out[vid] = (v.get("metadata") or {}).get("h")
    return out


def all_ids():
    ids, token = [], None
    while True:
        params = {"namespace": NAMESPACE, "limit": 100}
        if token:
            params["paginationToken"] = token
        r = pc("GET", f"{PINECONE_HOST}/vectors/list", params=params)
        if r.status_code == 404:
            return ids
        if not r.ok:
            raise RuntimeError(f"list failed {r.status_code}: {r.text[:300]}")
        d = r.json()
        ids += [v["id"] for v in d.get("vectors", [])]
        token = (d.get("pagination") or {}).get("next")
        if not token:
            return ids


def upsert(vectors):
    r = pc("POST", f"{PINECONE_HOST}/vectors/upsert", json={"vectors": vectors, "namespace": NAMESPACE})
    if not r.ok:
        raise RuntimeError(f"upsert failed {r.status_code}: {r.text[:300]}")


def delete(ids):
    for i in range(0, len(ids), 1000):
        r = pc("POST", f"{PINECONE_HOST}/vectors/delete", json={"ids": ids[i: i + 1000], "namespace": NAMESPACE})
        if not r.ok:
            raise RuntimeError(f"delete failed {r.status_code}: {r.text[:300]}")


# ─────────────────────────── main ───────────────────────────
def main():
    global PINECONE_API_KEY, PINECONE_HOST
    load_dotenv()
    argv = sys.argv[1:]
    dry = "--dry" in argv
    local_dir = None
    if "--local" in argv:
        i = argv.index("--local")
        local_dir = argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith("-") else "."
    elif os.environ.get("INGEST_LOCAL_DIR"):
        local_dir = os.environ["INGEST_LOCAL_DIR"]
    if not local_dir:
        sys.exit("Run from the site repo with --local . (the textbook PDFs are read from disk).")

    pages = crawl_local(local_dir)
    if not pages:
        sys.exit("No pages found: run from the site repo root.")
    chunks = build_chunks(pages) + textbook_chunks(local_dir)
    for c in chunks:
        c["meta"]["h"] = chunk_hash(c["text"], c["meta"]["url"], c["meta"]["title"])
    print(f"[chunk] {len(chunks)} chunks ({sum(1 for c in chunks if c['meta']['source_type'] == 'textbook')} textbook)")
    if dry:
        print("[dry] no API calls.")
        return

    PINECONE_API_KEY = os.environ.get("PINECONE_API_KEY")
    if not PINECONE_API_KEY:
        sys.exit("ERROR: set PINECONE_API_KEY (env or .env file).")
    PINECONE_HOST = ensure_index()

    have = existing_hashes([c["id"] for c in chunks])
    todo = [c for c in chunks if have.get(c["id"]) != c["meta"]["h"]]
    print(f"[embed] {len(todo)} new or changed chunks, {len(chunks) - len(todo)} unchanged")

    batch = []
    for i in range(0, len(todo), EMBED_BATCH):
        part = todo[i: i + EMBED_BATCH]
        vecs = embed_batch([c["text"] for c in part])
        batch += [{"id": c["id"], "values": v, "metadata": c["meta"]} for c, v in zip(part, vecs)]
        print(f"  embedded {min(i + EMBED_BATCH, len(todo))}/{len(todo)}")
        if len(batch) >= UPSERT_BATCH:
            upsert(batch); batch = []
        time.sleep(0.5)
    if batch:
        upsert(batch)

    keep = {c["id"] for c in chunks}
    stale = [x for x in all_ids() if x not in keep]
    if stale:
        print(f"[purge] deleting {len(stale)} vectors whose page or chapter is gone")
        delete(stale)
    print(f"\nDone. {len(chunks)} chunks in index '{PINECONE_INDEX}' ({len(todo)} embedded this run).")


if __name__ == "__main__":
    main()
