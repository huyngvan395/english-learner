#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/collect_youtube_videos.py
=================================
Resumable, rate-limit-resilient pipeline to collect 1,000+ English-learning
YouTube videos across 24 curated channels (scripts/video_channels_config.json)
via yt-dlp + youtube-transcript-api, normalize captions into dictation-ready
sentences, batch-translate (15-20 sentences/request) into Vietnamese with
persistent caching, auto-classify CEFR levels (A1-C1), extract listening quiz
items, and checkpoint incrementally every 5 videos to public/data/videos/.

Examples:
  python -u scripts/collect_youtube_videos.py --max-per-channel 5
  python -u scripts/collect_youtube_videos.py --tier famous --max-per-channel 30
  python -u scripts/collect_youtube_videos.py --channel bbc-learning-english
  python -u scripts/collect_youtube_videos.py --cache-only
"""

import argparse
import hashlib
import html
import json
import os
import random
import re
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import yt_dlp
from deep_translator import GoogleTranslator, MyMemoryTranslator
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api.proxies import GenericProxyConfig

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = Path(__file__).resolve().parent / "video_channels_config.json"
PUBLIC_VOCAB_DIR = ROOT / "public" / "data" / "vocab"
OUTPUT_DIR = ROOT / "public" / "data" / "videos"
ITEMS_DIR = OUTPUT_DIR / "items"
CACHE_DIR = ROOT / "scripts" / "cache"
VI_CACHE_PATH = CACHE_DIR / "yt_vi_cache.json"
TRANSCRIPT_CACHE_PATH = CACHE_DIR / "yt_transcripts_cache.json"
CHANNEL_THUMBS_CACHE_PATH = CACHE_DIR / "yt_channel_thumbs.json"

CHECKPOINT_EVERY = 5

CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1"]
CEFR_TO_NUM = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5}
NUM_TO_CEFR = {1: "A1", 2: "A2", 3: "B1", 4: "B2", 5: "C1"}

TOPICS = [
    "Giao tiếp hàng ngày",
    "Công sở & Kinh doanh",
    "Khoa học & Công nghệ",
    "Kỹ năng & Phát triển",
    "Tin tức & Văn hóa",
]

SKIP_TITLE_PATTERNS = [
    r"\bblack friday\b",
    r"\bcyber monday\b",
    r"\bcourse sale\b",
    r"\bsave \d+%\b",
    r"\bdiscount\b",
    r"\bgiveaway\b",
    r"\bchannel trailer\b",
    r"\b#shorts\b",
    r"\blive stream\b",
    r"\bcompilation\b",
    r"\b1 hour\b",
    r"\b2 hours\b",
    r"\b3 hours\b",
    r"\bwebinar\b",
    r"\bpromo\b",
    r"\bmerch\b",
    r"\bpatreon\b",
    r"\bannouncement\b",
]

ABBREVIATIONS = {
    "mr.", "mrs.", "ms.", "dr.", "prof.", "st.", "jr.", "sr.", "vs.",
    "etc.", "e.g.", "i.e.", "u.s.", "u.k.", "u.n.", "a.m.", "p.m.",
    "inc.", "ltd.", "corp.", "no.", "fig.", "vol.", "jan.", "feb.",
    "mar.", "apr.", "aug.", "sep.", "sept.", "oct.", "nov.", "dec.",
}

BASIC_STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "if", "so", "as", "at", "by", "for",
    "in", "of", "on", "to", "up", "is", "am", "are", "was", "were", "be", "been",
    "being", "have", "has", "had", "do", "does", "did", "will", "would", "shall",
    "should", "can", "could", "may", "might", "must", "i", "you", "he", "she",
    "it", "we", "they", "me", "him", "her", "us", "them", "my", "your", "his",
    "its", "our", "their", "this", "that", "these", "those", "here", "there",
    "who", "what", "when", "where", "why", "how", "which", "not", "no", "yes",
    "yeah", "okay", "ok", "oh", "um", "uh", "well", "just", "very", "too", "also",
    "now", "then", "than", "into", "from", "with", "about", "out", "over", "all",
    "some", "any", "one", "two", "three", "more", "most", "much", "many", "like",
    "get", "got", "go", "going", "went", "make", "made", "know", "think", "say",
    "said", "see", "saw", "come", "came", "take", "took", "want", "look", "use",
    "really", "actually", "right", "good", "great", "new", "first", "time", "way",
    "thing", "things", "people", "man", "woman", "day", "year", "don't", "doesn't",
    "didn't", "isn't", "aren't", "wasn't", "weren't", "haven't", "hasn't", "won't",
    "can't", "couldn't", "wouldn't", "shouldn't", "i'm", "you're", "he's", "she's",
    "it's", "we're", "they're", "i've", "you've", "we've", "they've", "i'll",
    "you'll", "we'll", "they'll", "that's", "there's", "here's", "what's", "let's",
}

TOPIC_KEYWORDS: Dict[str, List[str]] = {
    "Công sở & Kinh doanh": [
        "business", "company", "companies", "career", "job", "office", "workplace",
        "manager", "management", "leadership", "leader", "ceo", "economy", "economic",
        "finance", "financial", "market", "marketing", "strategy", "startup", "corporate",
        "salary", "interview", "negotiation", "client", "customer", "revenue", "profit",
        "employee", "employees", "team", "meeting", "email", "productivity", "hiring",
        "promotion", "entrepreneur", "investment", "supply chain", "innovation", "industry",
    ],
    "Khoa học & Công nghệ": [
        "science", "scientific", "technology", "tech", "ai", "artificial intelligence",
        "brain", "space", "universe", "planet", "physics", "quantum", "biology", "cell",
        "dna", "virus", "bacteria", "immune", "climate", "energy", "earth", "ocean",
        "evolution", "animal", "species", "computer", "software", "robot", "digital",
        "internet", "algorithm", "medicine", "medical", "health", "cancer", "sleep",
        "molecule", "atom", "gravity", "star", "black hole", "mold", "device", "mosquito",
    ],
    "Kỹ năng & Phát triển": [
        "skill", "skills", "habit", "habits", "focus", "motivation", "mindset", "growth",
        "learn", "learning", "study", "memory", "confidence", "communication", "speaking",
        "pronunciation", "vocabulary", "grammar", "fluent", "fluency", "shadowing",
        "thinking", "creative", "creativity", "decision", "psychology", "stress",
        "happiness", "success", "goal", "goals", "time management", "advice", "tips",
    ],
    "Tin tức & Văn hóa": [
        "news", "world", "global", "history", "historical", "culture", "cultural",
        "society", "social", "generation", "gen z", "city", "country", "government",
        "policy", "climate talks", "cop", "media", "tradition", "festival", "art",
        "music", "movie", "book", "sport", "food", "ramen", "travel", "tourism",
        "environment", "population", "education", "school", "university", "modern",
    ],
    "Giao tiếp hàng ngày": [
        "daily", "everyday", "conversation", "greetings", "hello", "welcome", "friend",
        "friends", "family", "shopping", "restaurant", "coffee", "hotel", "airport",
        "weather", "weekend", "morning", "routine", "small talk", "polite", "phrases",
        "expressions", "idiom", "idioms", "dialogue", "meet", "introduce", "order food",
        "doctor", "phone call", "directions", "hobby", "hobbies", "vacation", "trip",
    ],
}


# ---------------------------------------------------------------------------
# 1. Local Oxford A1-C1 & TOEIC Vocabulary Loader
# ---------------------------------------------------------------------------

def _simple_stems(word: str) -> List[str]:
    w = word.lower()
    cands = [w]
    if len(w) > 4 and w.endswith("ies"):
        cands.append(w[:-3] + "y")
    if len(w) > 4 and w.endswith("ied"):
        cands.append(w[:-3] + "y")
    if len(w) > 3 and w.endswith("es"):
        cands.append(w[:-2])
        cands.append(w[:-1])
    if len(w) > 3 and w.endswith("s") and not w.endswith("ss"):
        cands.append(w[:-1])
    if len(w) > 4 and w.endswith("ed"):
        cands.append(w[:-2])
        cands.append(w[:-1])
        if len(w) > 5 and w[-3] == w[-4]:
            cands.append(w[:-3])
    if len(w) > 5 and w.endswith("ing"):
        cands.append(w[:-3])
        cands.append(w[:-3] + "e")
        if len(w) > 6 and w[-4] == w[-5]:
            cands.append(w[:-4])
    if len(w) > 4 and w.endswith("ly"):
        cands.append(w[:-2])
    if len(w) > 4 and w.endswith("er"):
        cands.append(w[:-2])
        cands.append(w[:-1])
    if len(w) > 5 and w.endswith("est"):
        cands.append(w[:-3])
        cands.append(w[:-2])
    return cands


def load_oxford_and_toeic_vocab() -> Tuple[Dict[str, int], Dict[str, Dict[str, Any]]]:
    oxford_files = [
        ("oxford-3000-a1.json", 1),
        ("oxford-3000-a2.json", 2),
        ("oxford-3000-b1.json", 3),
        ("oxford-3000-b2.json", 4),
        ("oxford-5000-b2.json", 4),
        ("oxford-5000-c1.json", 5),
    ]
    toeic_files = [
        "toeic-600.json",
        "toeic-ets.json",
        "topic-business.json",
    ]

    word_cefr: Dict[str, int] = {}
    vocab_meta: Dict[str, Dict[str, Any]] = {}

    def register_word(raw_word: str, cefr_num: int, meta: Optional[Dict[str, Any]] = None, is_toeic: bool = False):
        key = raw_word.strip().lower()
        if not key or " " in key or not re.fullmatch(r"[a-z][a-z\-']*[a-z]", key):
            return
        if cefr_num > 0:
            prev = word_cefr.get(key)
            if prev is None or cefr_num < prev:
                word_cefr[key] = cefr_num
        if meta:
            existing = vocab_meta.get(key)
            if existing is None:
                vocab_meta[key] = {
                    "word": meta.get("word", raw_word).strip(),
                    "pos": meta.get("pos", "n"),
                    "ipa": meta.get("ipaUS") or meta.get("ipaUK") or "",
                    "meaningVi": (meta.get("meaning") or "").strip(),
                    "cefrNum": cefr_num if cefr_num > 0 else 3,
                    "cefr": NUM_TO_CEFR.get(cefr_num, "B1"),
                    "isToeic": is_toeic,
                }
            else:
                if is_toeic:
                    existing["isToeic"] = True
                if cefr_num > 0 and cefr_num < existing["cefrNum"]:
                    existing["cefrNum"] = cefr_num
                    existing["cefr"] = NUM_TO_CEFR[cefr_num]
                if not existing["meaningVi"] and meta.get("meaning"):
                    existing["meaningVi"] = meta["meaning"].strip()
                if not existing["ipa"] and (meta.get("ipaUS") or meta.get("ipaUK")):
                    existing["ipa"] = meta.get("ipaUS") or meta.get("ipaUK") or ""

    for fname, level_num in oxford_files:
        fpath = PUBLIC_VOCAB_DIR / fname
        if not fpath.exists():
            continue
        deck = json.loads(fpath.read_text(encoding="utf-8"))
        for topic in deck.get("topics", []):
            for w in topic.get("words", []):
                register_word(w.get("word", ""), level_num, meta=w, is_toeic=False)
                for wf in w.get("wordFamily", []):
                    if isinstance(wf, str):
                        register_word(wf, level_num, meta=None)

    for fname in toeic_files:
        fpath = PUBLIC_VOCAB_DIR / fname
        if not fpath.exists():
            continue
        deck = json.loads(fpath.read_text(encoding="utf-8"))
        for topic in deck.get("topics", []):
            for w in topic.get("words", []):
                key = (w.get("word") or "").strip().lower()
                inferred_level = word_cefr.get(key, 3)
                register_word(w.get("word", ""), inferred_level, meta=w, is_toeic=True)

    return word_cefr, vocab_meta


# ---------------------------------------------------------------------------
# 2. Persistent Caches & Fast Batched Translation (15-20 sentences/request)
# ---------------------------------------------------------------------------

def load_json_cache(path: Path) -> Dict[str, Any]:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_json_atomic(path: Path, data: Any):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


class ViTranslator:
    """
    Cached, batched EN -> VI translator (15-20 sentences/request) with resilient cascade:
      1) deep_translator.GoogleTranslator newline batching (18 sentences/req, auto-bypass on 429)
      2) Mozhi Neural (duckduckgo / Azure Neural) ` ||| ` batching
      3) deep_translator.MyMemoryTranslator fallback
    """

    def __init__(self, cache_path: Path):
        self.cache_path = cache_path
        self.cache: Dict[str, str] = load_json_cache(cache_path)
        self.lock = threading.Lock()
        self.dirty = False
        self.google_available = self._probe_google()
        print(
            f"      Translator ready (Google batch={'ON (18/req)' if self.google_available else '429-bypass -> Mozhi Neural'}, "
            f"cached={len(self.cache)} phrases)."
        )

    @staticmethod
    def _probe_google() -> bool:
        try:
            res = GoogleTranslator(source="en", target="vi").translate("Hello world")
            return bool(res and res.strip())
        except Exception:
            return False

    @staticmethod
    def _mozhi_translate(payload: str, timeout: int = 18) -> Optional[str]:
        url = (
            "https://mozhi.aryak.me/api/translate?engine=duckduckgo&from=en&to=vi&text="
            + urllib.parse.quote(payload)
        )
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            txt = data.get("translated-text", "")
            return txt.strip() if isinstance(txt, str) and txt.strip() else None

    @staticmethod
    def _postprocess(vi: str, orig_en: str) -> str:
        s = re.sub(r"\s+", " ", (vi or "").strip())
        if s and orig_en and orig_en[0].isupper() and s[0].islower():
            s = s[0].upper() + s[1:]
        return s

    def _translate_single(self, text: str) -> str:
        clean_src = text.strip().replace("\n", " ").replace("|||", "-")
        if not clean_src:
            return ""
        with self.lock:
            cached = self.cache.get(text.strip())
            if cached and cached.strip():
                return cached.strip()

        if self.google_available:
            try:
                res = GoogleTranslator(source="en", target="vi").translate(clean_src)
                if res and res.strip():
                    out = self._postprocess(res, text)
                    with self.lock:
                        self.cache[text.strip()] = out
                        self.dirty = True
                    return out
            except Exception as e:
                if "TooManyRequests" in type(e).__name__ or "429" in str(e):
                    self.google_available = False

        for attempt in range(3):
            try:
                res = self._mozhi_translate(clean_src, timeout=16)
                if res:
                    out = self._postprocess(res, text)
                    with self.lock:
                        self.cache[text.strip()] = out
                        self.dirty = True
                    return out
            except Exception:
                time.sleep(0.5 * (attempt + 1))

        try:
            res = MyMemoryTranslator(source="en-GB", target="vi-VN").translate(clean_src)
            if res and res.strip():
                out = self._postprocess(res, text)
                with self.lock:
                    self.cache[text.strip()] = out
                    self.dirty = True
                return out
        except Exception:
            pass

        with self.lock:
            self.cache[text.strip()] = text.strip()
            self.dirty = True
        return text.strip()

    def _translate_batch(self, texts: List[str]) -> Dict[str, str]:
        if not texts:
            return {}
        if len(texts) == 1:
            return {texts[0]: self._translate_single(texts[0])}

        cleaned = [re.sub(r"\s+", " ", t.strip()).replace("|||", "-") for t in texts]

        # 1) GoogleTranslator newline batch (15-20 sentences/request)
        if self.google_available:
            try:
                blob = GoogleTranslator(source="en", target="vi").translate("\n".join(cleaned))
                if blob:
                    lines = [ln.strip() for ln in blob.split("\n") if ln.strip()]
                    if len(lines) == len(texts):
                        out = {orig: self._postprocess(tr, orig) for orig, tr in zip(texts, lines)}
                        with self.lock:
                            self.cache.update(out)
                            self.dirty = True
                        return out
            except Exception as e:
                if "TooManyRequests" in type(e).__name__ or "429" in str(e):
                    self.google_available = False

        # 2) Mozhi Neural ` ||| ` batch (keep URL safely under GET limits)
        payload = " ||| ".join(cleaned)
        if len(payload) <= 1300:
            for attempt in range(3):
                try:
                    blob = self._mozhi_translate(payload, timeout=20)
                    if blob:
                        parts = [p.strip() for p in blob.split("|||")]
                        if len(parts) == len(texts) and all(parts):
                            out = {orig: self._postprocess(tr, orig) for orig, tr in zip(texts, parts)}
                            with self.lock:
                                self.cache.update(out)
                                self.dirty = True
                            return out
                except Exception:
                    time.sleep(0.5 * (attempt + 1))

        # Split in half and retry
        mid = len(texts) // 2
        left = self._translate_batch(texts[:mid])
        right = self._translate_batch(texts[mid:])
        left.update(right)
        return left

    def translate_many(self, texts: List[str]) -> List[str]:
        unique_missing: List[str] = []
        seen: Set[str] = set()
        with self.lock:
            for t in texts:
                clean_t = t.strip()
                if clean_t and clean_t not in self.cache and clean_t not in seen:
                    unique_missing.append(clean_t)
                    seen.add(clean_t)

        if unique_missing:
            max_items = 18 if self.google_available else 12
            max_chars = 3200 if self.google_available else 1100
            chunks: List[List[str]] = []
            cur_chunk: List[str] = []
            cur_len = 0
            for item in unique_missing:
                if cur_chunk and (cur_len + len(item) + 5 > max_chars or len(cur_chunk) >= max_items):
                    chunks.append(cur_chunk)
                    cur_chunk = []
                    cur_len = 0
                cur_chunk.append(item)
                cur_len += len(item) + 5
            if cur_chunk:
                chunks.append(cur_chunk)

            with ThreadPoolExecutor(max_workers=4) as pool:
                futs = [pool.submit(self._translate_batch, ch) for ch in chunks]
                for f in as_completed(futs):
                    f.result()

        results: List[str] = []
        for t in texts:
            key = t.strip()
            with self.lock:
                val = (self.cache.get(key) or "").strip()
            results.append(val if val else self._translate_single(t))
        return results

    def flush(self):
        with self.lock:
            if self.dirty:
                save_json_atomic(self.cache_path, self.cache)
                self.dirty = False


# ---------------------------------------------------------------------------
# 3. Transcript Fetching (Anti-429 Jitter + Backoff) & Sentence Normalization
# ---------------------------------------------------------------------------

def clean_caption_text(raw: str) -> str:
    txt = html.unescape(raw or "")
    txt = txt.replace("\n", " ").replace("\r", " ")
    txt = re.sub(r"♪[^♪]*♪", " ", txt)
    txt = txt.replace("♪", " ")
    txt = re.sub(r"\[[^\]]{1,40}\]", " ", txt)
    txt = re.sub(
        r"\((?:music|applause|laughter|cheering|sighs|clears throat|inaudible|bell|chime|ding|intro)[^)]*\)",
        " ",
        txt,
        flags=re.I,
    )
    txt = re.sub(r"^\s*>>+\s*", "", txt)
    txt = re.sub(r"^\s*[A-Z][A-Z0-9\s]{1,18}:\s+", "", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def is_valid_english_text(text: str) -> bool:
    if not text:
        return False
    return len(re.findall(r"[A-Za-z]", text)) >= 2


CURRENT_TIMESTAMP_VERSION = 3


def _align_word_timestamps(
    cleaned_text: str,
    raw_words: Optional[List[Dict[str, Any]]],
) -> Optional[List[float]]:
    """
    Map each space-separated token in cleaned_text to its exact word-level timestamp
    from YouTube json3 (tOffsetMs), srv3 (<s t="...">), or VTT (<HH:MM:SS.mmm>).
    Returns None if raw_words is missing or alignment confidence is too low.
    """
    if not raw_words or not cleaned_text:
        return None
    tokens = cleaned_text.split(" ")
    if not tokens:
        return None

    def _norm(s: str) -> str:
        return re.sub(r"[^a-z0-9']", "", html.unescape(s or "").lower())

    valid_raw: List[Tuple[str, float]] = []
    for item in raw_words:
        if not isinstance(item, dict):
            continue
        w_str = str(item.get("w", "")).strip()
        if not w_str:
            continue
        try:
            t_val = float(item.get("t", 0.0))
        except (TypeError, ValueError):
            continue
        valid_raw.append((_norm(w_str), max(0.0, t_val)))

    if len(valid_raw) < 2:
        return None

    aligned: List[Optional[float]] = []
    matched = 0
    cursor = 0
    for tok in tokens:
        nt = _norm(tok)
        found_t: Optional[float] = None
        if nt:
            limit = min(len(valid_raw), cursor + 7)
            for k in range(cursor, limit):
                rw, rt = valid_raw[k]
                if rw and (rw == nt or (len(nt) >= 3 and (nt in rw or rw in nt))):
                    found_t = rt
                    cursor = k + 1
                    matched += 1
                    break
        aligned.append(found_t)

    if matched < max(1, int(len(tokens) * 0.6)):
        return None

    # Fill any unmatched token timestamps monotonically from neighbors
    first_known = next((t for t in aligned if t is not None), valid_raw[0][1])
    out: List[float] = []
    last_t = first_known
    for t in aligned:
        if t is not None:
            last_t = max(last_t, t)
        out.append(last_t)
    return out


def _split_at_sentence_boundaries(
    text: str,
    start: float,
    end: float,
    word_times: Optional[List[float]] = None,
) -> List[Tuple[str, float, float, bool]]:
    """
    Split a single raw YouTube caption fragment at internal sentence boundaries (. ? !).
    - If word_times (from json3 tOffsetMs / srv3 / VTT) is available, anchor each split
      span directly to the exact first-word timestamp of the next sentence (zero interpolation!).
    - Otherwise (fallback cache without tOffsetMs), estimate inside [start, end] and pull
      each subsequent sentence's start earlier by 0.25s (clamped >= start + 0.15) so opening
      words like "I usually..." are never swallowed.
    Returns tuples: (span_text, span_start, span_end, is_exact_timing).
    """
    span_ranges: List[Tuple[int, int, str]] = []
    cur: List[str] = []
    cur_start_idx = 0
    tokens = text.split(" ")
    for i, tok in enumerate(tokens):
        cur.append(tok)
        clean_tok = tok.strip("\"'”’)")
        low_tok = clean_tok.lower()
        is_end_punct = bool(re.search(r"[.!?][\"'”’)\]]*$", tok))
        is_abbrev = low_tok in ABBREVIATIONS or bool(re.fullmatch(r"[A-Za-z]\.", clean_tok))
        is_decimal = bool(re.search(r"\d\.$", clean_tok))
        if is_end_punct and not is_abbrev and not is_decimal and i < len(tokens) - 1:
            span_ranges.append((cur_start_idx, i, " ".join(cur).strip()))
            cur = []
            cur_start_idx = i + 1
    if cur:
        span_ranges.append((cur_start_idx, len(tokens) - 1, " ".join(cur).strip()))

    if len(span_ranges) <= 1:
        return [(text, start, end, True)]

    # Path A: Exact word-level timestamps available!
    if word_times and len(word_times) == len(tokens):
        out: List[Tuple[str, float, float, bool]] = []
        for idx, (s_idx, _e_idx, s_txt) in enumerate(span_ranges):
            if idx == 0:
                sp_start = start
            else:
                raw_wt = word_times[s_idx]
                prev_st = out[-1][1]
                sp_start = max(prev_st + 0.15, min(end - 0.1, max(start, raw_wt)))
            if idx == len(span_ranges) - 1:
                sp_end = max(sp_start + 0.15, end)
            else:
                nxt_s_idx = span_ranges[idx + 1][0]
                nxt_wt = word_times[nxt_s_idx]
                sp_end = max(sp_start + 0.15, min(end, max(start, nxt_wt)))
            out.append((s_txt, sp_start, sp_end, True))
        # Ensure contiguous non-overlapping spans inside this fragment
        for k in range(len(out) - 1):
            t0, st0, en0, ex0 = out[k]
            nxt_st = out[k + 1][1]
            if en0 > nxt_st and nxt_st > st0:
                out[k] = (t0, st0, nxt_st, ex0)
        return out

    # Path B: Fallback without word-level offsets — proportional split inside [start, end]
    # with protective -0.25s lead-in on subsequent spans so opening words aren't clipped.
    spans = [sr[2] for sr in span_ranges]
    total_chars = max(1, sum(len(s) for s in spans))
    dur = max(0.4, end - start)

    raw_bounds: List[float] = [start]
    cum = 0
    for s in spans[:-1]:
        cum += len(s)
        raw_bounds.append(min(end, start + dur * (cum / total_chars)))
    raw_bounds.append(end)

    adjusted_starts: List[float] = [start]
    for idx in range(1, len(spans)):
        lead_start = raw_bounds[idx] - 0.25
        min_allowed = max(start + 0.15, adjusted_starts[-1] + 0.15)
        max_allowed = max(min_allowed, end - 0.15)
        adjusted_starts.append(min(max_allowed, max(min_allowed, lead_start)))

    out_fb: List[Tuple[str, float, float, bool]] = []
    for idx, s in enumerate(spans):
        sp_start = adjusted_starts[idx]
        if idx == len(spans) - 1:
            sp_end = max(sp_start + 0.2, end)
        else:
            sp_end = max(sp_start + 0.15, adjusted_starts[idx + 1])
        out_fb.append((s, sp_start, sp_end, False))
    return out_fb


def _split_single_overlong_atom(text: str, start: float, end: float, max_words: int = 24) -> List[Tuple[str, float, float]]:
    """
    Only used when ONE single raw YouTube fragment itself has > max_words without
    sentence-ending punctuation. Interpolates strictly inside that single fragment's
    [start, end] window, never across multiple fragments.
    """
    words = text.split()
    if len(words) <= max_words:
        return [(text, start, end)]

    chunks: List[str] = []
    remaining = words[:]
    while len(remaining) > max_words:
        target = min(18, len(remaining) // 2 + 2)
        best_idx = None
        for idx in range(min(max_words, len(remaining) - 4), 7, -1):
            w_prev = remaining[idx - 1]
            w_cur = remaining[idx].lower()
            if w_prev.endswith((",", ";", ":", "—", "-")):
                best_idx = idx
                break
            if w_cur in ("and", "but", "because", "which", "that", "when", "while", "so", "however", "although", "where"):
                if best_idx is None:
                    best_idx = idx
        if best_idx is None:
            best_idx = min(target, max_words)
        chunks.append(" ".join(remaining[:best_idx]).strip())
        remaining = remaining[best_idx:]
    if remaining:
        if len(remaining) <= 3 and chunks:
            chunks[-1] = (chunks[-1] + " " + " ".join(remaining)).strip()
        else:
            chunks.append(" ".join(remaining).strip())

    total_chars = max(1, sum(len(c) for c in chunks))
    dur = max(0.3, end - start)
    out: List[Tuple[str, float, float]] = []
    cursor = start
    for idx, c in enumerate(chunks):
        frac = len(c) / total_chars
        seg_end = end if idx == len(chunks) - 1 else min(end, cursor + dur * frac)
        if seg_end <= cursor:
            seg_end = min(end, cursor + 0.2)
        out.append((c, cursor, seg_end))
        cursor = seg_end
    return out


def normalize_sentences(raw_snippets: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Merge raw YouTube caption fragments into clean sentences strictly anchored to
    original YouTube timestamps (v3):
      - Uses exact word-level timestamps (tOffsetMs / srv3 <s t> / VTT inline) when present
        so intra-fragment splits never drift or swallow opening words.
      - Clamps YouTube's overlapping 2-line display tails to next_frag.start BEFORE splitting.
      - Protects opening words on fallback splits without tOffsetMs (-0.25s lead-in).
      - Caps abnormal tail stretching on short 1-4 word sentences using actual video WPM + 0.4s.
      - Final non-drifting overlap pass ONLY clamps sentence[i].end <= sentence[i+1].start.
    """
    # Step 1: Clean raw fragments while preserving exact YouTube start/end & optional word_times
    clean_frags: List[Tuple[str, float, float, Optional[List[float]]]] = []
    for sn in raw_snippets:
        txt = clean_caption_text(sn.get("text", ""))
        # Keep short/numeric fragments like "7:00.", "I", "a", "2025." so sentence endings aren't lost
        if not txt or not re.search(r"[A-Za-z0-9]", txt):
            continue
        st = max(0.0, float(sn.get("start", 0.0)))
        dur = max(0.25, float(sn.get("duration", 2.0)))
        w_times = _align_word_timestamps(txt, sn.get("words"))
        clean_frags.append((txt, st, st + dur, w_times))

    if not clean_frags:
        return []

    # Estimate actual speaking speed (words/sec) across clamped fragments for short-sentence tail capping
    total_spoken_words = 0
    total_spoken_sec = 0.0
    for i, (txt, st, raw_end, _wt) in enumerate(clean_frags):
        fe = raw_end
        if i + 1 < len(clean_frags) and clean_frags[i + 1][1] > st:
            fe = min(raw_end, clean_frags[i + 1][1])
        d = max(0.2, min(fe - st, 12.0))
        wc = len(txt.split())
        if wc > 0 and d > 0.15:
            total_spoken_words += wc
            total_spoken_sec += d
    est_wps = (total_spoken_words / total_spoken_sec) if total_spoken_sec > 2.0 else 2.3
    est_wps = max(1.6, min(4.2, est_wps))

    # Step 2: Clamp overlapping 2-line screen display tails to next fragment's real start
    # BEFORE splitting mid-fragment punctuation, so intra-fragment splits never drift past next_frag.start!
    atoms: List[Tuple[str, float, float, bool]] = []
    for i, (txt, st, raw_end, w_times) in enumerate(clean_frags):
        frag_end = raw_end
        if i + 1 < len(clean_frags):
            next_st = clean_frags[i + 1][1]
            if next_st > st:
                frag_end = min(raw_end, next_st)
        frag_end = max(st + 0.2, frag_end)
        atoms.extend(_split_at_sentence_boundaries(txt, st, frag_end, word_times=w_times))

    if not atoms:
        return []

    # Step 3: Group atoms into sentences, keeping individual atom anchors intact
    # Tuple: (text, g_start, g_end, last_atom_start, last_atom_words, all_exact)
    merged: List[Tuple[str, float, float, float, int, bool]] = []
    buf_atoms: List[Tuple[str, float, float, bool]] = []
    buf_words = 0

    def emit_group(group: List[Tuple[str, float, float, bool]]):
        if not group:
            return
        combined = re.sub(r"\s+", " ", " ".join(a[0] for a in group)).strip()
        if not combined or not is_valid_english_text(combined):
            return
        g_start = group[0][1]
        g_end = max(group[-1][2], g_start + 0.25)
        last_st = group[-1][1]
        last_wc = max(1, len(group[-1][0].split()))
        all_ex = all(a[3] for a in group)
        if len(group) == 1:
            for c_txt, c_st, c_en in _split_single_overlong_atom(combined, g_start, g_end, max_words=24):
                merged.append((c_txt, c_st, c_en, c_st, max(1, len(c_txt.split())), all_ex))
        else:
            merged.append((combined, g_start, g_end, last_st, last_wc, all_ex))

    def flush():
        nonlocal buf_atoms, buf_words
        if not buf_atoms:
            return
        # If multiple atoms accumulated past 22 words (unpunctuated stream), split at an ATOM
        # boundary near midpoint so BOTH halves stay strictly anchored to real fragment timestamps!
        if len(buf_atoms) >= 2 and buf_words > 22:
            half_words = buf_words // 2
            running = 0
            split_at = 1
            for idx, atom in enumerate(buf_atoms[:-1], start=1):
                running += len(atom[0].split())
                split_at = idx
                if running >= half_words:
                    break
            emit_group(buf_atoms[:split_at])
            emit_group(buf_atoms[split_at:])
        else:
            emit_group(buf_atoms)
        buf_atoms = []
        buf_words = 0

    for txt, st, en, ex in atoms:
        wcnt = len(txt.split())
        last_tok = txt.split()[-1]
        clean_last = last_tok.strip("\"'”’)")
        is_end_punct = bool(re.search(r"[.!?][\"'”’)\]]*$", last_tok))
        is_abbrev = clean_last.lower() in ABBREVIATIONS or bool(re.fullmatch(r"[A-Za-z]\.", clean_last))
        is_decimal = bool(re.search(r"\d\.$", clean_last)) and not bool(re.search(r"\d:\d{2}\.$", clean_last))
        atom_closes_sentence = is_end_punct and not is_abbrev and not is_decimal

        if buf_atoms:
            prev_end = buf_atoms[-1][2]
            gap = st - prev_end
            projected_words = buf_words + wcnt
            projected_dur = en - buf_atoms[0][1]
            # Don't orphan a 1-2 word sentence-ending tail (e.g. "face.", "7:00.") onto the next sentence
            is_short_closing_tail = atom_closes_sentence and wcnt <= 2 and gap < 1.2
            # Always flush across real silence/music gaps (>= 1.8s) or comfortable dictation limits
            if gap >= 1.8 or (gap >= 1.4 and buf_words >= 4) or (
                not is_short_closing_tail
                and buf_words >= 6
                and (projected_words > 18 or projected_dur > 8.5)
            ):
                flush()

        buf_atoms.append((txt, st, en, ex))
        buf_words += wcnt

        cur_dur = buf_atoms[-1][2] - buf_atoms[0][1]
        # Flush crisp >= 2-word complete sentences (e.g. "Let's start.", "Are you ready?", "Thank you.")
        if (atom_closes_sentence and buf_words >= 2) or buf_words >= 18 or cur_dur >= 8.2:
            flush()

    flush()

    # Step 4: Format sentences, cap abnormal tail stretch on short 1-4 word sentences,
    # and enforce non-drifting overlap clamp (sentence[i].end <= sentence[i+1].start).
    raw_sentences: List[Dict[str, Any]] = []
    for txt, st, en, last_atom_st, last_atom_wc, _all_ex in merged:
        txt = re.sub(r"\s+", " ", txt).strip()
        if txt and txt[0].islower():
            txt = txt[0].upper() + txt[1:]
        if txt and txt[-1].isalnum():
            txt = txt + "."
        wc = len(re.findall(r"[A-Za-z0-9']+", txt))
        if wc < 2:
            continue

        # Short-sentence tail cap (1-4 words): prevent YouTube caption linger from stretching
        # a quick utterance (e.g. "Are you ready?") to 3-5s and bleeding into the next line.
        if wc <= 4:
            if abs(last_atom_st - st) < 0.05:
                safe_end = st + max(1.1, (wc / est_wps) + 0.4)
            else:
                safe_end = last_atom_st + max(0.85, (last_atom_wc / est_wps) + 0.4)
            if en > safe_end:
                en = safe_end

        st_r = round(max(0.0, st), 2)
        en_r = round(max(st_r + 0.2, en), 2)
        raw_sentences.append({
            "index": len(raw_sentences),
            "start": st_r,
            "end": en_r,
            "textEn": txt,
            "textVi": "",
            "wordCount": wc,
        })

    # Non-drifting overlap pass: ONLY clamp sentence[i].end <= sentence[i+1].start (NEVER push start forward!)
    for i in range(len(raw_sentences) - 1):
        cur = raw_sentences[i]
        nxt_start = raw_sentences[i + 1]["start"]
        if cur["end"] > nxt_start and nxt_start > cur["start"]:
            cur["end"] = nxt_start

    return raw_sentences


