#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/collect_ielts_tests.py
==============================
Automated end-to-end pipeline to discover, crawl, import (Cambridge PDFs & text),
enrich (optional Gemini AI), catalog, and validate IELTS tests into:
  - public/data/ielts/catalog.json
  - public/data/ielts/tests/<test_id>.json

Examples:
  # 1. Probe all configured web sources (filters out Cloudflare/CAPTCHA):
  python -u scripts/collect_ielts_tests.py --auto-discover

  # 2. Auto-crawl real IELTS tests with checkpointing:
  python -u scripts/collect_ielts_tests.py --auto-crawl --target 5 --validate

  # 3. Auto-import all new Cambridge PDFs dropped into scripts/input_pdfs/:
  python -u scripts/collect_ielts_tests.py --auto-import-pdfs --validate
  python -u scripts/collect_ielts_tests.py --auto-import-pdfs --use-gemini --validate

  # 4. Scrape a specific URL or adapter directly:
  python -u scripts/collect_ielts_tests.py --source mini-ielts --limit 3 --validate

  # 5. Seed the 2 built-in 40+40 Full Sample Tests & validate everything:
  python -u scripts/collect_ielts_tests.py --seed-samples --validate
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import re
import shutil
import sys
import time
import urllib.parse
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
IELTS_DATA_DIR = ROOT / "public" / "data" / "ielts"
TESTS_DIR = IELTS_DATA_DIR / "tests"
AUDIO_DIR = IELTS_DATA_DIR / "audio"
CATALOG_PATH = IELTS_DATA_DIR / "catalog.json"

SOURCES_CONFIG_PATH = SCRIPTS_DIR / "ielts_sources_config.json"
DEFAULT_PDF_INPUT_DIR = SCRIPTS_DIR / "input_pdfs"
CACHE_DIR = SCRIPTS_DIR / "cache"
RAW_CACHE_DIR = CACHE_DIR / "ielts_raw"
CRAWL_STATE_PATH = CACHE_DIR / "ielts_crawl_state.json"
DISCOVER_REPORT_PATH = CACHE_DIR / "ielts_discover_report.json"
PDF_IMPORTED_LOG_PATH = CACHE_DIR / "ielts_pdf_imported.json"
GEMINI_CACHE_PATH = CACHE_DIR / "ielts_gemini_cache.json"

ALLOWED_MODULES = {"Academic", "General"}
ALLOWED_QTYPES = {
    "tfng",
    "ynng",
    "matching-headings",
    "matching-info",
    "mcq-single",
    "mcq-multi",
    "fill-blank",
}

DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

STOPWORDS = {
    "the", "and", "for", "that", "with", "from", "this", "have", "were", "been",
    "which", "their", "about", "there", "would", "could", "should", "into", "more",
    "than", "also", "some", "many", "most", "such", "only", "when", "what", "where",
    "they", "them", "these", "those", "does", "not", "are", "was", "has", "had",
    "its", "can", "may", "will", "one", "two", "true", "false", "given", "statement",
}


class BlockedByOriginError(RuntimeError):
    """Raised when an origin blocks access or presents an anti-bot/CAPTCHA gate."""


class ScannedPdfError(RuntimeError):
    """Raised when a PDF is image-only (scanned) with no extractable text layer."""


# =============================================================================
# UTILITY HELPERS
# =============================================================================

def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return s or f"ielts-test-{int(time.time())}"


def clean_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def split_sentences(paragraph_text: str) -> List[str]:
    clean = clean_ws(paragraph_text)
    if not clean:
        return []
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"'“‘(])", clean)
    return [p.strip() for p in parts if len(p.strip()) >= 4]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_json_safe(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def save_json_safe(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def load_env_gemini_key() -> Optional[str]:
    for key_name in ("GEMINI_API_KEY", "VITE_GEMINI_API_KEY"):
        val = os.environ.get(key_name)
        if val:
            return val.strip()
    for env_file in (ROOT / ".env.local", ROOT / ".env"):
        if env_file.exists():
            for line in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
                m = re.match(r"^\s*(?:VITE_)?GEMINI_API_KEY\s*=\s*['\"]?([^'\"\r\n#]+)", line)
                if m:
                    return m.group(1).strip()
    return None


def parse_cookies_arg(cookies_arg: Optional[str]) -> Dict[str, str]:
    """Load cookies from a Netscape cookies.txt file, JSON file, or 'k=v; k2=v2' string."""
    if not cookies_arg:
        return {}
    p = Path(cookies_arg)
    if p.exists() and p.is_file():
        raw = p.read_text(encoding="utf-8", errors="ignore").strip()
        if raw.startswith("{") or raw.startswith("["):
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                return {str(k): str(v) for k, v in parsed.items()}
            if isinstance(parsed, list):
                return {str(c["name"]): str(c["value"]) for c in parsed if "name" in c and "value" in c}
        jar: Dict[str, str] = {}
        for line in raw.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) >= 7:
                jar[cols[5]] = cols[6]
            elif "=" in line:
                k, v = line.split("=", 1)
                jar[k.strip()] = v.strip()
        return jar

    jar = {}
    for pair in cookies_arg.split(";"):
        if "=" in pair:
            k, v = pair.split("=", 1)
            jar[k.strip()] = v.strip()
    return jar


def infer_test_metadata(raw_name: str, fallback_text: str = "") -> Dict[str, Any]:
    """Infer source, series, year, testNumber, and module from title/filename/text."""
    haystack = f"{raw_name}\n{fallback_text[:600]}"
    cam_match = re.search(r"cambridge\s*(?:ielts)?\s*(\d{1,2})", haystack, re.I)
    test_match = re.search(r"test\s*[-_#]?\s*(\d{1,2})", haystack, re.I)
    year_match = re.search(r"\b(201\d|202\d)\b", haystack)

    test_num = int(test_match.group(1)) if test_match else 1
    is_general = bool(re.search(r"\bgeneral\s+training\b|\bgt\b", haystack, re.I))
    module = "General" if is_general else "Academic"

    if cam_match:
        book_num = int(cam_match.group(1))
        series = "Cambridge"
        source = f"Cambridge {book_num}"
        year = int(year_match.group(1)) if year_match else min(2026, 2005 + book_num)
        title = f"Cambridge IELTS {book_num} — Test {test_num}"
        tid = f"cambridge-{book_num}-test-{test_num}"
    else:
        series = "Recent Actual"
        year = int(year_match.group(1)) if year_match else 2025
        source = f"Recent Actual {year}"
        clean_stem = re.sub(r"[_-]+", " ", Path(raw_name).stem).strip()
        title = clean_stem if len(clean_stem) >= 4 else f"Recent Actual IELTS {year} — Test {test_num}"
        tid = slugify(f"{Path(raw_name).stem}")[:64]

    return {
        "id": tid,
        "title": title,
        "source": source,
        "series": series,
        "year": year,
        "testNumber": test_num,
        "module": module,
        "difficulty": "Band 6.5–7.5",
    }


def find_best_evidence_sentence(
    query_text: str,
    answer_text: str,
    paragraphs: List[Dict[str, Any]],
) -> Tuple[str, str]:
    """
    Find the highest keyword-overlap sentence in `paragraphs` for a question so
    clicking 'Định vị dẫn chứng' jumps to the most relevant sentence automatically.
    """
    tokens = {
        w.lower()
        for w in re.findall(r"[a-zA-Z0-9]{3,}", f"{query_text} {answer_text}")
        if w.lower() not in STOPWORDS
    }
    ans_tokens = {
        w.lower()
        for w in re.findall(r"[a-zA-Z0-9]{3,}", str(answer_text))
        if w.lower() not in STOPWORDS
    }

    best_id = ""
    best_text = ""
    best_score = -1.0

    for para in paragraphs:
        for s in para.get("sentences", []):
            stext = s.get("text", "")
            sid = s.get("id", "")
            if not best_id and sid:
                best_id, best_text = sid, stext
            s_tokens = {w.lower() for w in re.findall(r"[a-zA-Z0-9]{3,}", stext)}
            overlap = len(tokens & s_tokens)
            ans_bonus = 3.0 * len(ans_tokens & s_tokens)
            score = overlap + ans_bonus
            if score > best_score:
                best_score = score
                best_id = sid
                best_text = stext

    return best_id, best_text[:280]


def ensure_input_pdfs_dir() -> Path:
    DEFAULT_PDF_INPUT_DIR.mkdir(parents=True, exist_ok=True)
    readme = DEFAULT_PDF_INPUT_DIR / "README.txt"
    if not readme.exists():
        readme.write_text(
            "Đặt file PDF Cambridge (Cambridge_18_Test_1.pdf hoặc Cambridge_IELTS_18.pdf) vào thư mục này\n"
            "rồi chạy: python -u scripts/collect_ielts_tests.py --auto-import-pdfs --validate\n",
            encoding="utf-8",
        )
    return DEFAULT_PDF_INPUT_DIR


# =============================================================================
# MODE 1: HTTP FETCHER (curl_cffi Chrome Impersonate / requests) + RAW CACHE
# =============================================================================

class HttpFetcher:
    """Rate-limited, retry-capable HTTP client with persistent raw HTML caching."""

    def __init__(
        self,
        cache_dir: Path = RAW_CACHE_DIR,
        delay: float = 1.2,
        retries: int = 3,
        cookies: Optional[Dict[str, str]] = None,
        use_cache: bool = True,
    ):
        self.cache_dir = cache_dir
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.delay = max(0.0, delay)
        self.retries = max(1, retries)
        self.cookies = cookies or {}
        self.use_cache = use_cache
        self._last_request_ts = 0.0
        self._session, self._backend = self._init_session()

    def _init_session(self) -> Tuple[Any, str]:
        try:
            from curl_cffi import requests as cffi_requests  # type: ignore

            sess = cffi_requests.Session(impersonate="chrome")
            sess.headers.update({"Accept-Language": "en-US,en;q=0.9"})
            return sess, "curl_cffi(chrome)"
        except ImportError:
            import requests  # type: ignore

            sess = requests.Session()
            sess.headers.update({
                "User-Agent": DEFAULT_USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
            })
            return sess, "requests"

    def _cache_path(self, url: str) -> Path:
        digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:16]
        return self.cache_dir / f"{digest}.html"

    def _polite_sleep(self) -> None:
        if self.delay <= 0 or self._last_request_ts == 0.0:
            return
        elapsed = time.time() - self._last_request_ts
        wait = self.delay + random.uniform(0.1, 0.45) - elapsed
        if wait > 0:
            time.sleep(wait)

    def fetch_html(self, url: str, allow_cache: Optional[bool] = None) -> str:
        use_c = self.use_cache if allow_cache is None else allow_cache
        cpath = self._cache_path(url)
        if use_c and cpath.exists():
            return cpath.read_text(encoding="utf-8", errors="ignore")

        last_err: Optional[Exception] = None
        for attempt in range(1, self.retries + 1):
            self._polite_sleep()
            try:
                self._last_request_ts = time.time()
                resp = self._session.get(url, cookies=self.cookies, timeout=25)
                if resp.status_code in (401, 403, 503):
                    raise BlockedByOriginError(
                        f"HTTP {resp.status_code} tại {url} (bị chặn hoặc cần đăng nhập --cookies)."
                    )
                if resp.status_code == 429:
                    backoff = (2 ** attempt) + random.uniform(0.5, 1.5)
                    print(f"  [rate-limit 429] Chờ {backoff:.1f}s ({attempt}/{self.retries})...")
                    time.sleep(backoff)
                    continue
                resp.raise_for_status()
                html_text = resp.text

                lower_head = html_text[:4500].lower()
                if any(marker in lower_head for marker in (
                    "cf-turnstile", "g-recaptcha", "h-captcha", "verify you are human",
                    "just a moment...", "attention required! | cloudflare"
                )):
                    raise BlockedByOriginError(
                        f"Trang {url} yêu cầu xác minh Cloudflare/CAPTCHA. Dừng an toàn."
                    )

                if use_c:
                    cpath.write_text(html_text, encoding="utf-8")
                    cpath.with_suffix(".meta.json").write_text(
                        json.dumps({"url": url, "fetchedAt": int(time.time()), "backend": self._backend}, indent=2),
                        encoding="utf-8",
                    )
                return html_text
            except BlockedByOriginError:
                raise
            except Exception as exc:
                last_err = exc
                if attempt < self.retries:
                    backoff = (1.5 ** attempt) + random.uniform(0.2, 0.7)
                    print(f"  [retry {attempt}/{self.retries}] {url}: {exc} (chờ {backoff:.1f}s)")
                    time.sleep(backoff)

        raise RuntimeError(f"Không thể tải {url} sau {self.retries} lần thử: {last_err}")

    def download_audio(self, audio_url: str, dest_path: Path) -> str:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        if not dest_path.exists():
            self._polite_sleep()
            self._last_request_ts = time.time()
            resp = self._session.get(audio_url, cookies=self.cookies, timeout=45, stream=True)
            resp.raise_for_status()
            with open(dest_path, "wb") as f:
                for chunk in resp.iter_content(chunk_size=16384):
                    if chunk:
                        f.write(chunk)
        rel = dest_path.relative_to(ROOT / "public").as_posix()
        return f"/{rel}"


