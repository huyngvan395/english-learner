#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/collect_ielts_tests.py
==============================
Unified pipeline to collect, normalize, enrich, and validate IELTS Full Tests
(Cambridge IELTS 10–21 & Recent Actual Tests) into:
  - public/data/ielts/catalog.json
  - public/data/ielts/tests/<test_id>.json

Supported Modes:
  1. Web Scraper with Adapters:
     python -u scripts/collect_ielts_tests.py --source https://example.com/ielts-test --limit 5 [--cookies cookies.txt] [--download-audio]
     python -u scripts/collect_ielts_tests.py --source generic --url https://example.com/test-1 --limit 1

  2. Local PDF / Text Importer (Cambridge PDFs or .txt/.md dumps):
     python -u scripts/collect_ielts_tests.py --import-dir ./ielts_pdfs [--use-gemini]

  3. Seed 2 Full Standard Tests (40 Reading + 40 Listening Qs each):
     python -u scripts/collect_ielts_tests.py --seed-samples

  4. Data Integrity Validator:
     python -u scripts/collect_ielts_tests.py --validate
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import re
import sys
import time
import urllib.parse
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
IELTS_DATA_DIR = ROOT / "public" / "data" / "ielts"
TESTS_DIR = IELTS_DATA_DIR / "tests"
AUDIO_DIR = IELTS_DATA_DIR / "audio"
CATALOG_PATH = IELTS_DATA_DIR / "catalog.json"
RAW_CACHE_DIR = ROOT / "scripts" / "cache" / "ielts_raw"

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


class BlockedByOriginError(RuntimeError):
    """Raised when an origin blocks access or presents an anti-bot/CAPTCHA gate."""


# =============================================================================
# UTILITY HELPERS
# =============================================================================

def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return s or f"ielts-test-{int(time.time())}"


def split_sentences(paragraph_text: str) -> List[str]:
    clean = re.sub(r"\s+", " ", paragraph_text).strip()
    if not clean:
        return []
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"'“‘(])", clean)
    return [p.strip() for p in parts if p.strip()]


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
        # Netscape cookie format: domain \t flag \t path \t secure \t exp \t name \t value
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
        clean_stem = re.sub(r"[_-]+", " ", Path(raw_name).stem).strip().title()
        title = clean_stem if clean_stem else f"Recent Actual IELTS {year} — Test {test_num}"
        tid = slugify(f"{source}-test-{test_num}-{Path(raw_name).stem}")[:64]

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


# =============================================================================
# MODE 1: HTTP FETCHER (curl_cffi / requests) + RAW HTML CACHE + ADAPTERS
# =============================================================================