def _parse_vtt_timestamp(raw: str) -> float:
    clean = raw.strip().replace(",", ".")
    parts = clean.split(":")
    try:
        if len(parts) == 3:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
        if len(parts) == 2:
            return int(parts[0]) * 60 + float(parts[1])
        return float(parts[0])
    except Exception:
        return 0.0


def parse_json3_subtitles(raw_text: str) -> List[Dict[str, Any]]:
    """
    Parse YouTube json3 subtitle file into normalized raw snippets:
    [{text, start, duration, words?: [{w, t}, ...]}].
    Preserves exact per-word tOffsetMs timestamps when provided by YouTube.
    """
    stripped = (raw_text or "").strip()
    if not stripped or not stripped.startswith("{"):
        return []
    try:
        data = json.loads(stripped)
    except (json.JSONDecodeError, ValueError):
        return []
    if not isinstance(data, dict):
        return []
    events = data.get("events") or []
    snippets: List[Dict[str, Any]] = []
    for idx, ev in enumerate(events):
        segs = ev.get("segs")
        if not segs:
            continue
        text = "".join(str(s.get("utf8", "")) for s in segs)
        text = re.sub(r"\s+", " ", text.replace("\n", " ")).strip()
        if not text:
            continue
        start_ms = float(ev.get("tStartMs", 0))
        dur_ms = ev.get("dDurationMs")
        if dur_ms is None:
            if idx + 1 < len(events) and events[idx + 1].get("tStartMs") is not None:
                dur_ms = max(400.0, float(events[idx + 1]["tStartMs"]) - start_ms)
            else:
                dur_ms = 2000.0

        # Extract word-level tOffsetMs timestamps when present
        words: List[Dict[str, Any]] = []
        has_word_offsets = False
        for seg in segs:
            raw_u = str(seg.get("utf8", ""))
            off_ms = seg.get("tOffsetMs")
            if off_ms is not None:
                has_word_offsets = True
            try:
                t_sec = round(max(0.0, (start_ms + float(off_ms or 0.0)) / 1000.0), 3)
            except (TypeError, ValueError):
                t_sec = round(max(0.0, start_ms / 1000.0), 3)
            for tok in re.sub(r"\s+", " ", raw_u.replace("\n", " ")).strip().split(" "):
                if tok:
                    words.append({"w": tok, "t": t_sec})

        # Deduplicate exact repeat lines produced by YouTube rolling captions
        if snippets and snippets[-1]["text"] == text and abs(snippets[-1]["start"] - start_ms / 1000.0) < 0.8:
            continue
        entry: Dict[str, Any] = {
            "text": text,
            "start": round(max(0.0, start_ms / 1000.0), 3),
            "duration": round(max(0.3, float(dur_ms) / 1000.0), 3),
        }
        if has_word_offsets and len(words) >= 2:
            entry["words"] = words
        snippets.append(entry)
    return snippets