# =============================================================================
# WEB ADAPTERS (REAL DOM-VERIFIED SELECTORS)
# =============================================================================

class BaseIeltsAdapter(ABC):
    name: str = "base"

    def __init__(self, fetcher: HttpFetcher, download_audio: bool = False):
        self.fetcher = fetcher
        self.download_audio = download_audio

    @abstractmethod
    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        """Return up to `limit` test detail URLs from an index/archive or direct URL."""

    @abstractmethod
    def parse_test(self, html_text: str, page_url: str) -> Dict[str, Any]:
        """Parse raw HTML into the unified IeltsFullTest JSON structure."""


class MiniIeltsAdapter(BaseIeltsAdapter):
    """
    Verified live adapter for mini-ielts.com (/view-solution/reading/<slug>):
    - Answer Table: first <table> (e.g. '1. TRUE', '8. symbols') + inline span.answer
    - Passage prose: div.reading-text (labeled A, B, C...)
    - Question groups: div.exam-section with h2 ranges, <select id="qN">, <input id="qN">, radios
    """

    name = "mini-ielts"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        from bs4 import BeautifulSoup  # type: ignore

        target = source_url if source_url.startswith("http") else "https://mini-ielts.com/reading"
        # Direct solution/test URL
        if re.search(r"/\d+/(?:view-solution/)?reading/", target, re.I):
            sol = re.sub(r"/(\d+)/reading/", r"/\1/view-solution/reading/", target)
            return [sol]

        urls: List[str] = []
        seen_ids: Set[str] = set()
        page_num = 1
        max_pages = max(1, (limit // 10) + 2)

        while len(urls) < limit and page_num <= max_pages:
            page_url = target if page_num == 1 else f"{target}?page={page_num}"
            html_text = self.fetcher.fetch_html(page_url)
            soup = BeautifulSoup(html_text, "html.parser")
            found_this_page = 0
            for a in soup.find_all("a", href=True):
                href = urllib.parse.urljoin(page_url, a["href"].strip())
                m = re.search(r"mini-ielts\.com/(\d+)/reading/([a-z0-9-]+)", href, re.I)
                if m:
                    num_id, slug = m.group(1), m.group(2)
                    if num_id not in seen_ids:
                        seen_ids.add(num_id)
                        urls.append(f"https://mini-ielts.com/{num_id}/view-solution/reading/{slug}")
                        found_this_page += 1
                        if len(urls) >= limit:
                            break
            if found_this_page == 0:
                break
            page_num += 1

        return urls[:limit]

    def _clean_mini_answer(self, raw: str, gtype: str, valid_keys: Set[str]) -> Tuple[Any, List[str]]:
        txt = re.sub(r"^(?:\d+\s*[\.\)]\s*)?(?:Answer\s*:\s*)?", "", clean_ws(raw), flags=re.I)
        txt = re.sub(r"\bIN\s+ANY\s+ORDERS?\b", "", txt, flags=re.I).strip()
        txt = re.sub(r"\s*,\s*$", "", txt).strip()

        if gtype in ("tfng", "ynng"):
            up = txt.upper()
            if "NOT GIVEN" in up or up == "NG":
                return "NOT GIVEN", ["NOT GIVEN"]
            if "TRUE" in up:
                return "TRUE", ["TRUE"]
            if "FALSE" in up:
                return "FALSE", ["FALSE"]
            if "YES" in up:
                return "YES", ["YES"]
            if "NO" in up:
                return "NO", ["NO"]

        if gtype in ("matching-headings", "matching-info", "mcq-single"):
            # Handle multi-key strings like "C, D, E" -> pick first valid key
            parts = [p.strip() for p in re.split(r"[,/&]|(?:\bor\b)", txt, flags=re.I) if p.strip()]
            for p in parts:
                token = p.split()[0].rstrip(".)").strip()
                if not valid_keys or token.upper() in valid_keys:
                    return token, [token]
            if valid_keys:
                first_tok = txt.split()[0].rstrip(".)") if txt else sorted(valid_keys)[0]
                return (first_tok if first_tok.upper() in valid_keys else sorted(valid_keys)[0]), []
            return txt, [txt]

        # Fill-blank: support slash/OR accepted variants like "symbols / signs" or "400 / four hundred"
        variants = [v.strip() for v in re.split(r"\s*/\s*|\s+OR\s+", txt) if v.strip()]
        variants = [re.sub(r"\([^)]*\)", "", v).strip() or v for v in variants]
        primary = variants[0] if variants else txt
        return primary, list(dict.fromkeys([primary] + variants))

    def parse_test(self, html_text: str, page_url: str) -> Dict[str, Any]:
        from bs4 import BeautifulSoup  # type: ignore

        if "<configuration>" in html_text or "customErrors" in html_text:
            raise ValueError(f"Trang {page_url} trả về lỗi server ASP.NET (<configuration>).")

        soup = BeautifulSoup(html_text, "html.parser")
        reading_div = soup.select_one("div.reading-text")
        exam_sections = soup.select("div.exam-section")
        if not reading_div or not exam_sections:
            raise ValueError(f"Không tìm thấy div.reading-text hoặc div.exam-section tại {page_url}")

        # 1. Title & ID (prefer div.reading-text h2 or 'Solution for:' heading over generic 'Exam Review')
        raw_title = ""
        rt_heading = reading_div.find(["h1", "h2", "h3"])
        if rt_heading:
            cand = clean_ws(rt_heading.get_text(" ", strip=True))
            if cand and cand.lower() not in ("exam review", "answer table", "reading passage"):
                raw_title = cand
        if not raw_title:
            for h in soup.find_all(["h1", "h2"]):
                cand = clean_ws(h.get_text(" ", strip=True))
                if cand.lower().startswith("solution for:"):
                    raw_title = re.sub(r"^Solution\s+for\s*:\s*", "", cand, flags=re.I).strip()
                    break
        if not raw_title:
            slug_part = page_url.rstrip("/").split("/")[-1]
            raw_title = slug_part.replace("-", " ").title() or "Mini-IELTS Reading Practice"

        m_id = re.search(r"/(\d+)/", page_url)
        num_id = m_id.group(1) if m_id else hashlib.sha1(page_url.encode()).hexdigest()[:6]
        tid = f"mini-ielts-{num_id}-{slugify(raw_title)[:36]}".rstrip("-")

        # 2. Extract Answer Table (authoritative fallback)
        ans_table: Dict[int, str] = {}
        table = soup.find("table")
        if table:
            for td in table.find_all(["td", "th"]):
                cell = clean_ws(td.get_text(" ", strip=True))
                m = re.match(r"^(\d{1,2})\s*[\.\)]\s*(.+)$", cell)
                if m:
                    ans_table[int(m.group(1))] = m.group(2).strip()

        # 3. Parse Passage Paragraphs (labeled A, B, C...)
        p_prefix = f"{tid}-r-p1"
        raw_paras: List[str] = []
        for ptag in reading_div.find_all(["p", "div"], recursive=True):
            # Avoid duplicating parent containers that wrap child <p>
            if ptag.name == "div" and ptag.find("p"):
                continue
            txt = clean_ws(ptag.get_text(" ", strip=True))
            if len(txt) < 40:
                continue
            if txt.lower() == raw_title.lower():
                continue
            if txt not in raw_paras:
                raw_paras.append(txt)

        if not raw_paras:
            raise ValueError(f"Không trích xuất được đoạn văn hợp lệ từ {page_url}")

        paragraphs: List[Dict[str, Any]] = []
        sent_idx = 1
        for idx, ptext in enumerate(raw_paras):
            lbl_m = re.match(r"^(?:Paragraph\s+)?([A-J])[\.\:\)]\s+(.+)$", ptext)
            if lbl_m:
                label = lbl_m.group(1)
                body = lbl_m.group(2).strip()
            else:
                label = chr(ord("A") + (idx % 26))
                body = ptext
            sents = split_sentences(body) or [body]
            sent_objs = []
            for s in sents:
                sent_objs.append({"id": f"{p_prefix}-s{sent_idx}", "text": s, "vi": ""})
                sent_idx += 1
            paragraphs.append({"id": f"{p_prefix}-para-{idx + 1}", "label": label, "sentences": sent_objs})

        # 4. Parse Exam Sections -> QuestionGroups
        question_groups: List[Dict[str, Any]] = []
        used_qnums: Set[int] = set()

        for sec_i, sec in enumerate(exam_sections, start=1):
            h2 = sec.find(["h2", "h3"])
            sec_title = clean_ws(h2.get_text(" ", strip=True)) if h2 else f"Questions Group {sec_i}"
            range_m = re.search(r"(\d+)\s*[-–]\s*(\d+)", sec_title)
            q_range = f"{range_m.group(1)}–{range_m.group(2)}" if range_m else str(sec_i)

            # Gather instruction text from initial <p> tags without question inputs
            instr_parts: List[str] = []
            for ptag in sec.find_all("p", recursive=False):
                if ptag.find(["select", "input"]) or ptag.select("span.answer"):
                    break
                t = clean_ws(ptag.get_text(" ", strip=True))
                if t:
                    instr_parts.append(t)
            instruction = " ".join(instr_parts[:4]) or "Answer the questions below based on the passage."

            # Extract shared option definitions (e.g. List of Headings i..x or A..G)
            shared_options: List[Dict[str, str]] = []
            seen_opt_keys: Set[str] = set()
            for el in sec.find_all(["p", "li"]):
                if el.find(["select", "input"]) or el.select("span.answer"):
                    continue
                t = clean_ws(el.get_text(" ", strip=True))
                om = re.match(r"^([ivx]{1,4}|[A-H])\s*[\.\)\-:]\s+(.{4,220})$", t)
                if om:
                    k, lbl = om.group(1).strip(), om.group(2).strip()
                    if k.upper() not in seen_opt_keys:
                        seen_opt_keys.add(k.upper())
                        shared_options.append({"key": k, "label": f"{k}. {lbl}"})

            # Find all controls (select / text input / radio) in order
            controls = sec.select("select[id^='q'], input[id^='q'], input[name^='q']")
            grouped_controls: List[Tuple[int, Any]] = []
            seen_ctrl_nums: Set[int] = set()
            for ctrl in controls:
                cid = ctrl.get("id") or ctrl.get("name") or ""
                qm = re.search(r"q(\d+)", cid, re.I)
                if not qm:
                    continue
                qn = int(qm.group(1))
                if qn in seen_ctrl_nums or qn in used_qnums:
                    continue
                seen_ctrl_nums.add(qn)
                grouped_controls.append((qn, ctrl))

            if not grouped_controls:
                continue

            # Determine question group type
            first_ctrl = grouped_controls[0][1]
            select_opt_vals = []
            if first_ctrl.name == "select":
                select_opt_vals = [
                    clean_ws(o.get_text(" ", strip=True))
                    for o in first_ctrl.find_all("option")
                    if clean_ws(o.get_text(" ", strip=True))
                ]

            low_instr = instruction.lower()
            if any(v.upper() == "TRUE" for v in select_opt_vals) or ("true" in low_instr and "not given" in low_instr):
                gtype = "tfng"
            elif any(v.upper() == "YES" for v in select_opt_vals) or ("yes" in low_instr and "not given" in low_instr):
                gtype = "ynng"
            elif first_ctrl.name == "input" and first_ctrl.get("type", "text").lower() == "text":
                gtype = "fill-blank"
            elif "heading" in low_instr or (select_opt_vals and all(re.match(r"^[ivx]+$", v, re.I) for v in select_opt_vals)):
                gtype = "matching-headings"
                if not shared_options and select_opt_vals:
                    shared_options = [{"key": v, "label": v} for v in select_opt_vals]
            elif first_ctrl.name == "select":
                gtype = "matching-info"
                if not shared_options and select_opt_vals:
                    shared_options = [{"key": v, "label": f"Option {v}"} for v in select_opt_vals]
            else:
                gtype = "mcq-single"

            valid_keys = {o["key"].upper() for o in shared_options}
            if select_opt_vals and gtype in ("matching-headings", "matching-info"):
                for v in select_opt_vals:
                    if v.upper() not in valid_keys:
                        shared_options.append({"key": v, "label": v})
                        valid_keys.add(v.upper())

            parsed_qs: List[Dict[str, Any]] = []
            for qn, ctrl in grouped_controls:
                # Extract clean prompt from enclosing block
                container = ctrl.find_parent(["p", "li", "tr", "div"]) or ctrl.parent
                raw_ans = ans_table.get(qn, "")
                if not raw_ans and container:
                    ans_span = container.select_one("span.answer")
                    if ans_span:
                        raw_ans = ans_span.get_text(" ", strip=True)

                # Build clean prompt text without <select> options or Answer spans
                prompt_text = ""
                if container:
                    clone = BeautifulSoup(str(container), "html.parser")
                    for sp in clone.select("span.answer"):
                        sp.decompose()
                    for sel in clone.find_all("select"):
                        sel.replace_with(" ")
                    for inp in clone.find_all("input"):
                        inp_id = inp.get("id") or ""
                        if inp_id.lower() == f"q{qn}":
                            inp.replace_with(" ______ ")
                        else:
                            inp.replace_with(" ___ ")
                    prompt_text = clean_ws(clone.get_text(" ", strip=True))
                    prompt_text = re.sub(rf"^{qn}\s*[\.\)]?\s*", "", prompt_text).strip()

                if not prompt_text or len(prompt_text) < 4:
                    prompt_text = f"Question {qn} ({sec_title})"

                # MCQ options if radio buttons exist
                q_options: List[Dict[str, str]] = []
                if gtype == "mcq-single":
                    radios = sec.select(f"input[name='q{qn}'], input[id^='q{qn}_']")
                    for r_idx, rad in enumerate(radios):
                        key = (rad.get("value") or chr(ord("A") + r_idx)).strip()
                        lbl_tag = rad.find_parent(["label", "li", "p"])
                        lbl = clean_ws(lbl_tag.get_text(" ", strip=True)) if lbl_tag else key
                        lbl = re.sub(rf"^{re.escape(key)}\s*[\.\)]\s*", "", lbl).strip() or key
                        q_options.append({"key": key, "label": lbl})
                    if not q_options:
                        # Fallback to shared or A-D options if radio labels are plain text
                        q_options = shared_options or [{"key": k, "label": f"Option {k}"} for k in ("A", "B", "C", "D")]

                q_valid_keys = {o["key"].upper() for o in q_options} | valid_keys
                ans_val, accepted_list = self._clean_mini_answer(raw_ans, gtype, q_valid_keys)
                if not ans_val:
                    continue

                ev_id, ev_quote = find_best_evidence_sentence(prompt_text, str(ans_val), paragraphs)
                q_obj: Dict[str, Any] = {
                    "id": f"{tid}-rq{qn}",
                    "number": qn,
                    "prompt": prompt_text[:360],
                    "correctAnswer": ans_val,
                    "explanation": {
                        "ruleOrType": f"Mini-IELTS • {gtype.upper()}",
                        "answerReasonVi": f"Đáp án chính xác theo bảng đáp án Mini-IELTS là **{ans_val}**. Đối chiếu dẫn chứng tương ứng trong bài đọc (hoặc chạy --use-gemini để mở rộng phân tích tiếng Việt chi tiết).",
                        "evidenceQuote": ev_quote,
                        "evidenceId": ev_id,
                        "passageOrPartIndex": 0,
                        "paraphraseTable": [],
                    },
                }
                if gtype == "fill-blank":
                    q_obj["acceptedAnswers"] = accepted_list or [str(ans_val)]
                if q_options:
                    q_obj["options"] = q_options

                used_qnums.add(qn)
                parsed_qs.append(q_obj)

            if parsed_qs:
                grp_obj: Dict[str, Any] = {
                    "id": f"{tid}-rg{sec_i}",
                    "passageOrPartIndex": 0,
                    "title": sec_title,
                    "questionRange": q_range,
                    "type": gtype,
                    "instruction": instruction[:400],
                    "questions": parsed_qs,
                }
                if gtype == "fill-blank":
                    wl_m = re.search(r"(NO MORE THAN [A-Z ]+|ONE WORD(?: AND/OR A NUMBER)?)", instruction)
                    grp_obj["wordLimit"] = wl_m.group(1).strip() if wl_m else "ONE WORD AND/OR A NUMBER"
                if shared_options and gtype in ("matching-headings", "matching-info"):
                    grp_obj["sharedOptions"] = shared_options
                question_groups.append(grp_obj)

        total_qs = sum(len(g["questions"]) for g in question_groups)
        if total_qs == 0:
            raise ValueError(f"Không trích xuất được câu hỏi nào từ {page_url}")

        return {
            "id": tid,
            "title": f"Actual Reading — {raw_title}",
            "source": "Mini-IELTS Actual",
            "series": "Recent Actual",
            "year": 2025,
            "testNumber": int(num_id) if num_id.isdigit() else 1,
            "module": "Academic",
            "difficulty": "Band 6.5–7.5",
            "description": f"Bài đọc IELTS Academic thực tế thu thập từ mini-ielts.com ({total_qs} câu hỏi kèm đáp án chuẩn & định vị câu dẫn chứng).",
            "topics": [raw_title],
            "sourceUrl": page_url,
            "reading": {
                "totalQuestions": total_qs,
                "durationMinutes": 20 if total_qs <= 16 else 60,
                "description": f"Mini-IELTS Academic Reading Passage: {raw_title} ({total_qs} questions).",
                "passages": [
                    {
                        "id": p_prefix,
                        "passageNumber": 1,
                        "title": raw_title,
                        "topic": "Academic Reading",
                        "paragraphs": paragraphs,
                    }
                ],
                "questionGroups": question_groups,
            },
        }


class IeltsUpAdapter(BaseIeltsAdapter):
    """
    Verified live adapter for ielts-up.com Academic Reading Full 3-Passage Tests
    (combines sections x.1, x.2, x.3 into a full 3-passage Academic Reading Test).
    """

    name = "ielts-up"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        from bs4 import BeautifulSoup  # type: ignore

        target = source_url if source_url.startswith("http") else "https://ielts-up.com/reading/ielts-reading-practice.html"
        if re.search(r"academic-reading-sample-\d+\.\d+\.html", target, re.I):
            return [re.sub(r"\.\d+\.html$", ".1.html", target)]

        html_text = self.fetcher.fetch_html(target)
        soup = BeautifulSoup(html_text, "html.parser")
        test_nums: List[int] = []
        seen: Set[int] = set()
        for a in soup.find_all("a", href=True):
            m = re.search(r"academic-reading-sample-(\d+)\.1\.html", a["href"], re.I)
            if m:
                tn = int(m.group(1))
                if tn not in seen:
                    seen.add(tn)
                    test_nums.append(tn)
        test_nums.sort()
        return [
            f"https://ielts-up.com/reading/academic-reading-sample-{tn}.1.html"
            for tn in test_nums[:limit]
        ]

    def _parse_single_section(self, html_text: str, tid: str, p_idx: int) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
        from bs4 import BeautifulSoup  # type: ignore

        soup = BeautifulSoup(html_text, "html.parser")
        exam_text = soup.select_one("div.exam-text")
        if not exam_text:
            raise ValueError("Không tìm thấy div.exam-text trên trang IELTS-Up.")

        # Passage title & paragraphs
        heading = exam_text.find(["h1", "h2", "h3", "strong"])
        ptitle = clean_ws(heading.get_text(" ", strip=True)) if heading else f"Reading Passage {p_idx + 1}"
        raw_paras = [
            clean_ws(p.get_text(" ", strip=True))
            for p in exam_text.find_all("p")
            if len(clean_ws(p.get_text(" ", strip=True))) >= 45
        ]
        if not raw_paras:
            raw_paras = [clean_ws(exam_text.get_text(" ", strip=True))]

        p_prefix = f"{tid}-r-p{p_idx + 1}"
        paragraphs: List[Dict[str, Any]] = []
        s_idx = 1
        for i, pt in enumerate(raw_paras):
            lbl_m = re.match(r"^(?:Paragraph\s+)?([A-J])[\.\:\)]\s+(.+)$", pt)
            label = lbl_m.group(1) if lbl_m else chr(ord("A") + (i % 26))
            body = lbl_m.group(2).strip() if lbl_m else pt
            sents = split_sentences(body) or [body]
            sent_objs = []
            for s in sents:
                sent_objs.append({"id": f"{p_prefix}-s{s_idx}", "text": s, "vi": ""})
                s_idx += 1
            paragraphs.append({"id": f"{p_prefix}-para-{i + 1}", "label": label, "sentences": sent_objs})

        passage_obj = {
            "id": p_prefix,
            "passageNumber": p_idx + 1,
            "title": ptitle[:150],
            "topic": "Academic Reading",
            "paragraphs": paragraphs,
        }

        # Extract fill-blank JS answers array: ex=['vibrant', ...]
        js_fill_answers: List[str] = []
        for sc in soup.find_all("script"):
            txt = sc.string or ""
            m_arr = re.search(r"\bex\s*=\s*\[([^\]]+)\]", txt)
            if m_arr:
                js_fill_answers = [
                    item.strip().strip("'\"")
                    for item in re.findall(r"['\"]([^'\"]+)['\"]", m_arr.group(1))
                ]
                break

        groups: List[Dict[str, Any]] = []

        # 1. Parse <select id="selectN"> questions
        selects = soup.select("select[id^='select']")
        if selects:
            sel_qs: List[Dict[str, Any]] = []
            first_opts = [clean_ws(o.get_text(" ", strip=True)) for o in selects[0].find_all("option") if clean_ws(o.get_text(" ", strip=True))]
            if any(o.upper() == "TRUE" for o in first_opts):
                stype = "tfng"
            elif any(o.upper() == "YES" for o in first_opts):
                stype = "ynng"
            else:
                stype = "matching-info"

            shared_opts = (
                [{"key": o, "label": o} for o in first_opts]
                if stype == "matching-info"
                else []
            )

            for sel in selects:
                qm = re.search(r"(\d+)", sel.get("id", ""))
                qn = int(qm.group(1)) if qm else len(sel_qs) + 1
                ans_opt = sel.find("option", attrs={"value": "1"})
                ans = clean_ws(ans_opt.get_text(" ", strip=True)) if ans_opt else ""
                if not ans:
                    continue
                parent = sel.find_parent(["p", "li", "div"]) or sel.parent
                clone = BeautifulSoup(str(parent), "html.parser")
                for s_el in clone.find_all("select"):
                    s_el.decompose()
                prompt = re.sub(rf"^{qn}\s*[\.\)]\s*", "", clean_ws(clone.get_text(" ", strip=True))).strip()
                if not prompt:
                    prompt = f"Question {qn}"
                ev_id, ev_quote = find_best_evidence_sentence(prompt, ans, paragraphs)
                sel_qs.append({
                    "id": f"{tid}-p{p_idx + 1}-sq{qn}",
                    "number": qn,
                    "prompt": prompt[:340],
                    "correctAnswer": ans,
                    "explanation": {
                        "ruleOrType": f"IELTS-Up • {stype.upper()}",
                        "answerReasonVi": f"Đáp án chính xác là **{ans}**.",
                        "evidenceQuote": ev_quote,
                        "evidenceId": ev_id,
                        "passageOrPartIndex": p_idx,
                        "paraphraseTable": [],
                    },
                })
            if sel_qs:
                grp: Dict[str, Any] = {
                    "id": f"{tid}-p{p_idx + 1}-g1",
                    "passageOrPartIndex": p_idx,
                    "title": f"Section {p_idx + 1} — Questions {sel_qs[0]['number']}–{sel_qs[-1]['number']}",
                    "questionRange": f"{sel_qs[0]['number']}–{sel_qs[-1]['number']}",
                    "type": stype,
                    "instruction": "Read the passage and select the correct answer for each statement.",
                    "questions": sel_qs,
                }
                if shared_opts:
                    grp["sharedOptions"] = shared_opts
                groups.append(grp)

        # 2. Parse <input id="exN"> fill-in-the-blank questions
        ex_inputs = soup.select("input[id^='ex']")
        if ex_inputs and js_fill_answers:
            fill_qs: List[Dict[str, Any]] = []
            for idx_in, inp in enumerate(ex_inputs):
                if idx_in >= len(js_fill_answers):
                    break
                ans = js_fill_answers[idx_in]
                qm = re.search(r"(\d+)", inp.get("id", ""))
                qn = int(qm.group(1)) if qm else idx_in + 1
                parent = inp.find_parent(["p", "li", "div"]) or inp.parent
                clone = BeautifulSoup(str(parent), "html.parser")
                for i_el in clone.find_all("input"):
                    i_el.replace_with(" ______ ")
                prompt = re.sub(rf"^{qn}\s*[\.\)]\s*", "", clean_ws(clone.get_text(" ", strip=True))).strip()
                if not prompt:
                    prompt = f"Complete blank {qn}: ______"
                ev_id, ev_quote = find_best_evidence_sentence(prompt, ans, paragraphs)
                fill_qs.append({
                    "id": f"{tid}-p{p_idx + 1}-fq{qn}",
                    "number": qn,
                    "prompt": prompt[:340],
                    "correctAnswer": ans,
                    "acceptedAnswers": [ans],
                    "explanation": {
                        "ruleOrType": "IELTS-Up • Completion",
                        "answerReasonVi": f"Từ cần điền từ bài đọc là **{ans}**.",
                        "evidenceQuote": ev_quote,
                        "evidenceId": ev_id,
                        "passageOrPartIndex": p_idx,
                        "paraphraseTable": [],
                    },
                })
            if fill_qs:
                groups.append({
                    "id": f"{tid}-p{p_idx + 1}-g2",
                    "passageOrPartIndex": p_idx,
                    "title": f"Section {p_idx + 1} — Completion Questions {fill_qs[0]['number']}–{fill_qs[-1]['number']}",
                    "questionRange": f"{fill_qs[0]['number']}–{fill_qs[-1]['number']}",
                    "type": "fill-blank",
                    "instruction": "Complete the sentences below using words from the passage.",
                    "wordLimit": "NO MORE THAN TWO WORDS",
                    "questions": fill_qs,
                })

        return passage_obj, groups

    def parse_test(self, html_text: str, page_url: str) -> Dict[str, Any]:
        m = re.search(r"academic-reading-sample-(\d+)\.(\d+)\.html", page_url, re.I)
        test_num = int(m.group(1)) if m else 1
        tid = f"ielts-up-academic-test-{test_num}"

        passages: List[Dict[str, Any]] = []
        all_groups: List[Dict[str, Any]] = []
        running_qnum = 1

        for sec_num in (1, 2, 3):
            sec_url = f"https://ielts-up.com/reading/academic-reading-sample-{test_num}.{sec_num}.html"
            sec_html = html_text if sec_num == 1 else self.fetcher.fetch_html(sec_url)
            try:
                p_obj, g_list = self._parse_single_section(sec_html, tid, sec_num - 1)
                # Renumber sequentially 1..N across all 3 passages cleanly
                for grp in g_list:
                    start_n = running_qnum
                    for q in grp["questions"]:
                        q["number"] = running_qnum
                        q["id"] = f"{tid}-rq{running_qnum}"
                        running_qnum += 1
                    end_n = running_qnum - 1
                    grp["questionRange"] = f"{start_n}–{end_n}"
                passages.append(p_obj)
                all_groups.extend(g_list)
            except Exception as exc:
                print(f"  [ielts-up-warn] Bỏ qua section {sec_num} của Test {test_num}: {exc}")

        total_qs = sum(len(g["questions"]) for g in all_groups)
        if not passages or total_qs == 0:
            raise ValueError(f"Không trích xuất được dữ liệu từ {page_url}")

        return {
            "id": tid,
            "title": f"IELTS-Up Academic Reading — Full Test {test_num}",
            "source": "IELTS-Up Academic",
            "series": "Recent Actual",
            "year": 2025,
            "testNumber": test_num,
            "module": "Academic",
            "difficulty": "Band 6.5–7.5",
            "description": f"Đề đọc IELTS Academic gồm {len(passages)} Passages ({total_qs} câu hỏi) thu thập từ ielts-up.com kèm đáp án chuẩn.",
            "topics": [p["title"] for p in passages],
            "sourceUrl": page_url,
            "reading": {
                "totalQuestions": total_qs,
                "durationMinutes": 60,
                "description": f"IELTS-Up Full Academic Reading Test {test_num} ({len(passages)} passages, {total_qs} questions).",
                "passages": passages,
                "questionGroups": all_groups,
            },
        }


class GenericHtmlAdapter(BaseIeltsAdapter):
    """General BeautifulSoup adapter for arbitrary IELTS HTML pages."""

    name = "generic"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        from bs4 import BeautifulSoup  # type: ignore

        if not source_url.startswith(("http://", "https://")):
            raise ValueError(f"URL không hợp lệ: {source_url}")
        html_text = self.fetcher.fetch_html(source_url)
        soup = BeautifulSoup(html_text, "html.parser")
        base_host = urllib.parse.urlparse(source_url).netloc
        discovered: List[str] = []
        seen: Set[str] = set()

        for a in soup.find_all("a", href=True):
            href = urllib.parse.urljoin(source_url, a["href"].strip())
            parsed = urllib.parse.urlparse(href)
            if parsed.netloc != base_host or href == source_url:
                continue
            if re.search(r"(cambridge|ielts|reading|listening|test[-_/]?\d+|sample[-_/]?\d+)", href, re.I):
                if href not in seen:
                    seen.add(href)
                    discovered.append(href)
            if len(discovered) >= limit:
                break

        return discovered[:limit] if discovered else [source_url]

    def parse_test(self, html_text: str, page_url: str) -> Dict[str, Any]:
        from bs4 import BeautifulSoup  # type: ignore

        soup = BeautifulSoup(html_text, "html.parser")
        for tag in soup(["script", "style", "noscript", "nav", "footer"]):
            tag.decompose()

        h1 = soup.find("h1")
        heading_text = clean_ws(h1.get_text(" ", strip=True)) if h1 else (soup.title.string.strip() if soup.title and soup.title.string else page_url)
        full_text = soup.get_text("\n", strip=True)

        audio_urls: List[str] = []
        for audio_tag in soup.find_all(["audio", "source"]):
            src = audio_tag.get("src")
            if src:
                audio_urls.append(urllib.parse.urljoin(page_url, src))
        for a in soup.find_all("a", href=True):
            if re.search(r"\.(mp3|m4a|ogg|wav)(\?|$)", a["href"], re.I):
                audio_urls.append(urllib.parse.urljoin(page_url, a["href"]))
        audio_urls = list(dict.fromkeys(audio_urls))

        test_obj = parse_raw_text_to_test(raw_text=full_text, source_hint=heading_text, audio_urls=audio_urls)
        test_obj["sourceUrl"] = page_url

        if self.download_audio and test_obj.get("listening") and audio_urls:
            tid = test_obj["id"]
            for idx, part in enumerate(test_obj["listening"].get("parts", [])):
                remote = part.get("audioUrl")
                if remote and remote.startswith(("http://", "https://")):
                    ext = Path(urllib.parse.urlparse(remote).path).suffix or ".mp3"
                    local_dest = AUDIO_DIR / tid / f"part_{idx + 1}{ext}"
                    try:
                        part["audioUrl"] = self.fetcher.download_audio(remote, local_dest)
                    except Exception as exc:
                        print(f"  [audio-warn] Không tải được {remote}: {exc}")
        return test_obj


class IeltsMentorAdapter(GenericHtmlAdapter):
    name = "ielts-mentor"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        from bs4 import BeautifulSoup  # type: ignore

        target = source_url if source_url.startswith("http") else "https://www.ielts-mentor.com/reading-sample/academic-reading"
        html_text = self.fetcher.fetch_html(target)
        soup = BeautifulSoup(html_text, "html.parser")
        urls: List[str] = []
        seen: Set[str] = set()
        for a in soup.find_all("a", href=True):
            href = urllib.parse.urljoin(target, a["href"].strip())
            if re.search(r"ielts-mentor\.com/reading-sample/academic-reading/\d+", href, re.I):
                if href not in seen:
                    seen.add(href)
                    urls.append(href)
            if len(urls) >= limit:
                break
        return urls or [target]


class IeltsOnlineTestsAdapter(GenericHtmlAdapter):
    name = "ielts-online-tests"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        target = source_url if source_url.startswith("http") else "https://ieltsonlinetests.com/ielts-exam-library"
        return super().discover_urls(target, limit)


ADAPTERS: Dict[str, type[BaseIeltsAdapter]] = {
    "mini-ielts": MiniIeltsAdapter,
    "ielts-up": IeltsUpAdapter,
    "ielts-mentor": IeltsMentorAdapter,
    "ielts-online-tests": IeltsOnlineTestsAdapter,
    "generic": GenericHtmlAdapter,
}


# =============================================================================
# MODE 2: LOCAL PDF / TEXT IMPORTER (SINGLE TEST & FULL CAMBRIDGE BOOK SPLITTER)
# =============================================================================

def extract_text_from_file(file_path: Path) -> str:
    suffix = file_path.suffix.lower()
    if suffix in (".txt", ".md"):
        return file_path.read_text(encoding="utf-8", errors="ignore")

    if suffix == ".pdf":
        pages: Optional[List[str]] = None
        try:
            import pymupdf  # type: ignore

            doc = pymupdf.open(str(file_path))
            pages = [page.get_text("text") for page in doc]
            doc.close()
        except ImportError:
            pass

        if pages is None:
            try:
                import pdfplumber  # type: ignore

                pages = []
                with pdfplumber.open(str(file_path)) as pdf:
                    for page in pdf.pages:
                        pages.append(page.extract_text() or "")
            except ImportError:
                raise RuntimeError(
                    f"Cần cài 'pymupdf' (pip install pymupdf) hoặc 'pdfplumber' để đọc file PDF: {file_path.name}"
                )

        total_pages = len(pages)
        non_empty_pages = sum(1 for p in pages if len(p.strip()) > 40)
        total_chars = sum(len(p.strip()) for p in pages)
        if total_pages > 0 and (total_chars < 200 or non_empty_pages == 0):
            raise ScannedPdfError(
                f"File '{file_path.name}' là PDF ảnh scan (chỉ {non_empty_pages}/{total_pages} trang có lớp text, tổng {total_chars} ký tự). "
                "Hãy đổi sang bản PDF có lớp text (bôi đen copy được chữ) hoặc chạy OCR trước khi nhập."
            )
        return "\n\n".join(pages)

    raise ValueError(f"Định dạng chưa hỗ trợ: {file_path.name}")


def _extract_answer_key(raw_text: str) -> Dict[int, str]:
    ans_map: Dict[int, str] = {}
    key_match = re.search(r"(?:ANSWER\s+KEY|ANSWERS)\s*[:\n]+(.+)$", raw_text, re.I | re.S)
    block = key_match.group(1) if key_match else ""
    if not block:
        return ans_map

    for m in re.finditer(r"(?:^|\n)\s*(\d{1,2})\s*[\.\):\-]\s*([^\n]+)", block):
        qnum = int(m.group(1))
        val = m.group(2).strip()
        if 1 <= qnum <= 40 and val:
            ans_map[qnum] = val
    return ans_map


def _detect_group_type(instruction: str, sample_answer: str = "") -> str:
    low = instruction.lower()
    if "true" in low and "not given" in low:
        return "tfng"
    if "yes" in low and "not given" in low:
        return "ynng"
    if "heading" in low:
        return "matching-headings"
    if "which paragraph" in low or "match" in low:
        return "matching-info"
    if "two letters" in low or "choose two" in low:
        return "mcq-multi"
    if "choose the correct letter" in low or "a, b, c" in low:
        return "mcq-single"
    if sample_answer.upper() in ("TRUE", "FALSE", "NOT GIVEN"):
        return "tfng"
    if sample_answer.upper() in ("YES", "NO", "NOT GIVEN"):
        return "ynng"
    return "fill-blank"


def _parse_paragraphs_with_labels(body: str, prefix: str) -> List[Dict[str, Any]]:
    raw_paras = [p.strip() for p in re.split(r"\n\s*\n+", body) if len(p.strip()) > 25]
    if not raw_paras:
        raw_paras = [body.strip()] if body.strip() else ["Passage content pending normalization."]

    paragraphs: List[Dict[str, Any]] = []
    sent_counter = 1
    for idx, ptext in enumerate(raw_paras):
        label_match = re.match(r"^(?:Paragraph\s+)?([A-J])[\.\:\)]\s+(.*)$", ptext, re.S)
        if label_match:
            label = label_match.group(1)
            clean_body = label_match.group(2).strip()
        else:
            label = chr(ord("A") + (idx % 26))
            clean_body = ptext

        sents = split_sentences(clean_body) or [clean_body]
        sent_objs = []
        for s in sents:
            sent_objs.append({"id": f"{prefix}-s{sent_counter}", "text": s, "vi": ""})
            sent_counter += 1

        paragraphs.append({"id": f"{prefix}-p{idx + 1}", "label": label, "sentences": sent_objs})
    return paragraphs


def split_full_book_into_tests(raw_text: str, source_filename: str) -> List[Tuple[str, str]]:
    """
    Detect if a Cambridge PDF is a complete multi-test book (Test 1..4 + Answer Key
    at the back) and split into [(test_hint_name, combined_test_plus_its_key), ...].
    If it's already a single test, returns [(source_filename, raw_text)].
    """
    # Separate global Answer Key section at the back of the book if present
    key_split = re.split(
        r"(?im)^\s*(?:LISTENING\s+AND\s+READING\s+ANSWER\s+KEYS?|TEST\s+1\s+ANSWER\s+KEY|ANSWER\s+KEYS?|ANSWERS)\s*$",
        raw_text,
        maxsplit=1,
    )
    main_body = key_split[0]
    back_keys_blob = key_split[1] if len(key_split) > 1 else ""

    # Detect distinct top-level Test 1, Test 2, Test 3, Test 4 headers
    test_headers = list(re.finditer(r"(?im)^\s*TEST\s+([1-4])\s*$", main_body))
    if len(test_headers) < 2:
        return [(source_filename, raw_text)]

    # Split back answer keys by "Test 1", "Test 1 Key", "Test 2", ...
    key_by_test: Dict[int, str] = {}
    if back_keys_blob:
        k_matches = list(re.finditer(r"(?im)^\s*Test\s+([1-4])(?:\s+Key)?\b", back_keys_blob))
        for idx, km in enumerate(k_matches):
            tnum = int(km.group(1))
            start = km.end()
            end = k_matches[idx + 1].start() if idx + 1 < len(k_matches) else len(back_keys_blob)
            key_by_test[tnum] = back_keys_blob[start:end].strip()

    stem = Path(source_filename).stem
    chunks: List[Tuple[str, str]] = []
    seen_nums: Set[int] = set()
    for idx, hm in enumerate(test_headers):
        tnum = int(hm.group(1))
        if tnum in seen_nums:
            continue
        seen_nums.add(tnum)
        start = hm.end()
        end = test_headers[idx + 1].start() if idx + 1 < len(test_headers) else len(main_body)
        test_body = main_body[start:end].strip()
        test_key = key_by_test.get(tnum, "")
        combined = f"{test_body}\n\nANSWER KEY\n{test_key}" if test_key else test_body
        chunks.append((f"{stem}_Test_{tnum}.pdf", combined))

    return chunks or [(source_filename, raw_text)]


def attach_local_audio_files(test_obj: Dict[str, Any], source_dir: Path, source_stem: str) -> None:
    """Attach matching local .mp3/.m4a files from scripts/input_pdfs/ if present."""
    listening = test_obj.get("listening")
    if not listening or not listening.get("parts"):
        return
    tid = test_obj["id"]
    audio_files = [
        p for p in source_dir.iterdir()
        if p.is_file() and p.suffix.lower() in (".mp3", ".m4a", ".wav", ".ogg")
    ]
    if not audio_files:
        return

    norm_stem = re.sub(r"[^a-z0-9]+", "", source_stem.lower())
    for idx, part in enumerate(listening["parts"], start=1):
        matched: Optional[Path] = None
        for af in audio_files:
            af_norm = re.sub(r"[^a-z0-9]+", "", af.stem.lower())
            if norm_stem in af_norm and (f"part{idx}" in af_norm or f"section{idx}" in af_norm or af_norm == norm_stem):
                matched = af
                break
        if matched:
            dest = AUDIO_DIR / tid / f"part_{idx}{matched.suffix.lower()}"
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(matched, dest)
            part["audioUrl"] = f"/{dest.relative_to(ROOT / 'public').as_posix()}"


def parse_raw_text_to_test(
    raw_text: str,
    source_hint: str,
    audio_urls: Optional[List[str]] = None,
) -> Dict[str, Any]:
    meta = infer_test_metadata(source_hint, raw_text)
    tid = meta["id"]
    answer_key = _extract_answer_key(raw_text)

    body_text = re.split(r"\n\s*(?:ANSWER\s+KEY|ANSWERS)\s*[:\n]", raw_text, maxsplit=1, flags=re.I)[0]

    passage_splits = re.split(r"(?im)^\s*READING\s+PASSAGE\s+([1-3])\b[^\n]*$", body_text)
    passages: List[Dict[str, Any]] = []
    reading_groups: List[Dict[str, Any]] = []

    if len(passage_splits) >= 3:
        for i in range(1, len(passage_splits), 2):
            pnum = int(passage_splits[i])
            chunk = passage_splits[i + 1].strip()
            q_split = re.split(r"(?im)^\s*Questions?\s+(\d+\s*[-–]\s*\d+)\b", chunk, maxsplit=1)
            prose = q_split[0].strip()
            lines = [ln.strip() for ln in prose.splitlines() if ln.strip()]
            ptitle = lines[0] if lines else f"Reading Passage {pnum}"
            pbody = "\n\n".join(lines[1:]) if len(lines) > 1 else prose

            p_prefix = f"{tid}-r-p{pnum}"
            paragraphs = _parse_paragraphs_with_labels(pbody, p_prefix)

            passages.append({
                "id": p_prefix,
                "passageNumber": pnum,
                "title": ptitle[:160],
                "topic": meta["module"],
                "paragraphs": paragraphs,
            })

            if len(q_split) >= 3:
                q_range = q_split[1].replace(" ", "")
                q_body = q_split[2].strip()
                q_lines = [ln.strip() for ln in q_body.splitlines() if ln.strip()]
                instruction = q_lines[0] if q_lines else "Answer the questions below."
                parsed_qs: List[Dict[str, Any]] = []
                for qm in re.finditer(r"(?m)^\s*(\d{1,2})\s*[\.\)]\s+(.+)$", q_body):
                    qn = int(qm.group(1))
                    prompt = qm.group(2).strip()
                    ans = answer_key.get(qn, "TBD")
                    ev_id, ev_quote = find_best_evidence_sentence(prompt, ans, paragraphs)
                    parsed_qs.append({
                        "id": f"{tid}-rq{qn}",
                        "number": qn,
                        "prompt": prompt,
                        "correctAnswer": ans,
                        "acceptedAnswers": [ans] if ans != "TBD" else [],
                        "explanation": {
                            "ruleOrType": "Imported PDF/Text Question",
                            "answerReasonVi": f"Đáp án chuẩn theo Answer Key là **{ans}**. Chạy thêm --use-gemini để sinh phân tích tiếng Việt & paraphraseTable.",
                            "evidenceQuote": ev_quote,
                            "evidenceId": ev_id,
                            "passageOrPartIndex": pnum - 1,
                            "paraphraseTable": [],
                        },
                    })
                if parsed_qs:
                    gtype = _detect_group_type(instruction, str(parsed_qs[0]["correctAnswer"]))
                    reading_groups.append({
                        "id": f"{tid}-rg{pnum}",
                        "passageOrPartIndex": pnum - 1,
                        "title": f"Questions {q_range}",
                        "questionRange": q_range,
                        "type": gtype,
                        "instruction": instruction,
                        "questions": parsed_qs,
                    })

    listening_splits = re.split(r"(?im)^\s*(?:LISTENING\s+)?(?:PART|SECTION)\s+([1-4])\b[^\n]*$", body_text)
    listening_parts: List[Dict[str, Any]] = []
    listening_groups: List[Dict[str, Any]] = []
    audio_urls = audio_urls or []

    if len(listening_splits) >= 3:
        for i in range(1, len(listening_splits), 2):
            lnum = int(listening_splits[i])
            chunk = listening_splits[i + 1].strip()
            lines = [ln.strip() for ln in chunk.splitlines() if ln.strip()]
            ltitle = lines[0] if lines else f"Part {lnum}"
            transcript_lines: List[Dict[str, Any]] = []
            for idx, ln in enumerate(lines[1:30], start=1):
                spk_match = re.match(r"^([A-Za-z][A-Za-z\s\.]{1,22}):\s*(.+)$", ln)
                speaker = spk_match.group(1).strip() if spk_match else "Speaker"
                utterance = spk_match.group(2).strip() if spk_match else ln
                transcript_lines.append({
                    "id": f"{tid}-l{lnum}-s{idx}",
                    "speaker": speaker,
                    "voiceGender": "female" if idx % 2 == 1 else "male",
                    "accent": "en-GB",
                    "text": utterance,
                    "vi": "",
                })
            if not transcript_lines:
                transcript_lines.append({
                    "id": f"{tid}-l{lnum}-s1",
                    "speaker": "Narrator",
                    "voiceGender": "female",
                    "accent": "en-GB",
                    "text": ltitle,
                    "vi": "",
                })
            listening_parts.append({
                "id": f"{tid}-l-p{lnum}",
                "partNumber": lnum,
                "title": ltitle[:160],
                "context": f"IELTS Listening Part {lnum}",
                "audioUrl": audio_urls[lnum - 1] if lnum - 1 < len(audio_urls) else "",
                "durationSec": 210,
                "transcript": transcript_lines,
            })

    total_rq = sum(len(g["questions"]) for g in reading_groups)
    total_lq = sum(len(g["questions"]) for g in listening_groups)

    result: Dict[str, Any] = {
        **meta,
        "description": f"Đề IELTS nhập từ {source_hint}.",
        "topics": [p["title"] for p in passages][:4] or [meta["source"]],
    }
    if passages:
        result["reading"] = {
            "totalQuestions": total_rq,
            "durationMinutes": 60 if len(passages) >= 3 else 20,
            "description": f"Imported Reading section ({len(passages)} passages, {total_rq} questions).",
            "passages": passages,
            "questionGroups": reading_groups,
        }
    if listening_parts:
        result["listening"] = {
            "totalQuestions": total_lq,
            "durationMinutes": 30,
            "description": f"Imported Listening section ({len(listening_parts)} parts, {total_lq} questions).",
            "parts": listening_parts,
            "questionGroups": listening_groups,
        }
    return result


# =============================================================================
# GEMINI AI ENRICHMENT (WITH CACHE & RATE-LIMIT PROTECTION)
# =============================================================================

def enrich_test_with_gemini(
    test_data: Dict[str, Any],
    api_key: str,
    model: str = "gemini-2.0-flash",
    delay: float = 2.0,
) -> Dict[str, Any]:
    import requests  # type: ignore

    reading = test_data.get("reading")
    if not reading or not reading.get("questionGroups"):
        return test_data

    cache = load_json_safe(GEMINI_CACHE_PATH, {})
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    passages_summary = "\n\n".join(
        f"PASSAGE {p['passageNumber']}: {p['title']}\n"
        + "\n".join(
            f"[{para.get('label', '')}] " + " ".join(f"({s['id']}) {s['text']}" for s in para["sentences"])
            for para in p["paragraphs"]
        )
        for p in reading["passages"]
    )

    for grp in reading["questionGroups"]:
        gkey = f"{test_data['id']}::{grp['id']}"
        if gkey in cache:
            parsed = cache[gkey]
        else:
            compact_qs = [
                {"id": q["id"], "number": q["number"], "prompt": q["prompt"], "correctAnswer": q["correctAnswer"]}
                for q in grp["questions"]
            ]
            prompt = (
                "You are an IELTS Academic examiner. Given the passages (with sentence IDs in parentheses) "
                "and the questions below, return STRICT JSON mapping each question `id` to:\n"
                '{"answerReasonVi": "Giải thích tiếng Việt ngắn gọn, rõ lý do đúng/sai", '
                '"distractorNoteVi": "Bẫy cần tránh", "evidenceId": "exact sentence id from passage", '
                '"evidenceQuote": "exact English quote", '
                '"paraphraseTable": [{"inQuestion": "...", "inPassage": "...", "meaningVi": "..."}]}.\n\n'
                f"PASSAGES:\n{passages_summary[:18000]}\n\nQUESTIONS:\n{json.dumps(compact_qs, ensure_ascii=False)}"
            )
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "temperature": 0.2,
                    "maxOutputTokens": 4096,
                },
            }
            try:
                time.sleep(max(0.5, delay))
                resp = requests.post(endpoint, json=payload, timeout=60)
                if resp.status_code == 429:
                    print("  [gemini-429] Đụng giới hạn Gemini API, tạm dừng làm giàu các nhóm sau.")
                    break
                resp.raise_for_status()
                raw_txt = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_txt)
                if isinstance(parsed, dict):
                    cache[gkey] = parsed
                    save_json_safe(GEMINI_CACHE_PATH, cache)
            except Exception as exc:
                print(f"  [gemini-warn] Bỏ qua nhóm {grp['id']}: {exc}")
                continue

        if isinstance(parsed, dict):
            valid_sids = {
                s["id"]
                for p in reading["passages"]
                for para in p["paragraphs"]
                for s in para["sentences"]
            }
            for q in grp["questions"]:
                enrichment = parsed.get(q["id"])
                if isinstance(enrichment, dict):
                    exp = q.setdefault("explanation", {})
                    for k in ("answerReasonVi", "distractorNoteVi", "evidenceQuote", "paraphraseTable"):
                        if enrichment.get(k):
                            exp[k] = enrichment[k]
                    if enrichment.get("evidenceId") in valid_sids:
                        exp["evidenceId"] = enrichment["evidenceId"]
            print(f"  [gemini] Đã cập nhật giải thích tiếng Việt cho nhóm {grp['id']}")

    return test_data