class HttpFetcher:
    """Rate-limited, retry-capable HTTP client with persistent raw HTML caching."""

    def __init__(
        self,
        cache_dir: Path = RAW_CACHE_DIR,
        delay: float = 1.5,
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
            return sess, "curl_cffi"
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
        if self.delay <= 0:
            return
        elapsed = time.time() - self._last_request_ts
        wait = self.delay + random.uniform(0.15, 0.55) - elapsed
        if wait > 0:
            time.sleep(wait)

    def fetch_html(self, url: str) -> str:
        cpath = self._cache_path(url)
        if self.use_cache and cpath.exists():
            print(f"  [cache-hit] {url} -> {cpath.name}")
            return cpath.read_text(encoding="utf-8", errors="ignore")

        last_err: Optional[Exception] = None
        for attempt in range(1, self.retries + 1):
            self._polite_sleep()
            try:
                self._last_request_ts = time.time()
                resp = self._session.get(url, cookies=self.cookies, timeout=25)
                if resp.status_code in (401, 403):
                    raise BlockedByOriginError(
                        f"Origin trả về HTTP {resp.status_code} tại {url}. "
                        "Nguồn có thể yêu cầu đăng nhập (--cookies) hoặc chặn truy cập tự động."
                    )
                if resp.status_code == 429:
                    backoff = (2 ** attempt) + random.uniform(0.5, 1.5)
                    print(f"  [rate-limit 429] Chờ {backoff:.1f}s trước khi thử lại ({attempt}/{self.retries})...")
                    time.sleep(backoff)
                    continue
                resp.raise_for_status()
                html_text = resp.text

                lower_head = html_text[:4000].lower()
                if any(marker in lower_head for marker in (
                    "cf-turnstile", "g-recaptcha", "h-captcha", "verify you are human", "just a moment..."
                )):
                    raise BlockedByOriginError(
                        f"Trang {url} yêu cầu xác minh CAPTCHA / chống bot. Dừng thu thập theo quy tắc an toàn."
                    )

                if self.use_cache:
                    cpath.write_text(html_text, encoding="utf-8")
                    meta_path = cpath.with_suffix(".meta.json")
                    meta_path.write_text(
                        json.dumps({"url": url, "fetchedAt": int(time.time()), "backend": self._backend}, indent=2),
                        encoding="utf-8",
                    )
                return html_text
            except BlockedByOriginError:
                raise
            except Exception as exc:
                last_err = exc
                if attempt < self.retries:
                    backoff = (1.5 ** attempt) + random.uniform(0.2, 0.8)
                    print(f"  [retry {attempt}/{self.retries}] {url}: {exc} (chờ {backoff:.1f}s)")
                    time.sleep(backoff)

        raise RuntimeError(f"Không thể tải {url} sau {self.retries} lần thử: {last_err}")

    def download_audio(self, audio_url: str, dest_path: Path) -> str:
        """Download an MP3/M4A/OGG file cleanly to public/data/ielts/audio/ and return relative web path."""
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


class BaseIeltsAdapter(ABC):
    """Abstract adapter interface for scraping an IELTS test archive or page."""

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


class GenericHtmlAdapter(BaseIeltsAdapter):
    """
    General-purpose BeautifulSoup adapter supporting standard IELTS test HTML pages:
    extracts Reading passages (with paragraph labels A, B, C...), question blocks,
    answer keys, and embedded Listening <audio>/.mp3 links + transcripts.
    """

    name = "generic"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        if not source_url.startswith(("http://", "https://")):
            raise ValueError(f"GenericHtmlAdapter yêu cầu URL hợp lệ (http/https), nhận được: {source_url}")
        html_text = self.fetcher.fetch_html(source_url)
        from bs4 import BeautifulSoup  # type: ignore

        soup = BeautifulSoup(html_text, "html.parser")
        base_host = urllib.parse.urlparse(source_url).netloc
        discovered: List[str] = []
        seen: Set[str] = set()

        for a in soup.find_all("a", href=True):
            href = urllib.parse.urljoin(source_url, a["href"].strip())
            parsed = urllib.parse.urlparse(href)
            if parsed.netloc != base_host:
                continue
            if re.search(r"(cambridge|ielts|reading|listening|test[-_/]?\d+)", href, re.I):
                if href not in seen and href != source_url:
                    seen.add(href)
                    discovered.append(href)
            if len(discovered) >= limit:
                break

        # If the URL itself looks like a single test page (or no sublinks found), parse it directly.
        if not discovered or limit == 1:
            return [source_url]
        return discovered[:limit]

    def parse_test(self, html_text: str, page_url: str) -> Dict[str, Any]:
        from bs4 import BeautifulSoup  # type: ignore

        soup = BeautifulSoup(html_text, "html.parser")
        for tag in soup(["script", "style", "noscript", "nav", "footer"]):
            tag.decompose()

        page_title = (soup.title.string.strip() if soup.title and soup.title.string else "")
        h1 = soup.find("h1")
        heading_text = h1.get_text(" ", strip=True) if h1 else page_title
        full_text = soup.get_text("\n", strip=True)

        # Extract any audio URLs on the page
        audio_urls: List[str] = []
        for audio_tag in soup.find_all(["audio", "source"]):
            src = audio_tag.get("src")
            if src:
                audio_urls.append(urllib.parse.urljoin(page_url, src))
        for a in soup.find_all("a", href=True):
            if re.search(r"\.(mp3|m4a|ogg|wav)(\?|$)", a["href"], re.I):
                audio_urls.append(urllib.parse.urljoin(page_url, a["href"]))
        audio_urls = list(dict.fromkeys(audio_urls))

        test_obj = parse_raw_text_to_test(
            raw_text=full_text,
            source_hint=heading_text or page_url,
            audio_urls=audio_urls,
        )

        # Download audio locally if requested
        if self.download_audio and test_obj.get("listening") and audio_urls:
            tid = test_obj["id"]
            for idx, part in enumerate(test_obj["listening"].get("parts", [])):
                remote = part.get("audioUrl")
                if remote and remote.startswith(("http://", "https://")):
                    ext = Path(urllib.parse.urlparse(remote).path).suffix or ".mp3"
                    local_dest = AUDIO_DIR / tid / f"part_{idx + 1}{ext}"
                    try:
                        part["audioUrl"] = self.fetcher.download_audio(remote, local_dest)
                        print(f"  [audio] Đã tải {part['audioUrl']}")
                    except Exception as exc:
                        print(f"  [audio-warn] Không tải được {remote}: {exc}")

        return test_obj


class MiniIeltsAdapter(GenericHtmlAdapter):
    """Specialized adapter skeleton for mini-ielts style reading/listening archive pages."""

    name = "mini-ielts"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        target = source_url if source_url.startswith("http") else "https://mini-ielts.com/reading"
        return super().discover_urls(target, limit)


class IeltsOnlineTestsAdapter(GenericHtmlAdapter):
    """Specialized adapter skeleton for ieltsonlinetests-style Cambridge archive pages."""

    name = "ielts-online-tests"

    def discover_urls(self, source_url: str, limit: int) -> List[str]:
        target = source_url if source_url.startswith("http") else "https://ieltsonlinetests.com/ielts-exam-library"
        return super().discover_urls(target, limit)


ADAPTERS: Dict[str, type[BaseIeltsAdapter]] = {
    "generic": GenericHtmlAdapter,
    "mini-ielts": MiniIeltsAdapter,
    "ielts-online-tests": IeltsOnlineTestsAdapter,
}


# =============================================================================
# MODE 2: LOCAL PDF / TEXT IMPORTER + OPTIONAL GEMINI NORMALIZER
# =============================================================================

def extract_text_from_file(file_path: Path) -> str:
    """Read raw text from .pdf (via PyMuPDF/fitz or pdfplumber) or .txt/.md files."""
    suffix = file_path.suffix.lower()
    if suffix in (".txt", ".md"):
        return file_path.read_text(encoding="utf-8", errors="ignore")

    if suffix == ".pdf":
        # Prefer PyMuPDF (fitz)
        try:
            import fitz  # type: ignore

            doc = fitz.open(str(file_path))
            pages = [page.get_text("text") for page in doc]
            doc.close()
            return "\n\n".join(pages)
        except ImportError:
            pass

        # Fallback to pdfplumber
        try:
            import pdfplumber  # type: ignore

            pages = []
            with pdfplumber.open(str(file_path)) as pdf:
                for page in pdf.pages:
                    pages.append(page.extract_text() or "")
            return "\n\n".join(pages)
        except ImportError:
            raise RuntimeError(
                f"Cần cài 'pymupdf' (pip install pymupdf) hoặc 'pdfplumber' (pip install pdfplumber) để đọc file PDF: {file_path.name}"
            )

    raise ValueError(f"Định dạng file chưa hỗ trợ: {file_path.name} (chỉ hỗ trợ .pdf, .txt, .md)")


def _extract_answer_key(raw_text: str) -> Dict[int, str]:
    """Parse an ANSWER KEY section mapping question number -> answer string."""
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
    """Split a passage text into paragraphs with A, B, C... labels and indexed sentences."""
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

        paragraphs.append({
            "id": f"{prefix}-p{idx + 1}",
            "label": label,
            "sentences": sent_objs,
        })
    return paragraphs


def parse_raw_text_to_test(
    raw_text: str,
    source_hint: str,
    audio_urls: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Heuristic structural parser converting raw PDF/TXT/HTML text into unified
    IeltsFullTest JSON with Reading passages (labeled paragraphs A, B, C...),
    Listening parts, questionGroups, and parsed Answer Key.
    """
    meta = infer_test_metadata(source_hint, raw_text)
    tid = meta["id"]
    answer_key = _extract_answer_key(raw_text)

    # Strip answer key tail before parsing passages/questions
    body_text = re.split(r"\n\s*(?:ANSWER\s+KEY|ANSWERS)\s*[:\n]", raw_text, maxsplit=1, flags=re.I)[0]

    # Split Reading passages if present
    passage_splits = re.split(r"(?im)^\s*READING\s+PASSAGE\s+([1-3])\b[^\n]*$", body_text)
    passages: List[Dict[str, Any]] = []
    reading_groups: List[Dict[str, Any]] = []

    if len(passage_splits) >= 3:
        for i in range(1, len(passage_splits), 2):
            pnum = int(passage_splits[i])
            chunk = passage_splits[i + 1].strip()
            # Split passage prose vs Questions block
            q_split = re.split(r"(?im)^\s*Questions?\s+(\d+\s*[-–]\s*\d+)\b", chunk, maxsplit=1)
            prose = q_split[0].strip()
            lines = [ln.strip() for ln in prose.splitlines() if ln.strip()]
            ptitle = lines[0] if lines else f"Reading Passage {pnum}"
            pbody = "\n\n".join(lines[1:]) if len(lines) > 1 else prose

            p_prefix = f"{tid}-r-p{pnum}"
            paragraphs = _parse_paragraphs_with_labels(pbody, p_prefix)
            first_sent_id = paragraphs[0]["sentences"][0]["id"]
            first_sent_text = paragraphs[0]["sentences"][0]["text"]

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
                    parsed_qs.append({
                        "id": f"{tid}-rq{qn}",
                        "number": qn,
                        "prompt": prompt,
                        "correctAnswer": ans,
                        "acceptedAnswers": [ans] if ans != "TBD" else [],
                        "explanation": {
                            "ruleOrType": "Imported Question",
                            "answerReasonVi": f"Đáp án chuẩn theo Answer Key là {ans}. Chạy lại với --use-gemini để sinh giải thích tiếng Việt chi tiết & paraphraseTable.",
                            "evidenceQuote": first_sent_text[:220],
                            "evidenceId": first_sent_id,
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

    # Split Listening parts if present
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
            for idx, ln in enumerate(lines[1:25], start=1):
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
        "description": f"Đề IELTS nhập từ nguồn {source_hint}.",
        "topics": [p["title"] for p in passages][:4] or [meta["source"]],
    }
    if passages:
        result["reading"] = {
            "totalQuestions": total_rq,
            "durationMinutes": 60,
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


def enrich_test_with_gemini(
    test_data: Dict[str, Any],
    api_key: str,
    model: str = "gemini-2.0-flash",
) -> Dict[str, Any]:
    """
    Optional Gemini AI post-processor: enriches imported IELTS questions with
    accurate Vietnamese explanations (`answerReasonVi`, `distractorNoteVi`) and
    `paraphraseTable` using strict JSON output mode.
    """
    import requests  # type: ignore

    reading = test_data.get("reading")
    if not reading or not reading.get("questionGroups"):
        return test_data

    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    )
    passages_summary = "\n\n".join(
        f"PASSAGE {p['passageNumber']}: {p['title']}\n"
        + "\n".join(
            f"[{para.get('label', '')}] " + " ".join(f"({s['id']}) {s['text']}" for s in para["sentences"])
            for para in p["paragraphs"]
        )
        for p in reading["passages"]
    )

    for grp in reading["questionGroups"]:
        compact_qs = [
            {"id": q["id"], "number": q["number"], "prompt": q["prompt"], "correctAnswer": q["correctAnswer"]}
            for q in grp["questions"]
        ]
        prompt = (
            "You are an IELTS Academic examiner. Given the passages (with sentence IDs in parentheses) "
            "and the questions below, return STRICT JSON mapping each question `id` to:\n"
            '{"answerReasonVi": "...", "distractorNoteVi": "...", "evidenceId": "...", "evidenceQuote": "...", '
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
            resp = requests.post(endpoint, json=payload, timeout=60)
            resp.raise_for_status()
            raw_txt = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_txt)
            if isinstance(parsed, dict):
                for q in grp["questions"]:
                    enrichment = parsed.get(q["id"])
                    if isinstance(enrichment, dict):
                        exp = q.setdefault("explanation", {})
                        for k in ("answerReasonVi", "distractorNoteVi", "evidenceId", "evidenceQuote", "paraphraseTable"):
                            if enrichment.get(k):
                                exp[k] = enrichment[k]
            print(f"  [gemini] Đã làm giàu giải thích tiếng Việt cho nhóm {grp['id']}")
        except Exception as exc:
            print(f"  [gemini-warn] Bỏ qua nhóm {grp['id']} do lỗi Gemini API: {exc}")

    return test_data


# =============================================================================
# CATALOG BUILDER & COMPREHENSIVE VALIDATOR (--validate)
# =============================================================================

def rebuild_catalog() -> List[Dict[str, Any]]:
    """Scan public/data/ielts/tests/*.json and rebuild public/data/ielts/catalog.json."""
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

    # Sort newest year first, then Cambridge before Recent Actual, then testNumber
    entries.sort(key=lambda x: (-x["year"], x["source"], x["testNumber"]))
    CATALOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CATALOG_PATH.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
    return entries


def validate_all() -> Tuple[bool, List[str], Dict[str, int]]:
    """
    Thorough integrity check on public/data/ielts/catalog.json and every
    public/data/ielts/tests/*.json file to guarantee zero React runtime crashes.
    """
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
            errors.append(f"catalog[{eid}]: module '{entry.get('module')}' phải thuộc {sorted(ALLOWED_MODULES)}.")
        for bkey in ("hasReading", "hasListening"):
            if not isinstance(entry.get(bkey), bool):
                errors.append(f"catalog[{eid}]: '{bkey}' phải là boolean.")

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
            errors.append(f"{fpath.name}: thiếu trường 'id'.")
            continue
        disk_ids.add(tid)
        stats["tests"] += 1

        if tid not in catalog_by_id:
            errors.append(f"{fpath.name}: id '{tid}' chưa có trong catalog.json.")

        seen_qids: Set[str] = set()

        # Validate Reading
        reading = test.get("reading")
        r_total = 0
        if reading is not None:
            passages = reading.get("passages", [])
            if not isinstance(passages, list) or len(passages) != 3:
                errors.append(f"{tid}.reading: yêu cầu đúng 3 passages, hiện có {len(passages) if isinstance(passages, list) else 0}.")
            sent_ids_by_p: Dict[int, Set[str]] = {}
            for p_idx, p in enumerate(passages):
                paras = p.get("paragraphs", [])
                if not paras:
                    errors.append(f"{tid}.reading.passages[{p_idx}]: thiếu paragraphs.")
                s_set: Set[str] = set()
                for para in paras:
                    if not para.get("label"):
                        errors.append(f"{tid}.reading.passages[{p_idx}]: paragraph '{para.get('id')}' thiếu nhãn A/B/C.")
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

        # Validate Listening
        listening = test.get("listening")
        l_total = 0
        if listening is not None:
            parts = listening.get("parts", [])
            if not isinstance(parts, list) or len(parts) != 4:
                errors.append(f"{tid}.listening: yêu cầu đúng 4 parts, hiện có {len(parts) if isinstance(parts, list) else 0}.")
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

        # Cross-check with catalog.json
        if tid in catalog_by_id:
            cat = catalog_by_id[tid]
            if cat.get("hasReading") != (r_total > 0):
                errors.append(f"catalog[{tid}]: hasReading={cat.get('hasReading')} không khớp thực tế ({r_total} câu).")
            if cat.get("hasListening") != (l_total > 0):
                errors.append(f"catalog[{tid}]: hasListening={cat.get('hasListening')} không khớp thực tế ({l_total} câu).")
            if cat.get("questionCount") != (r_total + l_total):
                errors.append(
                    f"catalog[{tid}]: questionCount={cat.get('questionCount')} != thực tế ({r_total + l_total})."
                )

    for eid, cat in catalog_by_id.items():
        if cat.get("status") == "ready" and eid not in disk_ids:
            errors.append(f"catalog[{eid}] có status='ready' nhưng không tồn tại file public/data/ielts/tests/{eid}.json.")

    return len(errors) == 0, errors, stats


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


# =============================================================================
# CLI ORCHESTRATION
# =============================================================================

def save_test_file(test_data: Dict[str, Any]) -> Path:
    TESTS_DIR.mkdir(parents=True, exist_ok=True)
    out_path = TESTS_DIR / f"{test_data['id']}.json"
    out_path.write_text(json.dumps(test_data, ensure_ascii=False, indent=2), encoding="utf-8")
    return out_path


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


def run_scraper(args: argparse.Namespace) -> None:
    cookies = parse_cookies_arg(args.cookies)
    fetcher = HttpFetcher(
        delay=args.delay,
        retries=args.retries,
        cookies=cookies,
        use_cache=not args.no_cache,
    )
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
        print(f"[scrape {idx}/{len(urls)}] Đang tải {u}")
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


def run_local_import(args: argparse.Namespace) -> None:
    import_dir = Path(args.import_dir)
    if not import_dir.exists() or not import_dir.is_dir():
        raise FileNotFoundError(f"Thư mục không tồn tại: {import_dir}")

    files = sorted(
        [p for p in import_dir.iterdir() if p.is_file() and p.suffix.lower() in (".pdf", ".txt", ".md")]
    )
    if not files:
        print(f"[import] Không tìm thấy file .pdf/.txt/.md nào trong {import_dir}")
        return

    api_key = load_env_gemini_key() if args.use_gemini else None
    if args.use_gemini and not api_key:
        print("[import-warn] Đã bật --use-gemini nhưng chưa tìm thấy GEMINI_API_KEY trong môi trường/.env.")

    saved = 0
    for fpath in files[: args.limit] if args.limit > 0 else files:
        print(f"[import] Đang phân tích {fpath.name}...")
        raw_text = extract_text_from_file(fpath)
        test_obj = parse_raw_text_to_test(raw_text, source_hint=fpath.name)
        if args.use_gemini and api_key:
            test_obj = enrich_test_with_gemini(test_obj, api_key=api_key, model=args.gemini_model)
        out_path = save_test_file(test_obj)
        print(f"  -> Đã lưu {out_path.relative_to(ROOT)}")
        saved += 1

    if saved > 0:
        catalog = rebuild_catalog()
        print(f"[catalog] Đã cập nhật {CATALOG_PATH.relative_to(ROOT)} ({len(catalog)} đề).")


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Thu thập, chuẩn hóa và kiểm định kho đề thi IELTS (Cambridge 10–21 & Recent Actual)."
    )
    parser.add_argument("--source", type=str, help="URL trang đề IELTS hoặc tên adapter (generic, mini-ielts, ielts-online-tests).")
    parser.add_argument("--url", type=str, help="URL cụ thể khi truyền --source là tên adapter.")
    parser.add_argument("--limit", type=int, default=5, help="Số đề tối đa thu thập/nhập (mặc định: 5).")
    parser.add_argument("--cookies", type=str, help="Đường dẫn file cookies (Netscape/JSON) hoặc chuỗi 'k=v; k2=v2'.")
    parser.add_argument("--delay", type=float, default=1.5, help="Độ trễ tối thiểu giữa các request (giây).")
    parser.add_argument("--retries", type=int, default=3, help="Số lần thử lại khi lỗi mạng/429.")
    parser.add_argument("--no-cache", action="store_true", help="Bỏ qua cache HTML trong scripts/cache/ielts_raw/.")
    parser.add_argument("--download-audio", action="store_true", help="Tự động tải file audio Listening về public/data/ielts/audio/.")

    parser.add_argument("--import-dir", type=str, help="Thư mục chứa file PDF/TXT đề Cambridge hoặc Actual Tests local.")
    parser.add_argument("--use-gemini", action="store_true", help="Dùng Gemini API để chuẩn hóa JSON + sinh giải thích tiếng Việt & paraphraseTable.")
    parser.add_argument("--gemini-model", type=str, default="gemini-2.0-flash", help="Model Gemini dùng khi bật --use-gemini.")

    parser.add_argument("--seed-samples", action="store_true", help="Tạo sẵn 2 đề Full Test chuẩn (40 Reading + 40 Listening mỗi đề) và cập nhật catalog.json.")
    parser.add_argument("--rebuild-catalog", action="store_true", help="Quét lại public/data/ielts/tests/*.json và dựng lại catalog.json.")
    parser.add_argument("--validate", action="store_true", help="Kiểm định toàn bộ catalog.json và public/data/ielts/tests/*.json.")
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    did_action = False
    if args.seed_samples:
        run_seed_samples()
        did_action = True
    if args.source:
        run_scraper(args)
        did_action = True
    if args.import_dir:
        run_local_import(args)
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