def parse_xml_srv3_subtitles(raw_text: str) -> List[Dict[str, Any]]:
    """
    Parse YouTube XML subtitle formats (srv3 <p t="" d=""><s t="">...</s></p>,
    srv1/srv2 <text start="" dur="">...</text>, and TTML <p begin="" end="">...</p>)
    into normalized raw snippets [{text, start, duration, words?: [{w, t}, ...]}].
    """
    stripped = (raw_text or "").strip()
    if not stripped or "<" not in stripped:
        return []
    try:
        root = ET.fromstring(stripped)
    except ET.ParseError:
        return []

    def local_tag(el: ET.Element) -> str:
        return el.tag.rsplit("}", 1)[-1].lower() if "}" in el.tag else el.tag.lower()

    snippets: List[Dict[str, Any]] = []
    candidates = [el for el in root.iter() if local_tag(el) in ("p", "text")]

    for idx, el in enumerate(candidates):
        raw_chunk = "".join(el.itertext())
        text = html.unescape(raw_chunk)
        text = re.sub(r"\s+", " ", text.replace("\n", " ")).strip()
        if not text:
            continue

        start: Optional[float] = None
        dur: Optional[float] = None

        if "t" in el.attrib:
            # srv3 milliseconds
            try:
                start = float(el.attrib["t"]) / 1000.0
                if "d" in el.attrib:
                    dur = float(el.attrib["d"]) / 1000.0
            except ValueError:
                start = None
        elif "start" in el.attrib:
            # srv1 / classic timedtext XML seconds
            try:
                start = float(el.attrib["start"])
                if "dur" in el.attrib:
                    dur = float(el.attrib["dur"])
            except ValueError:
                start = None
        elif "begin" in el.attrib:
            # TTML HH:MM:SS.mmm
            start = _parse_vtt_timestamp(el.attrib["begin"])
            if "end" in el.attrib:
                end_ts = _parse_vtt_timestamp(el.attrib["end"])
                dur = max(0.3, end_ts - start)
            elif "dur" in el.attrib:
                dur = _parse_vtt_timestamp(el.attrib["dur"])

        if start is None:
            continue
        if dur is None or dur <= 0:
            # Infer duration from next element if available
            if idx + 1 < len(candidates):
                nxt = candidates[idx + 1]
                nxt_start: Optional[float] = None
                if "t" in nxt.attrib:
                    try:
                        nxt_start = float(nxt.attrib["t"]) / 1000.0
                    except ValueError:
                        nxt_start = None
                elif "start" in nxt.attrib:
                    try:
                        nxt_start = float(nxt.attrib["start"])
                    except ValueError:
                        nxt_start = None
                elif "begin" in nxt.attrib:
                    nxt_start = _parse_vtt_timestamp(nxt.attrib["begin"])
                if nxt_start is not None and nxt_start > start:
                    dur = max(0.3, nxt_start - start)
            if dur is None or dur <= 0:
                dur = 2.0

        # Extract srv3 word-level <s t="offset_ms"> timestamps if present
        words: List[Dict[str, Any]] = []
        has_word_offsets = False
        if "t" in el.attrib:
            s_children = [ch for ch in el if local_tag(ch) == "s"]
            if s_children:
                if el.text and el.text.strip():
                    for tok in re.sub(r"\s+", " ", html.unescape(el.text).replace("\n", " ")).strip().split(" "):
                        if tok:
                            words.append({"w": tok, "t": round(max(0.0, start), 3)})
                for ch in s_children:
                    off_attr = ch.attrib.get("t")
                    if off_attr is not None:
                        has_word_offsets = True
                    try:
                        off_sec = float(off_attr) / 1000.0 if off_attr is not None else 0.0
                    except ValueError:
                        off_sec = 0.0
                    t_sec = round(max(0.0, start + off_sec), 3)
                    chunk_txt = html.unescape("".join(ch.itertext()))
                    for tok in re.sub(r"\s+", " ", chunk_txt.replace("\n", " ")).strip().split(" "):
                        if tok:
                            words.append({"w": tok, "t": t_sec})

        if snippets and snippets[-1]["text"] == text and abs(snippets[-1]["start"] - start) < 0.8:
            continue
        entry: Dict[str, Any] = {
            "text": text,
            "start": round(max(0.0, start), 3),
            "duration": round(max(0.3, dur), 3),
        }
        if has_word_offsets and len(words) >= 2:
            entry["words"] = words
        snippets.append(entry)
    return snippets