# =============================================================================
# CATALOG BUILDER & COMPREHENSIVE VALIDATOR (--validate)
# =============================================================================

def count_test_questions(test_data: Dict[str, Any]) -> Tuple[int, int]:
    reading = test_data.get("reading")
    listening = test_data.get("listening")
    r_qs = (
        sum(len(g.get("questions", [])) for g in reading.get("questionGroups", []))
        if isinstance(reading, dict)
        else 0
    )
    l_qs = (
        sum(len(g.get("questions", [])) for g in listening.get("questionGroups", []))
        if isinstance(listening, dict)
        else 0
    )
    return r_qs, l_qs


def save_test_file(test_data: Dict[str, Any]) -> Path:
    r_qs, l_qs = count_test_questions(test_data)
    if r_qs + l_qs <= 0:
        raise ValueError(
            f"Từ chối lưu đề rỗng '{test_data.get('id', '?')}' (0 câu Reading và 0 câu Listening)."
        )
    TESTS_DIR.mkdir(parents=True, exist_ok=True)
    out_path = TESTS_DIR / f"{test_data['id']}.json"
    out_path.write_text(json.dumps(test_data, ensure_ascii=False, indent=2), encoding="utf-8")
    return out_path


def rebuild_catalog() -> List[Dict[str, Any]]:
    TESTS_DIR.mkdir(parents=True, exist_ok=True)
    entries: List[Dict[str, Any]] = []

    for fpath in sorted(TESTS_DIR.glob("*.json")):
        data = json.loads(fpath.read_text(encoding="utf-8"))
        reading = data.get("reading")
        listening = data.get("listening")

        r_count = (
            sum(len(g.get("questions", [])) for g in reading.get("questionGroups", []))
            if isinstance(reading, dict)
            else 0
        )
        l_count = (
            sum(len(g.get("questions", [])) for g in listening.get("questionGroups", []))
            if isinstance(listening, dict)
            else 0
        )

        entries.append({
            "id": data["id"],
            "title": data["title"],
            "source": data["source"],
            "series": data.get("series", "Cambridge" if "cambridge" in data["source"].lower() else "Recent Actual"),
            "year": int(data["year"]),
            "testNumber": int(data.get("testNumber", 1)),
            "module": data.get("module", "Academic"),
            "hasReading": bool(reading and r_count > 0),
            "hasListening": bool(listening and l_count > 0),
            "readingQuestionCount": r_count,
            "listeningQuestionCount": l_count,
            "questionCount": r_count + l_count,
            "difficulty": data.get("difficulty", "Band 6.5–7.5"),
            "topics": data.get("topics", [])[:6],
            "status": "ready",
            "file": f"tests/{fpath.name}",
        })

    # Prioritize Full Tests (80 Qs) first, then newest year, then source & testNumber
    entries.sort(key=lambda x: (-(1 if (x["hasReading"] and x["hasListening"]) else 0), -x["questionCount"], -x["year"], x["source"], x["testNumber"]))
    CATALOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CATALOG_PATH.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
    return entries