def _parse_subtitle_payload(raw_text: str, ext: str = "") -> List[Dict[str, Any]]:
    """Safely parse json3, vtt, or srv3/srv1/ttml XML subtitle payload without raising on empty/invalid JSON."""
    stripped = (raw_text or "").strip()
    if not stripped:
        return []
    ext_low = (ext or "").lower()

    if ext_low == "json3" or stripped.startswith("{"):
        snips = parse_json3_subtitles(stripped)
        if snips:
            return snips
    if ext_low == "vtt" or stripped.startswith("WEBVTT") or "-->" in stripped:
        snips = parse_vtt_subtitles(stripped)
        if snips:
            return snips
    if ext_low in ("srv3", "srv2", "srv1", "ttml", "xml") or stripped.startswith("<"):
        snips = parse_xml_srv3_subtitles(stripped)
        if snips:
            return snips
    return []


def parse_vtt_subtitles(raw_text: str) -> List[Dict[str, Any]]:
    """
    Parse WebVTT subtitle file (including rolling YouTube auto-subs with inline
    word timestamps like <00:01:04.120><c> word</c>) into [{text, start, duration, words?}].
    """
    normalized = (raw_text or "").replace("\r\n", "\n").replace("\r", "\n")
    blocks = re.split(r"\n{2,}", normalized)
    snippets: List[Dict[str, Any]] = []
    prev_line_clean = ""
    ts_tag_re = re.compile(r"<(\d{1,2}:\d{2}(?::\d{2})?[.,]\d+)>")

    def _extract_vtt_line_words(raw_line: str, base_start: float) -> Tuple[str, List[Dict[str, Any]], bool]:
        parts = ts_tag_re.split(raw_line)
        has_inline = len(parts) > 1
        cur_t = base_start
        words: List[Dict[str, Any]] = []
        plain_parts: List[str] = []
        for idx_p, part in enumerate(parts):
            if idx_p % 2 == 1:
                cur_t = _parse_vtt_timestamp(part)
                continue
            cleaned = re.sub(r"</?[^>]+>", "", part)
            cleaned = html.unescape(cleaned)
            cleaned = re.sub(r"\s+", " ", cleaned).strip()
            if cleaned:
                plain_parts.append(cleaned)
                for tok in cleaned.split(" "):
                    if tok:
                        words.append({"w": tok, "t": round(max(0.0, cur_t), 3)})
        return " ".join(plain_parts).strip(), words, has_inline

    for block in blocks:
        lines = [ln.strip() for ln in block.split("\n") if ln.strip()]
        if not lines:
            continue
        time_idx = next((i for i, ln in enumerate(lines) if "-->" in ln), -1)
        if time_idx == -1:
            continue
        time_line = lines[time_idx]
        left_raw, right_raw = [p.strip() for p in time_line.split("-->", 1)]
        start = _parse_vtt_timestamp(left_raw.split()[0])
        end = _parse_vtt_timestamp(right_raw.split()[0])
        dur = max(0.3, end - start)

        cue_lines: List[str] = []
        cue_words_per_line: List[Tuple[List[Dict[str, Any]], bool]] = []
        for cl in lines[time_idx + 1:]:
            plain_cl, line_words, has_inl = _extract_vtt_line_words(cl, start)
            if plain_cl:
                cue_lines.append(plain_cl)
                cue_words_per_line.append((line_words, has_inl))
        if not cue_lines:
            continue

        # Handle YouTube 2-line rolling auto-caption overlap (line 1 repeats previous cue's bottom line)
        if len(cue_lines) >= 2 and prev_line_clean and cue_lines[0].lower() == prev_line_clean.lower():
            text = " ".join(cue_lines[1:]).strip()
            selected_word_lists = cue_words_per_line[1:]
        else:
            text = " ".join(cue_lines).strip()
            selected_word_lists = cue_words_per_line

        prev_line_clean = cue_lines[-1]
        if not text:
            continue
        if snippets and snippets[-1]["text"].lower() == text.lower():
            continue

        flat_words: List[Dict[str, Any]] = []
        any_inline = False
        for wl, has_inl in selected_word_lists:
            if has_inl:
                any_inline = True
            flat_words.extend(wl)

        entry: Dict[str, Any] = {
            "text": text,
            "start": round(max(0.0, start), 3),
            "duration": round(dur, 3),
        }
        if any_inline and len(flat_words) >= 2:
            entry["words"] = flat_words
        snippets.append(entry)
    return snippets


def _pick_best_english_sub_key(track_map: Dict[str, Any]) -> Optional[str]:
    if not track_map:
        return None
    for preferred in ("en", "en-US", "en-GB", "en-CA", "en-AU", "en-orig"):
        if preferred in track_map:
            return preferred
    # Prefer pure English tags like en-IE over translated en-XX-en
    en_keys = [k for k in track_map.keys() if k.lower() == "en" or k.lower().startswith("en-")]
    if not en_keys:
        return None
    en_keys.sort(key=lambda k: (len(k), k))
    return en_keys[0]


def _build_ytdlp_base_opts(
    player_clients: List[str],
    cookies_from_browser: str = "",
    cookie_file: str = "",
    proxy_url: str = "",
) -> Dict[str, Any]:
    opts: Dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "ignore_no_formats_error": True,
        "check_formats": False,
        "writesubtitles": True,
        "writeautomaticsub": True,
        "ignoreerrors": False,
    }
    if player_clients:
        opts["extractor_args"] = {"youtube": {"player_client": player_clients}}
    if cookies_from_browser:
        parts = [p.strip() for p in cookies_from_browser.split(":") if p.strip()]
        opts["cookiesfrombrowser"] = tuple(parts)
    if cookie_file:
        opts["cookiefile"] = cookie_file
    if proxy_url:
        opts["proxy"] = proxy_url
    return opts


def fetch_transcript_via_ytdlp(
    youtube_id: str,
    player_clients: List[str],
    cookies_from_browser: str = "",
    cookie_file: str = "",
    proxy_url: str = "",
) -> Tuple[Optional[List[Dict[str, Any]]], bool, str]:
    """
    Download 1 best English subtitle track (manual preferred, then auto-sub) in json3 or vtt
    into a temporary directory via yt-dlp (single YoutubeDL session = minimal requests) and
    parse into [{text, start, duration}].
    Returns (snippets, is_manual, status) where status in {'ok', 'none', 'rate_limited', 'error'}.
    """
    video_url = f"https://www.youtube.com/watch?v={youtube_id}"
    base_opts = _build_ytdlp_base_opts(player_clients, cookies_from_browser, cookie_file, proxy_url)

    try:
        with tempfile.TemporaryDirectory(prefix="tmh_yt_sub_") as tmp_dir:
            # Try requested client order first; if subtitles are stripped (e.g. PO-token quirk on web,tv),
            # automatically retry with single ["web"] client (still preserves cookies, never uses android).
            client_attempts: List[List[str]] = [player_clients]
            if player_clients != ["web"]:
                client_attempts.append(["web"])

            chosen_key: Optional[str] = None
            is_manual = False
            for clients_try in client_attempts:
                try_opts = _build_ytdlp_base_opts(clients_try, cookies_from_browser, cookie_file, proxy_url)
                with yt_dlp.YoutubeDL(try_opts) as ydl:
                    info = ydl.extract_info(video_url, download=False)
                    if not info:
                        continue

                    subs_map = info.get("subtitles") or {}
                    auto_map = info.get("automatic_captions") or {}
                    manual_key = _pick_best_english_sub_key(subs_map)
                    auto_key = None if manual_key else _pick_best_english_sub_key(auto_map)
                    chosen_key = manual_key or auto_key
                    if not chosen_key:
                        continue

                    is_manual = bool(manual_key)
                    # Build ordered candidate track list: manual English first, then auto English fallback
                    track_groups: List[Tuple[str, bool, List[Dict[str, Any]]]] = []
                    if manual_key:
                        track_groups.append((manual_key, True, subs_map.get(manual_key) or []))
                    fallback_auto_key = _pick_best_english_sub_key(auto_map)
                    if fallback_auto_key and (not manual_key or fallback_auto_key in auto_map):
                        track_groups.append((fallback_auto_key, False, auto_map.get(fallback_auto_key) or []))

                    preferred_exts = ("json3", "vtt", "srv3", "srv2", "srv1", "ttml")
                    for grp_key, grp_manual, grp_tracks in track_groups:
                        ordered_tracks: List[Dict[str, Any]] = []
                        seen_urls: Set[str] = set()
                        for wanted_ext in preferred_exts:
                            for t in grp_tracks:
                                u = t.get("url")
                                if t.get("ext") == wanted_ext and u and u not in seen_urls:
                                    ordered_tracks.append(t)
                                    seen_urls.add(u)
                        for t in grp_tracks:
                            u = t.get("url")
                            if u and u not in seen_urls:
                                ordered_tracks.append(t)
                                seen_urls.add(u)

                        for track in ordered_tracks:
                            ext = (track.get("ext") or "vtt").lower()
                            try:
                                resp = ydl.urlopen(track["url"])
                                raw_bytes = resp.read()
                            except Exception as sub_ex:
                                sub_msg = str(sub_ex)
                                if "429" in sub_msg or "Too Many Requests" in sub_msg:
                                    return None, False, "rate_limited"
                                continue

                            if not raw_bytes or not raw_bytes.strip():
                                # Empty body on this format (e.g. json3 without PO token) -> try next format (vtt/srv3)
                                continue

                            sub_path = Path(tmp_dir) / f"{youtube_id}.{grp_key}.{ext}"
                            sub_path.write_bytes(raw_bytes)
                            raw_text = sub_path.read_text(encoding="utf-8", errors="replace")
                            snippets = _parse_subtitle_payload(raw_text, ext)
                            if snippets:
                                return snippets, grp_manual, "ok"

            if not chosen_key:
                return None, False, "none"

            # Fallback to yt-dlp file writer if direct urlopen yielded empty payloads across all formats
            dl_opts = {
                **base_opts,
                "writesubtitles": is_manual,
                "writeautomaticsub": not is_manual,
                "subtitleslangs": [chosen_key],
                "subtitlesformat": "vtt/srv3/json3/best",
                "outtmpl": str(Path(tmp_dir) / "%(id)s.%(ext)s"),
            }
            with yt_dlp.YoutubeDL(dl_opts) as ydl:
                ydl.download([video_url])

            for ext_glob in ("json3", "vtt", "srv3", "srv2", "srv1", "ttml"):
                for fp in sorted(Path(tmp_dir).glob(f"*.{ext_glob}")):
                    snippets = _parse_subtitle_payload(fp.read_text(encoding="utf-8", errors="replace"), ext_glob)
                    if snippets:
                        return snippets, is_manual, "ok"
            return None, is_manual, "none"
    except Exception as ex:
        emsg = str(ex)
        if "429" in emsg or "Too Many Requests" in emsg or "Sign in to confirm" in emsg:
            return None, False, "rate_limited"
        if "DPAPI" in emsg or "could not find" in emsg.lower() or "cookie" in emsg.lower():
            print(f"      [COOKIES-WARN] {emsg[:140]}")
        else:
            print(f"      [YTDLP-WARN] {youtube_id}: {emsg[:140]}")
        return None, False, "error"


def _fetch_transcript_via_api_once(
    api: YouTubeTranscriptApi,
    youtube_id: str,
) -> Tuple[Optional[List[Dict[str, Any]]], bool, str]:
    try:
        tlist = api.list(youtube_id)
        chosen = None
        is_manual = False

        for t in tlist:
            code = (t.language_code or "").lower()
            if (code == "en" or code.startswith("en-")) and not t.is_generated:
                chosen = t
                is_manual = True
                break

        if chosen is None:
            for t in tlist:
                code = (t.language_code or "").lower()
                if (code == "en" or code.startswith("en-")) and t.is_generated:
                    chosen = t
                    is_manual = False
                    break

        if chosen is None:
            return None, False, "none"

        fetched = chosen.fetch()
        snippets = [
            {
                "text": getattr(s, "text", s["text"] if isinstance(s, dict) else ""),
                "start": float(getattr(s, "start", s["start"] if isinstance(s, dict) else 0.0)),
                "duration": float(getattr(s, "duration", s["duration"] if isinstance(s, dict) else 2.0)),
            }
            for s in fetched
        ]
        return snippets, is_manual, "ok"
    except Exception as ex:
        ename = type(ex).__name__
        emsg = str(ex)
        if ename in ("TranscriptsDisabled", "NoTranscriptFound", "VideoUnavailable", "AgeRestricted"):
            return None, False, "none"
        if ename in ("RequestBlocked", "IpBlocked", "TooManyRequests") or "429" in emsg:
            return None, False, "rate_limited"
        return None, False, "error"


def fetch_english_transcript(
    api: YouTubeTranscriptApi,
    youtube_id: str,
    transcript_cache: Dict[str, Any],
    rate_limit_state: Dict[str, Any],
    player_clients: List[str],
    cookies_from_browser: str = "",
    cookie_file: str = "",
    proxy_url: str = "",
) -> Tuple[Optional[List[Dict[str, Any]]], bool, str, str]:
    """
    Fetch English transcript using yt-dlp as primary (json3/vtt -> sentences) with
    youtube-transcript-api fallback, maintaining 2.5-4.0s polite delay between videos.
    Returns (raw_snippets, is_manual, status, source) where:
      - status in {'ok', 'cached', 'none', 'rate_limited'}
      - source in {'YTDLP', 'FALLBACK', 'CACHE', ''}
    """
    if youtube_id in transcript_cache:
        entry = transcript_cache[youtube_id]
        if entry is None:
            return None, False, "none", "CACHE"
        return entry.get("snippets"), bool(entry.get("isManual", False)), "cached", "CACHE"

    if rate_limit_state.get("global_blocked"):
        return None, False, "rate_limited", ""

    for attempt in range(2):
        # Polite 2.5-4.0s jitter between videos; 15-26s backoff after 429
        if attempt == 0:
            time.sleep(random.uniform(2.5, 4.0))
        else:
            backoff = random.uniform(15.0, 26.0)
            print(f"      [BACKOFF] Cooling down {backoff:.1f}s after rate-limit on {youtube_id}...")
            time.sleep(backoff)

        # Primary: yt-dlp subtitle downloader (supports --cookies / --cookies-from-browser & --player-client)
        snippets, is_manual, st = fetch_transcript_via_ytdlp(
            youtube_id=youtube_id,
            player_clients=player_clients,
            cookies_from_browser=cookies_from_browser,
            cookie_file=cookie_file,
            proxy_url=proxy_url,
        )
        if st == "ok" and snippets:
            transcript_cache[youtube_id] = {"isManual": is_manual, "snippets": snippets}
            rate_limit_state["consecutive_blocks"] = 0
            return snippets, is_manual, "ok", "YTDLP"

        # Secondary fallback: youtube-transcript-api (if yt-dlp hit error/rate-limit)
        if st in ("rate_limited", "error"):
            api_snips, api_manual, api_st = _fetch_transcript_via_api_once(api, youtube_id)
            if api_st == "ok" and api_snips:
                transcript_cache[youtube_id] = {"isManual": api_manual, "snippets": api_snips}
                rate_limit_state["consecutive_blocks"] = 0
                return api_snips, api_manual, "ok", "FALLBACK"
            if api_st == "none" and st == "error":
                transcript_cache[youtube_id] = None
                return None, False, "none", "FALLBACK"
            if st == "rate_limited" or api_st == "rate_limited":
                rate_limit_state["consecutive_blocks"] = rate_limit_state.get("consecutive_blocks", 0) + 1
                print(
                    f"      [RATE-LIMIT] 429/IpBlocked on {youtube_id} "
                    f"(yt-dlp={st}, fallback={api_st}, attempt {attempt + 1}/2, streak={rate_limit_state['consecutive_blocks']})"
                )
                if attempt == 0:
                    continue
                return None, False, "rate_limited", ""
            return None, False, "none", ""

        if st == "none":
            transcript_cache[youtube_id] = None
            return None, False, "none", "YTDLP"

    return None, False, "rate_limited", ""


# ---------------------------------------------------------------------------
# 4. CEFR Classifier, Topic Tagger & Listening Quiz Extractor
# ---------------------------------------------------------------------------