def _validate_question_answer(
    qid: str,
    gtype: str,
    q: Dict[str, Any],
    shared_keys: Set[str],
    errors: List[str],
) -> None:
    ans = q.get("correctAnswer")
    if ans is None or (isinstance(ans, str) and not ans.strip()) or (isinstance(ans, list) and len(ans) == 0):
        errors.append(f"{qid}: thiếu correctAnswer hợp lệ.")
        return

    opt_keys = {str(o.get("key", "")).upper() for o in q.get("options", [])} | shared_keys

    if gtype == "tfng":
        if str(ans).strip().upper() not in {"TRUE", "FALSE", "NOT GIVEN"}:
            errors.append(f"{qid}: đáp án TFNG không hợp lệ '{ans}'.")
    elif gtype == "ynng":
        if str(ans).strip().upper() not in {"YES", "NO", "NOT GIVEN"}:
            errors.append(f"{qid}: đáp án YNNG không hợp lệ '{ans}'.")
    elif gtype == "mcq-multi":
        ans_list = ans if isinstance(ans, list) else [ans]
        for a in ans_list:
            if opt_keys and str(a).strip().upper() not in opt_keys:
                errors.append(f"{qid}: đáp án MCQ-Multi '{a}' không nằm trong options {sorted(opt_keys)}.")
    elif gtype in {"mcq-single", "matching-headings", "matching-info"}:
        if opt_keys and str(ans).strip().upper() not in opt_keys:
            errors.append(f"{qid}: đáp án '{ans}' không nằm trong options {sorted(opt_keys)}.")