def classify_cefr(
    title_en: str,
    sentences: List[Dict[str, Any]],
    duration_sec: int,
    word_cefr: Dict[str, int],
    prior_score: float,
) -> Tuple[str, int, Dict[str, float]]:
    all_text = " ".join(s["textEn"] for s in sentences)
    tokens = re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", all_text)
    total_words = len(tokens)

    span_sec = sentences[-1]["end"] - sentences[0]["start"] + 4.0 if sentences else float(duration_sec)
    effective_sec = max(30.0, min(float(duration_sec), span_sec))
    wpm = int(round(total_words / (effective_sec / 60.0)))
    wpm = max(60, min(250, wpm))

    if wpm < 100:
        wpm_score = 1.2
    elif wpm < 120:
        wpm_score = 1.2 + (wpm - 100) / 20.0 * 0.9
    elif wpm < 145:
        wpm_score = 2.1 + (wpm - 120) / 25.0 * 1.0
    elif wpm < 170:
        wpm_score = 3.1 + (wpm - 145) / 25.0 * 1.0
    else:
        wpm_score = min(5.0, 4.1 + (wpm - 170) / 30.0 * 0.9)

    level_counts: Counter = Counter()
    content_total = 0
    advanced_unseen = 0
    for tok in tokens:
        low = tok.lower()
        if low in BASIC_STOPWORDS or len(low) <= 2 or "'" in low:
            continue
        matched_lvl = None
        for cand in _simple_stems(low):
            if cand in word_cefr:
                matched_lvl = word_cefr[cand]
                break
        content_total += 1
        if matched_lvl is not None:
            level_counts[matched_lvl] += 1
        elif len(low) >= 7 and not tok[0].isupper():
            advanced_unseen += 1

    denom = max(1, content_total)
    hard_ratio = (level_counts[4] + level_counts[5] * 1.45 + advanced_unseen * 0.65) / denom
    mid_plus_ratio = (level_counts[3] + level_counts[4] + level_counts[5] + advanced_unseen * 0.65) / denom

    vocab_score = max(1.0, min(5.0, 1.0 + min(4.0, (hard_ratio * 10.5) + (mid_plus_ratio * 2.4))))

    t_low = title_en.lower()
    title_adj = 0.0
    if any(k in t_low for k in ["a1", "beginner", "starter", "basic english", "let's learn english", "slow english", "real easy english"]):
        title_adj -= 0.55
    elif any(k in t_low for k in ["a2", "elementary", "english in a minute", "daily life"]):
        title_adj -= 0.25
    elif any(k in t_low for k in ["b1", "intermediate", "6 minute english"]):
        title_adj += 0.0
    elif any(k in t_low for k in ["b2", "upper-intermediate", "upper intermediate"]):
        title_adj += 0.25
    elif any(k in t_low for k in ["c1", "c2", "advanced"]):
        title_adj += 0.55

    adjusted_prior = max(1.0, min(5.0, prior_score + title_adj))
    final_score = 0.30 * wpm_score + 0.35 * vocab_score + 0.35 * adjusted_prior

    if final_score < 2.00:
        cefr = "A1"
    elif final_score < 2.65:
        cefr = "A2"
    elif final_score < 3.40:
        cefr = "B1"
    elif final_score < 4.05:
        cefr = "B2"
    else:
        cefr = "C1"

    return cefr, wpm, {
        "finalScore": round(final_score, 2),
        "wpmScore": round(wpm_score, 2),
        "vocabScore": round(vocab_score, 2),
        "priorScore": round(adjusted_prior, 2),
        "hardRatio": round(hard_ratio, 3),
    }


def classify_topic(title_en: str, sentences: List[Dict[str, Any]], default_topic: str) -> str:
    sample_text = " ".join(s["textEn"] for s in sentences[:35]).lower()
    t_low = title_en.lower()
    scores: Dict[str, float] = {t: 0.0 for t in TOPICS}
    scores[default_topic] += 2.5

    for topic, kws in TOPIC_KEYWORDS.items():
        for kw in kws:
            pat = r"(?<!\w)" + re.escape(kw) + r"(?!\w)"
            if re.search(pat, t_low):
                scores[topic] += 3.0
            hits = len(re.findall(pat, sample_text))
            if hits:
                scores[topic] += min(4.0, hits * 0.7)

    return max(TOPICS, key=lambda t: scores[t])


def generate_quiz_items(
    youtube_id: str,
    sentences: List[Dict[str, Any]],
    vocab_meta: Dict[str, Dict[str, Any]],
    target_min: int = 6,
    target_max: int = 10,
) -> List[Dict[str, Any]]:
    rng = random.Random(int(hashlib.md5(youtube_id.encode("utf-8")).hexdigest()[:8], 16))

    pool_by_pos: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    all_pool: List[Dict[str, Any]] = []
    for meta in vocab_meta.values():
        w = meta["word"].lower()
        if len(w) >= 4 and w.isalpha() and meta.get("meaningVi"):
            pool_by_pos[meta["pos"]].append(meta)
            all_pool.append(meta)

    candidates: List[Tuple[float, int, str, Dict[str, Any]]] = []
    for sent in sentences:
        if sent["wordCount"] < 5 or sent["wordCount"] > 22:
            continue
        words_in_sent = re.findall(r"\b[A-Za-z]{4,}\b", sent["textEn"])
        best_for_sent: Optional[Tuple[float, str, Dict[str, Any]]] = None
        for tok in words_in_sent:
            low = tok.lower()
            if low in BASIC_STOPWORDS or tok.isupper():
                continue
            meta = vocab_meta.get(low)
            if not meta or not meta.get("meaningVi"):
                continue
            cefr_num = meta["cefrNum"]
            score = (10.0 + cefr_num * 2.0) if cefr_num >= 3 else (5.0 if cefr_num == 2 else 1.5)
            if meta["isToeic"]:
                score += 4.5
            if 5 <= len(low) <= 11:
                score += 1.5
            if best_for_sent is None or score > best_for_sent[0]:
                best_for_sent = (score, tok, meta)
        if best_for_sent is not None:
            candidates.append((best_for_sent[0], sent["index"], best_for_sent[1], best_for_sent[2]))

    if not candidates:
        return []

    candidates.sort(key=lambda x: (-x[0], x[1]))
    desired = min(target_max, max(target_min, min(8, len(sentences) // 5)))

    chosen: List[Tuple[int, str, Dict[str, Any]]] = []
    used_words: Set[str] = set()
    used_sent_idx: Set[int] = set()

    for _, s_idx, tok, meta in candidates:
        low = tok.lower()
        if low in used_words or s_idx in used_sent_idx:
            continue
        if any(abs(s_idx - prev_idx) < 2 for prev_idx, _, _ in chosen):
            continue
        chosen.append((s_idx, tok, meta))
        used_words.add(low)
        used_sent_idx.add(s_idx)
        if len(chosen) >= desired:
            break

    if len(chosen) < target_min:
        for _, s_idx, tok, meta in candidates:
            low = tok.lower()
            if low in used_words or s_idx in used_sent_idx:
                continue
            chosen.append((s_idx, tok, meta))
            used_words.add(low)
            used_sent_idx.add(s_idx)
            if len(chosen) >= target_min:
                break

    chosen.sort(key=lambda x: x[0])
    sent_map = {s["index"]: s for s in sentences}
    quiz_items: List[Dict[str, Any]] = []

    for q_idx, (s_idx, tok, meta) in enumerate(chosen, start=1):
        sent = sent_map[s_idx]
        prompt = re.compile(r"\b" + re.escape(tok) + r"\b").sub("____", sent["textEn"], count=1)
        if "____" not in prompt:
            continue

        pos_pool = pool_by_pos.get(meta["pos"], []) or all_pool
        ans_low = tok.lower()
        ans_len = len(ans_low)
        ans_cefr = meta["cefrNum"]

        distractor_cands = [
            m["word"].lower()
            for m in pos_pool
            if m["word"].lower() != ans_low
            and abs(len(m["word"]) - ans_len) <= 3
            and abs(m["cefrNum"] - ans_cefr) <= 1
            and m["word"].lower() not in sent["textEn"].lower()
        ]
        if len(distractor_cands) < 3:
            distractor_cands = [m["word"].lower() for m in all_pool if m["word"].lower() != ans_low]

        unique_distractors = sorted(set(distractor_cands))
        rng.shuffle(unique_distractors)
        wrong_opts = unique_distractors[:3]

        def match_case(w: str) -> str:
            return w[0].upper() + w[1:] if tok[0].isupper() else w

        options = [tok] + [match_case(w) for w in wrong_opts]
        rng.shuffle(options)

        quiz_items.append({
            "id": f"q{q_idx}",
            "sentenceIndex": s_idx,
            "start": sent["start"],
            "end": sent["end"],
            "prompt": prompt,
            "sentenceVi": sent["textVi"],
            "answer": tok,
            "options": options,
            "meaningVi": meta["meaningVi"],
            "cefr": meta["cefr"],
            "ipa": meta["ipa"],
            "pos": meta["pos"],
        })

    return quiz_items


# ---------------------------------------------------------------------------
# 5. Fast Flat-Playlist Candidate Discovery (yt-dlp --flat-playlist)
# ---------------------------------------------------------------------------

def should_skip_title(title: str) -> bool:
    t_low = title.lower()
    if re.search(
        r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0400-\u04ff]",
        t_low,
    ):
        return True
    for pat in SKIP_TITLE_PATTERNS:
        if re.search(pat, t_low):
            return True
    return False


def discover_candidates_for_channel(
    ch_cfg: Dict[str, Any],
    effective_target: int,
    seen_yt_ids: Set[str],
) -> List[Dict[str, Any]]:
    candidates: List[Dict[str, Any]] = []
    local_seen: Set[str] = set()
    playlist_limit = max(60, effective_target * 2)
    opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "playlistend": playlist_limit,
        "ignoreerrors": True,
    }

    min_sec = int(ch_cfg.get("minSec", 60))
    max_sec = int(ch_cfg.get("maxSec", 900))
    match_channels = [c.lower() for c in ch_cfg.get("matchChannels", [])]
    exact_match = bool(ch_cfg.get("exactChannelMatch", False))

    with yt_dlp.YoutubeDL(opts) as ydl:
        for url in ch_cfg["urls"]:
            try:
                info = ydl.extract_info(url, download=False)
                if not info:
                    continue
                parent_channel = (info.get("channel") or info.get("uploader") or ch_cfg["name"]).strip()
                entries = [e for e in (info.get("entries") or []) if e]
                for e in entries:
                    yt_id = (e.get("id") or "").strip()
                    if not yt_id or len(yt_id) != 11 or yt_id in seen_yt_ids or yt_id in local_seen:
                        continue
                    # Skip immediately if item file already exists on disk
                    if (ITEMS_DIR / f"yt-{yt_id}.json").exists():
                        continue
                    title = (e.get("title") or "").strip()
                    if not title or should_skip_title(title):
                        continue
                    dur = e.get("duration")
                    if not isinstance(dur, (int, float)):
                        continue
                    dur_int = int(round(dur))
                    if dur_int < min_sec or dur_int > max_sec:
                        continue
                    if e.get("live_status") in ("is_live", "is_upcoming"):
                        continue

                    ch_raw = (e.get("channel") or e.get("uploader") or parent_channel or "").strip()
                    ch_low = ch_raw.lower()
                    if ch_low and match_channels:
                        if exact_match and ch_low not in match_channels:
                            continue
                        if not exact_match and not any(mc in ch_low for mc in match_channels):
                            continue

                    local_seen.add(yt_id)
                    candidates.append({
                        "youtubeId": yt_id,
                        "titleEn": title,
                        "durationSec": dur_int,
                        "thumbnail": f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                    })
            except Exception as ex:
                print(f"    [WARN] Failed to scan {url}: {str(ex)[:90]}")

    return candidates


# ---------------------------------------------------------------------------
# 6. Catalog & Channels Builder (Incremental Checkpoint)
# ---------------------------------------------------------------------------

def load_existing_catalog() -> Dict[str, Dict[str, Any]]:
    """
    Hydrate all valid existing items from public/data/videos/items/*.json so
    partial / resumed / per-channel runs NEVER drop previously collected videos.
    """
    by_id: Dict[str, Dict[str, Any]] = {}
    if not ITEMS_DIR.exists():
        return by_id

    for fp in sorted(ITEMS_DIR.glob("*.json")):
        try:
            d = json.loads(fp.read_text(encoding="utf-8"))
            vid = d.get("id")
            yt_id = d.get("youtubeId")
            sents = d.get("sentences") or []
            quizzes = d.get("quizItems") or []
            if not vid or not yt_id or len(sents) < 12 or len(quizzes) < 4:
                continue
            by_id[vid] = {
                "id": vid,
                "youtubeId": yt_id,
                "titleEn": d["titleEn"],
                "titleVi": d["titleVi"],
                "channel": d["channel"],
                "channelSlug": d["channelSlug"],
                "durationSec": int(d["durationSec"]),
                "level": d["level"],
                "topic": d["topic"],
                "sentenceCount": len(sents),
                "wpm": int(d["wpm"]),
                "thumbnail": d["thumbnail"],
                "featured": bool(d.get("featured", False)),
                "createdAt": d.get("createdAt") or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
        except Exception:
            continue
    return by_id


def write_catalog_and_channels(
    catalog_by_id: Dict[str, Dict[str, Any]],
    channels_config: List[Dict[str, Any]],
    channel_thumbs: Optional[Dict[str, str]] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    catalog = sorted(
        catalog_by_id.values(),
        key=lambda r: (r.get("createdAt", ""), r.get("id", "")),
    )

    # Reset and assign balanced featured picks (up to 12: ~2-3 per CEFR level across diverse channels)
    for r in catalog:
        r["featured"] = False

    featured_ids: Set[str] = set()
    used_featured_channels: Counter = Counter()
    for lvl in CEFR_LEVELS:
        lvl_rows = [v for v in catalog if v["level"] == lvl]
        lvl_rows.sort(key=lambda r: (used_featured_channels[r["channelSlug"]], -r["sentenceCount"]))
        for row in lvl_rows[:2]:
            row["featured"] = True
            featured_ids.add(row["id"])
            used_featured_channels[row["channelSlug"]] += 1

    # Group catalog by channel slug
    by_channel: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for row in catalog:
        by_channel[row["channelSlug"]].append(row)

    cfg_by_slug = {c["slug"]: c for c in channels_config}
    channels_out: List[Dict[str, Any]] = []

    # Emit ALL 24 configured channels (plus any extra legacy slugs if present)
    all_slugs = [c["slug"] for c in channels_config] + [s for s in by_channel.keys() if s not in cfg_by_slug]
    for slug in all_slugs:
        cfg = cfg_by_slug.get(slug)
        rows = by_channel.get(slug, [])
        if rows:
            lvl_counter = Counter(r["level"] for r in rows)
            dominant_level = max(lvl_counter.items(), key=lambda kv: (kv[1], -CEFR_TO_NUM[kv[0]]))[0]
            avg_dur = int(round(sum(r["durationSec"] for r in rows) / len(rows)))
            avg_wpm = int(round(sum(r["wpm"] for r in rows) / len(rows)))
            levels = sorted(lvl_counter.keys(), key=lambda lv: CEFR_TO_NUM[lv])
            topics = sorted({r["topic"] for r in rows})
            sample_thumb = rows[0]["thumbnail"]
            name = cfg["name"] if cfg else rows[0]["channel"]
        else:
            dominant_level = cfg["priorLevel"] if cfg else "B1"
            avg_dur = 0
            avg_wpm = 0
            levels = [dominant_level]
            topics = [cfg["defaultTopic"]] if cfg else ["Giao tiếp hàng ngày"]
            sample_thumb = (channel_thumbs or {}).get(slug, "")
            name = cfg["name"] if cfg else slug

        channels_out.append({
            "slug": slug,
            "name": name,
            "tier": cfg.get("tier", "standard") if cfg else "standard",
            "accent": cfg.get("accent", "Mỹ (US)") if cfg else "Mỹ (US)",
            "accentCode": cfg.get("accentCode", "US") if cfg else "US",
            "levelRange": cfg.get("levelRange", dominant_level) if cfg else dominant_level,
            "targetCount": int(cfg.get("targetCount", 30)) if cfg else 30,
            "videoCount": len(rows),
            "avgDurationSec": avg_dur,
            "avgWpm": avg_wpm,
            "dominantLevel": dominant_level,
            "levels": levels,
            "topics": topics,
            "sampleThumbnail": sample_thumb,
        })

    channels_out.sort(key=lambda c: (-c["videoCount"], 0 if c["tier"] == "famous" else 1, c["name"]))

    save_json_atomic(OUTPUT_DIR / "catalog.json", catalog)
    save_json_atomic(OUTPUT_DIR / "channels.json", channels_out)
    return catalog, channels_out


# ---------------------------------------------------------------------------
# 7. Main Pipeline
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Resumable 24-channel YouTube English learning video collector.")
    parser.add_argument("--config", type=str, default=str(CONFIG_PATH), help="Path to video_channels_config.json")
    parser.add_argument("--channel", type=str, default="", help="Only collect specific channel slug(s), comma-separated")
    parser.add_argument("--tier", choices=["famous", "standard", "all"], default="all", help="Channel tier filter")
    parser.add_argument("--max-per-channel", type=int, default=0, help="Override per-channel target count (0 = config default)")
    parser.add_argument("--max-videos", "--limit", dest="max_videos", type=int, default=0, help="Cap on NEW videos added in this run (0 = unlimited)")
    parser.add_argument("--cookies-from-browser", type=str, default="", help="Browser name for yt-dlp cookies (e.g. chrome, edge, firefox, or chrome:Default)")
    parser.add_argument("--cookies", type=str, default="", help="Optional path to Netscape cookies.txt file for yt-dlp")
    parser.add_argument("--player-client", type=str, default="", help="YouTube player_client list for yt-dlp (default: web,tv with cookies; android,web without cookies)")
    parser.add_argument("--cache-only", action="store_true", help="Rebuild catalog/channels without remote YouTube fetches")
    parser.add_argument("--verify-channels", action="store_true", help="Verify all selected channel URLs & refresh preview thumbnails without fetching transcripts")
    parser.add_argument("--fix-timestamps", action="store_true", help="Repair drifted start/end timestamps on existing video JSONs while reusing Vietnamese translations from cache")
    parser.add_argument("--video-id", type=str, default="", help="Optional specific video id(s) (e.g. yt-5ESnb5R1SBA) for --fix-timestamps")
    parser.add_argument("--refetch-subs", action="store_true", help="With --fix-timestamps, force re-fetching raw subtitles from YouTube instead of using yt_transcripts_cache.json")
    parser.add_argument("--force-fix", action="store_true", help="With --fix-timestamps, re-process even videos already marked timestampVersion >= 2")
    args = parser.parse_args()

    cookies_browser = args.cookies_from_browser.strip()
    cookie_file = args.cookies.strip()
    using_cookies = bool(cookies_browser or cookie_file)

    if args.player_client.strip():
        player_clients = [c.strip() for c in args.player_client.split(",") if c.strip()]
        if using_cookies and any(c.lower() == "android" for c in player_clients):
            filtered = [c for c in player_clients if c.lower() != "android"]
            player_clients = filtered if filtered else ["web", "tv"]
            print(f"      [INFO] Removed 'android' from --player-client because Android client ignores cookies -> using {','.join(player_clients)}")
    else:
        player_clients = ["web", "tv"] if using_cookies else ["android", "web"]

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    ITEMS_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    channels_config: List[Dict[str, Any]] = json.loads(Path(args.config).read_text(encoding="utf-8"))
    print(f"[1/4] Loaded {len(channels_config)} channels from {Path(args.config).name} "
          f"(famous={sum(1 for c in channels_config if c['tier']=='famous')}, "
          f"standard={sum(1 for c in channels_config if c['tier']!='famous')}, "
          f"full target={sum(c['targetCount'] for c in channels_config)} videos).")

    word_cefr, vocab_meta = load_oxford_and_toeic_vocab()
    print(f"      Loaded {len(word_cefr)} Oxford CEFR words and {len(vocab_meta)} TOEIC/Oxford quiz entries.")

    translator = ViTranslator(VI_CACHE_PATH)
    transcript_cache = load_json_cache(TRANSCRIPT_CACHE_PATH)
    channel_thumbs: Dict[str, str] = load_json_cache(CHANNEL_THUMBS_CACHE_PATH)

    proxy_url = os.environ.get("YT_PROXY_URL", "").strip()
    if proxy_url:
        print("      Using YT_PROXY_URL for YouTube subtitle fetches.")
        yt_api = YouTubeTranscriptApi(proxy_config=GenericProxyConfig(http_url=proxy_url, https_url=proxy_url))
    else:
        yt_api = YouTubeTranscriptApi()

    print(
        f"      Subtitle engine: yt-dlp primary (player_client={','.join(player_clients)}"
        f"{f', cookies-from-browser={cookies_browser}' if cookies_browser else ''}"
        f"{f', cookies={cookie_file}' if cookie_file else ''}) -> youtube-transcript-api fallback | delay=2.5-4.0s"
    )

    catalog_by_id = load_existing_catalog()
    seen_yt_ids: Set[str] = {r["youtubeId"] for r in catalog_by_id.values()}
    print(f"      Resuming with {len(catalog_by_id)} existing videos already saved in {ITEMS_DIR.relative_to(ROOT)}.")

    # Filter selected channels
    selected_channels = list(channels_config)
    if args.tier != "all":
        selected_channels = [c for c in selected_channels if c.get("tier") == args.tier]
    if args.channel.strip():
        wanted = {s.strip().lower() for s in args.channel.split(",") if s.strip()}
        selected_channels = [c for c in selected_channels if c["slug"].lower() in wanted]
        if not selected_channels:
            print(f"[ERR] No channel matched --channel={args.channel}. Available slugs: {[c['slug'] for c in channels_config]}")
            sys.exit(1)

    rate_limit_state: Dict[str, Any] = {"global_blocked": args.cache_only or args.verify_channels, "consecutive_blocks": 0}
    new_added_total = 0
    since_checkpoint = 0
    channel_verify_stats: List[Tuple[str, int, int, str]] = []

    def do_checkpoint(reason: str):
        nonlocal since_checkpoint
        translator.flush()
        save_json_atomic(TRANSCRIPT_CACHE_PATH, transcript_cache)
        save_json_atomic(CHANNEL_THUMBS_CACHE_PATH, channel_thumbs)
        write_catalog_and_channels(catalog_by_id, channels_config, channel_thumbs)
        since_checkpoint = 0
        print(f"      [CHECKPOINT] Saved {len(catalog_by_id)} total videos + vi_cache ({len(translator.cache)}) [{reason}]")

    def process_and_save_video(
        yt_id: str,
        title_en: str,
        duration_sec: int,
        ch_cfg: Dict[str, Any],
        thumbnail: str,
        raw_snippets: List[Dict[str, Any]],
        is_manual: bool,
    ) -> Optional[Dict[str, Any]]:
        sentences = normalize_sentences(raw_snippets)
        total_words = sum(s["wordCount"] for s in sentences)
        if len(sentences) < 12 or total_words < 90:
            return None

        level, wpm, cefr_dbg = classify_cefr(title_en, sentences, duration_sec, word_cefr, float(ch_cfg["priorScore"]))
        topic = classify_topic(title_en, sentences, ch_cfg["defaultTopic"])

        to_translate = [title_en] + [s["textEn"] for s in sentences]
        translated = translator.translate_many(to_translate)
        title_vi = translated[0]
        for s, vi in zip(sentences, translated[1:]):
            s["textVi"] = vi

        quiz_items = generate_quiz_items(yt_id, sentences, vocab_meta, target_min=6, target_max=10)
        if len(quiz_items) < 4:
            return None

        video_id = f"yt-{yt_id}"
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        meta_row = {
            "id": video_id,
            "youtubeId": yt_id,
            "titleEn": title_en,
            "titleVi": title_vi,
            "channel": ch_cfg["name"],
            "channelSlug": ch_cfg["slug"],
            "durationSec": duration_sec,
            "level": level,
            "topic": topic,
            "sentenceCount": len(sentences),
            "wpm": wpm,
            "thumbnail": thumbnail,
            "featured": False,
            "createdAt": now_iso,
        }
        detail_payload = {
            **meta_row,
            "timestampVersion": CURRENT_TIMESTAMP_VERSION,
            "isManualCaption": is_manual,
            "cefrMetrics": cefr_dbg,
            "sentences": sentences,
            "quizItems": quiz_items,
        }
        save_json_atomic(ITEMS_DIR / f"{video_id}.json", detail_payload)
        return meta_row

    if args.fix_timestamps:
        print("\n[2/4] Running --fix-timestamps repair (anchored YouTube timestamps, reusing existing VI translations)...")
        wanted_vids = {v.strip() for v in args.video_id.split(",") if v.strip()}
        selected_slugs = {c["slug"] for c in selected_channels}
        item_files = sorted(ITEMS_DIR.glob("*.json"))
        fixed_count = 0
        skipped_done = 0
        failed_count = 0

        try:
            for fp in item_files:
                if args.max_videos > 0 and fixed_count >= args.max_videos:
                    print(f"\n      Reached --limit={args.max_videos} cap for --fix-timestamps.")
                    break
                try:
                    old_detail = json.loads(fp.read_text(encoding="utf-8"))
                except Exception:
                    continue

                vid = old_detail.get("id", fp.stem)
                yt_id = old_detail.get("youtubeId", "")
                slug = old_detail.get("channelSlug", "")
                if wanted_vids and vid not in wanted_vids and yt_id not in wanted_vids:
                    continue
                if args.channel.strip() and slug not in selected_slugs:
                    continue
                if args.tier != "all" and slug not in selected_slugs:
                    continue
                if not args.force_fix and int(old_detail.get("timestampVersion", 1)) >= CURRENT_TIMESTAMP_VERSION:
                    skipped_done += 1
                    continue

                # Seed translator cache with this video's existing VI translations so nothing is re-translated needlessly
                with translator.lock:
                    if old_detail.get("titleEn") and old_detail.get("titleVi"):
                        translator.cache.setdefault(old_detail["titleEn"].strip(), old_detail["titleVi"].strip())
                    for old_s in old_detail.get("sentences", []):
                        en_k = (old_s.get("textEn") or "").strip()
                        vi_v = (old_s.get("textVi") or "").strip()
                        if en_k and vi_v:
                            translator.cache.setdefault(en_k, vi_v)

                # Obtain raw YouTube snippets (use local transcript cache unless --refetch-subs or missing)
                raw_snippets: Optional[List[Dict[str, Any]]] = None
                is_manual = bool(old_detail.get("isManualCaption", False))
                sub_source = "CACHE"

                cached_entry = transcript_cache.get(yt_id)
                if not args.refetch_subs and isinstance(cached_entry, dict) and cached_entry.get("snippets"):
                    raw_snippets = cached_entry["snippets"]
                    is_manual = bool(cached_entry.get("isManual", is_manual))
                else:
                    backup_cache_entry = cached_entry if isinstance(cached_entry, dict) else None
                    if args.refetch_subs and yt_id in transcript_cache:
                        del transcript_cache[yt_id]
                    raw_snippets, is_manual, status, sub_source = fetch_english_transcript(
                        api=yt_api,
                        youtube_id=yt_id,
                        transcript_cache=transcript_cache,
                        rate_limit_state=rate_limit_state,
                        player_clients=player_clients,
                        cookies_from_browser=cookies_browser,
                        cookie_file=cookie_file,
                        proxy_url=proxy_url,
                    )
                    if not raw_snippets and backup_cache_entry and backup_cache_entry.get("snippets"):
                        # Restore cache & fall back gracefully when remote refetch hits 429/network error
                        transcript_cache[yt_id] = backup_cache_entry
                        raw_snippets = backup_cache_entry["snippets"]
                        is_manual = bool(backup_cache_entry.get("isManual", is_manual))
                        sub_source = "CACHE-FB"
                        print(f"    ! [REFETCH-FALLBACK] {vid}: remote status={status}, falling back to cached raw snippets.")
                    elif status == "rate_limited":
                        print(f"    ! [RATE-LIMIT] Stopped remote refetch on {vid}; checkpointing progress.")
                        break

                if not raw_snippets:
                    failed_count += 1
                    print(f"    ! [SKIP] {vid}: no raw transcript snippets available")
                    continue

                new_sentences = normalize_sentences(raw_snippets)
                if len(new_sentences) < 12:
                    failed_count += 1
                    print(f"    ! [SKIP] {vid}: normalized too few sentences ({len(new_sentences)})")
                    continue

                # Translate ONLY sentences missing from cache
                texts_en = [s["textEn"] for s in new_sentences]
                missing_vi = sum(1 for t in texts_en if t.strip() not in translator.cache)
                translated_vi = translator.translate_many(texts_en)
                for s, vi in zip(new_sentences, translated_vi):
                    s["textVi"] = vi

                new_quiz_items = generate_quiz_items(yt_id, new_sentences, vocab_meta, target_min=6, target_max=10)
                if len(new_quiz_items) < 4:
                    # Preserve old quiz items with updated timestamps matched by prompt/sentence text
                    new_quiz_items = old_detail.get("quizItems", [])

                old_sents = old_detail.get("sentences", [])
                old_end = old_sents[-1]["end"] if old_sents else 0.0
                new_end = new_sentences[-1]["end"]

                updated_detail = {
                    **old_detail,
                    "timestampVersion": CURRENT_TIMESTAMP_VERSION,
                    "isManualCaption": is_manual,
                    "sentenceCount": len(new_sentences),
                    "sentences": new_sentences,
                    "quizItems": new_quiz_items,
                }
                save_json_atomic(fp, updated_detail)

                if vid in catalog_by_id:
                    catalog_by_id[vid]["sentenceCount"] = len(new_sentences)

                fixed_count += 1
                since_checkpoint += 1
                print(
                    f"    * [{fixed_count:03d}] {vid} | {sub_source:<6} | sents {len(old_sents)}->{len(new_sentences)} | "
                    f"end {old_end:.2f}s->{new_end:.2f}s | newly_translated={missing_vi}"
                )

                if since_checkpoint >= CHECKPOINT_EVERY:
                    do_checkpoint(f"fix-timestamps every {CHECKPOINT_EVERY}")
        except KeyboardInterrupt:
            print("\n[INTERRUPTED] Saving --fix-timestamps checkpoint before exit...")
            do_checkpoint("fix-timestamps interrupt")

        if since_checkpoint > 0:
            do_checkpoint("fix-timestamps final")
        print(f"      --fix-timestamps finished: repaired={fixed_count}, already_v2={skipped_done}, skipped_err={failed_count}")
    elif not args.cache_only:
        print(f"\n[2/4] Scanning & collecting across {len(selected_channels)} channel(s)...")
        try:
            for c_idx, ch_cfg in enumerate(selected_channels, start=1):
                if args.max_videos > 0 and new_added_total >= args.max_videos:
                    print(f"\n      Reached --max-videos={args.max_videos} cap for this run.")
                    break

                slug = ch_cfg["slug"]
                existing_in_ch = sum(1 for r in catalog_by_id.values() if r["channelSlug"] == slug)
                target = args.max_per_channel if args.max_per_channel > 0 else int(ch_cfg["targetCount"])

                if existing_in_ch >= target:
                    print(f"  [{c_idx:02d}/{len(selected_channels):02d}] {ch_cfg['name']:<28} — already has {existing_in_ch}/{target}, skipping.")
                    channel_verify_stats.append((ch_cfg["name"], existing_in_ch, target, "ALREADY_DONE"))
                    continue

                needed = target - existing_in_ch
                print(
                    f"\n  [{c_idx:02d}/{len(selected_channels):02d}] {ch_cfg['name']} "
                    f"({ch_cfg['tier']} | {ch_cfg['accent']} | {ch_cfg['levelRange']}) — have {existing_in_ch}/{target}, need +{needed}"
                )

                candidates = discover_candidates_for_channel(ch_cfg, target, seen_yt_ids)
                print(f"    -> Discovered {len(candidates)} fresh candidate(s) in {ch_cfg['minSec']}-{ch_cfg['maxSec']}s range")
                if candidates and not channel_thumbs.get(slug):
                    channel_thumbs[slug] = candidates[0]["thumbnail"]
                if not candidates:
                    channel_verify_stats.append((ch_cfg["name"], existing_in_ch, target, "NO_CANDIDATES"))
                    continue

                if rate_limit_state.get("global_blocked"):
                    st_lbl = "VERIFIED" if args.verify_channels else "RATE_LIMITED"
                    channel_verify_stats.append((ch_cfg["name"], existing_in_ch, target, f"URL_OK({len(candidates)})/{st_lbl}"))
                    continue

                added_in_ch = 0
                ch_rate_limit_hits = 0

                for cand in candidates:
                    if added_in_ch >= needed:
                        break
                    if args.max_videos > 0 and new_added_total >= args.max_videos:
                        break

                    yt_id = cand["youtubeId"]
                    raw_snippets, is_manual, status, sub_source = fetch_english_transcript(
                        api=yt_api,
                        youtube_id=yt_id,
                        transcript_cache=transcript_cache,
                        rate_limit_state=rate_limit_state,
                        player_clients=player_clients,
                        cookies_from_browser=cookies_browser,
                        cookie_file=cookie_file,
                        proxy_url=proxy_url,
                    )
                    if status == "rate_limited":
                        ch_rate_limit_hits += 1
                        if ch_rate_limit_hits >= 2:
                            print(f"    -> [SKIP CHANNEL] Consecutive 429 on {ch_cfg['name']} — moving to next channel cleanly.")
                            if rate_limit_state.get("consecutive_blocks", 0) >= 6:
                                rate_limit_state["global_blocked"] = True
                                print("    -> [COOLDOWN] YouTube IP rate-limit persistent; remaining channels will verify URLs only and preserve checkpoint.")
                            break
                        continue
                    if not raw_snippets:
                        continue

                    meta_row = process_and_save_video(
                        yt_id=yt_id,
                        title_en=cand["titleEn"],
                        duration_sec=cand["durationSec"],
                        ch_cfg=ch_cfg,
                        thumbnail=cand["thumbnail"],
                        raw_snippets=raw_snippets,
                        is_manual=is_manual,
                    )
                    if not meta_row:
                        continue

                    catalog_by_id[meta_row["id"]] = meta_row
                    seen_yt_ids.add(yt_id)
                    added_in_ch += 1
                    new_added_total += 1
                    since_checkpoint += 1
                    cap_tag = "MANUAL" if is_manual else "AUTO"
                    src_tag = sub_source or "YTDLP"
                    print(
                        f"    + [{len(catalog_by_id):03d}] {meta_row['id']} | {meta_row['level']} | "
                        f"{meta_row['wpm']:3d} WPM | {meta_row['sentenceCount']:3d} sents | "
                        f"{cap_tag:<6} | {src_tag:<8} | {cand['titleEn'][:44]}"
                    )

                    if since_checkpoint >= CHECKPOINT_EVERY:
                        do_checkpoint(f"every {CHECKPOINT_EVERY} videos")

                if since_checkpoint > 0:
                    do_checkpoint(f"end of {slug}")

                status_lbl = "OK" if added_in_ch > 0 else ("RATE_LIMITED" if ch_rate_limit_hits > 0 else "NO_CAPTIONS")
                channel_verify_stats.append((ch_cfg["name"], existing_in_ch + added_in_ch, target, f"URL_OK({len(candidates)})/{status_lbl}"))
        except KeyboardInterrupt:
            print("\n[INTERRUPTED] Saving incremental checkpoint before exit...")
            do_checkpoint("interrupt")

    print("\n[3/4] Writing final catalog.json, channels.json & caches...")
    translator.flush()
    save_json_atomic(TRANSCRIPT_CACHE_PATH, transcript_cache)
    save_json_atomic(CHANNEL_THUMBS_CACHE_PATH, channel_thumbs)
    catalog, channels_out = write_catalog_and_channels(catalog_by_id, channels_config, channel_thumbs)

    print("\n[4/4] COLLECTION SUMMARY")
    print("=" * 84)
    print(f"Total videos in catalog : {len(catalog)} (new this run: +{new_added_total})")
    print(f"Configured channels     : {len(channels_out)} (active with videos: {sum(1 for c in channels_out if c['videoCount'] > 0)})")
    print(f"Total bilingual sents   : {sum(r['sentenceCount'] for r in catalog)}")

    print("\n--- Breakdown by CEFR Level ---")
    print(f"{'Level':<8} | {'Count':>5} | {'Avg WPM':>7} | {'Avg Dur':>8}")
    print("-" * 40)
    for lvl in CEFR_LEVELS:
        rows = [r for r in catalog if r["level"] == lvl]
        cnt = len(rows)
        avg_w = int(round(sum(r["wpm"] for r in rows) / cnt)) if cnt else 0
        avg_d = int(round(sum(r["durationSec"] for r in rows) / cnt)) if cnt else 0
        print(f"{lvl:<8} | {cnt:>5} | {avg_w:>7} | {avg_d:>6}s")

    print("\n--- Breakdown by Channel (24 Curated Channels) ---")
    print(f"{'Channel':<30} | {'Tier':<8} | {'Accent':<15} | {'Have/Target':>11} | {'Dominant':>8}")
    print("-" * 84)
    for ch in channels_out:
        have_t = f"{ch['videoCount']}/{ch['targetCount']}"
        print(
            f"{ch['name']:<30} | {ch['tier']:<8} | {ch['accent']:<15} | {have_t:>11} | {ch['dominantLevel']:>8}"
        )

    if channel_verify_stats:
        print("\n--- Run Verification Status ---")
        for name, have, tgt, st in channel_verify_stats:
            print(f"  {name:<30} | {have:3d}/{tgt:<3d} | {st}")
    print("=" * 84)


if __name__ == "__main__":
    main()