def validate_all() -> Tuple[bool, List[str], Dict[str, int]]:
    errors: List[str] = []
    stats = {"tests": 0, "reading_questions": 0, "listening_questions": 0}

    if not CATALOG_PATH.exists():
        return False, [f"Thiếu file danh mục: {CATALOG_PATH}"], stats

    try:
        catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        return False, [f"Lỗi parse JSON tại catalog.json: {exc}"], stats

    if not isinstance(catalog, list) or len(catalog) == 0:
        return False, ["catalog.json phải là mảng JSON không rỗng."], stats

    catalog_by_id: Dict[str, Dict[str, Any]] = {}
    for entry in catalog:
        eid = entry.get("id")
        if not eid:
            errors.append("catalog.json có bản ghi thiếu 'id'.")
            continue
        if eid in catalog_by_id:
            errors.append(f"catalog.json bị trùng id: '{eid}'.")
        catalog_by_id[eid] = entry

        for req in ("title", "source", "year", "testNumber", "module", "difficulty"):
            if entry.get(req) is None or entry.get(req) == "":
                errors.append(f"catalog[{eid}]: thiếu trường bắt buộc '{req}'.")
        if entry.get("module") not in ALLOWED_MODULES:
            errors.append(f"catalog[{eid}]: module '{entry.get('module')}' không hợp lệ.")
        for bkey in ("hasReading", "hasListening"):
            if not isinstance(entry.get(bkey), bool):
                errors.append(f"catalog[{eid}]: '{bkey}' phải là boolean.")
        if not entry.get("hasReading") and not entry.get("hasListening"):
            errors.append(f"catalog[{eid}]: đề rỗng (hasReading=False và hasListening=False).")
        if int(entry.get("questionCount", 0)) <= 0:
            errors.append(f"catalog[{eid}]: questionCount={entry.get('questionCount')} phải > 0.")

    disk_files = sorted(TESTS_DIR.glob("*.json")) if TESTS_DIR.exists() else []
    disk_ids: Set[str] = set()

    for fpath in disk_files:
        try:
            test = json.loads(fpath.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"{fpath.name}: lỗi parse JSON ({exc}).")
            continue

        tid = test.get("id")
        if not tid:
            errors.append(f"{fpath.name}: thiếu 'id'.")
            continue
        disk_ids.add(tid)
        stats["tests"] += 1

        if tid not in catalog_by_id:
            errors.append(f"{fpath.name}: id '{tid}' chưa có trong catalog.json.")

        seen_qids: Set[str] = set()

        reading = test.get("reading")
        r_total = 0
        if reading is not None:
            passages = reading.get("passages", [])
            if not isinstance(passages, list) or len(passages) < 1:
                errors.append(f"{tid}.reading: cần ít nhất 1 passage.")
            sent_ids_by_p: Dict[int, Set[str]] = {}
            for p_idx, p in enumerate(passages):
                paras = p.get("paragraphs", [])
                if not paras:
                    errors.append(f"{tid}.reading.passages[{p_idx}]: thiếu paragraphs.")
                s_set: Set[str] = set()
                for para in paras:
                    if not para.get("label"):
                        errors.append(f"{tid}.reading.passages[{p_idx}]: thiếu nhãn đoạn A/B/C.")
                    for s in para.get("sentences", []):
                        if not s.get("id") or not s.get("text"):
                            errors.append(f"{tid}.reading.passages[{p_idx}]: sentence thiếu id hoặc text.")
                        else:
                            s_set.add(s["id"])
                sent_ids_by_p[p_idx] = s_set

            for grp in reading.get("questionGroups", []):
                gtype = grp.get("type")
                if gtype not in ALLOWED_QTYPES:
                    errors.append(f"{tid}.reading.{grp.get('id')}: loại câu hỏi không hợp lệ '{gtype}'.")
                p_idx = grp.get("passageOrPartIndex", 0)
                shared_keys = {str(o.get("key", "")).upper() for o in grp.get("sharedOptions", [])}
                for q in grp.get("questions", []):
                    r_total += 1
                    qid = q.get("id")
                    if not qid or qid in seen_qids:
                        errors.append(f"{tid}.reading: thiếu hoặc trùng question id '{qid}'.")
                    seen_qids.add(str(qid))
                    if not q.get("prompt"):
                        errors.append(f"{qid}: thiếu prompt.")
                    _validate_question_answer(qid, gtype, q, shared_keys, errors)
                    exp = q.get("explanation") or {}
                    ev_id = exp.get("evidenceId")
                    if ev_id and ev_id not in sent_ids_by_p.get(p_idx, set()):
                        errors.append(f"{qid}: evidenceId '{ev_id}' không tồn tại trong passage[{p_idx}].")
            stats["reading_questions"] += r_total

        listening = test.get("listening")
        l_total = 0
        if listening is not None:
            parts = listening.get("parts", [])
            if not isinstance(parts, list) or len(parts) < 1:
                errors.append(f"{tid}.listening: cần ít nhất 1 part.")
            line_ids_by_p: Dict[int, Set[str]] = {}
            for l_idx, part in enumerate(parts):
                lines = part.get("transcript") or part.get("script") or []
                if not lines:
                    errors.append(f"{tid}.listening.parts[{l_idx}]: thiếu transcript/script.")
                l_set: Set[str] = set()
                for ln in lines:
                    if not ln.get("id") or not ln.get("text"):
                        errors.append(f"{tid}.listening.parts[{l_idx}]: dòng transcript thiếu id hoặc text.")
                    else:
                        l_set.add(ln["id"])
                line_ids_by_p[l_idx] = l_set

            for grp in listening.get("questionGroups", []):
                gtype = grp.get("type")
                if gtype not in ALLOWED_QTYPES:
                    errors.append(f"{tid}.listening.{grp.get('id')}: loại câu hỏi không hợp lệ '{gtype}'.")
                l_idx = grp.get("passageOrPartIndex", 0)
                shared_keys = {str(o.get("key", "")).upper() for o in grp.get("sharedOptions", [])}
                for q in grp.get("questions", []):
                    l_total += 1
                    qid = q.get("id")
                    if not qid or qid in seen_qids:
                        errors.append(f"{tid}.listening: thiếu hoặc trùng question id '{qid}'.")
                    seen_qids.add(str(qid))
                    if not q.get("prompt"):
                        errors.append(f"{qid}: thiếu prompt.")
                    _validate_question_answer(qid, gtype, q, shared_keys, errors)
                    exp = q.get("explanation") or {}
                    ev_id = exp.get("evidenceId")
                    if ev_id and ev_id not in line_ids_by_p.get(l_idx, set()):
                        errors.append(f"{qid}: evidenceId '{ev_id}' không tồn tại trong listening.parts[{l_idx}].")
            stats["listening_questions"] += l_total

        # Strictly reject empty tests or empty skill blocks
        if r_total + l_total <= 0:
            errors.append(f"{tid}: ĐỀ RỖNG (0 câu Reading và 0 câu Listening) — không được phép đưa lên web.")
        if reading is not None and r_total <= 0:
            errors.append(f"{tid}.reading: tồn tại khối reading nhưng có 0 câu hỏi.")
        if listening is not None and l_total <= 0:
            errors.append(f"{tid}.listening: tồn tại khối listening nhưng có 0 câu hỏi.")

        if tid in catalog_by_id:
            cat = catalog_by_id[tid]
            if cat.get("hasReading") != (r_total > 0):
                errors.append(f"catalog[{tid}]: hasReading không khớp ({r_total} câu).")
            if cat.get("hasListening") != (l_total > 0):
                errors.append(f"catalog[{tid}]: hasListening không khớp ({l_total} câu).")
            if cat.get("questionCount") != (r_total + l_total):
                errors.append(f"catalog[{tid}]: questionCount={cat.get('questionCount')} != {r_total + l_total}.")

    for eid, cat in catalog_by_id.items():
        if cat.get("status") == "ready" and eid not in disk_ids:
            errors.append(f"catalog[{eid}] status='ready' nhưng thiếu file tests/{eid}.json.")

    return len(errors) == 0, errors, stats


# =============================================================================
# AUTOMATED PIPELINE COMMANDS (--auto-discover, --auto-crawl, --auto-import-pdfs)
# =============================================================================

def load_sources_config() -> List[Dict[str, Any]]:
    cfg = load_json_safe(SOURCES_CONFIG_PATH, {})
    sources = cfg.get("sources", [])
    return sorted([s for s in sources if s.get("enabled", True)], key=lambda x: x.get("priority", 99))


def run_auto_discover(args: argparse.Namespace) -> List[Dict[str, Any]]:
    sources = load_sources_config()
    cookies = parse_cookies_arg(args.cookies)
    fetcher = HttpFetcher(delay=min(args.delay, 1.0), retries=2, cookies=cookies, use_cache=not args.no_cache)

    print(f"[auto-discover] Đang kiểm tra {len(sources)} nguồn cấu hình (backend={fetcher._backend})...")
    report: List[Dict[str, Any]] = []

    for src in sources:
        sid = src["id"]
        adapter_name = src.get("adapter", "generic")
        adapter_cls = ADAPTERS.get(adapter_name, GenericHtmlAdapter)
        adapter = adapter_cls(fetcher=fetcher)
        index_url = src["indexUrl"]

        try:
            urls = adapter.discover_urls(index_url, limit=6)
            status = "OPEN" if urls else "EMPTY"
            print(f"  [OPEN]    {sid:22s} | adapter={adapter_name:18s} | found={len(urls):2d} URLs | sample={urls[0] if urls else '-'}")
            report.append({
                "id": sid,
                "name": src.get("name", sid),
                "adapter": adapter_name,
                "indexUrl": index_url,
                "status": status,
                "discoveredCount": len(urls),
                "sampleUrls": urls[:5],
            })
        except BlockedByOriginError as blocked:
            print(f"  [BLOCKED] {sid:22s} | {blocked}")
            report.append({"id": sid, "adapter": adapter_name, "indexUrl": index_url, "status": "BLOCKED", "error": str(blocked)})
        except Exception as exc:
            print(f"  [ERROR]   {sid:22s} | {exc}")
            report.append({"id": sid, "adapter": adapter_name, "indexUrl": index_url, "status": "ERROR", "error": str(exc)})

    save_json_safe(DISCOVER_REPORT_PATH, {"checkedAt": int(time.time()), "sources": report})
    open_cnt = sum(1 for r in report if r["status"] == "OPEN")
    print(f"[auto-discover] Hoàn tất: {open_cnt}/{len(report)} nguồn khả dụng. Báo cáo lưu tại {DISCOVER_REPORT_PATH.relative_to(ROOT)}")
    return report


def run_auto_crawl(args: argparse.Namespace) -> None:
    sources = load_sources_config()
    if args.source:
        sources = [s for s in sources if s["id"] == args.source or s.get("adapter") == args.source]

    cookies = parse_cookies_arg(args.cookies)
    fetcher = HttpFetcher(delay=args.delay, retries=args.retries, cookies=cookies, use_cache=not args.no_cache)
    state = load_json_safe(CRAWL_STATE_PATH, {"crawledUrls": {}, "failedUrls": {}})
    existing_ids = {p.stem for p in TESTS_DIR.glob("*.json")} if TESTS_DIR.exists() else set()
    api_key = load_env_gemini_key() if args.use_gemini else None

    target_new = max(1, args.target)
    collected = 0
    print(f"[auto-crawl] Mục tiêu: +{target_new} đề mới | Đã có sẵn: {len(existing_ids)} đề | backend={fetcher._backend}")

    for src in sources:
        if collected >= target_new:
            break
        sid = src["id"]
        adapter_name = src.get("adapter", "generic")
        # Auto-crawl uses verified structured adapters first (mini-ielts, ielts-up)
        if adapter_name not in ("mini-ielts", "ielts-up") and not args.source:
            continue

        adapter = ADAPTERS[adapter_name](fetcher=fetcher, download_audio=args.download_audio)
        print(f"\n[auto-crawl] Nguồn: {src.get('name', sid)} ({adapter_name})")
        try:
            urls = adapter.discover_urls(src["indexUrl"], limit=(target_new - collected) + 8)
        except BlockedByOriginError as blocked:
            print(f"  [BLOCKED] Bỏ qua nguồn {sid}: {blocked}")
            continue
        except Exception as exc:
            print(f"  [error] Không quét được mục lục {sid}: {exc}")
            continue

        for url in urls:
            if collected >= target_new:
                break
            if url in state["crawledUrls"] and state["crawledUrls"][url] in existing_ids:
                print(f"  [skip-done] {url}")
                continue
            print(f"  [fetch] {url}")
            try:
                html_text = fetcher.fetch_html(url)
                test_obj = adapter.parse_test(html_text, url)
                tid = test_obj["id"]
                if tid in existing_ids:
                    print(f"  [skip-exists] {tid}")
                    state["crawledUrls"][url] = tid
                    save_json_safe(CRAWL_STATE_PATH, state)
                    continue
                if args.use_gemini and api_key:
                    test_obj = enrich_test_with_gemini(test_obj, api_key=api_key, model=args.gemini_model)

                save_test_file(test_obj)
                existing_ids.add(tid)
                state["crawledUrls"][url] = tid
                save_json_safe(CRAWL_STATE_PATH, state)
                rebuild_catalog()

                r_qs = test_obj.get("reading", {}).get("totalQuestions", 0)
                l_qs = test_obj.get("listening", {}).get("totalQuestions", 0)
                collected += 1
                print(f"  [saved {collected}/{target_new}] {tid}.json (Reading={r_qs} Qs, Listening={l_qs} Qs) [checkpoint OK]")
            except BlockedByOriginError as blocked:
                print(f"  [BLOCKED] Dừng êm nguồn {sid}: {blocked}")
                break
            except Exception as exc:
                print(f"  [skip-parse-err] {url}: {exc}")
                state["failedUrls"][url] = str(exc)
                save_json_safe(CRAWL_STATE_PATH, state)

    catalog = rebuild_catalog()
    print(f"\n[auto-crawl] Hoàn tất: +{collected} đề mới. Tổng số đề trong catalog.json: {len(catalog)}")


def run_auto_import_pdfs(args: argparse.Namespace) -> None:
    input_dir = Path(args.import_dir) if args.import_dir else ensure_input_pdfs_dir()
    if not input_dir.exists():
        raise FileNotFoundError(f"Thư mục không tồn tại: {input_dir}")

    imported_log = load_json_safe(PDF_IMPORTED_LOG_PATH, {})
    files = sorted(
        [
            p for p in input_dir.iterdir()
            if p.is_file()
            and p.suffix.lower() in (".pdf", ".txt", ".md")
            and p.name.lower() != "readme.txt"
        ]
    )
    if not files:
        print(f"[auto-import-pdfs] Chưa có file PDF/TXT đề thi nào trong {input_dir.relative_to(ROOT) if input_dir.is_relative_to(ROOT) else input_dir}.")
        print("  -> Hãy thả file Cambridge_18_Test_1.pdf hoặc Cambridge_IELTS_18.pdf vào scripts/input_pdfs/ rồi chạy lại.")
        return

    api_key = load_env_gemini_key() if args.use_gemini else None
    if args.use_gemini and not api_key:
        print("[auto-import-pdfs] Cảnh báo: chưa tìm thấy GEMINI_API_KEY trong môi trường/.env.")

    new_tests = 0
    for fpath in files:
        fhash = sha256_file(fpath)
        if not args.force_reimport and fhash in imported_log:
            print(f"  [skip-imported] {fpath.name} (đã nhập trước đó -> {imported_log[fhash].get('testIds', [])})")
            continue

        print(f"[import] Đang đọc {fpath.name}...")
        try:
            raw_text = extract_text_from_file(fpath)
        except ScannedPdfError as scan_err:
            print(f"  [SCANNED-PDF] {scan_err}")
            print("  -> Bỏ qua file này (không tạo file JSON rỗng, không ghi vào cache đã nhập).")
            continue
        except Exception as exc:
            print(f"  [import-err] Không đọc được {fpath.name}: {exc}")
            continue

        test_chunks = split_full_book_into_tests(raw_text, fpath.name)
        print(f"  -> Phát hiện {len(test_chunks)} bộ đề trong {fpath.name}")

        created_ids: List[str] = []
        for hint_name, chunk_text in test_chunks:
            test_obj = parse_raw_text_to_test(chunk_text, source_hint=hint_name)
            r_qs, l_qs = count_test_questions(test_obj)
            if r_qs + l_qs <= 0:
                print(
                    f"  [skip-empty] '{hint_name}' không tách được câu hỏi nào (Reading=0, Listening=0) — "
                    "không lưu file rỗng."
                )
                continue
            attach_local_audio_files(test_obj, input_dir, Path(hint_name).stem)
            if args.use_gemini and api_key:
                test_obj = enrich_test_with_gemini(test_obj, api_key=api_key, model=args.gemini_model)
            save_test_file(test_obj)
            created_ids.append(test_obj["id"])
            new_tests += 1
            print(f"  -> Đã lưu tests/{test_obj['id']}.json (Reading={r_qs} Qs, Listening={l_qs} Qs)")

        if created_ids:
            imported_log[fhash] = {
                "filename": fpath.name,
                "importedAt": int(time.time()),
                "testIds": created_ids,
            }
            save_json_safe(PDF_IMPORTED_LOG_PATH, imported_log)
            rebuild_catalog()
        else:
            print(f"  [warn] Không có bộ đề hợp lệ nào được trích xuất từ {fpath.name} (chưa đánh dấu đã nhập).")

    print(f"[auto-import-pdfs] Hoàn tất: +{new_tests} bộ đề mới từ {input_dir}.")


def run_seed_samples() -> None:
    from ielts_sample_tests_seed import get_seed_full_tests

    tests = get_seed_full_tests()
    for t in tests:
        out_path = save_test_file(t)
        r_qs = sum(len(g["questions"]) for g in t.get("reading", {}).get("questionGroups", []))
        l_qs = sum(len(g["questions"]) for g in t.get("listening", {}).get("questionGroups", []))
        print(f"[seed] Wrote {out_path.name}: Reading={r_qs} Qs, Listening={l_qs} Qs")

    catalog = rebuild_catalog()
    print(f"[catalog] Rebuilt {CATALOG_PATH.relative_to(ROOT)} ({len(catalog)} tests)")


def run_single_source_scraper(args: argparse.Namespace) -> None:
    cookies = parse_cookies_arg(args.cookies)
    fetcher = HttpFetcher(delay=args.delay, retries=args.retries, cookies=cookies, use_cache=not args.no_cache)
    source = args.source.strip()
    if source in ADAPTERS:
        adapter_cls = ADAPTERS[source]
        target_url = args.url or source
    else:
        adapter_cls = GenericHtmlAdapter
        target_url = source

    adapter = adapter_cls(fetcher=fetcher, download_audio=args.download_audio)
    print(f"[scrape] Adapter={adapter.name} | backend={fetcher._backend} | limit={args.limit}")
    urls = adapter.discover_urls(target_url, limit=args.limit)
    print(f"[scrape] Tìm thấy {len(urls)} URL mục tiêu.")

    api_key = load_env_gemini_key() if args.use_gemini else None
    saved = 0
    for idx, u in enumerate(urls, start=1):
        print(f"[scrape {idx}/{len(urls)}] {u}")
        try:
            html_text = fetcher.fetch_html(u)
            test_obj = adapter.parse_test(html_text, u)
            if args.use_gemini and api_key:
                test_obj = enrich_test_with_gemini(test_obj, api_key=api_key, model=args.gemini_model)
            out_path = save_test_file(test_obj)
            print(f"  -> Đã lưu {out_path.relative_to(ROOT)}")
            saved += 1
        except BlockedByOriginError as blocked:
            print(f"  [BLOCKED] {blocked}")
            break
        except Exception as exc:
            print(f"  [error] Bỏ qua {u}: {exc}")

    if saved > 0:
        catalog = rebuild_catalog()
        print(f"[catalog] Đã cập nhật {CATALOG_PATH.relative_to(ROOT)} ({len(catalog)} đề).")


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Pipeline tự động thu thập web, nhập PDF Cambridge/Actual và kiểm định kho đề IELTS."
    )
    parser.add_argument("--auto-discover", action="store_true", help="Kiểm tra kết nối toàn bộ nguồn trong scripts/ielts_sources_config.json (lọc Cloudflare/CAPTCHA).")
    parser.add_argument("--auto-crawl", action="store_true", help="Tự động cào đề thật từ các nguồn mở đã qua kiểm định, có checkpoint.")
    parser.add_argument("--target", type=int, default=5, help="Số đề mới mục tiêu khi chạy --auto-crawl (mặc định: 5).")

    parser.add_argument("--source", type=str, help="URL trang đề IELTS hoặc tên adapter (mini-ielts, ielts-up, ielts-mentor, ielts-online-tests, generic).")
    parser.add_argument("--url", type=str, help="URL cụ thể khi truyền --source là tên adapter.")
    parser.add_argument("--limit", type=int, default=5, help="Số đề tối đa khi chạy --source.")
    parser.add_argument("--cookies", type=str, help="File cookies (Netscape/JSON) hoặc chuỗi header 'k=v; k2=v2'.")
    parser.add_argument("--delay", type=float, default=1.2, help="Độ trễ tối thiểu giữa các request (giây).")
    parser.add_argument("--retries", type=int, default=3, help="Số lần thử lại khi lỗi mạng/429.")
    parser.add_argument("--no-cache", action="store_true", help="Bỏ qua cache HTML trong scripts/cache/ielts_raw/.")
    parser.add_argument("--download-audio", action="store_true", help="Tự động tải file audio Listening về public/data/ielts/audio/.")

    parser.add_argument("--auto-import-pdfs", action="store_true", help="Tự động quét scripts/input_pdfs/ nhập mọi PDF Cambridge/Actual mới (hỗ trợ cả cuốn 4 Tests & file lẻ).")
    parser.add_argument("--import-dir", type=str, help="Thư mục PDF/TXT tùy chọn (mặc định: scripts/input_pdfs/).")
    parser.add_argument("--force-reimport", action="store_true", help="Bỏ qua cache scripts/cache/ielts_pdf_imported.json và nhập lại toàn bộ PDF.")
    parser.add_argument("--use-gemini", action="store_true", help="Dùng Gemini API để chuẩn hóa JSON + sinh giải thích tiếng Việt & paraphraseTable.")
    parser.add_argument("--gemini-model", type=str, default="gemini-2.0-flash", help="Model Gemini dùng khi bật --use-gemini.")

    parser.add_argument("--seed-samples", action="store_true", help="Tạo sẵn 2 đề Full Test mẫu (40 Reading + 40 Listening mỗi đề).")
    parser.add_argument("--rebuild-catalog", action="store_true", help="Quét lại public/data/ielts/tests/*.json và dựng lại catalog.json.")
    parser.add_argument("--validate", action="store_true", help="Kiểm định toàn bộ catalog.json và public/data/ielts/tests/*.json.")
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    ensure_input_pdfs_dir()

    did_action = False
    if args.seed_samples:
        run_seed_samples()
        did_action = True
    if args.auto_discover:
        run_auto_discover(args)
        did_action = True
    if args.auto_crawl:
        run_auto_crawl(args)
        did_action = True
    elif args.source:
        run_single_source_scraper(args)
        did_action = True
    if args.auto_import_pdfs or args.import_dir:
        run_auto_import_pdfs(args)
        did_action = True
    if args.rebuild_catalog:
        cat = rebuild_catalog()
        print(f"[catalog] Rebuilt {CATALOG_PATH.relative_to(ROOT)} ({len(cat)} tests)")
        did_action = True
    if args.validate:
        ok, errs, stats = validate_all()
        print(
            f"[validate] Tests={stats['tests']} | Reading Qs={stats['reading_questions']} | "
            f"Listening Qs={stats['listening_questions']}"
        )
        if not ok:
            print(f"[validate] FAILED ({len(errs)} lỗi):")
            for e in errs:
                print(f"  - {e}")
            return 1
        print("[validate] 100% PASS (0 lỗi — an toàn tuyệt đối cho React render)")
        did_action = True

    if not did_action:
        parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
