"""Automated equivalence verifier: compiled C/C++ solutions vs demos/*.js outputs.

SECURITY NOTE:
    This tool compiles and executes native C/C++ code extracted directly from
    repository Markdown files (`0/*.md`, etc.). Treat those sources as trusted
    code; run inside an isolated environment when reviewing untrusted PRs.
"""

from __future__ import annotations

import argparse
from collections import Counter
import concurrent.futures
import hashlib
import http.server
import json
import math
import os
import re
import secrets
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import urllib.parse
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEMOS_DIR = ROOT / "demos"
MANIFEST_PATH = ROOT / "site" / "problems.json"
CACHE_DIR = Path(tempfile.gettempdir()) / "lc_equiv_cache"
VSWHERE_PATH = Path(r"C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe")
MAX_REPORT_BYTES = 16 * 1024 * 1024
INT32_MIN = -(2**31)
INT32_MAX = 2**31 - 1
UINT32_MAX = 2**32 - 1
INT64_MIN = -(2**63)
INT64_MAX = 2**63 - 1
OOP_PROBLEMS = {
    146: "LRUCache", 155: "MinStack", 173: "BSTIterator",
    208: "Trie", 211: "WordDictionary", 225: "MyStack",
    232: "MyQueue", 284: "PeekingIterator", 295: "MedianFinder",
    297: "Codec",
    303: "NumArray", 304: "NumMatrix", 307: "NumArray",
    341: "NestedIterator", 352: "SummaryRanges", 355: "Twitter",
    380: "RandomizedSet", 381: "RandomizedCollection",
    432: "AllOne", 449: "Codec", 460: "LFUCache",
    622: "MyCircularQueue", 641: "MyCircularDeque",
    676: "MagicDictionary", 677: "MapSum",
    703: "KthLargest", 705: "MyHashSet", 706: "MyHashMap",
    707: "MyLinkedList", 710: "Solution", 715: "RangeModule",
    729: "MyCalendar", 731: "MyCalendarTwo", 732: "MyCalendarThree",
    855: "ExamRoom", 895: "FreqStack", 900: "RLEIterator",
    901: "StockSpanner", 911: "TopVotedCandidate",
    919: "CBTInserter", 933: "RecentCounter", 981: "TimeMap",
    1032: "StreamChecker",
    1115: "FooBar", 1116: "ZeroEvenOdd", 1117: "H2O", 1146: "SnapshotArray",
    1157: "MajorityChecker", 1172: "DinnerPlates", 1195: "FizzBuzz",
    1206: "Skiplist", 1226: "DiningPhilosophers",
    1261: "FindElements", 1286: "CombinationIterator",
    1348: "TweetCounts", 1352: "ProductOfNumbers", 1357: "Cashier",
    1381: "CustomStack", 1396: "UndergroundSystem",
    1472: "BrowserHistory", 1476: "SubrectangleQueries", 1483: "TreeAncestor",
    1600: "ThroneInheritance", 1603: "ParkingSystem", 1622: "Fancy",
}
SPECIAL_HARNESS_PROBLEMS = {
    116, 117, 133, 138, 141, 142, 146, 155, 160, 173,
    208, 211, 225, 232, 235, 236, 237, 278, 284, 295, 297,
    303, 304, 307, 341, 352, 355, 374, 380, 381, 382, 384, 385, 398,
    427, 429, 430, 432, 449, 460, 470, 478, 497, 519,
    528, 558, 559, 589, 590,
    622, 641, 676, 677, 690,
    703, 705, 706, 707, 710, 715, 725, 729, 731, 732, 744, 762,
    821, 843, 855, 863, 894, 895, 900,
    901, 911, 919, 933, 981, 1032,
    1095, 1115, 1116, 1117, 1146,
    1157, 1172, 1177, 1195, 1206, 1226, 1237,
    1261, 1286, 1315,
    1348, 1349, 1352, 1357, 1360,
    1379, 1381, 1396,
    1443, 1472, 1476, 1483, 1494,
    1507, 1515,
    1591,
    1600, 1603, 1610, 1622,
}

BROWSER_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft Edge\Application\msedge.exe",
]


@dataclass
class ParamSpec:
    raw_type: str
    norm_type: str
    name: str
    is_ref: bool = False
    is_const: bool = False
    is_c_pair: bool = False
    is_c_matrix: bool = False
    is_out_size: bool = False
    is_out_col_sizes: bool = False
    pair_len_name: str = ""
    matrix_col_name: str = ""


@dataclass
class SolutionSpec:
    prob_id: int
    approach_idx: int
    lang: str  # "cpp" or "c"
    code: str
    ret_type: str
    method_name: str
    params: list[ParamSpec]
    # Special harness marker (non-empty for #116/#117/#133/#138/#141/#142/#146/#155/#160/#173)
    special_kind: str = ""
    in_place_idx: int = -1


def find_browser() -> str:
    for candidate in BROWSER_CANDIDATES:
        if os.path.isfile(candidate):
            return candidate
    for name in ("chrome", "chromium", "msedge", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    raise FileNotFoundError("No Chromium/Chrome/Edge browser executable found.")


def normalize_type(raw: str) -> str:
    t = re.sub(r"\bconst\b", "", raw)
    t = re.sub(r"\s+", " ", t).strip()
    t = t.replace(" &", "&").replace("& ", "&").replace(" *", "*").replace("* ", "*")
    t = re.sub(r"\s*<\s*", "<", t)
    t = re.sub(r"\s*>\s*", ">", t)
    t = re.sub(r"\s*,\s*", ",", t)
    t = t.replace("std::", "")
    t = t.rstrip("&").strip()
    return t


def split_top_level_commas(text: str) -> list[str]:
    parts: list[str] = []
    depth = 0
    start = 0
    for i, ch in enumerate(text):
        if ch in "<([":
            depth += 1
        elif ch in ">)]":
            depth -= 1
        elif ch == "," and depth == 0:
            part = text[start:i].strip()
            if part:
                parts.append(part)
            start = i + 1
    tail = text[start:].strip()
    if tail:
        parts.append(tail)
    return parts


def parse_params(raw_params: str) -> list[ParamSpec]:
    raw_params = raw_params.strip()
    if not raw_params or raw_params == "void":
        return []
    out: list[ParamSpec] = []
    for chunk in split_top_level_commas(raw_params):
        chunk = re.sub(r"=[^=]*$", "", chunk).strip()
        m = re.match(r"^(.*?)([A-Za-z_][A-Za-z0-9_]*)\s*$", chunk)
        if not m:
            raise ValueError(f"Cannot parse parameter: {chunk!r}")
        raw_t = m.group(1).strip()
        name = m.group(2).strip()
        is_const = bool(re.search(r"\bconst\b", raw_t))
        is_ref = "&" in raw_t
        norm_t = normalize_type(raw_t)
        out.append(ParamSpec(raw_type=raw_t, norm_type=norm_t, name=name, is_ref=is_ref, is_const=is_const))
    return out


def collapse_c_array_pairs(params: list[ParamSpec]) -> list[ParamSpec]:
    collapsed: list[ParamSpec] = []
    i = 0
    while i < len(params):
        cur = params[i]
        # LeetCode C 2D int matrix triple: (int** matrix, int matrixSize, int* matrixColSize)
        if (
            cur.norm_type == "int**"
            and i + 2 < len(params)
            and params[i + 1].norm_type == "int"
            and re.search(r"size$", params[i + 1].name, re.I)
            and params[i + 2].norm_type == "int*"
            and re.search(r"colsize$", params[i + 2].name, re.I)
        ):
            collapsed.append(
                ParamSpec(
                    raw_type=cur.raw_type,
                    norm_type="int**",
                    name=cur.name,
                    is_ref=cur.is_ref,
                    is_const=cur.is_const,
                    is_c_matrix=True,
                    pair_len_name=params[i + 1].name,
                    matrix_col_name=params[i + 2].name,
                )
            )
            i += 3
            continue
        # Output-only returnSize / returnColumnSizes parameters
        if cur.norm_type == "int*" and re.fullmatch(r"returnsize", cur.name, re.I):
            collapsed.append(
                ParamSpec(raw_type=cur.raw_type, norm_type=cur.norm_type, name=cur.name, is_out_size=True)
            )
            i += 1
            continue
        if cur.norm_type == "int**" and re.fullmatch(r"returncolumnsizes", cur.name, re.I):
            collapsed.append(
                ParamSpec(raw_type=cur.raw_type, norm_type=cur.norm_type, name=cur.name, is_out_col_sizes=True)
            )
            i += 1
            continue
        if (
            cur.norm_type in ("char**", "int*", "double*")
            and i + 1 < len(params)
            and params[i + 1].norm_type == "int"
            and re.search(r"(size|len|n)$", params[i + 1].name, re.I)
        ):
            collapsed.append(
                ParamSpec(
                    raw_type=cur.raw_type,
                    norm_type=cur.norm_type,
                    name=cur.name,
                    is_ref=cur.is_ref,
                    is_const=cur.is_const,
                    is_c_pair=True,
                    pair_len_name=params[i + 1].name,
                )
            )
            i += 2
            continue
        collapsed.append(cur)
        i += 1
    return collapsed


def strip_comments_preserve_len(code: str) -> str:
    def repl(m: re.Match[str]) -> str:
        s = m.group(0)
        if s.startswith("//") or s.startswith("/*"):
            return re.sub(r"[^\n]", " ", s)
        return s

    pattern = re.compile(r'//[^\n]*|/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'')
    return pattern.sub(repl, code)


def strip_preprocessor_lines(code: str) -> str:
    return re.sub(r"(?m)^[ \t]*#(?:[^\n\\]|\\\r?\n)*", lambda m: re.sub(r"[^\n]", " ", m.group(0)), code)


def find_matching_brace(text: str, open_idx: int) -> int:
    depth = 0
    for i in range(open_idx, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                return i
    return -1


def parse_cpp_solution(prob_id: int, approach_idx: int, code: str) -> SolutionSpec:
    clean = strip_preprocessor_lines(strip_comments_preserve_len(code))
    cm = re.search(r"\bclass\s+Solution\b[^{]*\{", clean)
    if not cm:
        raise ValueError("Missing class Solution")
    cls_open = cm.end() - 1
    cls_close = find_matching_brace(clean, cls_open)
    if cls_close < 0:
        raise ValueError("Unbalanced braces in class Solution")
    body = clean[cls_open + 1 : cls_close]

    access = "private"
    depth = 0
    i = 0
    methods: list[tuple[str, str, str]] = []
    stmt_start = 0
    while i < len(body):
        ch = body[i]
        if depth == 0:
            if body.startswith("public:", i):
                access = "public"
                i += len("public:")
                stmt_start = i
                continue
            if body.startswith("private:", i):
                access = "private"
                i += len("private:")
                stmt_start = i
                continue
            if body.startswith("protected:", i):
                access = "protected"
                i += len("protected:")
                stmt_start = i
                continue
            if ch == "{":
                header = body[stmt_start:i].strip()
                close_idx = find_matching_brace(body, i)
                if close_idx < 0:
                    raise ValueError("Unbalanced braces in method body")
                if access == "public":
                    mm = re.match(
                        r"^(?:virtual\s+|static\s+|inline\s+)*([A-Za-z_][A-Za-z0-9_:<>*&\s,]*?)(?:\s+|(?<=[*&]))([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*(?:const\s*)?$",
                        header,
                    )
                    if mm:
                        ret_raw = mm.group(1).strip()
                        name = mm.group(2).strip()
                        params_raw = mm.group(3).strip()
                        if name != "Solution" and not name.startswith("~"):
                            methods.append((ret_raw, name, params_raw))
                i = close_idx + 1
                stmt_start = i
                continue
            if ch == ";":
                stmt_start = i + 1
        else:
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
        i += 1

    if not methods:
        raise ValueError("No public method found in class Solution")
    ret_raw, name, params_raw = methods[-1]
    ret_type = normalize_type(ret_raw)
    params = parse_params(params_raw)
    in_place_idx = -1
    if ret_type == "void":
        for idx, p in enumerate(params):
            if p.is_ref and not p.is_const:
                in_place_idx = idx
                break
        if in_place_idx < 0:
            for idx, p in enumerate(params):
                if p.norm_type in ("TreeNode*", "ListNode*") and not p.is_const:
                    in_place_idx = idx
                    break
    return SolutionSpec(
        prob_id=prob_id,
        approach_idx=approach_idx,
        lang="cpp",
        code=code,
        ret_type=ret_type,
        method_name=name,
        params=params,
        in_place_idx=in_place_idx,
    )


def parse_c_solution(prob_id: int, approach_idx: int, code: str) -> SolutionSpec:
    clean = strip_preprocessor_lines(strip_comments_preserve_len(code))
    i = 0
    stmt_start = 0
    funcs: list[tuple[str, str, str]] = []
    while i < len(clean):
        ch = clean[i]
        if ch == "{":
            header = clean[stmt_start:i].strip()
            close_idx = find_matching_brace(clean, i)
            if close_idx < 0:
                raise ValueError("Unbalanced braces in C function")
            if not re.match(r"^(?:typedef\s+)?(?:struct|enum|union)\b", header):
                is_static = bool(re.match(r"^static\b", header))
                mm = re.match(
                    r"^(?:static\s+|inline\s+)*([A-Za-z_][A-Za-z0-9_*\s]*?)(?:\s+|(?<=[*]))([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*$",
                    header,
                )
                if mm and not is_static:
                    funcs.append((mm.group(1).strip(), mm.group(2).strip(), mm.group(3).strip()))
            i = close_idx + 1
            stmt_start = i
            continue
        if ch == ";":
            stmt_start = i + 1
        i += 1
    if not funcs:
        raise ValueError("No non-static C function definition found")
    ret_raw, name, params_raw = funcs[-1]
    ret_type = normalize_type(ret_raw)
    params = collapse_c_array_pairs(parse_params(params_raw))
    in_place_idx = -1
    if ret_type == "void":
        for idx, p in enumerate(params):
            if p.norm_type.endswith("*") and not p.is_const:
                in_place_idx = idx
                break
    return SolutionSpec(
        prob_id=prob_id,
        approach_idx=approach_idx,
        lang="c",
        code=code,
        ret_type=ret_type,
        method_name=name,
        params=params,
        in_place_idx=in_place_idx,
    )


def _extract_from_text(prob_id: int, text: str) -> list[SolutionSpec]:
    fences = re.findall(r"```(cpp|c\+\+|c)\s*\n([\s\S]*?)```", text, re.I)
    specs: list[SolutionSpec] = []
    oop_cls = OOP_PROBLEMS.get(prob_id)
    for lang_raw, body in fences:
        lang = "c" if lang_raw.lower() == "c" else "cpp"
        if prob_id in (1237, 1420) and "class Solution" not in body:
            continue
        if oop_cls and lang == "cpp" and re.search(rf"\bclass\s+{oop_cls}\b", body):
            if prob_id == 1115 and "public:" not in body:
                continue
            specs.append(
                SolutionSpec(
                    prob_id=prob_id,
                    approach_idx=len(specs),
                    lang="cpp",
                    code=body,
                    ret_type="oop_ops",
                    method_name=oop_cls,
                    params=[],
                    special_kind=f"oop_{prob_id}",
                )
            )
            continue
        if lang == "cpp" and re.search(r"\bclass\s+Solution\b", body):
            spec = parse_cpp_solution(prob_id, len(specs), body)
            if prob_id in (116, 117):
                spec.special_kind = "next_right_tree"
            elif prob_id == 133:
                spec.special_kind = "clone_graph"
            elif prob_id == 138:
                spec.special_kind = "random_list"
            elif prob_id == 141:
                spec.special_kind = "cycle_bool"
            elif prob_id == 142:
                spec.special_kind = "cycle_entry"
            elif prob_id == 160:
                spec.special_kind = "intersect_lists"
            elif prob_id in (235, 236):
                spec.special_kind = "lca_tree"
            elif prob_id == 237:
                spec.special_kind = "delete_list_node"
            elif prob_id == 278:
                spec.special_kind = "first_bad_version"
            elif prob_id == 374:
                spec.special_kind = "guess_number"
            elif prob_id == 382:
                spec.special_kind = "random_list_node"
            elif prob_id == 384:
                spec.special_kind = "shuffle_array"
            elif prob_id == 385:
                spec.special_kind = "mini_parser"
            elif prob_id == 398:
                spec.special_kind = "random_pick_index"
            elif prob_id == 427:
                spec.special_kind = "quad_tree"
            elif prob_id == 429:
                spec.special_kind = "nary_level_order"
            elif prob_id == 430:
                spec.special_kind = "multilevel_dll"
            elif prob_id == 470:
                spec.special_kind = "rand10"
            elif prob_id == 478:
                spec.special_kind = "rand_circle"
            elif prob_id == 497:
                spec.special_kind = "rand_rects"
            elif prob_id == 519:
                spec.special_kind = "rand_flip_matrix"
            elif prob_id == 528:
                spec.special_kind = "rand_weight"
            elif prob_id == 558:
                spec.special_kind = "quad_tree_or"
            elif prob_id == 559:
                spec.special_kind = "nary_max_depth"
            elif prob_id == 589:
                spec.special_kind = "nary_preorder"
            elif prob_id == 590:
                spec.special_kind = "nary_postorder"
            elif prob_id == 690:
                spec.special_kind = "employee_imp"
            elif prob_id == 725:
                spec.special_kind = "split_list_parts"
            elif prob_id == 744:
                spec.special_kind = "next_greatest_letter"
            elif prob_id == 762:
                spec.special_kind = "prime_set_bits"
            elif prob_id == 821:
                spec.special_kind = "shortest_to_char"
            elif prob_id == 843:
                spec.special_kind = "guess_word"
            elif prob_id == 863:
                spec.special_kind = "distance_k_tree"
            elif prob_id == 894:
                spec.special_kind = "all_possible_fbt"
            elif prob_id == 1095:
                spec.special_kind = "mountain_array"
            elif prob_id == 1177:
                spec.special_kind = "can_make_pali"
            elif prob_id == 1237:
                spec.special_kind = "custom_function"
            elif prob_id == 1315:
                spec.special_kind = "sum_even_grandparent"
            elif prob_id == 1349:
                spec.special_kind = "max_students"
            elif prob_id == 1360:
                spec.special_kind = "days_between_dates"
            elif prob_id == 1379:
                spec.special_kind = "cloned_tree_target"
            elif prob_id == 1443:
                spec.special_kind = "min_time_apples"
            elif prob_id == 1494:
                spec.special_kind = "min_semesters"
            elif prob_id == 1507:
                spec.special_kind = "reformat_date"
            elif prob_id == 1515:
                spec.special_kind = "service_centre"
            elif prob_id == 1591:
                spec.special_kind = "is_printable"
            elif prob_id == 1610:
                spec.special_kind = "visible_points"
            specs.append(spec)
        elif lang == "c" and prob_id == 622 and "myCircularQueueCreate" in body:
            specs.append(
                SolutionSpec(
                    prob_id=622,
                    approach_idx=len(specs),
                    lang="c",
                    code=body,
                    ret_type="oop_ops",
                    method_name="MyCircularQueue",
                    params=[],
                    special_kind="oop_622_c",
                )
            )
        elif lang == "c" and "{" in body and "}" in body:
            specs.append(parse_c_solution(prob_id, len(specs), body))
        elif lang == "cpp" and not re.search(r"\bclass\s+\w+\b", body) and "{" in body and "}" in body:
            specs.append(parse_c_solution(prob_id, len(specs), body))
    return specs


def extract_solutions(prob_id: int, md_path: Path) -> list[SolutionSpec]:
    md = md_path.read_text(encoding="utf-8")
    sm = re.search(r"^##\s+Solution\b", md, re.M)
    section = md[sm.start() :] if sm else md
    specs = _extract_from_text(prob_id, section)
    if not specs and sm:
        specs = _extract_from_text(prob_id, md)
    if prob_id == 350 and len(specs) > 1:
        specs = specs[:1]
    if not specs:
        raise ValueError(f"No C/C++ solution block found in {md_path}")
    return specs


def rewrite_lp64_long(code: str) -> str:
    """Token-aware rewrite of LP64 signed/unsigned bare `long` outside strings/comments."""
    token_re = re.compile(
        r'//[^\n]*|/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|'
        r'\bunsigned\s+long\s+long(?:\s+int)?\b|'
        r'\bsigned\s+long\s+long(?:\s+int)?\b|'
        r'\blong\s+long(?:\s+int)?\b|'
        r'\blong\s+double\b|'
        r'\bunsigned\s+long(?:\s+int)?\b|'
        r'\bsigned\s+long(?:\s+int)?\b|'
        r'\blong\s+int\b|'
        r'\blong\b'
    )

    def repl(m: re.Match[str]) -> str:
        s = m.group(0)
        if s.startswith(("//", "/*", '"', "'")):
            return s
        norm = re.sub(r"\s+", " ", s)
        if norm in ("unsigned long", "unsigned long int"):
            return "uint64_t"
        if norm in ("long", "long int", "signed long", "signed long int"):
            return "int64_t"
        return s

    return token_re.sub(repl, code)


def load_msvc_env() -> dict[str, str]:
    if not VSWHERE_PATH.is_file():
        raise FileNotFoundError(f"vswhere.exe not found at {VSWHERE_PATH}")
    install_dir = subprocess.check_output(
        [
            str(VSWHERE_PATH),
            "-latest",
            "-products",
            "*",
            "-requires",
            "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
            "-property",
            "installationPath",
        ],
        text=True,
        encoding="utf-8",
        timeout=15,
    ).strip()
    if not install_dir:
        raise RuntimeError("No Visual Studio C++ installation found via vswhere.")
    vcvars = Path(install_dir) / "VC" / "Auxiliary" / "Build" / "vcvars64.bat"
    if not vcvars.is_file():
        raise FileNotFoundError(f"vcvars64.bat not found at {vcvars}")
    cmd = f'"{vcvars}" >nul && set'
    out = subprocess.check_output(cmd, shell=True, text=True, encoding="utf-8", errors="replace", timeout=30)
    env = os.environ.copy()
    for line in out.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            env[k] = v
    return env


RUNTIME_HPP = r"""#pragma once
#include <algorithm>
#include <array>
#include <cctype>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <limits>
#include <list>
#include <map>
#include <numeric>
#include <queue>
#include <set>
#include <sstream>
#include <stack>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

using namespace std;

struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

struct JVal {
    enum Kind { Null, Bool, Num, Str, Arr } kind = Null;
    bool b = false;
    double d = 0.0;
    long long i = 0;
    bool is_int = false;
    string s;
    vector<JVal> arr;
};

static inline void append_utf8(string& out, uint32_t cp) {
    if (cp <= 0x7F) {
        out.push_back((char)cp);
    } else if (cp <= 0x7FF) {
        out.push_back((char)(0xC0 | (cp >> 6)));
        out.push_back((char)(0x80 | (cp & 0x3F)));
    } else if (cp <= 0xFFFF) {
        out.push_back((char)(0xE0 | (cp >> 12)));
        out.push_back((char)(0x80 | ((cp >> 6) & 0x3F)));
        out.push_back((char)(0x80 | (cp & 0x3F)));
    } else if (cp <= 0x10FFFF) {
        out.push_back((char)(0xF0 | (cp >> 18)));
        out.push_back((char)(0x80 | ((cp >> 12) & 0x3F)));
        out.push_back((char)(0x80 | ((cp >> 6) & 0x3F)));
        out.push_back((char)(0x80 | (cp & 0x3F)));
    } else {
        throw runtime_error("invalid unicode code point");
    }
}

struct JParser {
    const string& src;
    size_t pos = 0;
    void ws() { while (pos < src.size() && (src[pos] == ' ' || src[pos] == '\t' || src[pos] == '\r' || src[pos] == '\n')) pos++; }
    void expect_lit(const char* lit) {
        size_t n = strlen(lit);
        if (src.compare(pos, n, lit) != 0) throw runtime_error(string("expected literal ") + lit);
        pos += n;
    }
    JVal parse_root() {
        JVal v = parse();
        ws();
        if (pos != src.size()) throw runtime_error("trailing input after JSON root");
        return v;
    }
    JVal parse() {
        ws();
        if (pos >= src.size()) throw runtime_error("unexpected EOF");
        char c = src[pos];
        if (c == 'n') { expect_lit("null"); return JVal{}; }
        if (c == 't') { expect_lit("true"); JVal v; v.kind = JVal::Bool; v.b = true; return v; }
        if (c == 'f') { expect_lit("false"); JVal v; v.kind = JVal::Bool; v.b = false; return v; }
        if (c == '"') { JVal v; v.kind = JVal::Str; v.s = parse_str(); return v; }
        if (c == '[') {
            pos++; ws();
            JVal v; v.kind = JVal::Arr;
            if (pos < src.size() && src[pos] == ']') { pos++; return v; }
            while (true) {
                v.arr.push_back(parse());
                ws();
                if (pos < src.size() && src[pos] == ',') { pos++; continue; }
                if (pos < src.size() && src[pos] == ']') { pos++; break; }
                throw runtime_error("expected , or ]");
            }
            return v;
        }
        size_t start = pos;
        if (src[pos] == '-') pos++;
        if (pos >= src.size() || !isdigit((unsigned char)src[pos])) throw runtime_error("invalid number");
        bool is_float = false;
        while (pos < src.size() && isdigit((unsigned char)src[pos])) pos++;
        if (pos < src.size() && src[pos] == '.') {
            is_float = true; pos++;
            if (pos >= src.size() || !isdigit((unsigned char)src[pos])) throw runtime_error("invalid fraction");
            while (pos < src.size() && isdigit((unsigned char)src[pos])) pos++;
        }
        if (pos < src.size() && (src[pos] == 'e' || src[pos] == 'E')) {
            is_float = true; pos++;
            if (pos < src.size() && (src[pos] == '+' || src[pos] == '-')) pos++;
            if (pos >= src.size() || !isdigit((unsigned char)src[pos])) throw runtime_error("invalid exponent");
            while (pos < src.size() && isdigit((unsigned char)src[pos])) pos++;
        }
        string tok = src.substr(start, pos - start);
        JVal v; v.kind = JVal::Num;
        if (!is_float) {
            size_t idx = 0;
            v.i = stoll(tok, &idx);
            if (idx != tok.size()) throw runtime_error("invalid integer token");
            v.d = (double)v.i;
            v.is_int = true;
            return v;
        }
        size_t idx = 0;
        v.d = stod(tok, &idx);
        if (idx != tok.size() || !isfinite(v.d)) throw runtime_error("invalid float token");
        return v;
    }
    uint32_t parse_hex4() {
        if (pos + 4 > src.size()) throw runtime_error("truncated unicode escape");
        uint32_t cp = 0;
        for (int k = 0; k < 4; k++) {
            char h = src[pos++];
            cp <<= 4;
            if (h >= '0' && h <= '9') cp |= (uint32_t)(h - '0');
            else if (h >= 'a' && h <= 'f') cp |= (uint32_t)(h - 'a' + 10);
            else if (h >= 'A' && h <= 'F') cp |= (uint32_t)(h - 'A' + 10);
            else throw runtime_error("invalid hex digit in unicode escape");
        }
        return cp;
    }
    string parse_str() {
        pos++;
        string out;
        while (pos < src.size()) {
            char c = src[pos++];
            if (c == '"') return out;
            if (c == '\\') {
                if (pos >= src.size()) throw runtime_error("unterminated escape");
                char e = src[pos++];
                if (e == '"' || e == '\\' || e == '/') out.push_back(e);
                else if (e == 'b') out.push_back('\b');
                else if (e == 'f') out.push_back('\f');
                else if (e == 'n') out.push_back('\n');
                else if (e == 'r') out.push_back('\r');
                else if (e == 't') out.push_back('\t');
                else if (e == 'u') {
                    uint32_t cp = parse_hex4();
                    if (cp >= 0xD800 && cp <= 0xDBFF) {
                        if (pos + 2 > src.size() || src[pos] != '\\' || src[pos + 1] != 'u')
                            throw runtime_error("missing low surrogate");
                        pos += 2;
                        uint32_t low = parse_hex4();
                        if (low < 0xDC00 || low > 0xDFFF) throw runtime_error("invalid low surrogate");
                        cp = 0x10000 + (((cp - 0xD800) << 10) | (low - 0xDC00));
                    } else if (cp >= 0xDC00 && cp <= 0xDFFF) {
                        throw runtime_error("unexpected low surrogate");
                    }
                    append_utf8(out, cp);
                } else {
                    throw runtime_error("invalid escape sequence");
                }
            } else if ((unsigned char)c < 0x20) {
                throw runtime_error("unescaped control character");
            } else {
                out.push_back(c);
            }
        }
        throw runtime_error("unterminated string");
    }
};

static inline string j_escape(const string& s) {
    string o = "\"";
    for (unsigned char c : s) {
        if (c == '"') o += "\\\"";
        else if (c == '\\') o += "\\\\";
        else if (c == '\b') o += "\\b";
        else if (c == '\f') o += "\\f";
        else if (c == '\n') o += "\\n";
        else if (c == '\r') o += "\\r";
        else if (c == '\t') o += "\\t";
        else if (c < 0x20) {
            ostringstream os; os << "\\u" << hex << setw(4) << setfill('0') << (int)c;
            o += os.str();
        } else o.push_back((char)c);
    }
    o.push_back('"');
    return o;
}

static inline string to_json(int v) { return to_string(v); }
static inline string to_json(uint32_t v) { return to_string(v); }
static inline string to_json(long long v) { return to_string(v); }
static inline string to_json(bool v) { return v ? "true" : "false"; }
static inline string to_json(double v) {
    if (!isfinite(v)) throw runtime_error("non-finite double output");
    ostringstream os; os << setprecision(numeric_limits<double>::max_digits10) << v; return os.str();
}
static inline string to_json(const string& v) { return j_escape(v); }
static inline string to_json(char c) { return j_escape(string(1, c)); }
static inline string to_json(const char* v) { return v ? j_escape(string(v)) : "null"; }
static inline string to_json(const vector<char>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += j_escape(string(1, v[i])); }
    return o + "]";
}
static inline string to_json(const vector<int>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += to_json(v[i]); }
    return o + "]";
}
static inline string to_json(const vector<double>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += to_json(v[i]); }
    return o + "]";
}
static inline string to_json(const vector<string>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += to_json(v[i]); }
    return o + "]";
}
static inline string to_json(const vector<vector<int>>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += to_json(v[i]); }
    return o + "]";
}
static inline string to_json(const vector<vector<string>>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += to_json(v[i]); }
    return o + "]";
}
static inline string to_json(const vector<vector<char>>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i) o += ",";
        o += "[";
        for (size_t j = 0; j < v[i].size(); j++) {
            if (j) o += ",";
            o += j_escape(string(1, v[i][j]));
        }
        o += "]";
    }
    return o + "]";
}
static inline string to_json_int_arr(const int* arr, int n) {
    if (n < 0 || n > 100000) throw runtime_error("invalid int* return size");
    string o = "[";
    for (int i = 0; i < n; i++) { if (i) o += ","; o += to_string(arr[i]); }
    return o + "]";
}
static inline string to_json_int_matrix(int* const* mat, int rows, const int* col_sizes) {
    if (rows < 0 || rows > 10000) throw runtime_error("invalid int** return row count");
    string o = "[";
    for (int i = 0; i < rows; i++) {
        if (i) o += ",";
        o += to_json_int_arr(mat[i], col_sizes[i]);
    }
    return o + "]";
}
static inline string to_json_k_nums(int k, const vector<int>& nums) {
    int n = max(0, min(k, (int)nums.size()));
    vector<int> prefix(nums.begin(), nums.begin() + n);
    return string("{\"k\":") + to_string(k) + ",\"nums\":" + to_json(prefix) + "}";
}
static inline string to_json_k_nums(int k, const int* arr, int cap) {
    int n = max(0, min(k, cap));
    return string("{\"k\":") + to_string(k) + ",\"nums\":" + to_json_int_arr(arr, n) + "}";
}
static inline string to_json_k_chars(int k, const vector<char>& chars) {
    int n = max(0, min(k, (int)chars.size()));
    vector<char> prefix(chars.begin(), chars.begin() + n);
    return string("{\"k\":") + to_string(k) + ",\"chars\":" + to_json(prefix) + "}";
}
static inline string to_json(ListNode* head) {
    unordered_set<ListNode*> seen;
    string o = "[";
    bool first = true;
    for (ListNode* p = head; p; p = p->next) {
        if (!seen.insert(p).second) throw runtime_error("cycle detected in ListNode output");
        if (seen.size() > 10000) throw runtime_error("ListNode output exceeds 10000 nodes");
        if (!first) o += ",";
        first = false;
        o += to_string(p->val);
    }
    return o + "]";
}
static inline string to_json(TreeNode* root) {
    if (!root) return "[]";
    unordered_set<TreeNode*> seen;
    vector<string> vals;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        TreeNode* n = q.front(); q.pop();
        if (!n) { vals.push_back("null"); continue; }
        if (!seen.insert(n).second) throw runtime_error("cycle detected in TreeNode output");
        if (seen.size() > 10000) throw runtime_error("TreeNode output exceeds 10000 nodes");
        vals.push_back(to_string(n->val));
        q.push(n->left); q.push(n->right);
    }
    while (!vals.empty() && vals.back() == "null") vals.pop_back();
    string o = "[";
    for (size_t i = 0; i < vals.size(); i++) { if (i) o += ","; o += vals[i]; }
    return o + "]";
}
static inline string to_json(const vector<TreeNode*>& trees) {
    string o = "[";
    for (size_t i = 0; i < trees.size(); i++) { if (i) o += ","; o += to_json(trees[i]); }
    return o + "]";
}

static inline const JVal& checked_arg(const JVal& tc, size_t idx) {
    if (tc.kind != JVal::Arr) throw runtime_error("test case args must be an array");
    if (idx >= tc.arr.size()) throw runtime_error("missing argument at index " + to_string(idx));
    return tc.arr[idx];
}
static inline int j_int(const JVal& v) {
    if (v.kind != JVal::Num || !v.is_int) throw runtime_error("expected exact integer");
    if (v.i < numeric_limits<int>::min() || v.i > numeric_limits<int>::max())
        throw runtime_error("integer out of int32 range");
    return (int)v.i;
}
static inline uint32_t j_u32(const JVal& v) {
    if (v.kind != JVal::Num || !v.is_int) throw runtime_error("expected exact uint32");
    if (v.i < 0 || v.i > (long long)numeric_limits<uint32_t>::max())
        throw runtime_error("integer out of uint32 range");
    return (uint32_t)v.i;
}
static inline long long j_ll(const JVal& v) {
    if (v.kind != JVal::Num || !v.is_int) throw runtime_error("expected exact int64");
    return v.i;
}
static inline double j_double(const JVal& v) {
    if (v.kind != JVal::Num || !isfinite(v.d)) throw runtime_error("expected finite number");
    return v.d;
}
static inline bool j_bool(const JVal& v) {
    if (v.kind != JVal::Bool) throw runtime_error("expected boolean");
    return v.b;
}
static inline string j_str(const JVal& v) {
    if (v.kind != JVal::Str) throw runtime_error("expected string");
    return v.s;
}
static inline vector<int> j_vi(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<int>");
    vector<int> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_int(x));
    return r;
}
static inline vector<char> j_vc(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<char>");
    vector<char> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) {
        string s = j_str(x);
        if (s.size() != 1) throw runtime_error("expected 1-char string");
        r.push_back(s[0]);
    }
    return r;
}
static inline vector<double> j_vd(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<double>");
    vector<double> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_double(x));
    return r;
}
static inline vector<string> j_vs(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<string>");
    vector<string> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_str(x));
    return r;
}
static inline vector<vector<int>> j_vvi(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<array<int>>");
    vector<vector<int>> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_vi(x));
    return r;
}
static inline vector<vector<string>> j_vvs(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<array<string>>");
    vector<vector<string>> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_vs(x));
    return r;
}
static inline vector<vector<char>> j_vvc(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<array<char>>");
    vector<vector<char>> r; r.reserve(v.arr.size());
    for (const auto& row : v.arr) {
        if (row.kind != JVal::Arr) throw runtime_error("expected row array<char>");
        vector<char> cr; cr.reserve(row.arr.size());
        for (const auto& x : row.arr) {
            string s = j_str(x);
            if (s.size() != 1) throw runtime_error("expected 1-char string");
            cr.push_back(s[0]);
        }
        r.push_back(move(cr));
    }
    return r;
}
static inline ListNode* j_list(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array for ListNode*");
    ListNode dummy(0), *tail = &dummy;
    for (const auto& x : v.arr) { tail->next = new ListNode(j_int(x)); tail = tail->next; }
    return dummy.next;
}
static inline vector<ListNode*> j_vlist(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<ListNode*>");
    vector<ListNode*> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_list(x));
    return r;
}
static inline TreeNode* j_tree(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array for TreeNode*");
    if (v.arr.empty() || v.arr[0].kind == JVal::Null) return nullptr;
    TreeNode* root = new TreeNode(j_int(v.arr[0]));
    queue<TreeNode*> q; q.push(root);
    size_t i = 1;
    while (!q.empty() && i < v.arr.size()) {
        TreeNode* n = q.front(); q.pop();
        if (i < v.arr.size() && v.arr[i].kind != JVal::Null) {
            n->left = new TreeNode(j_int(v.arr[i]));
            q.push(n->left);
        }
        i++;
        if (i < v.arr.size() && v.arr[i].kind != JVal::Null) {
            n->right = new TreeNode(j_int(v.arr[i]));
            q.push(n->right);
        }
        i++;
    }
    return root;
}
static inline char* j_cstr(const JVal& v) {
    string s = j_str(v);
    char* p = (char*)malloc(s.size() + 1);
    if (!p) throw runtime_error("malloc failed");
    memcpy(p, s.data(), s.size());
    p[s.size()] = '\0';
    return p;
}
static inline char** j_cstr_arr(const JVal& v, int& out_n) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<string>");
    out_n = (int)v.arr.size();
    char** arr = (char**)malloc(sizeof(char*) * (out_n > 0 ? out_n : 1));
    if (!arr) throw runtime_error("malloc failed");
    for (int i = 0; i < out_n; i++) arr[i] = j_cstr(v.arr[i]);
    return arr;
}
static inline int* j_int_arr(const JVal& v, int& out_n) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<int>");
    out_n = (int)v.arr.size();
    int* arr = (int*)malloc(sizeof(int) * (out_n > 0 ? out_n : 1));
    if (!arr) throw runtime_error("malloc failed");
    for (int i = 0; i < out_n; i++) arr[i] = j_int(v.arr[i]);
    return arr;
}
static inline int** j_int_matrix(const JVal& v, int& out_rows, int*& out_cols) {
    if (v.kind != JVal::Arr) throw runtime_error("expected 2D array<int>");
    out_rows = (int)v.arr.size();
    int** mat = (int**)malloc(sizeof(int*) * (out_rows > 0 ? out_rows : 1));
    out_cols = (int*)malloc(sizeof(int) * (out_rows > 0 ? out_rows : 1));
    if (!mat || !out_cols) throw runtime_error("malloc failed");
    for (int i = 0; i < out_rows; i++) {
        int c = 0;
        mat[i] = j_int_arr(v.arr[i], c);
        out_cols[i] = c;
    }
    return mat;
}
"""


MULTI_OUTPUT_PROBLEMS = {26, 27, 80}
MULTI_OUTPUT_CHAR_PROBLEMS = {443}

TYPE_CONVERTER = {
    "int": ("int", "j_int"),
    "uint32_t": ("uint32_t", "j_u32"),
    "long long": ("long long", "j_ll"),
    "long": ("long long", "j_ll"),
    "double": ("double", "j_double"),
    "bool": ("bool", "j_bool"),
    "string": ("string", "j_str"),
    "vector<int>": ("vector<int>", "j_vi"),
    "vector<char>": ("vector<char>", "j_vc"),
    "vector<double>": ("vector<double>", "j_vd"),
    "vector<string>": ("vector<string>", "j_vs"),
    "vector<vector<int>>": ("vector<vector<int>>", "j_vvi"),
    "vector<vector<string>>": ("vector<vector<string>>", "j_vvs"),
    "vector<vector<char>>": ("vector<vector<char>>", "j_vvc"),
    "ListNode*": ("ListNode*", "j_list"),
    "vector<ListNode*>": ("vector<ListNode*>", "j_vlist"),
    "TreeNode*": ("TreeNode*", "j_tree"),
}


def input_param_count(spec: SolutionSpec) -> int:
    return sum(1 for p in spec.params if not p.is_out_size and not p.is_out_col_sizes)


def effective_cmp_type(spec: SolutionSpec) -> str:
    if spec.special_kind == "next_right_tree":
        return "next_right_tree"
    if spec.special_kind == "clone_graph":
        return "vector<vector<int>>"
    if spec.special_kind == "random_list":
        return "vector<vector<int>>"
    if spec.special_kind == "cycle_bool":
        return "bool"
    if spec.special_kind == "cycle_entry":
        return "int"
    if spec.special_kind == "intersect_lists":
        return "nullable_int"
    if spec.special_kind == "lca_tree":
        return "nullable_int"
    if spec.special_kind == "delete_list_node":
        return "ListNode*"
    if spec.special_kind == "first_bad_version":
        return "int"
    if spec.special_kind in ("oop_146", "oop_155", "oop_173", "oop_208", "oop_211", "oop_225", "oop_232", "oop_284"):
        return "oop_results"
    if spec.special_kind == "oop_295":
        return "vector<double>"
    if spec.special_kind == "oop_297":
        return "TreeNode*"
    if spec.special_kind in ("guess_number", "random_list_node", "random_pick_index"):
        return "int"
    if spec.special_kind in ("shuffle_array", "oop_303", "oop_304", "oop_341"):
        return "vector<int>"
    if spec.special_kind == "mini_parser":
        return "nested_int"
    if spec.special_kind in ("oop_307", "oop_380", "oop_381"):
        return "oop_results"
    if spec.special_kind == "oop_352":
        return "vector<vector<int>>"
    if spec.special_kind == "oop_355":
        return "oop_results_nested"
    if spec.prob_id in MULTI_OUTPUT_CHAR_PROBLEMS:
        return "multi_k_chars"
    if spec.special_kind == "quad_tree":
        return "quad_tree"
    if spec.special_kind == "nary_level_order":
        return "vector<vector<int>>"
    if spec.special_kind in ("multilevel_dll", "rand_rects"):
        return "vector<int>"
    if spec.special_kind == "rand10":
        return "int"
    if spec.special_kind == "rand_circle":
        return "vector<double>"
    if spec.special_kind == "rand_flip_matrix":
        return "oop_results_nested"
    if spec.special_kind == "oop_432":
        return "oop_results_str"
    if spec.special_kind == "oop_449":
        return "TreeNode*"
    if spec.special_kind == "oop_460":
        return "oop_results"
    if spec.special_kind in ("rand_weight", "nary_max_depth"):
        return "int"
    if spec.special_kind == "quad_tree_or":
        return "quad_tree"
    if spec.special_kind in ("nary_preorder", "nary_postorder"):
        return "vector<int>"
    if spec.special_kind in (
        "oop_622", "oop_622_c", "oop_641", "oop_676", "oop_677",
        "oop_703", "oop_705", "oop_706", "oop_707", "oop_710",
        "oop_715", "oop_729", "oop_731", "oop_732",
        "oop_855", "oop_895", "oop_900",
        "oop_901", "oop_911", "oop_933", "oop_1032", "oop_1146",
        "oop_1157", "oop_1172", "oop_1206", "oop_1261", "oop_1352",
        "oop_1381", "oop_1476", "oop_1483",
        "oop_1603", "oop_1622",
    ):
        return "oop_results"
    if spec.special_kind == "oop_919":
        return "oop_results_nested"
    if spec.special_kind == "oop_981":
        return "oop_results_str"
    if spec.special_kind == "mountain_array":
        return "int"
    if spec.special_kind in ("oop_1115", "oop_1116", "oop_1117"):
        return "string"
    if spec.special_kind == "can_make_pali":
        return "vector<bool>"
    if spec.special_kind == "oop_1195":
        return "vector<string>"
    if spec.special_kind in ("oop_1226", "custom_function"):
        return "vector<vector<int>>"
    if spec.special_kind == "oop_1286":
        return "oop_results_mixed"
    if spec.special_kind == "sum_even_grandparent":
        return "int"
    if spec.special_kind == "oop_1348":
        return "oop_results_nested"
    if spec.special_kind in ("max_students", "days_between_dates"):
        return "int"
    if spec.special_kind == "oop_1357":
        return "vector<double>"
    if spec.special_kind == "cloned_tree_target":
        return "nullable_int"
    if spec.special_kind == "oop_1396":
        return "oop_results_float"
    if spec.special_kind == "oop_1472":
        return "oop_results_str"
    if spec.special_kind in ("min_time_apples", "min_semesters"):
        return "int"
    if spec.special_kind == "reformat_date":
        return "string"
    if spec.special_kind == "service_centre":
        return "double"
    if spec.special_kind == "is_printable":
        return "bool"
    if spec.special_kind == "oop_1600":
        return "oop_results_str_nested"
    if spec.special_kind == "visible_points":
        return "int"
    if spec.special_kind == "guess_word":
        return "vector<string>"
    if spec.special_kind == "distance_k_tree":
        return "vector<int>"
    if spec.special_kind == "all_possible_fbt":
        return "vector<TreeNode*>"
    if spec.special_kind == "split_list_parts":
        return "vector<vector<int>>"
    if spec.special_kind == "next_greatest_letter":
        return "char"
    if spec.special_kind == "prime_set_bits":
        return "int"
    if spec.special_kind == "shortest_to_char":
        return "vector<int>"
    if spec.special_kind == "employee_imp":
        return "int"
    if spec.prob_id in MULTI_OUTPUT_PROBLEMS:
        return "multi_k_nums"
    if spec.ret_type == "void":
        return spec.params[spec.in_place_idx].norm_type
    if spec.lang == "c" and spec.ret_type == "int*":
        return "vector<int>"
    if spec.lang == "c" and spec.ret_type == "int**":
        return "vector<vector<int>>"
    return spec.ret_type


NESTED_INTEGER_HDR = r"""
class NestedInteger {
    bool is_int_ = false;
    int val_ = 0;
    vector<NestedInteger> list_;
public:
    NestedInteger() : is_int_(false) {}
    NestedInteger(int value) : is_int_(true), val_(value) {}
    bool isInteger() const { return is_int_; }
    int getInteger() const { return val_; }
    void setInteger(int value) { is_int_ = true; val_ = value; list_.clear(); }
    void add(const NestedInteger& ni) { is_int_ = false; list_.push_back(ni); }
    const vector<NestedInteger>& getList() const { return list_; }
};
static inline NestedInteger j_ni(const JVal& v) {
    if (v.kind == JVal::Num) return NestedInteger(j_int(v));
    if (v.kind == JVal::Arr) {
        NestedInteger ni;
        for (const auto& x : v.arr) ni.add(j_ni(x));
        return ni;
    }
    throw runtime_error("expected int or array for NestedInteger");
}
static inline vector<NestedInteger> j_vni(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<NestedInteger>");
    vector<NestedInteger> r;
    r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(j_ni(x));
    return r;
}
static inline string to_json_ni(const NestedInteger& ni) {
    if (ni.isInteger()) return to_string(ni.getInteger());
    string o = "[";
    const auto& lst = ni.getList();
    for (size_t i = 0; i < lst.size(); i++) { if (i) o += ","; o += to_json_ni(lst[i]); }
    return o + "]";
}
"""


def special_header_and_invoke(spec: SolutionSpec) -> tuple[str, str]:
    sk = spec.special_kind
    if sk == "next_right_tree":
        hdr = r"""
struct Node {
    int val;
    Node* left;
    Node* right;
    Node* next;
    Node() : val(0), left(nullptr), right(nullptr), next(nullptr) {}
    Node(int _val) : val(_val), left(nullptr), right(nullptr), next(nullptr) {}
    Node(int _val, Node* _left, Node* _right, Node* _next) : val(_val), left(_left), right(_right), next(_next) {}
};
static inline Node* j_next_tree(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected level-order array");
    if (v.arr.empty() || v.arr[0].kind == JVal::Null) return nullptr;
    Node* root = new Node(j_int(v.arr[0]));
    queue<Node*> q; q.push(root);
    size_t i = 1;
    while (!q.empty() && i < v.arr.size()) {
        Node* n = q.front(); q.pop();
        if (i < v.arr.size() && v.arr[i].kind != JVal::Null) { n->left = new Node(j_int(v.arr[i])); q.push(n->left); }
        i++;
        if (i < v.arr.size() && v.arr[i].kind != JVal::Null) { n->right = new Node(j_int(v.arr[i])); q.push(n->right); }
        i++;
    }
    return root;
}
static inline string serialize_next_tree(Node* root) {
    if (!root) return "[]";
    vector<string> out;
    unordered_set<Node*> seen;
    Node* levelStart = root;
    while (levelStart) {
        Node* nextLevel = nullptr;
        for (Node* cur = levelStart; cur; cur = cur->next) {
            if (!seen.insert(cur).second) throw runtime_error("cycle in next pointers");
            out.push_back(to_string(cur->val));
            if (!nextLevel) nextLevel = cur->left ? cur->left : cur->right;
        }
        out.push_back("\"#\"");
        levelStart = nextLevel;
    }
    string s = "[";
    for (size_t i = 0; i < out.size(); i++) { if (i) s += ","; s += out[i]; }
    return s + "]";
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            Solution sol;
            Node* root = j_next_tree(checked_arg(tc, 0));
            Node* res = sol.connect(root);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << serialize_next_tree(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "clone_graph":
        hdr = r"""
struct Node {
    int val;
    vector<Node*> neighbors;
    Node() : val(0), neighbors() {}
    Node(int _val) : val(_val), neighbors() {}
    Node(int _val, vector<Node*> _neighbors) : val(_val), neighbors(_neighbors) {}
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<vector<int>> adj = j_vvi(checked_arg(tc, 0));
            Solution sol;
            string out_j = "[]";
            if (!adj.empty()) {
                vector<Node*> orig(adj.size() + 1, nullptr);
                unordered_set<Node*> orig_set;
                for (size_t i = 1; i <= adj.size(); i++) { orig[i] = new Node((int)i); orig_set.insert(orig[i]); }
                for (size_t i = 1; i <= adj.size(); i++) {
                    for (int nb : adj[i - 1]) orig[i]->neighbors.push_back(orig[nb]);
                }
                Node* cloned = sol.cloneGraph(orig[1]);
                if (!cloned) throw runtime_error("cloneGraph returned null for non-empty graph");
                unordered_map<int, Node*> byVal;
                queue<Node*> q;
                q.push(cloned);
                while (!q.empty()) {
                    Node* u = q.front(); q.pop();
                    if (orig_set.count(u)) throw runtime_error("cloneGraph reused original Node pointer");
                    if (byVal.count(u->val)) continue;
                    byVal[u->val] = u;
                    for (Node* nb : u->neighbors) if (!byVal.count(nb->val)) q.push(nb);
                }
                vector<vector<int>> res(adj.size());
                for (size_t i = 1; i <= adj.size(); i++) {
                    if (!byVal.count((int)i)) throw runtime_error("cloned graph missing node");
                    for (Node* nb : byVal[(int)i]->neighbors) res[i - 1].push_back(nb->val);
                }
                out_j = to_json(res);
            } else {
                if (sol.cloneGraph(nullptr) != nullptr) throw runtime_error("expected nullptr for empty graph");
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "random_list":
        hdr = r"""
struct Node {
    int val;
    Node* next;
    Node* random;
    Node(int _val) : val(_val), next(nullptr), random(nullptr) {}
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> vals = j_vi(checked_arg(tc, 0));
            vector<int> rands = j_vi(checked_arg(tc, 1));
            if (vals.size() != rands.size()) throw runtime_error("values/randoms size mismatch");
            vector<Node*> orig;
            unordered_set<Node*> orig_set;
            for (int v : vals) { Node* n = new Node(v); orig.push_back(n); orig_set.insert(n); }
            for (size_t i = 0; i < orig.size(); i++) {
                if (i + 1 < orig.size()) orig[i]->next = orig[i + 1];
                if (rands[i] >= 0) orig[i]->random = orig[rands[i]];
            }
            Solution sol;
            Node* copied = sol.copyRandomList(orig.empty() ? nullptr : orig[0]);
            vector<Node*> cnodes;
            unordered_map<Node*, int> cidx;
            for (Node* p = copied; p; p = p->next) {
                if (orig_set.count(p)) throw runtime_error("copyRandomList reused original Node pointer");
                if (cidx.count(p)) throw runtime_error("cycle in copied list");
                cidx[p] = (int)cnodes.size();
                cnodes.push_back(p);
            }
            vector<vector<int>> out;
            for (Node* p : cnodes) {
                int r = p->random ? (cidx.count(p->random) ? cidx[p->random] : -2) : -1;
                if (r == -2) throw runtime_error("random pointer outside copied list");
                out.push_back({p->val, r});
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk in ("cycle_bool", "cycle_entry"):
        stmt = (
            "bool ans = sol.hasCycle(head); string out_j = to_json(ans);"
            if sk == "cycle_bool"
            else "ListNode* entry = sol.detectCycle(head); int ans = entry ? (idxMap.count(entry) ? idxMap[entry] : -2) : -1; if (ans == -2) throw runtime_error(\"returned foreign pointer\"); string out_j = to_json(ans);"
        )
        inv = f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> vals = j_vi(checked_arg(tc, 0));
            int pos = j_int(checked_arg(tc, 1));
            vector<ListNode*> nodes;
            unordered_map<ListNode*, int> idxMap;
            for (size_t i = 0; i < vals.size(); i++) {{
                ListNode* n = new ListNode(vals[i]);
                nodes.push_back(n);
                idxMap[n] = (int)i;
            }}
            for (size_t i = 0; i + 1 < nodes.size(); i++) nodes[i]->next = nodes[i + 1];
            if (!nodes.empty() && pos >= 0 && pos < (int)nodes.size()) nodes.back()->next = nodes[pos];
            ListNode* head = nodes.empty() ? nullptr : nodes[0];
            Solution sol;
            {stmt}
            if (ti) cout << ",";
            cout << "{{\\"ok\\":true,\\"value\\":" << out_j << "}}";
        }} catch (const exception& ex) {{
            if (ti) cout << ",";
            cout << "{{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}}";
        }}
"""
        return "", inv

    if sk == "intersect_lists":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            vector<int> pA = j_vi(checked_arg(tc, 0));
            vector<int> pB = j_vi(checked_arg(tc, 1));
            vector<int> sh = j_vi(checked_arg(tc, 2));
            ListNode dA(0), *tA = &dA;
            for (int v : pA) { tA->next = new ListNode(v); tA = tA->next; }
            ListNode dB(0), *tB = &dB;
            for (int v : pB) { tB->next = new ListNode(v); tB = tB->next; }
            ListNode dS(0), *tS = &dS;
            for (int v : sh) { tS->next = new ListNode(v); tS = tS->next; }
            tA->next = dS.next;
            tB->next = dS.next;
            Solution sol;
            ListNode* hit = sol.getIntersectionNode(dA.next, dB.next);
            if (hit != dS.next) throw runtime_error("returned pointer mismatch vs shared head");
            string out_j = hit ? to_string(hit->val) : "null";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_146":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int cap = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            LRUCache cache(cap);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "put") { cache.put(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "get") { out_j += to_string(cache.get(j_int(op.arr[1]))); }
                else throw runtime_error("unknown LRUCache op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_155":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MinStack st;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { st.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") { st.pop(); out_j += "null"; }
                else if (name == "top") { out_j += to_string(st.top()); }
                else if (name == "getMin") { out_j += to_string(st.getMin()); }
                else throw runtime_error("unknown MinStack op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_173":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            BSTIterator it(root);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                string name = j_str(ops.arr[i]);
                if (name == "next") out_j += to_string(it.next());
                else if (name == "hasNext") out_j += (it.hasNext() ? "true" : "false");
                else throw runtime_error("unknown BSTIterator op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "lca_tree":
        hdr = r"""
static inline TreeNode* find_tree_node_val(TreeNode* root, int target) {
    if (!root) return nullptr;
    if (root->val == target) return root;
    TreeNode* l = find_tree_node_val(root->left, target);
    if (l) return l;
    return find_tree_node_val(root->right, target);
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            int pVal = j_int(checked_arg(tc, 1));
            int qVal = j_int(checked_arg(tc, 2));
            TreeNode* pNode = find_tree_node_val(root, pVal);
            TreeNode* qNode = find_tree_node_val(root, qVal);
            if (!pNode || !qNode) throw runtime_error("LCA target node not found in tree");
            Solution sol;
            TreeNode* res = sol.lowestCommonAncestor(root, pNode, qNode);
            string out_j = res ? to_string(res->val) : "null";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "delete_list_node":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            ListNode* head = j_list(checked_arg(tc, 0));
            int targetVal = j_int(checked_arg(tc, 1));
            ListNode* target = head;
            while (target && target->val != targetVal) target = target->next;
            if (!target) throw runtime_error("deleteNode target value not found");
            if (!target->next) throw runtime_error("deleteNode target cannot be tail node");
            Solution sol;
            sol.deleteNode(target);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(head) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "first_bad_version":
        hdr = r"""
static int g_first_bad_version = 1;
static bool isBadVersion(int version) { return version >= g_first_bad_version; }
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            int bad = j_int(checked_arg(tc, 1));
            g_first_bad_version = bad;
            Solution sol;
            int res = sol.firstBadVersion(n);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_208":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            Trie trie;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "insert") { trie.insert(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "search") { out_j += (trie.search(j_str(op.arr[1])) ? "true" : "false"); }
                else if (name == "startsWith") { out_j += (trie.startsWith(j_str(op.arr[1])) ? "true" : "false"); }
                else throw runtime_error("unknown Trie op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_211":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            WordDictionary wd;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "addWord") { wd.addWord(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "search") { out_j += (wd.search(j_str(op.arr[1])) ? "true" : "false"); }
                else throw runtime_error("unknown WordDictionary op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_225":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyStack st;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { st.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") { out_j += to_string(st.pop()); }
                else if (name == "top") { out_j += to_string(st.top()); }
                else if (name == "empty") { out_j += (st.empty() ? "true" : "false"); }
                else throw runtime_error("unknown MyStack op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_232":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyQueue q;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { q.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") { out_j += to_string(q.pop()); }
                else if (name == "peek") { out_j += to_string(q.peek()); }
                else if (name == "empty") { out_j += (q.empty() ? "true" : "false"); }
                else throw runtime_error("unknown MyQueue op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_284":
        hdr = r"""
class Iterator {
    vector<int> data_;
    size_t idx_ = 0;
public:
    Iterator(const vector<int>& nums) : data_(nums) {}
    Iterator(const Iterator& iter) = default;
    virtual ~Iterator() = default;
    int next() { return data_[idx_++]; }
    bool hasNext() const { return idx_ < data_.size(); }
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> nums = j_vi(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            PeekingIterator it(nums);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                string name = j_str(ops.arr[i]);
                if (name == "peek") out_j += to_string(it.peek());
                else if (name == "next") out_j += to_string(it.next());
                else if (name == "hasNext") out_j += (it.hasNext() ? "true" : "false");
                else throw runtime_error("unknown PeekingIterator op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_295":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<int> stream = j_vi(checked_arg(tc, 0));
            MedianFinder mf;
            vector<double> meds;
            meds.reserve(stream.size());
            for (int x : stream) {
                mf.addNum(x);
                meds.push_back(mf.findMedian());
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(meds) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_297":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            Codec codec;
            string ser = codec.serialize(root);
            TreeNode* back = codec.deserialize(ser);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(back) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "guess_number":
        hdr = r"""
static int g_guess_pick = 1;
static int guess(int num) { return num > g_guess_pick ? -1 : (num < g_guess_pick ? 1 : 0); }
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            int pick = j_int(checked_arg(tc, 1));
            g_guess_pick = pick;
            Solution sol;
            int res = sol.guessNumber(n);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "random_list_node":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            ListNode* h = j_list(checked_arg(tc, 0));
            (void)j_int(checked_arg(tc, 1));
            Solution sol(h);
            int res = sol.getRandom();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "shuffle_array":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> nums = j_vi(checked_arg(tc, 0));
            (void)j_int(checked_arg(tc, 1));
            vector<int> orig = nums;
            Solution sol(nums);
            vector<int> shuf = sol.shuffle();
            vector<int> rst = sol.reset();
            if (rst != orig) throw runtime_error("reset() did not restore original array");
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(shuf) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "mini_parser":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            string s = j_str(checked_arg(tc, 0));
            Solution sol;
            NestedInteger res = sol.deserialize(s);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json_ni(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return NESTED_INTEGER_HDR, inv

    if sk == "random_pick_index":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            vector<int> nums = j_vi(checked_arg(tc, 0));
            int target = j_int(checked_arg(tc, 1));
            (void)j_int(checked_arg(tc, 2));
            Solution sol(nums);
            int res = sol.pick(target);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_303":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> nums = j_vi(checked_arg(tc, 0));
            vector<vector<int>> queries = j_vvi(checked_arg(tc, 1));
            NumArray na(nums);
            vector<int> out;
            out.reserve(queries.size());
            for (const auto& q : queries) {
                if (q.size() != 2) throw runtime_error("expected [left, right] query");
                out.push_back(na.sumRange(q[0], q[1]));
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_304":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<vector<int>> mat = j_vvi(checked_arg(tc, 0));
            vector<vector<int>> queries = j_vvi(checked_arg(tc, 1));
            NumMatrix nm(mat);
            vector<int> out;
            out.reserve(queries.size());
            for (const auto& q : queries) {
                if (q.size() != 4) throw runtime_error("expected [r1, c1, r2, c2] query");
                out.push_back(nm.sumRegion(q[0], q[1], q[2], q[3]));
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_307":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> nums = j_vi(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            NumArray na(nums);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "sumRange") { out_j += to_string(na.sumRange(j_int(op.arr[1]), j_int(op.arr[2]))); }
                else if (name == "update") { na.update(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else throw runtime_error("unknown NumArray op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_341":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<NestedInteger> v = j_vni(checked_arg(tc, 0));
            NestedIterator it(v);
            vector<int> out;
            while (it.hasNext()) out.push_back(it.next());
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return NESTED_INTEGER_HDR, inv

    if sk == "oop_352":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<int> stream = j_vi(checked_arg(tc, 0));
            SummaryRanges sr;
            for (int x : stream) sr.addNum(x);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(sr.getIntervals()) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_355":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            Twitter tw;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "post") { tw.postTweet(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "feed") { out_j += to_json(tw.getNewsFeed(j_int(op.arr[1]))); }
                else if (name == "follow") { tw.follow(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "unfollow") { tw.unfollow(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else throw runtime_error("unknown Twitter op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk in ("oop_380", "oop_381"):
        cls = "RandomizedSet" if sk == "oop_380" else "RandomizedCollection"
        inv = f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            (void)j_int(checked_arg(tc, 1));
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            {cls} obj;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {{
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "insert") {{ out_j += (obj.insert(j_int(op.arr[1])) ? "true" : "false"); }}
                else if (name == "remove") {{ out_j += (obj.remove(j_int(op.arr[1])) ? "true" : "false"); }}
                else if (name == "getRandom") {{ out_j += to_string(obj.getRandom()); }}
                else throw runtime_error("unknown {cls} op: " + name);
            }}
            out_j += "]";
            if (ti) cout << ",";
            cout << "{{\\"ok\\":true,\\"value\\":" << out_j << "}}";
        }} catch (const exception& ex) {{
            if (ti) cout << ",";
            cout << "{{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}}";
        }}
"""
        return "", inv

    if sk == "quad_tree":
        hdr = r"""
class Node {
public:
    bool val;
    bool isLeaf;
    Node* topLeft;
    Node* topRight;
    Node* bottomLeft;
    Node* bottomRight;
    Node() : val(false), isLeaf(false), topLeft(nullptr), topRight(nullptr), bottomLeft(nullptr), bottomRight(nullptr) {}
    Node(bool _val, bool _isLeaf) : val(_val), isLeaf(_isLeaf), topLeft(nullptr), topRight(nullptr), bottomLeft(nullptr), bottomRight(nullptr) {}
    Node(bool _val, bool _isLeaf, Node* _tl, Node* _tr, Node* _bl, Node* _br)
        : val(_val), isLeaf(_isLeaf), topLeft(_tl), topRight(_tr), bottomLeft(_bl), bottomRight(_br) {}
};
static inline string to_json_quad(Node* root) {
    if (!root) return "[]";
    unordered_set<Node*> seen;
    vector<string> vals;
    queue<Node*> q;
    q.push(root);
    while (!q.empty()) {
        Node* n = q.front(); q.pop();
        if (!n) { vals.push_back("null"); continue; }
        if (!seen.insert(n).second) throw runtime_error("cycle in quad tree");
        if (seen.size() > 10000) throw runtime_error("quad tree too large");
        vals.push_back(string("[") + (n->isLeaf ? "1" : "0") + "," + (n->val ? "1" : "0") + "]");
        q.push(n->topLeft);
        q.push(n->topRight);
        q.push(n->bottomLeft);
        q.push(n->bottomRight);
    }
    while (!vals.empty() && vals.back() == "null") vals.pop_back();
    string o = "[";
    for (size_t i = 0; i < vals.size(); i++) { if (i) o += ","; o += vals[i]; }
    return o + "]";
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<vector<int>> grid = j_vvi(checked_arg(tc, 0));
            Solution sol;
            Node* res = sol.construct(grid);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json_quad(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "nary_level_order":
        hdr = r"""
class Node {
public:
    int val;
    vector<Node*> children;
    Node() : val(0) {}
    Node(int _val) : val(_val) {}
    Node(int _val, vector<Node*> _children) : val(_val), children(_children) {}
};
static inline Node* j_nary_tree(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array for N-ary tree");
    if (v.arr.empty() || v.arr[0].kind == JVal::Null) return nullptr;
    Node* root = new Node(j_int(v.arr[0]));
    queue<Node*> q;
    q.push(root);
    size_t i = 1;
    if (i < v.arr.size() && v.arr[i].kind == JVal::Null) i++;
    while (!q.empty() && i < v.arr.size()) {
        Node* cur = q.front(); q.pop();
        while (i < v.arr.size() && v.arr[i].kind != JVal::Null) {
            Node* child = new Node(j_int(v.arr[i++]));
            cur->children.push_back(child);
            q.push(child);
        }
        if (i < v.arr.size() && v.arr[i].kind == JVal::Null) i++;
    }
    return root;
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            Node* root = j_nary_tree(checked_arg(tc, 0));
            Solution sol;
            vector<vector<int>> res = sol.levelOrder(root);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "multilevel_dll":
        hdr = r"""
class Node {
public:
    int val;
    Node* prev = nullptr;
    Node* next = nullptr;
    Node* child = nullptr;
    Node(int _val) : val(_val) {}
};
static inline Node* j_mdll(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array for multilevel DLL");
    Node dummy(0);
    Node* tail = &dummy;
    for (const auto& x : v.arr) {
        if (x.kind == JVal::Arr) {
            if (tail == &dummy) throw runtime_error("child list without preceding node");
            tail->child = j_mdll(x);
        } else {
            Node* n = new Node(j_int(x));
            tail->next = n;
            if (tail != &dummy) n->prev = tail;
            tail = n;
        }
    }
    if (dummy.next) dummy.next->prev = nullptr;
    return dummy.next;
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            Node* head = j_mdll(checked_arg(tc, 0));
            Solution sol;
            Node* flat = sol.flatten(head);
            vector<int> vals;
            unordered_set<Node*> seen;
            Node* prev = nullptr;
            for (Node* p = flat; p; p = p->next) {
                if (!seen.insert(p).second) throw runtime_error("cycle in flattened DLL");
                if (seen.size() > 10000) throw runtime_error("flattened DLL exceeds 10000 nodes");
                if (p->child != nullptr) throw runtime_error("flattened DLL node still has child");
                if (p->prev != prev) throw runtime_error("flattened DLL prev pointer mismatch");
                vals.push_back(p->val);
                prev = p;
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(vals) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "rand10":
        hdr = r"""
static vector<int> g_rand7_draws;
static size_t g_rand7_pos = 0;
static int rand7() {
    if (g_rand7_pos >= g_rand7_draws.size()) throw runtime_error("rand7 draw tape exhausted");
    return g_rand7_draws[g_rand7_pos++];
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            g_rand7_draws = j_vi(checked_arg(tc, 0));
            g_rand7_pos = 0;
            Solution sol;
            int res = sol.rand10();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "rand_circle":
        hdr = r"""
#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 5) throw runtime_error("arity mismatch");
            double radius = j_double(checked_arg(tc, 0));
            double xc = j_double(checked_arg(tc, 1));
            double yc = j_double(checked_arg(tc, 2));
            (void)j_double(checked_arg(tc, 3));
            (void)j_double(checked_arg(tc, 4));
            Solution sol(radius, xc, yc);
            vector<double> pt = sol.randPoint();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(pt) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "rand_rects":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<vector<int>> rects = j_vvi(checked_arg(tc, 0));
            (void)checked_arg(tc, 1);
            Solution sol(rects);
            vector<int> pt = sol.pick();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(pt) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "rand_flip_matrix":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int m = j_int(checked_arg(tc, 0));
            int n = j_int(checked_arg(tc, 1));
            vector<int> draws = j_vi(checked_arg(tc, 2));
            Solution sol(m, n);
            string out_j = "[";
            for (size_t i = 0; i < draws.size(); i++) {
                if (i) out_j += ",";
                if (draws[i] == -1) {
                    sol.reset();
                    out_j += "null";
                } else {
                    out_j += to_json(sol.flip());
                }
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_432":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            AllOne ao;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "inc") { ao.inc(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "dec") { ao.dec(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "max") { out_j += j_escape(ao.getMaxKey()); }
                else if (name == "min") { out_j += j_escape(ao.getMinKey()); }
                else throw runtime_error("unknown AllOne op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_449":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            Codec codec;
            string ser = codec.serialize(root);
            TreeNode* back = codec.deserialize(ser);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(back) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_460":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int cap = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            LFUCache cache(cap);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "put") { cache.put(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "get") { out_j += to_string(cache.get(j_int(op.arr[1]))); }
                else throw runtime_error("unknown LFUCache op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "rand_weight":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> w = j_vi(checked_arg(tc, 0));
            (void)j_int(checked_arg(tc, 1));
            Solution sol(w);
            int res = sol.pickIndex();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "quad_tree_or":
        hdr = r"""
class Node {
public:
    bool val;
    bool isLeaf;
    Node* topLeft;
    Node* topRight;
    Node* bottomLeft;
    Node* bottomRight;
    Node() : val(false), isLeaf(false), topLeft(nullptr), topRight(nullptr), bottomLeft(nullptr), bottomRight(nullptr) {}
    Node(bool _val, bool _isLeaf) : val(_val), isLeaf(_isLeaf), topLeft(nullptr), topRight(nullptr), bottomLeft(nullptr), bottomRight(nullptr) {}
    Node(bool _val, bool _isLeaf, Node* _tl, Node* _tr, Node* _bl, Node* _br)
        : val(_val), isLeaf(_isLeaf), topLeft(_tl), topRight(_tr), bottomLeft(_bl), bottomRight(_br) {}
};
static inline Node* build_quad(const vector<vector<int>>& g, int x, int y, int n) {
    if (n == 1) return new Node(g[x][y] != 0, true);
    int h = n / 2;
    Node* tl = build_quad(g, x, y, h);
    Node* tr = build_quad(g, x, y + h, h);
    Node* bl = build_quad(g, x + h, y, h);
    Node* br = build_quad(g, x + h, y + h, h);
    if (tl->isLeaf && tr->isLeaf && bl->isLeaf && br->isLeaf &&
        tl->val == tr->val && tl->val == bl->val && tl->val == br->val) {
        return new Node(tl->val, true);
    }
    return new Node(false, false, tl, tr, bl, br);
}
static inline string to_json_quad(Node* root) {
    if (!root) return "[]";
    unordered_set<Node*> seen;
    vector<string> vals;
    queue<Node*> q;
    q.push(root);
    while (!q.empty()) {
        Node* n = q.front(); q.pop();
        if (!n) { vals.push_back("null"); continue; }
        if (!seen.insert(n).second) throw runtime_error("cycle in quad tree");
        if (seen.size() > 10000) throw runtime_error("quad tree too large");
        vals.push_back(string("[") + (n->isLeaf ? "1" : "0") + "," + (n->val ? "1" : "0") + "]");
        q.push(n->topLeft);
        q.push(n->topRight);
        q.push(n->bottomLeft);
        q.push(n->bottomRight);
    }
    while (!vals.empty() && vals.back() == "null") vals.pop_back();
    string o = "[";
    for (size_t i = 0; i < vals.size(); i++) { if (i) o += ","; o += vals[i]; }
    return o + "]";
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<vector<int>> g1 = j_vvi(checked_arg(tc, 0));
            vector<vector<int>> g2 = j_vvi(checked_arg(tc, 1));
            if (g1.empty() || g2.empty() || g1.size() != g2.size()) throw runtime_error("invalid quad grids");
            Node* q1 = build_quad(g1, 0, 0, (int)g1.size());
            Node* q2 = build_quad(g2, 0, 0, (int)g2.size());
            Solution sol;
            Node* res = sol.intersect(q1, q2);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json_quad(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "nary_max_depth":
        hdr = r"""
class Node {
public:
    int val;
    vector<Node*> children;
    Node() : val(0) {}
    Node(int _val) : val(_val) {}
    Node(int _val, vector<Node*> _children) : val(_val), children(_children) {}
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<int> parents = j_vi(checked_arg(tc, 0));
            vector<Node*> nodes;
            nodes.reserve(parents.size());
            for (size_t i = 0; i < parents.size(); i++) nodes.push_back(new Node((int)i));
            for (size_t i = 1; i < parents.size(); i++) {
                int p = parents[i];
                if (p < 0 || p >= (int)i) throw runtime_error("invalid parent index");
                nodes[p]->children.push_back(nodes[i]);
            }
            Solution sol;
            int res = sol.maxDepth(nodes.empty() ? nullptr : nodes[0]);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk in ("nary_preorder", "nary_postorder"):
        method = "preorder" if sk == "nary_preorder" else "postorder"
        hdr = r"""
class Node {
public:
    int val;
    vector<Node*> children;
    Node() : val(0) {}
    Node(int _val) : val(_val) {}
    Node(int _val, vector<Node*> _children) : val(_val), children(_children) {}
};
static inline Node* j_nary_tree(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array for N-ary tree");
    if (v.arr.empty() || v.arr[0].kind == JVal::Null) return nullptr;
    Node* root = new Node(j_int(v.arr[0]));
    queue<Node*> q;
    q.push(root);
    size_t i = 1;
    if (i < v.arr.size() && v.arr[i].kind == JVal::Null) i++;
    while (!q.empty() && i < v.arr.size()) {
        Node* cur = q.front(); q.pop();
        while (i < v.arr.size() && v.arr[i].kind != JVal::Null) {
            Node* child = new Node(j_int(v.arr[i++]));
            cur->children.push_back(child);
            q.push(child);
        }
        if (i < v.arr.size() && v.arr[i].kind == JVal::Null) i++;
    }
    return root;
}
"""
        inv = f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            Node* root = j_nary_tree(checked_arg(tc, 0));
            Solution sol;
            vector<int> res = sol.{method}(root);
            if (ti) cout << ",";
            cout << "{{\\"ok\\":true,\\"value\\":" << to_json(res) << "}}";
        }} catch (const exception& ex) {{
            if (ti) cout << ",";
            cout << "{{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}}";
        }}
"""
        return hdr, inv

    if sk == "oop_622":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int k = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyCircularQueue q(k);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "enQueue") out_j += (q.enQueue(j_int(op.arr[1])) ? "true" : "false");
                else if (name == "deQueue") out_j += (q.deQueue() ? "true" : "false");
                else if (name == "Front") out_j += to_string(q.Front());
                else if (name == "Rear") out_j += to_string(q.Rear());
                else if (name == "isEmpty") out_j += (q.isEmpty() ? "true" : "false");
                else if (name == "isFull") out_j += (q.isFull() ? "true" : "false");
                else throw runtime_error("unknown MyCircularQueue op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_622_c":
        hdr = r"""
extern "C" {
typedef struct MyCircularQueue MyCircularQueue;
MyCircularQueue* myCircularQueueCreate(int k);
bool myCircularQueueEnQueue(MyCircularQueue* obj, int value);
bool myCircularQueueDeQueue(MyCircularQueue* obj);
int myCircularQueueFront(MyCircularQueue* obj);
int myCircularQueueRear(MyCircularQueue* obj);
bool myCircularQueueIsEmpty(MyCircularQueue* obj);
bool myCircularQueueIsFull(MyCircularQueue* obj);
void myCircularQueueFree(MyCircularQueue* obj);
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int k = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyCircularQueue* q = myCircularQueueCreate(k);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "enQueue") out_j += (myCircularQueueEnQueue(q, j_int(op.arr[1])) ? "true" : "false");
                else if (name == "deQueue") out_j += (myCircularQueueDeQueue(q) ? "true" : "false");
                else if (name == "Front") out_j += to_string(myCircularQueueFront(q));
                else if (name == "Rear") out_j += to_string(myCircularQueueRear(q));
                else if (name == "isEmpty") out_j += (myCircularQueueIsEmpty(q) ? "true" : "false");
                else if (name == "isFull") out_j += (myCircularQueueIsFull(q) ? "true" : "false");
                else throw runtime_error("unknown MyCircularQueue op: " + name);
            }
            myCircularQueueFree(q);
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_641":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int k = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyCircularDeque dq(k);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "insertFront") out_j += (dq.insertFront(j_int(op.arr[1])) ? "true" : "false");
                else if (name == "insertLast") out_j += (dq.insertLast(j_int(op.arr[1])) ? "true" : "false");
                else if (name == "deleteFront") out_j += (dq.deleteFront() ? "true" : "false");
                else if (name == "deleteLast") out_j += (dq.deleteLast() ? "true" : "false");
                else if (name == "getFront") out_j += to_string(dq.getFront());
                else if (name == "getRear") out_j += to_string(dq.getRear());
                else if (name == "isEmpty") out_j += (dq.isEmpty() ? "true" : "false");
                else if (name == "isFull") out_j += (dq.isFull() ? "true" : "false");
                else throw runtime_error("unknown MyCircularDeque op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_676":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<string> dict = j_vs(checked_arg(tc, 0));
            vector<string> queries = j_vs(checked_arg(tc, 1));
            MagicDictionary md;
            md.buildDict(dict);
            string out_j = "[";
            for (size_t i = 0; i < queries.size(); i++) {
                if (i) out_j += ",";
                out_j += (md.search(queries[i]) ? "true" : "false");
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_677":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MapSum ms;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "insert") { ms.insert(j_str(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "sum") out_j += to_string(ms.sum(j_str(op.arr[1])));
                else throw runtime_error("unknown MapSum op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_703":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int k = j_int(checked_arg(tc, 0));
            vector<int> nums = j_vi(checked_arg(tc, 1));
            const JVal& ops = checked_arg(tc, 2);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            KthLargest kl(k, nums);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "add") out_j += to_string(kl.add(j_int(op.arr[1])));
                else throw runtime_error("unknown KthLargest op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_705":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyHashSet hs;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "add") { hs.add(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "remove") { hs.remove(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "contains") out_j += (hs.contains(j_int(op.arr[1])) ? "true" : "false");
                else throw runtime_error("unknown MyHashSet op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_706":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyHashMap hm;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "put") { hm.put(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "get") out_j += to_string(hm.get(j_int(op.arr[1])));
                else if (name == "remove") { hm.remove(j_int(op.arr[1])); out_j += "null"; }
                else throw runtime_error("unknown MyHashMap op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_707":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MyLinkedList ml;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "get") out_j += to_string(ml.get(j_int(op.arr[1])));
                else if (name == "addAtHead") { ml.addAtHead(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "addAtTail") { ml.addAtTail(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "addAtIndex") { ml.addAtIndex(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "deleteAtIndex") { ml.deleteAtIndex(j_int(op.arr[1])); out_j += "null"; }
                else throw runtime_error("unknown MyLinkedList op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_710":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            vector<int> bl = j_vi(checked_arg(tc, 1));
            const JVal& ops = checked_arg(tc, 2);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            srand(42);
            Solution sol(n, bl);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "pick") out_j += to_string(sol.pick());
                else throw runtime_error("unknown Solution(710) op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_715":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            RangeModule rm;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "addRange") { rm.addRange(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "removeRange") { rm.removeRange(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "queryRange") out_j += (rm.queryRange(j_int(op.arr[1]), j_int(op.arr[2])) ? "true" : "false");
                else throw runtime_error("unknown RangeModule op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk in ("oop_729", "oop_731", "oop_732"):
        cls = "MyCalendar" if sk == "oop_729" else ("MyCalendarTwo" if sk == "oop_731" else "MyCalendarThree")
        book_expr = (
            'to_string(cal.book(j_int(op.arr[1]), j_int(op.arr[2])))'
            if sk == "oop_732"
            else '(cal.book(j_int(op.arr[1]), j_int(op.arr[2])) ? "true" : "false")'
        )
        inv = f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            {cls} cal;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {{
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "book") out_j += {book_expr};
                else throw runtime_error("unknown {cls} op: " + name);
            }}
            out_j += "]";
            if (ti) cout << ",";
            cout << "{{\\"ok\\":true,\\"value\\":" << out_j << "}}";
        }} catch (const exception& ex) {{
            if (ti) cout << ",";
            cout << "{{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}}";
        }}
"""
        return "", inv

    if sk == "split_list_parts":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            ListNode* head = j_list(checked_arg(tc, 0));
            int k = j_int(checked_arg(tc, 1));
            Solution sol;
            vector<ListNode*> parts = sol.splitListToParts(head, k);
            string out_j = "[";
            for (size_t i = 0; i < parts.size(); i++) {
                if (i) out_j += ",";
                out_j += to_json(parts[i]);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "next_greatest_letter":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<char> letters = j_vc(checked_arg(tc, 0));
            string ts = j_str(checked_arg(tc, 1));
            if (ts.empty()) throw runtime_error("empty target char");
            Solution sol;
            char ans = sol.nextGreatestLetter(letters, ts[0]);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(ans) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "prime_set_bits":
        hdr = r"""
#ifdef _MSC_VER
#include <intrin.h>
static inline int __builtin_popcount(unsigned int x) { return (int)__popcnt(x); }
#endif
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int left = j_int(checked_arg(tc, 0));
            int right = j_int(checked_arg(tc, 1));
            Solution sol;
            int ans = sol.countPrimeSetBits(left, right);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(ans) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "shortest_to_char":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string s = j_str(checked_arg(tc, 0));
            string cs = j_str(checked_arg(tc, 1));
            if (cs.empty()) throw runtime_error("empty target char");
            Solution sol;
            vector<int> ans = sol.shortestToChar(s, cs[0]);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(ans) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "guess_word":
        hdr = r"""
class Master {
    string secret_;
public:
    vector<string> guesses;
    explicit Master(const string& secret) : secret_(secret) {}
    int guess(string word) {
        guesses.push_back(word);
        int matches = 0;
        for (size_t i = 0; i < min(word.size(), secret_.size()); ++i)
            if (word[i] == secret_[i]) ++matches;
        return matches;
    }
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string secret = j_str(checked_arg(tc, 0));
            vector<string> words = j_vs(checked_arg(tc, 1));
            Master master(secret);
            Solution sol;
            sol.findSecretWord(words, master);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(master.guesses) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_855":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            ExamRoom er(n);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "seat") out_j += to_string(er.seat());
                else if (name == "leave") { er.leave(j_int(op.arr[1])); out_j += "null"; }
                else throw runtime_error("unknown ExamRoom op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "distance_k_tree":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            int targetVal = j_int(checked_arg(tc, 1));
            int k = j_int(checked_arg(tc, 2));
            TreeNode* targetNode = nullptr;
            function<void(TreeNode*)> find_t = [&](TreeNode* node) {
                if (!node || targetNode) return;
                if (node->val == targetVal) { targetNode = node; return; }
                find_t(node->left);
                find_t(node->right);
            };
            find_t(root);
            if (!targetNode) throw runtime_error("target node not found");
            Solution sol;
            vector<int> ans = sol.distanceK(root, targetNode, k);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(ans) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_895":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            FreqStack fs;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { fs.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") out_j += to_string(fs.pop());
                else throw runtime_error("unknown FreqStack op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_900":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> enc = j_vi(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            RLEIterator it(enc);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "next") out_j += to_string(it.next(j_int(op.arr[1])));
                else throw runtime_error("unknown RLEIterator op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "all_possible_fbt":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            Solution sol;
            vector<TreeNode*> trees = sol.allPossibleFBT(n);
            auto ser_dag_tree = [](TreeNode* root) -> string {
                if (!root) return "[]";
                vector<string> out;
                queue<TreeNode*> q;
                q.push(root);
                while (!q.empty()) {
                    if (out.size() > 2000) throw runtime_error("tree serialization exceeded limit");
                    TreeNode* cur = q.front(); q.pop();
                    if (!cur) { out.push_back("null"); continue; }
                    out.push_back(to_string(cur->val));
                    q.push(cur->left);
                    q.push(cur->right);
                }
                while (!out.empty() && out.back() == "null") out.pop_back();
                string s = "[";
                for (size_t i = 0; i < out.size(); ++i) {
                    if (i) s += ",";
                    s += out[i];
                }
                s += "]";
                return s;
            };
            string out_j = "[";
            for (size_t i = 0; i < trees.size(); ++i) {
                if (i) out_j += ",";
                out_j += ser_dag_tree(trees[i]);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_901":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            StockSpanner ss;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "next") out_j += to_string(ss.next(j_int(op.arr[1])));
                else throw runtime_error("unknown StockSpanner op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_911":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            vector<int> persons = j_vi(checked_arg(tc, 0));
            vector<int> times = j_vi(checked_arg(tc, 1));
            const JVal& ops = checked_arg(tc, 2);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            TopVotedCandidate tvc(persons, times);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "q") out_j += to_string(tvc.q(j_int(op.arr[1])));
                else throw runtime_error("unknown TopVotedCandidate op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_919":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            CBTInserter cbt(root);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "insert") out_j += to_string(cbt.insert(j_int(op.arr[1])));
                else if (name == "get_root") out_j += to_json(cbt.get_root());
                else throw runtime_error("unknown CBTInserter op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_933":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            RecentCounter rc;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "ping") out_j += to_string(rc.ping(j_int(op.arr[1])));
                else throw runtime_error("unknown RecentCounter op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_981":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            TimeMap tm;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "set") { tm.set(j_str(op.arr[1]), j_str(op.arr[2]), j_int(op.arr[3])); out_j += "null"; }
                else if (name == "get") out_j += j_escape(tm.get(j_str(op.arr[1]), j_int(op.arr[2])));
                else throw runtime_error("unknown TimeMap op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1032":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<string> words = j_vs(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            StreamChecker sc(words);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "query") {
                    string s = j_str(op.arr[1]);
                    if (s.size() != 1) throw runtime_error("StreamChecker query expects 1 char");
                    out_j += sc.query(s[0]) ? "true" : "false";
                } else throw runtime_error("unknown StreamChecker op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "mountain_array":
        hdr = r"""
class MountainArray {
    vector<int> a_;
public:
    explicit MountainArray(vector<int> a) : a_(move(a)) {}
    int get(int index) { return a_.at(index); }
    int length() { return (int)a_.size(); }
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int target = j_int(checked_arg(tc, 0));
            MountainArray ma(j_vi(checked_arg(tc, 1)));
            Solution sol;
            int res = sol.findInMountainArray(target, ma);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1115":
        hdr = "#include <thread>\n#include <mutex>\n#include <condition_variable>\n#include <functional>\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            FooBar fb(n);
            string out;
            mutex om;
            thread t1([&]{ fb.foo([&]{ lock_guard<mutex> g(om); out += "foo"; }); });
            thread t2([&]{ fb.bar([&]{ lock_guard<mutex> g(om); out += "bar"; }); });
            t1.join(); t2.join();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1116":
        hdr = r"""#include <thread>
#include <mutex>
#include <condition_variable>
#include <functional>
struct sem_t {
    mutex mtx;
    condition_variable cv;
    int cnt = 0;
};
static inline int sem_init(sem_t* s, int, unsigned int value) {
    s->cnt = (int)value;
    return 0;
}
static inline int sem_wait(sem_t* s) {
    unique_lock<mutex> lk(s->mtx);
    s->cv.wait(lk, [&]{ return s->cnt > 0; });
    --s->cnt;
    return 0;
}
static inline int sem_post(sem_t* s) {
    { lock_guard<mutex> lk(s->mtx); ++s->cnt; }
    s->cv.notify_one();
    return 0;
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            ZeroEvenOdd zeo(n);
            string out;
            mutex om;
            auto pr = [&](int x){ lock_guard<mutex> g(om); out += to_string(x); };
            thread t1([&]{ zeo.zero(pr); });
            thread t2([&]{ zeo.even(pr); });
            thread t3([&]{ zeo.odd(pr); });
            t1.join(); t2.join(); t3.join();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1117":
        hdr = "#include <thread>\n#include <mutex>\n#include <condition_variable>\n#include <functional>\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            string water = j_str(checked_arg(tc, 0));
            H2O h2o;
            string out;
            mutex om;
            vector<thread> ts;
            ts.reserve(water.size());
            for (char c : water) {
                if (c == 'H') ts.emplace_back([&]{ h2o.hydrogen([&]{ lock_guard<mutex> g(om); out.push_back('H'); }); });
                else if (c == 'O') ts.emplace_back([&]{ h2o.oxygen([&]{ lock_guard<mutex> g(om); out.push_back('O'); }); });
                else throw runtime_error("unexpected char in H2O input");
            }
            for (auto& t : ts) t.join();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1146":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int length = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            SnapshotArray sa(length);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "set") { sa.set(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "snap") out_j += to_string(sa.snap());
                else if (name == "get") out_j += to_string(sa.get(j_int(op.arr[1]), j_int(op.arr[2])));
                else throw runtime_error("unknown SnapshotArray op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1157":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<int> arr = j_vi(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            MajorityChecker mc(arr);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "query") out_j += to_string(mc.query(j_int(op.arr[1]), j_int(op.arr[2]), j_int(op.arr[3])));
                else throw runtime_error("unknown MajorityChecker op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1172":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int capacity = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            DinnerPlates dp(capacity);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { dp.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") out_j += to_string(dp.pop());
                else if (name == "popAtStack") out_j += to_string(dp.popAtStack(j_int(op.arr[1])));
                else throw runtime_error("unknown DinnerPlates op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "can_make_pali":
        hdr = "#ifdef _MSC_VER\n#include <intrin.h>\nstatic inline int __builtin_popcount(unsigned int x) { return (int)__popcnt(x); }\n#endif\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string s = j_str(checked_arg(tc, 0));
            vector<vector<int>> queries = j_vvi(checked_arg(tc, 1));
            Solution sol;
            auto res = sol.canMakePaliQueries(s, queries);
            string out_j = "[";
            for (size_t i = 0; i < res.size(); i++) { if (i) out_j += ","; out_j += res[i] ? "true" : "false"; }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1195":
        hdr = "#include <thread>\n#include <mutex>\n#include <condition_variable>\n#include <functional>\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            FizzBuzz fb(n);
            vector<string> out;
            mutex om;
            thread t1([&]{ fb.fizz([&]{ lock_guard<mutex> g(om); out.push_back("fizz"); }); });
            thread t2([&]{ fb.buzz([&]{ lock_guard<mutex> g(om); out.push_back("buzz"); }); });
            thread t3([&]{ fb.fizzbuzz([&]{ lock_guard<mutex> g(om); out.push_back("fizzbuzz"); }); });
            thread t4([&]{ fb.number([&](int x){ lock_guard<mutex> g(om); out.push_back(to_string(x)); }); });
            t1.join(); t2.join(); t3.join(); t4.join();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1206":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            Skiplist sl;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "add") { sl.add(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "search") out_j += sl.search(j_int(op.arr[1])) ? "true" : "false";
                else if (name == "erase") out_j += sl.erase(j_int(op.arr[1])) ? "true" : "false";
                else throw runtime_error("unknown Skiplist op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1226":
        hdr = "#include <thread>\n#include <mutex>\n#include <functional>\n#include <array>\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            DiningPhilosophers dp;
            vector<vector<int>> out;
            mutex om;
            vector<thread> ts;
            for (int p = 0; p < 5; p++) {
                ts.emplace_back([&, p]{
                    for (int k = 0; k < n; k++) {
                        dp.wantsToEat(p,
                            [&, p]{ lock_guard<mutex> g(om); out.push_back({p, 1, 1}); },
                            [&, p]{ lock_guard<mutex> g(om); out.push_back({p, 2, 1}); },
                            [&, p]{ lock_guard<mutex> g(om); out.push_back({p, 0, 3}); },
                            [&, p]{ lock_guard<mutex> g(om); out.push_back({p, 1, 2}); },
                            [&, p]{ lock_guard<mutex> g(om); out.push_back({p, 2, 2}); }
                        );
                    }
                });
            }
            for (auto& t : ts) t.join();
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "custom_function":
        hdr = r"""
class CustomFunction {
    int fid_;
public:
    explicit CustomFunction(int fid) : fid_(fid) {}
    int f(int x, int y) {
        switch (fid_) {
            case 1: return x + y;
            case 2: return x * y;
            case 3: return x * x + y;
            case 4: return x + y * y;
            case 5: return x * x + y * y;
            case 6: return (x + y) * (x + y);
            case 7: return x * x * x + y * y * y;
            case 8: return x * x * y;
            case 9: return x * y * y;
            default: return x + y;
        }
    }
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int fid = j_int(checked_arg(tc, 0));
            int z = j_int(checked_arg(tc, 1));
            CustomFunction cf(fid);
            Solution sol;
            auto res = sol.findSolution(cf, z);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1261":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            FindElements fe(root);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "find") out_j += fe.find(j_int(op.arr[1])) ? "true" : "false";
                else throw runtime_error("unknown FindElements op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1286":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            string chars = j_str(checked_arg(tc, 0));
            int len = j_int(checked_arg(tc, 1));
            const JVal& ops = checked_arg(tc, 2);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            CombinationIterator ci(chars, len);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "next") out_j += j_escape(ci.next());
                else if (name == "hasNext") out_j += ci.hasNext() ? "true" : "false";
                else throw runtime_error("unknown CombinationIterator op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "sum_even_grandparent":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            TreeNode* root = j_tree(checked_arg(tc, 0));
            Solution sol;
            int res = sol.sumEvenGrandparent(root);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1348":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            TweetCounts tc_obj;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "recordTweet") { tc_obj.recordTweet(j_str(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else if (name == "getTweetCountsPerFrequency") {
                    out_j += to_json(tc_obj.getTweetCountsPerFrequency(j_str(op.arr[1]), j_str(op.arr[2]), j_int(op.arr[3]), j_int(op.arr[4])));
                } else throw runtime_error("unknown TweetCounts op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "max_students":
        hdr = "#ifdef _MSC_VER\n#include <intrin.h>\nstatic inline int __builtin_popcount(unsigned int x) { return (int)__popcnt(x); }\n#endif\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<vector<char>> seats = j_vvc(checked_arg(tc, 0));
            Solution sol;
            int res = sol.maxStudents(seats);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1352":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            ProductOfNumbers pon;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "add") { pon.add(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "getProduct") out_j += to_string(pon.getProduct(j_int(op.arr[1])));
                else throw runtime_error("unknown ProductOfNumbers op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1357":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 5) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            int discount = j_int(checked_arg(tc, 1));
            vector<int> products = j_vi(checked_arg(tc, 2));
            vector<int> prices = j_vi(checked_arg(tc, 3));
            const JVal& bills = checked_arg(tc, 4);
            if (bills.kind != JVal::Arr) throw runtime_error("expected bills array");
            Cashier cashier(n, discount, products, prices);
            vector<double> out;
            out.reserve(bills.arr.size());
            for (const auto& b : bills.arr) {
                if (b.kind != JVal::Arr || b.arr.size() != 2) throw runtime_error("expected [product, amount]");
                out.push_back(cashier.getBill(j_vi(b.arr[0]), j_vi(b.arr[1])));
            }
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(out) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "days_between_dates":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string d1 = j_str(checked_arg(tc, 0));
            string d2 = j_str(checked_arg(tc, 1));
            Solution sol;
            int res = sol.daysBetweenDates(d1, d2);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "cloned_tree_target":
        hdr = r"""
static inline TreeNode* find_tree_node_val(TreeNode* root, int target) {
    if (!root) return nullptr;
    if (root->val == target) return root;
    TreeNode* l = find_tree_node_val(root->left, target);
    if (l) return l;
    return find_tree_node_val(root->right, target);
}
static inline bool tree_contains_ptr(TreeNode* root, TreeNode* needle) {
    if (!root) return false;
    if (root == needle) return true;
    return tree_contains_ptr(root->left, needle) || tree_contains_ptr(root->right, needle);
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            TreeNode* orig = j_tree(checked_arg(tc, 0));
            TreeNode* cloned = j_tree(checked_arg(tc, 0));
            int targetVal = j_int(checked_arg(tc, 1));
            TreeNode* target = find_tree_node_val(orig, targetVal);
            if (!target) throw runtime_error("getTargetCopy target node not found in original tree");
            Solution sol;
            TreeNode* res = sol.getTargetCopy(orig, cloned, target);
            if (res && !tree_contains_ptr(cloned, res))
                throw runtime_error("returned pointer not in cloned tree");
            string out_j = res ? to_string(res->val) : "null";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1381":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            int maxSize = j_int(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            CustomStack cs(maxSize);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "push") { cs.push(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "pop") out_j += to_string(cs.pop());
                else if (name == "increment") { cs.increment(j_int(op.arr[1]), j_int(op.arr[2])); out_j += "null"; }
                else throw runtime_error("unknown CustomStack op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1396":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            UndergroundSystem us;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "checkIn") { us.checkIn(j_int(op.arr[1]), j_str(op.arr[2]), j_int(op.arr[3])); out_j += "null"; }
                else if (name == "checkOut") { us.checkOut(j_int(op.arr[1]), j_str(op.arr[2]), j_int(op.arr[3])); out_j += "null"; }
                else if (name == "getAverageTime") out_j += to_json(us.getAverageTime(j_str(op.arr[1]), j_str(op.arr[2])));
                else throw runtime_error("unknown UndergroundSystem op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "min_time_apples":
        hdr = r"""
static inline vector<bool> j_vb(const JVal& v) {
    if (v.kind != JVal::Arr) throw runtime_error("expected array<bool>");
    vector<bool> out;
    out.reserve(v.arr.size());
    for (const auto& e : v.arr) {
        if (e.kind != JVal::Bool) throw runtime_error("expected bool element");
        out.push_back(e.b);
    }
    return out;
}
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            vector<vector<int>> edges = j_vvi(checked_arg(tc, 1));
            vector<bool> hasApple = j_vb(checked_arg(tc, 2));
            Solution sol;
            int res = sol.minTime(n, edges, hasApple);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1472":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string homepage = j_str(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            BrowserHistory bh(homepage);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "visit") { bh.visit(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "back") out_j += to_json(bh.back(j_int(op.arr[1])));
                else if (name == "forward") out_j += to_json(bh.forward(j_int(op.arr[1])));
                else throw runtime_error("unknown BrowserHistory op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1476":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            vector<vector<int>> rect = j_vvi(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            SubrectangleQueries sq(rect);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "updateSubrectangle") {
                    sq.updateSubrectangle(j_int(op.arr[1]), j_int(op.arr[2]), j_int(op.arr[3]), j_int(op.arr[4]), j_int(op.arr[5]));
                    out_j += "null";
                } else if (name == "getValue") out_j += to_string(sq.getValue(j_int(op.arr[1]), j_int(op.arr[2])));
                else throw runtime_error("unknown SubrectangleQueries op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1483":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            vector<int> parent = j_vi(checked_arg(tc, 1));
            const JVal& ops = checked_arg(tc, 2);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            TreeAncestor ta(n, parent);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "getKthAncestor") out_j += to_string(ta.getKthAncestor(j_int(op.arr[1]), j_int(op.arr[2])));
                else throw runtime_error("unknown TreeAncestor op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "min_semesters":
        hdr = "#ifdef _MSC_VER\n#include <intrin.h>\nstatic inline int __builtin_popcount(unsigned int x) { return (int)__popcnt(x); }\n#endif\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            int n = j_int(checked_arg(tc, 0));
            vector<vector<int>> rels = j_vvi(checked_arg(tc, 1));
            int k = j_int(checked_arg(tc, 2));
            Solution sol;
            int res = sol.minNumberOfSemesters(n, rels, k);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "reformat_date":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            string date = j_str(checked_arg(tc, 0));
            Solution sol;
            string res = sol.reformatDate(date);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "service_centre":
        hdr = "#include <cfloat>\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<vector<int>> positions = j_vvi(checked_arg(tc, 0));
            Solution sol;
            double res = sol.getMinDistSum(positions);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "is_printable":
        hdr = "template<typename T> static inline void print(const T&) {}\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            vector<vector<int>> grid = j_vvi(checked_arg(tc, 0));
            Solution sol;
            bool res = sol.isPrintable(grid);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1600":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            string king = j_str(checked_arg(tc, 0));
            const JVal& ops = checked_arg(tc, 1);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            ThroneInheritance ti_obj(king);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "birth") { ti_obj.birth(j_str(op.arr[1]), j_str(op.arr[2])); out_j += "null"; }
                else if (name == "death") { ti_obj.death(j_str(op.arr[1])); out_j += "null"; }
                else if (name == "getInheritanceOrder") out_j += to_json(ti_obj.getInheritanceOrder());
                else throw runtime_error("unknown ThroneInheritance op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "oop_1603":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 4) throw runtime_error("arity mismatch");
            int big = j_int(checked_arg(tc, 0));
            int med = j_int(checked_arg(tc, 1));
            int sml = j_int(checked_arg(tc, 2));
            const JVal& ops = checked_arg(tc, 3);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            ParkingSystem ps(big, med, sml);
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "addCar") out_j += to_json(ps.addCar(j_int(op.arr[1])));
                else throw runtime_error("unknown ParkingSystem op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "visible_points":
        hdr = "#ifndef M_PI\n#define M_PI 3.14159265358979323846\n#endif\n"
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 3) throw runtime_error("arity mismatch");
            vector<vector<int>> points = j_vvi(checked_arg(tc, 0));
            int angle = j_int(checked_arg(tc, 1));
            vector<int> location = j_vi(checked_arg(tc, 2));
            Solution sol;
            int res = sol.visiblePoints(points, angle, location);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    if sk == "oop_1622":
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 1) throw runtime_error("arity mismatch");
            const JVal& ops = checked_arg(tc, 0);
            if (ops.kind != JVal::Arr) throw runtime_error("expected ops array");
            Fancy fancy;
            string out_j = "[";
            for (size_t i = 0; i < ops.arr.size(); i++) {
                if (i) out_j += ",";
                const JVal& op = ops.arr[i];
                string name = j_str(op.arr[0]);
                if (name == "append") { fancy.append(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "addAll") { fancy.addAll(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "multAll") { fancy.multAll(j_int(op.arr[1])); out_j += "null"; }
                else if (name == "getIndex") out_j += to_string(fancy.getIndex(j_int(op.arr[1])));
                else throw runtime_error("unknown Fancy op: " + name);
            }
            out_j += "]";
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << out_j << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return "", inv

    if sk == "employee_imp":
        hdr = r"""
class Employee {
public:
    int id;
    int importance;
    vector<int> subordinates;
};
"""
        inv = """
        try {
            if (tc.kind != JVal::Arr || tc.arr.size() != 2) throw runtime_error("arity mismatch");
            const JVal& list = checked_arg(tc, 0);
            int targetId = j_int(checked_arg(tc, 1));
            if (list.kind != JVal::Arr) throw runtime_error("expected employees array");
            vector<Employee*> emps;
            emps.reserve(list.arr.size());
            for (const auto& item : list.arr) {
                if (item.kind != JVal::Arr || item.arr.size() != 3) throw runtime_error("expected [id, importance, subs]");
                Employee* e = new Employee();
                e->id = j_int(item.arr[0]);
                e->importance = j_int(item.arr[1]);
                e->subordinates = j_vi(item.arr[2]);
                emps.push_back(e);
            }
            Solution sol;
            int res = sol.getImportance(emps, targetId);
            if (ti) cout << ",";
            cout << "{\\"ok\\":true,\\"value\\":" << to_json(res) << "}";
        } catch (const exception& ex) {
            if (ti) cout << ",";
            cout << "{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}";
        }
"""
        return hdr, inv

    raise ValueError(f"Unknown special_kind: {sk}")


def build_invoke_body(spec: SolutionSpec) -> str:
    decls: list[str] = []
    call_args: list[str] = []
    arg_idx = 0
    has_ret_size = False
    has_ret_cols = False
    for idx, p in enumerate(spec.params):
        an = f"a{idx}"
        if p.is_out_size:
            has_ret_size = True
            decls.append("int ret_size = 0;")
            call_args.append("&ret_size")
            continue
        if p.is_out_col_sizes:
            has_ret_cols = True
            decls.append("int* ret_col_sizes = nullptr;")
            call_args.append("&ret_col_sizes")
            continue
        if p.is_c_matrix:
            rn = f"r{idx}"
            cn = f"c{idx}"
            decls.append(f"int {rn} = 0; int* {cn} = nullptr; int** {an} = j_int_matrix(checked_arg(tc, {arg_idx}), {rn}, {cn});")
            call_args.extend([an, rn, cn])
        elif p.is_c_pair:
            ln = f"n{idx}"
            if p.norm_type == "char**":
                decls.append(f"int {ln} = 0; char** {an} = j_cstr_arr(checked_arg(tc, {arg_idx}), {ln});")
            elif p.norm_type == "int*":
                decls.append(f"int {ln} = 0; int* {an} = j_int_arr(checked_arg(tc, {arg_idx}), {ln});")
            else:
                raise ValueError(f"Unsupported C array pair type: {p.norm_type}")
            call_args.extend([an, ln])
        elif p.norm_type == "char*":
            decls.append(f"char* {an} = j_cstr(checked_arg(tc, {arg_idx}));")
            call_args.append(an)
        elif p.norm_type in TYPE_CONVERTER:
            cpp_t, conv = TYPE_CONVERTER[p.norm_type]
            decls.append(f"{cpp_t} {an} = {conv}(checked_arg(tc, {arg_idx}));")
            call_args.append(an)
        else:
            raise ValueError(f"Unsupported parameter type: {p.norm_type}")
        arg_idx += 1

    callee = f"sol.{spec.method_name}" if spec.lang == "cpp" else spec.method_name
    args_str = ", ".join(call_args)
    if spec.prob_id in MULTI_OUTPUT_PROBLEMS:
        if spec.params[0].is_c_pair:
            stmt = f"auto res = {callee}({args_str}); string out_j = to_json_k_nums(res, a0, n0);"
        else:
            stmt = f"auto res = {callee}({args_str}); string out_j = to_json_k_nums(res, a0);"
    elif spec.prob_id in MULTI_OUTPUT_CHAR_PROBLEMS:
        stmt = f"auto res = {callee}({args_str}); string out_j = to_json_k_chars(res, a0);"
    elif spec.ret_type == "void":
        if spec.in_place_idx < 0:
            raise ValueError("void method has no mutable reference/pointer output parameter")
        out_expr = f"a{spec.in_place_idx}"
        stmt = f"{callee}({args_str}); string out_j = to_json({out_expr});"
    elif spec.lang == "c" and spec.ret_type == "int*":
        if not has_ret_size:
            raise ValueError("C int* return missing returnSize out-parameter")
        stmt = f"int* res = {callee}({args_str}); string out_j = to_json_int_arr(res, ret_size);"
    elif spec.lang == "c" and spec.ret_type == "int**":
        if not has_ret_size or not has_ret_cols:
            raise ValueError("C int** return missing returnSize/returnColumnSizes out-parameters")
        stmt = f"int** res = {callee}({args_str}); string out_j = to_json_int_matrix(res, ret_size, ret_col_sizes);"
    elif spec.ret_type == "vector<bool>":
        stmt = (
            f"auto res = {callee}({args_str}); string out_j = \"[\"; "
            "for (size_t i = 0; i < res.size(); i++) { if (i) out_j += \",\"; out_j += res[i] ? \"true\" : \"false\"; } "
            "out_j += \"]\";"
        )
    else:
        stmt = f"auto res = {callee}({args_str}); string out_j = to_json(res);"

    sol_decl = "Solution sol;" if spec.lang == "cpp" else ""
    cout_guard = ""
    if spec.lang == "cpp" and re.search(r"\b(?:std::)?cout\b", spec.code):
        cout_guard = (
            "struct _CoutMute { streambuf* b; ostringstream s; "
            "_CoutMute() : b(cout.rdbuf()) { cout.rdbuf(s.rdbuf()); } "
            "~_CoutMute() { cout.rdbuf(b); } }; string out_j;"
        )
        stmt = f"{{ _CoutMute _cm; {stmt.replace('string out_j = ', 'out_j = ', 1)} }}"
    return f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != {arg_idx})
                throw runtime_error("arity mismatch");
            {cout_guard}
            {sol_decl}
            {" ".join(decls)}
            {stmt}
            if (ti) cout << ",";
            cout << "{{\\"ok\\":true,\\"value\\":" << out_j << "}}";
        }} catch (const exception& ex) {{
            if (ti) cout << ",";
            cout << "{{\\"ok\\":false,\\"error\\":" << j_escape(ex.what()) << "}}";
        }}
    """


def build_c_extern_decl(spec: SolutionSpec) -> str:
    params_c: list[str] = []
    for p in spec.params:
        t = rewrite_lp64_long(p.raw_type)
        if p.is_c_matrix:
            params_c.append(f"{t} {p.name}, int {p.pair_len_name}, int* {p.matrix_col_name}")
        elif p.is_c_pair:
            params_c.append(f"{t} {p.name}, int {p.pair_len_name}")
        else:
            params_c.append(f"{t} {p.name}")
    ret_c = rewrite_lp64_long(spec.ret_type)
    return f'extern "C" {ret_c} {spec.method_name}({", ".join(params_c)});'


def transform_c_code_for_msvc(code: str) -> str:
    rewritten = rewrite_lp64_long(code)
    header = (
        "#include <stdbool.h>\n"
        "#include <stdint.h>\n"
        "#include <stdlib.h>\n"
        "#include <string.h>\n"
        "#include <limits.h>\n"
        "#include <math.h>\n"
    )
    if "ListNode" in rewritten:
        header += "struct ListNode { int val; struct ListNode *next; };\n"
    if "TreeNode" in rewritten:
        header += "struct TreeNode { int val; struct TreeNode *left; struct TreeNode *right; };\n"
    return header + "\n" + rewritten + "\n"


def compile_oracle(spec: SolutionSpec, env: dict[str, str], use_cache: bool = True) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cl_exe = shutil.which("cl", path=env.get("PATH") or env.get("Path"))
    if not cl_exe:
        raise RuntimeError("cl.exe not found in MSVC environment PATH")

    if spec.special_kind:
        extra_hdr, invoke = special_header_and_invoke(spec)
    else:
        extra_hdr = ""
        invoke = build_invoke_body(spec)
    main_cpp = f"""
int main() {{
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    ostringstream buf; buf << cin.rdbuf();
    string raw = buf.str();
    JParser parser{{raw}};
    JVal root = parser.parse_root();
    if (root.kind != JVal::Arr) throw runtime_error("root JSON must be an array");
    cout << "[";
    for (size_t ti = 0; ti < root.arr.size(); ti++) {{
        const JVal& tc = root.arr[ti];
        {invoke}
    }}
    cout << "]\\n";
    return 0;
}}
"""
    if spec.lang == "cpp":
        cpp_code = rewrite_lp64_long(spec.code)
        if spec.special_kind == "oop_1226":
            cpp_code = cpp_code.replace("vector<mutex> mu;", "array<mutex, n> mu;")
            cpp_code = cpp_code.replace("mu = vector<mutex>(n);", "// init array<mutex, n>")
        drv_src = f'#include "equiv_runtime.hpp"\n{extra_hdr}\n{cpp_code}\n\n{main_cpp}\n'
        c_src = ""
        stack_opt = "/STACK:16777216" if spec.prob_id == 1036 else ""
        key_material = f"cpp|{cl_exe}|/std:c++20|/EHsc|/O2|{stack_opt}|{RUNTIME_HPP}|{drv_src}" if stack_opt else f"cpp|{cl_exe}|/std:c++20|/EHsc|/O2|{RUNTIME_HPP}|{drv_src}"
    else:
        c_src = transform_c_code_for_msvc(spec.code)
        extern_decl = extra_hdr if spec.special_kind else build_c_extern_decl(spec)
        drv_src = f'#include "equiv_runtime.hpp"\n\n{extern_decl}\n\n{main_cpp}\n'
        key_material = f"c|{cl_exe}|/TC|/std:c++20|/EHsc|/O2|{RUNTIME_HPP}|{c_src}|{drv_src}"

    digest = hashlib.sha256(key_material.encode("utf-8")).hexdigest()[:12]
    exe_path = CACHE_DIR / f"sol_{spec.prob_id}_a{spec.approach_idx}_{digest}.exe"
    if use_cache and exe_path.is_file():
        return exe_path

    work_dir = Path(tempfile.mkdtemp(prefix=f"lc_c_{spec.prob_id}_"))
    try:
        (work_dir / "equiv_runtime.hpp").write_text(RUNTIME_HPP, encoding="utf-8")
        tmp_exe = work_dir / "oracle.exe"
        drv = work_dir / "driver.cpp"
        drv.write_text(drv_src, encoding="utf-8")

        if spec.lang == "cpp":
            cmd = [cl_exe, "/nologo", "/std:c++20", "/EHsc", "/O2", f"/I{work_dir}", f"/Fe:{tmp_exe}", str(drv)]
            if spec.prob_id == 1036:
                cmd.extend(["/link", "/STACK:16777216"])
        else:
            c_file = work_dir / "sol.c"
            c_file.write_text(c_src, encoding="utf-8")
            obj_file = work_dir / "sol.obj"
            c_cmd = [cl_exe, "/nologo", "/TC", "/O2", "/c", f"/Fo:{obj_file}", str(c_file)]
            c_res = subprocess.run(c_cmd, env=env, cwd=str(work_dir), capture_output=True, text=True, errors="replace", timeout=60)
            if c_res.returncode != 0:
                raise RuntimeError(f"C compile failed:\n{c_res.stdout}\n{c_res.stderr}")
            cmd = [cl_exe, "/nologo", "/std:c++20", "/EHsc", "/O2", f"/I{work_dir}", f"/Fe:{tmp_exe}", str(drv), str(obj_file)]

        res = subprocess.run(cmd, env=env, cwd=str(work_dir), capture_output=True, text=True, errors="replace", timeout=60)
        if res.returncode != 0:
            raise RuntimeError(f"C++ compile failed:\n{res.stdout}\n{res.stderr}")

        # Atomic publish into cache (thread-safe staging name)
        staging = CACHE_DIR / f".tmp_{os.getpid()}_{threading.get_ident()}_{digest}.exe"
        shutil.copy2(tmp_exe, staging)
        os.replace(staging, exe_path)
        return exe_path
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def run_oracle(exe_path: Path, cases_args: list[list[Any]]) -> list[dict[str, Any]]:
    payload = json.dumps(cases_args, ensure_ascii=False, allow_nan=False).encode("utf-8")
    res = subprocess.run(
        [str(exe_path)],
        input=payload,
        capture_output=True,
        timeout=10,
    )
    if res.returncode != 0:
        err = res.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"Oracle runtime error (exit {res.returncode}): {err}")
    out_text = res.stdout.decode("utf-8", errors="strict")
    parsed = json.loads(out_text)
    if not isinstance(parsed, list):
        raise RuntimeError("Oracle output JSON is not a list")
    return parsed


def run_js_cases(demo_ids: list[int], trials: int, timeout_s: int = 120) -> dict[str, Any]:
    browser = find_browser()
    token = secrets.token_urlsafe(16)
    report_path = f"/__equiv_report__/{token}"
    ids_json = json.dumps(demo_ids)
    html_bytes = f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Equivalence JS Runner</title></head>
<body>
<script type="module">
import {{ generateValidRandomInput }} from "/site/random_inputs.js";

const IDS = {ids_json};
const TRIALS = {int(trials)};

function extractCaseResult(rawIn, fieldKeys, steps, label, provenance) {{
    const last = steps[steps.length - 1] || {{}};
    const missingKeys = fieldKeys.filter((k) => !Object.prototype.hasOwnProperty.call(rawIn, k));
    const titleStr = String(last.title ?? "");
    const hasCompFlag = Object.prototype.hasOwnProperty.call(last, "computationComplete");
    const hasTruncFlag = Object.prototype.hasOwnProperty.call(last, "playbackTruncated");
    // Only treat as incomplete when explicitly flagged OR when title clearly says trace was capped before finishing.
    const legacyIncomplete = /^trace capped\\b/i.test(titleStr.trim());
    return {{
        label,
        provenance,
        input: rawIn,
        missingKeys,
        args: missingKeys.length === 0 ? fieldKeys.map((k) => rawIn[k]) : [],
        hasExplicitResult: Object.prototype.hasOwnProperty.call(last, "result"),
        explicitResult: last.result,
        computationComplete: hasCompFlag ? Boolean(last.computationComplete) : !legacyIncomplete,
        playbackTruncated: hasTruncFlag ? Boolean(last.playbackTruncated) : /\\b(capped|truncated)\\b/i.test(titleStr + " " + String(last.note ?? "")),
        lastVars: last.vars ?? null,
        lastTitle: titleStr,
        lastNote: String(last.note ?? ""),
        error: missingKeys.length > 0 ? `Missing input fields: ${{missingKeys.join(", ")}}` : null,
    }};
}}

async function run() {{
    const results = {{}};
    for (const id of IDS) {{
        try {{
            const mod = await import(`/demos/${{id}}.js`);
            const demo = mod?.default;
            if (!demo) throw new Error("Missing default export");
            const approaches = Array.isArray(demo.approaches) && demo.approaches.length > 0
                ? demo.approaches
                : [{{ name: "default", trace: demo.trace, fields: demo.fields, presets: demo.presets }}];

            const appList = [];
            for (const [ai, app] of approaches.entries()) {{
                const appName = app.name || `Approach ${{ai + 1}}`;
                const fields = Array.isArray(app.fields ?? demo.fields) ? (app.fields ?? demo.fields) : [];
                const fieldKeys = fields.map((f) => f.key ?? f.name);
                const presets = Array.isArray(app.presets ?? demo.presets) ? (app.presets ?? demo.presets) : [];
                const cases = [];

                for (const [pi, preset] of presets.entries()) {{
                    const rawIn = structuredClone(preset.input);
                    try {{
                        const steps = app.trace(structuredClone(rawIn));
                        cases.push(extractCaseResult(rawIn, fieldKeys, steps, `preset[${{pi}}]:${{preset.name || preset.label || pi}}`, "preset"));
                    }} catch (err) {{
                        cases.push({{
                            label: `preset[${{pi}}]`,
                            provenance: "preset",
                            input: rawIn,
                            args: [],
                            error: err?.message || String(err),
                        }});
                    }}
                }}

                let lastInput = presets[0]?.input ?? null;
                for (let t = 0; t < TRIALS; t += 1) {{
                    try {{
                        const gen = generateValidRandomInput({{
                            demo,
                            approach: app,
                            fields,
                            presets,
                            lastInput,
                        }});
                        const rawIn = structuredClone(gen.input);
                        lastInput = rawIn;
                        const steps = Array.isArray(gen.steps) && gen.steps.length > 0
                            ? gen.steps
                            : app.trace(structuredClone(rawIn));
                        const prov = gen.fallback ? "random_fallback" : "random";
                        cases.push(extractCaseResult(rawIn, fieldKeys, steps, `random[${{t}}]`, prov));
                    }} catch (err) {{
                        cases.push({{
                            label: `random[${{t}}]`,
                            provenance: "random",
                            input: null,
                            args: [],
                            error: err?.message || String(err),
                        }});
                    }}
                }}
                appList.push({{ approachIdx: ai, name: appName, fieldKeys, cases }});
            }}
            results[String(id)] = {{ ok: true, approaches: appList }};
        }} catch (err) {{
            results[String(id)] = {{ ok: false, error: err?.message || String(err) }};
        }}
    }}
    await fetch("{report_path}", {{
        method: "POST",
        headers: {{ "Content-Type": "application/json" }},
        body: JSON.stringify(results),
    }});
}}
run().catch(async (err) => {{
    await fetch("{report_path}", {{
        method: "POST",
        headers: {{ "Content-Type": "application/json" }},
        body: JSON.stringify({{ __fatal__: err?.stack || String(err) }}),
    }});
}});
</script></body></html>""".encode("utf-8")

    done = threading.Event()
    holder: dict[str, Any] = {}
    allowed_prefixes = ("/demos/", "/site/")

    class RestrictedHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, fmt, *args):
            pass

        def do_GET(self):
            parsed = urllib.parse.urlsplit(self.path).path
            if parsed == "/__equiv__.html":
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(html_bytes)))
                self.end_headers()
                self.wfile.write(html_bytes)
                return
            if not any(parsed.startswith(pref) for pref in allowed_prefixes) or not parsed.endswith(".js"):
                self.send_response(403)
                self.end_headers()
                return
            super().do_GET()

        def do_POST(self):
            if self.path != report_path:
                self.send_response(403)
                self.end_headers()
                return
            n = int(self.headers.get("Content-Length", "0"))
            if n <= 0 or n > MAX_REPORT_BYTES:
                self.send_response(413)
                self.end_headers()
                return
            holder["data"] = json.loads(self.rfile.read(n).decode("utf-8", errors="strict"))
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
            done.set()

    class ReusableServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    server = ReusableServer(("127.0.0.1", 0), RestrictedHandler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    temp_dir = tempfile.mkdtemp(prefix="lc_equiv_js_")
    proc = None
    try:
        proc = subprocess.Popen(
            [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-background-networking",
                "--disable-extensions",
                f"--user-data-dir={temp_dir}",
                f"http://127.0.0.1:{port}/__equiv__.html",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if not done.wait(timeout=timeout_s):
            raise TimeoutError(f"Headless JS runner timed out after {timeout_s}s")
    finally:
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    print("WARNING: Chrome process did not terminate cleanly", file=sys.stderr)
        server.shutdown()
        server.server_close()
        try:
            shutil.rmtree(temp_dir)
        except OSError as exc:
            print(f"WARNING: Failed to remove temp browser dir {temp_dir}: {exc}", file=sys.stderr)
    return holder["data"]


def is_exact_int(val: Any) -> bool:
    return isinstance(val, int) and not isinstance(val, bool)


def is_finite_number(val: Any) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(float(val))


def parse_tree_str(val: Any) -> Any:
    if not isinstance(val, str):
        return val
    s = val.strip()
    if not s:
        return []
    if s.startswith("["):
        return json.loads(s)
    nodes: list[int | None] = []
    for tok in s.split(","):
        tok = tok.strip()
        if not tok or tok.lower() in ("null", "none"):
            nodes.append(None)
        else:
            nodes.append(int(tok))
    return nodes


def parse_oop_ops(prob_id: int, ops_raw: str) -> list[Any]:
    if prob_id == 146:
        out: list[Any] = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_put = re.fullmatch(r"put\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_put:
                out.append(["put", int(m_put.group(1)), int(m_put.group(2))])
                continue
            m_get = re.fullmatch(r"get\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_get:
                out.append(["get", int(m_get.group(1))])
                continue
            raise ValueError(f"Unrecognized LRUCache op: {tok!r}")
        return out
    if prob_id == 155:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_push = re.fullmatch(r"push\s*\(?\s*(-?\d+)\s*\)?", tok, re.I)
            if m_push:
                out.append(["push", int(m_push.group(1))])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if low == "pop":
                out.append(["pop"])
            elif low == "top":
                out.append(["top"])
            elif low == "getmin":
                out.append(["getMin"])
            else:
                raise ValueError(f"Unrecognized MinStack op: {tok!r}")
        return out
    if prob_id == 173:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if not low:
                continue
            if low == "next":
                out.append("next")
            elif low == "hasnext":
                out.append("hasNext")
            else:
                raise ValueError(f"Unrecognized BSTIterator op: {tok!r}")
        return out
    if prob_id == 208:
        out = []
        for tok in re.split(r"[;\n,]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r'(insert|search|startsWith)\s*\(?\s*["\']?([a-z]+)["\']?\s*\)?', tok, re.I)
            if not m:
                raise ValueError(f"Unrecognized Trie op: {tok!r}")
            op = m.group(1).lower()
            kind = "startsWith" if op == "startswith" else op
            out.append([kind, m.group(2)])
        return out
    if prob_id == 211:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_colon = re.fullmatch(r'(add|addWord|search)\s*:\s*["\']?([a-z.]+)["\']?', tok, re.I)
            if m_colon:
                op = m_colon.group(1).lower()
                kind = "addWord" if op in ("add", "addword") else "search"
                out.append([kind, m_colon.group(2)])
                continue
            m_call = re.fullmatch(r'(addWord|search)\s*\(?\s*["\']?([a-z.]+)["\']?\s*\)?', tok, re.I)
            if m_call:
                op = m_call.group(1).lower()
                kind = "addWord" if op == "addword" else "search"
                out.append([kind, m_call.group(2)])
                continue
            raise ValueError(f"Unrecognized WordDictionary op: {tok!r}")
        return out
    if prob_id == 225:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_push = re.fullmatch(r"push\s*\(?\s*(-?\d+)\s*\)?", tok, re.I)
            if m_push:
                out.append(["push", int(m_push.group(1))])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if low in ("pop", "top", "empty"):
                out.append([low])
            else:
                raise ValueError(f"Unrecognized MyStack op: {tok!r}")
        return out
    if prob_id == 232:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_push = re.fullmatch(r"push\s*\(?\s*(-?\d+)\s*\)?", tok, re.I)
            if m_push:
                out.append(["push", int(m_push.group(1))])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if low in ("pop", "peek", "empty"):
                out.append([low])
            else:
                raise ValueError(f"Unrecognized MyQueue op: {tok!r}")
        return out
    if prob_id == 284:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if not low:
                continue
            if low in ("peek", "next"):
                out.append(low)
            elif low == "hasnext":
                out.append("hasNext")
            else:
                raise ValueError(f"Unrecognized PeekingIterator op: {tok!r}")
        return out
    if prob_id == 303:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"\(?\s*(-?\d+)\s*[:\-]\s*(-?\d+)\s*\)?", tok)
            if not m:
                m = re.fullmatch(r"\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok)
            if not m:
                raise ValueError(f"Unrecognized NumArray query: {tok!r}")
            out.append([int(m.group(1)), int(m.group(2))])
        return out
    if prob_id == 304:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?", tok)
            if not m:
                raise ValueError(f"Unrecognized NumMatrix query: {tok!r}")
            out.append([int(m.group(i)) for i in range(1, 5)])
        return out
    if prob_id == 307:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"(sumRange|update)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if not m:
                raise ValueError(f"Unrecognized NumArray mutable op: {tok!r}")
            op = "sumRange" if m.group(1).lower() == "sumrange" else "update"
            out.append([op, int(m.group(2)), int(m.group(3))])
        return out
    if prob_id == 355:
        out = []
        for tok in re.split(r"[,;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_post = re.fullmatch(r"(?:post|postTweet)\s*[\(\s]\s*(-?\d+)\s*[,\s]\s*(-?\d+)\s*\)?", tok, re.I)
            if m_post:
                out.append(["post", int(m_post.group(1)), int(m_post.group(2))])
                continue
            m_feed = re.fullmatch(r"(?:feed|getNewsFeed)\s*[\(\s]\s*(-?\d+)\s*\)?", tok, re.I)
            if m_feed:
                out.append(["feed", int(m_feed.group(1))])
                continue
            m_fol = re.fullmatch(r"(follow|unfollow)\s*[\(\s]\s*(-?\d+)\s*[,\s]\s*(-?\d+)\s*\)?", tok, re.I)
            if m_fol:
                out.append([m_fol.group(1).lower(), int(m_fol.group(2)), int(m_fol.group(3))])
                continue
            raise ValueError(f"Unrecognized Twitter op: {tok!r}")
        return out
    if prob_id in (380, 381):
        out = []
        for tok in re.split(r"[;\n,]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_ir = re.fullmatch(r"(insert|remove)\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m_ir:
                val = m_ir.group(2) if m_ir.group(2) is not None else m_ir.group(3)
                out.append([m_ir.group(1).lower(), int(val)])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if low == "getrandom":
                out.append(["getRandom"])
            else:
                raise ValueError(f"Unrecognized Randomized op: {tok!r}")
        return out
    if prob_id == 432:
        out = []
        for tok in re.split(r"[\s,;]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            if tok.startswith("+") and len(tok) > 1:
                out.append(["inc", tok[1:]])
            elif tok.startswith("-") and len(tok) > 1:
                out.append(["dec", tok[1:]])
            elif tok.lower() in ("max", "getmaxkey"):
                out.append(["max"])
            elif tok.lower() in ("min", "getminkey"):
                out.append(["min"])
            else:
                raise ValueError(f"Unrecognized AllOne op: {tok!r}")
        return out
    if prob_id == 460:
        out = []
        for tok in re.split(r"[\s,;]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_kv = re.fullmatch(r"(-?\d+):(-?\d+)", tok)
            if m_kv:
                out.append(["put", int(m_kv.group(1)), int(m_kv.group(2))])
                continue
            m_put = re.fullmatch(r"put\((-?\d+),(-?\d+)\)", tok, re.I)
            if m_put:
                out.append(["put", int(m_put.group(1)), int(m_put.group(2))])
                continue
            m_get = re.fullmatch(r"(?:get\((-?\d+)\)|(-?\d+))", tok, re.I)
            if m_get:
                g = m_get.group(1) if m_get.group(1) is not None else m_get.group(2)
                out.append(["get", int(g)])
                continue
            raise ValueError(f"Unrecognized LFUCache op: {tok!r}")
        return out
    if prob_id == 622:
        out = []
        for tok in re.split(r"[;\n,]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_enq = re.fullmatch(r"enQueue\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m_enq:
                val = m_enq.group(1) if m_enq.group(1) is not None else m_enq.group(2)
                out.append(["enQueue", int(val)])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            canon = {"dequeue": "deQueue", "front": "Front", "rear": "Rear", "isempty": "isEmpty", "isfull": "isFull"}
            if low in canon:
                out.append([canon[low]])
            else:
                raise ValueError(f"Unrecognized MyCircularQueue op: {tok!r}")
        return out
    if prob_id == 641:
        out = []
        for tok in re.split(r"[;\n,]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_ins = re.fullmatch(r"(insertFront|insertLast)\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m_ins:
                op = "insertFront" if m_ins.group(1).lower() == "insertfront" else "insertLast"
                val = m_ins.group(2) if m_ins.group(2) is not None else m_ins.group(3)
                out.append([op, int(val)])
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            canon = {"deletefront": "deleteFront", "deletelast": "deleteLast", "getfront": "getFront", "getrear": "getRear", "isempty": "isEmpty", "isfull": "isFull"}
            if low in canon:
                out.append([canon[low]])
            else:
                raise ValueError(f"Unrecognized MyCircularDeque op: {tok!r}")
        return out
    if prob_id == 677:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_ins = re.fullmatch(r'insert\s*(?:\(\s*["\']?([a-z]+)["\']?\s*,\s*(-?\d+)\s*\)|\s+["\']?([a-z]+)["\']?\s+(-?\d+))', tok, re.I)
            if m_ins:
                key = m_ins.group(1) if m_ins.group(1) is not None else m_ins.group(3)
                val = m_ins.group(2) if m_ins.group(2) is not None else m_ins.group(4)
                out.append(["insert", key, int(val)])
                continue
            m_sum = re.fullmatch(r'sum\s*(?:\(\s*["\']?([a-z]*)["\']?\s*\)|\s+["\']?([a-z]*)["\']?)', tok, re.I)
            if m_sum:
                pref = m_sum.group(1) if m_sum.group(1) is not None else m_sum.group(2)
                out.append(["sum", pref])
                continue
            raise ValueError(f"Unrecognized MapSum op: {tok!r}")
        return out
    if prob_id == 703:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"add\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["add", int(val)])
                continue
            raise ValueError(f"Unrecognized KthLargest op: {tok!r}")
        return out
    if prob_id == 705:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"(add|remove|contains)\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                op = m.group(1).lower()
                val = m.group(2) if m.group(2) is not None else m.group(3)
                out.append([op, int(val)])
                continue
            raise ValueError(f"Unrecognized MyHashSet op: {tok!r}")
        return out
    if prob_id == 706:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_put = re.fullmatch(r"put\s*(?:\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\s+(-?\d+)\s+(-?\d+))", tok, re.I)
            if m_put:
                k = m_put.group(1) if m_put.group(1) is not None else m_put.group(3)
                v = m_put.group(2) if m_put.group(2) is not None else m_put.group(4)
                out.append(["put", int(k), int(v)])
                continue
            m_kv = re.fullmatch(r"(get|remove)\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m_kv:
                k = m_kv.group(2) if m_kv.group(2) is not None else m_kv.group(3)
                out.append([m_kv.group(1).lower(), int(k)])
                continue
            raise ValueError(f"Unrecognized MyHashMap op: {tok!r}")
        return out
    if prob_id == 707:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_1 = re.fullmatch(r"(get|addAtHead|addAtTail|deleteAtIndex)\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m_1:
                canon = {"get": "get", "addathead": "addAtHead", "addattail": "addAtTail", "deleteatindex": "deleteAtIndex"}[m_1.group(1).lower()]
                v = m_1.group(2) if m_1.group(2) is not None else m_1.group(3)
                out.append([canon, int(v)])
                continue
            m_2 = re.fullmatch(r"addAtIndex\s*(?:\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\s+(-?\d+)\s+(-?\d+))", tok, re.I)
            if m_2:
                idx = m_2.group(1) if m_2.group(1) is not None else m_2.group(3)
                v = m_2.group(2) if m_2.group(2) is not None else m_2.group(4)
                out.append(["addAtIndex", int(idx), int(v)])
                continue
            raise ValueError(f"Unrecognized MyLinkedList op: {tok!r}")
        return out
    if prob_id == 710:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            if tok.replace("(", "").replace(")", "").strip().lower() == "pick":
                out.append(["pick"])
                continue
            raise ValueError(f"Unrecognized Solution(710) op: {tok!r}")
        return out
    if prob_id == 715:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"(addRange|removeRange|queryRange)\s*(?:\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\s+(-?\d+)\s+(-?\d+))", tok, re.I)
            if m:
                canon = {"addrange": "addRange", "removerange": "removeRange", "queryrange": "queryRange"}[m.group(1).lower()]
                l = m.group(2) if m.group(2) is not None else m.group(4)
                r = m.group(3) if m.group(3) is not None else m.group(5)
                out.append([canon, int(l), int(r)])
                continue
            raise ValueError(f"Unrecognized RangeModule op: {tok!r}")
        return out
    if prob_id in (729, 731, 732):
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"book\s*(?:\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\s+(-?\d+)\s+(-?\d+))", tok, re.I)
            if m:
                s = m.group(1) if m.group(1) is not None else m.group(3)
                e = m.group(2) if m.group(2) is not None else m.group(4)
                out.append(["book", int(s), int(e)])
                continue
            raise ValueError(f"Unrecognized MyCalendar op: {tok!r}")
        return out
    if prob_id == 855:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            if tok.replace("(", "").replace(")", "").strip().lower() == "seat":
                out.append(["seat"])
                continue
            m = re.fullmatch(r"leave\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["leave", int(val)])
                continue
            raise ValueError(f"Unrecognized ExamRoom op: {tok!r}")
        return out
    if prob_id == 895:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"push\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["push", int(val)])
                continue
            if tok.replace("(", "").replace(")", "").strip().lower() == "pop":
                out.append(["pop"])
                continue
            raise ValueError(f"Unrecognized FreqStack op: {tok!r}")
        return out
    if prob_id == 900:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"next\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["next", int(val)])
                continue
            raise ValueError(f"Unrecognized RLEIterator op: {tok!r}")
        return out
    if prob_id == 901:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"next\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["next", int(val)])
                continue
            raise ValueError(f"Unrecognized StockSpanner op: {tok!r}")
        return out
    if prob_id == 911:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"q\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["q", int(val)])
                continue
            raise ValueError(f"Unrecognized TopVotedCandidate op: {tok!r}")
        return out
    if prob_id == 919:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"insert\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["insert", int(val)])
                continue
            if tok.replace("(", "").replace(")", "").strip().lower() == "get_root":
                out.append(["get_root"])
                continue
            raise ValueError(f"Unrecognized CBTInserter op: {tok!r}")
        return out
    if prob_id == 933:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"ping\s*(?:\(\s*(-?\d+)\s*\)|\s+(-?\d+))", tok, re.I)
            if m:
                val = m.group(1) if m.group(1) is not None else m.group(2)
                out.append(["ping", int(val)])
                continue
            raise ValueError(f"Unrecognized RecentCounter op: {tok!r}")
        return out
    if prob_id == 981:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_set = re.fullmatch(r"set\s*\(\s*([\w.-]+)\s*,\s*([\w.-]+)\s*,\s*(\d+)\s*\)", tok, re.I)
            if m_set:
                out.append(["set", m_set.group(1), m_set.group(2), int(m_set.group(3))])
                continue
            m_get = re.fullmatch(r"get\s*\(\s*([\w.-]+)\s*,\s*(\d+)\s*\)", tok, re.I)
            if m_get:
                out.append(["get", m_get.group(1), int(m_get.group(2))])
                continue
            raise ValueError(f"Unrecognized TimeMap op: {tok!r}")
        return out
    if prob_id == 1032:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"query\s*\(\s*([a-zA-Z])\s*\)", tok, re.I)
            if m:
                out.append(["query", m.group(1)])
                continue
            raise ValueError(f"Unrecognized StreamChecker op: {tok!r}")
        return out
    if prob_id == 1146:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_set = re.fullmatch(r"set\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_set:
                out.append(["set", int(m_set.group(1)), int(m_set.group(2))])
                continue
            if re.fullmatch(r"snap\s*\(\s*\)", tok, re.I) or tok.lower() == "snap":
                out.append(["snap"])
                continue
            m_get = re.fullmatch(r"get\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_get:
                out.append(["get", int(m_get.group(1)), int(m_get.group(2))])
                continue
            raise ValueError(f"Unrecognized SnapshotArray op: {tok!r}")
        return out
    if prob_id == 1157:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"query\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m:
                out.append(["query", int(m.group(1)), int(m.group(2)), int(m.group(3))])
                continue
            raise ValueError(f"Unrecognized MajorityChecker op: {tok!r}")
        return out
    if prob_id == 1172:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_push = re.fullmatch(r"push\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_push:
                out.append(["push", int(m_push.group(1))])
                continue
            if re.fullmatch(r"pop\s*\(\s*\)", tok, re.I) or tok.lower() == "pop":
                out.append(["pop"])
                continue
            m_pas = re.fullmatch(r"popAtStack\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_pas:
                out.append(["popAtStack", int(m_pas.group(1))])
                continue
            raise ValueError(f"Unrecognized DinnerPlates op: {tok!r}")
        return out
    if prob_id == 1206:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"(add|search|erase)\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m:
                out.append([m.group(1).lower(), int(m.group(2))])
                continue
            raise ValueError(f"Unrecognized Skiplist op: {tok!r}")
        return out
    if prob_id == 1261:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"find\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m:
                out.append(["find", int(m.group(1))])
                continue
            raise ValueError(f"Unrecognized FindElements op: {tok!r}")
        return out
    if prob_id == 1286:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            low = tok.replace("(", "").replace(")", "").strip().lower()
            if low == "next":
                out.append(["next"])
            elif low == "hasnext":
                out.append(["hasNext"])
            else:
                raise ValueError(f"Unrecognized CombinationIterator op: {tok!r}")
        return out
    if prob_id == 1348:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_rec = re.fullmatch(r"recordTweet\s*\(\s*['\"]?([\w.-]+)['\"]?\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_rec:
                out.append(["recordTweet", m_rec.group(1), int(m_rec.group(2))])
                continue
            m_get = re.fullmatch(
                r"(?:getTweetCountsPerFrequency|get)\s*\(\s*['\"]?(\w+)['\"]?\s*,\s*['\"]?([\w.-]+)['\"]?\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)",
                tok, re.I,
            )
            if m_get:
                out.append(["getTweetCountsPerFrequency", m_get.group(1), m_get.group(2), int(m_get.group(3)), int(m_get.group(4))])
                continue
            raise ValueError(f"Unrecognized TweetCounts op: {tok!r}")
        return out
    if prob_id == 1352:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_add = re.fullmatch(r"add\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_add:
                out.append(["add", int(m_add.group(1))])
                continue
            m_gp = re.fullmatch(r"getProduct\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_gp:
                out.append(["getProduct", int(m_gp.group(1))])
                continue
            raise ValueError(f"Unrecognized ProductOfNumbers op: {tok!r}")
        return out
    if prob_id == 1381:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_push = re.fullmatch(r"push\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_push:
                out.append(["push", int(m_push.group(1))])
                continue
            if re.fullmatch(r"pop\s*\(\s*\)", tok, re.I):
                out.append(["pop"])
                continue
            m_inc = re.fullmatch(r"(?:increment|inc)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_inc:
                out.append(["increment", int(m_inc.group(1)), int(m_inc.group(2))])
                continue
            raise ValueError(f"Unrecognized CustomStack op: {tok!r}")
        return out
    if prob_id == 1396:
        out = []
        def _unquote(s: str) -> str:
            s = s.strip()
            if len(s) >= 2 and s[0] == s[-1] and s[0] in ("'", '"'):
                return s[1:-1]
            return s
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_io = re.fullmatch(
                r"(checkIn|checkOut)\s*\(\s*(-?\d+)\s*,\s*(['\"][^'\"]*['\"]|[^,)]+?)\s*,\s*(-?\d+)\s*\)",
                tok, re.I,
            )
            if m_io:
                canon = "checkIn" if m_io.group(1).lower() == "checkin" else "checkOut"
                out.append([canon, int(m_io.group(2)), _unquote(m_io.group(3)), int(m_io.group(4))])
                continue
            m_avg = re.fullmatch(
                r"getAverageTime\s*\(\s*(['\"][^'\"]*['\"]|[^,)]+?)\s*,\s*(['\"][^'\"]*['\"]|[^,)]+?)\s*\)",
                tok, re.I,
            )
            if m_avg:
                out.append(["getAverageTime", _unquote(m_avg.group(1)), _unquote(m_avg.group(2))])
                continue
            raise ValueError(f"Unrecognized UndergroundSystem op: {tok!r}")
        return out
    if prob_id == 1472:
        out = []
        def _unquote(s: str) -> str:
            s = s.strip()
            if len(s) >= 2 and s[0] == s[-1] and s[0] in ("'", '"'):
                return s[1:-1]
            return s
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_v = re.fullmatch(r"visit\s*\(\s*(['\"][^'\"]*['\"]|[^)]+?)\s*\)", tok, re.I)
            if m_v:
                out.append(["visit", _unquote(m_v.group(1))])
                continue
            m_bf = re.fullmatch(r"(back|forward)\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_bf:
                out.append([m_bf.group(1).lower(), int(m_bf.group(2))])
                continue
            raise ValueError(f"Unrecognized BrowserHistory op: {tok!r}")
        return out
    if prob_id == 1476:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_u = re.fullmatch(
                r"(?:updateSubrectangle|update)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)",
                tok, re.I,
            )
            if m_u:
                out.append(["updateSubrectangle", int(m_u.group(1)), int(m_u.group(2)), int(m_u.group(3)), int(m_u.group(4)), int(m_u.group(5))])
                continue
            m_g = re.fullmatch(r"(?:getValue|get)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_g:
                out.append(["getValue", int(m_g.group(1)), int(m_g.group(2))])
                continue
            raise ValueError(f"Unrecognized SubrectangleQueries op: {tok!r}")
        return out
    if prob_id == 1483:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_g = re.fullmatch(r"(?:getKthAncestor|get)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", tok, re.I)
            if m_g:
                out.append(["getKthAncestor", int(m_g.group(1)), int(m_g.group(2))])
                continue
            raise ValueError(f"Unrecognized TreeAncestor op: {tok!r}")
        return out
    if prob_id == 1600:
        out = []
        def _unquote(s: str) -> str:
            s = s.strip()
            if len(s) >= 2 and s[0] == s[-1] and s[0] in ("'", '"'):
                return s[1:-1]
            return s
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_b = re.fullmatch(r"birth\s*\(\s*(['\"][^'\"]*['\"]|[^,)]+?)\s*,\s*(['\"][^'\"]*['\"]|[^,)]+?)\s*\)", tok, re.I)
            if m_b:
                out.append(["birth", _unquote(m_b.group(1)), _unquote(m_b.group(2))])
                continue
            m_d = re.fullmatch(r"death\s*\(\s*(['\"][^'\"]*['\"]|[^)]+?)\s*\)", tok, re.I)
            if m_d:
                out.append(["death", _unquote(m_d.group(1))])
                continue
            if re.fullmatch(r"(?:getInheritanceOrder|order)\s*\(\s*\)", tok, re.I):
                out.append(["getInheritanceOrder"])
                continue
            raise ValueError(f"Unrecognized ThroneInheritance op: {tok!r}")
        return out
    if prob_id == 1603:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_c = re.fullmatch(r"addCar\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_c:
                out.append(["addCar", int(m_c.group(1))])
                continue
            raise ValueError(f"Unrecognized ParkingSystem op: {tok!r}")
        return out
    if prob_id == 1622:
        out = []
        for tok in re.split(r"[;\n]+", ops_raw):
            tok = tok.strip()
            if not tok:
                continue
            m_op = re.fullmatch(r"(append|addAll|multAll|getIndex)\s*\(\s*(-?\d+)\s*\)", tok, re.I)
            if m_op:
                canon = {"append": "append", "addall": "addAll", "multall": "multAll", "getindex": "getIndex"}[m_op.group(1).lower()]
                out.append([canon, int(m_op.group(2))])
                continue
            raise ValueError(f"Unrecognized Fancy op: {tok!r}")
        return out
    raise ValueError(f"Unsupported OOP problem: {prob_id}")


def adapt_js_args(spec: SolutionSpec, raw_args: list[Any]) -> list[Any]:
    """Convert string-encoded JS preset/random inputs into canonical JSON structures for C/C++."""
    if spec.special_kind == "next_right_tree":
        if len(raw_args) != 1:
            raise ValueError(f"expected 1 arg for #{spec.prob_id}, got {len(raw_args)}")
        return [parse_tree_str(raw_args[0])]
    if spec.special_kind == "clone_graph":
        if len(raw_args) != 1:
            raise ValueError(f"expected 1 arg for #133, got {len(raw_args)}")
        v = raw_args[0]
        if isinstance(v, str):
            s = v.strip()
            return [[] if not s else json.loads(s)]
        return [v]
    if spec.special_kind in ("random_list", "cycle_bool", "cycle_entry"):
        return raw_args
    if spec.special_kind == "intersect_lists":
        return raw_args
    if spec.special_kind == "oop_146":
        if len(raw_args) != 2:
            raise ValueError("expected [capacity, ops] for #146")
        return [raw_args[0], parse_oop_ops(146, str(raw_args[1]))]
    if spec.special_kind == "oop_155":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #155")
        return [parse_oop_ops(155, str(raw_args[0]))]
    if spec.special_kind == "oop_173":
        if len(raw_args) != 2:
            raise ValueError("expected [tree, ops] for #173")
        return [parse_tree_str(raw_args[0]), parse_oop_ops(173, str(raw_args[1]))]
    if spec.special_kind == "lca_tree":
        if len(raw_args) != 3:
            raise ValueError(f"expected [tree, p, q] for #{spec.prob_id}")
        return [parse_tree_str(raw_args[0]), raw_args[1], raw_args[2]]
    if spec.special_kind in ("delete_list_node", "first_bad_version"):
        return raw_args
    if spec.special_kind in ("oop_208", "oop_211", "oop_225", "oop_232"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [ops] for #{spec.prob_id}")
        return [parse_oop_ops(spec.prob_id, str(raw_args[0]))]
    if spec.special_kind == "oop_284":
        if len(raw_args) != 2:
            raise ValueError("expected [nums, ops] for #284")
        return [raw_args[0], parse_oop_ops(284, str(raw_args[1]))]
    if spec.special_kind == "oop_295":
        if len(raw_args) != 1:
            raise ValueError("expected [stream] for #295")
        return [raw_args[0]]
    if spec.special_kind == "oop_297":
        if len(raw_args) != 1:
            raise ValueError("expected [tree] for #297")
        return [parse_tree_str(raw_args[0])]
    if spec.special_kind in ("guess_number", "random_list_node", "shuffle_array", "mini_parser", "random_pick_index"):
        return raw_args
    if spec.special_kind == "oop_303":
        if len(raw_args) != 2:
            raise ValueError("expected [nums, queries] for #303")
        return [raw_args[0], parse_oop_ops(303, str(raw_args[1]))]
    if spec.special_kind == "oop_304":
        if len(raw_args) != 2:
            raise ValueError("expected [matrix, queries] for #304")
        mv = raw_args[0]
        if isinstance(mv, str):
            ms = mv.strip()
            if not ms:
                mat = []
            elif ms.startswith("["):
                mat = json.loads(ms)
            else:
                mat = [[int(x.strip()) for x in r.split(",") if x.strip()] for r in re.split(r"[;/\n]+", ms) if r.strip()]
        else:
            mat = mv
        return [mat, parse_oop_ops(304, str(raw_args[1]))]
    if spec.special_kind == "oop_307":
        if len(raw_args) != 2:
            raise ValueError("expected [nums, ops] for #307")
        return [raw_args[0], parse_oop_ops(307, str(raw_args[1]))]
    if spec.special_kind == "oop_341":
        if len(raw_args) != 1:
            raise ValueError("expected [nestedList] for #341")
        v = raw_args[0]
        return [json.loads(v) if isinstance(v, str) else v]
    if spec.special_kind == "oop_352":
        if len(raw_args) != 1:
            raise ValueError("expected [stream] for #352")
        return [raw_args[0]]
    if spec.special_kind == "oop_355":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #355")
        return [parse_oop_ops(355, str(raw_args[0]))]
    if spec.special_kind in ("oop_380", "oop_381"):
        if len(raw_args) != 2:
            raise ValueError(f"expected [ops, seed] for #{spec.prob_id}")
        return [parse_oop_ops(spec.prob_id, str(raw_args[0])), raw_args[1]]
    if spec.special_kind in ("quad_tree", "multilevel_dll"):
        if len(raw_args) != 1:
            raise ValueError(f"expected 1 arg for #{spec.prob_id}")
        v = raw_args[0]
        return [json.loads(v) if isinstance(v, str) else v]
    if spec.special_kind in ("nary_level_order", "nary_preorder", "nary_postorder", "oop_449"):
        if len(raw_args) != 1:
            raise ValueError(f"expected 1 arg for #{spec.prob_id}")
        return [parse_tree_str(raw_args[0])]
    if spec.special_kind in ("rand10", "rand_flip_matrix"):
        return raw_args
    if spec.special_kind == "rand_circle":
        if len(raw_args) != 5:
            raise ValueError("expected 5 args for #478")
        return [float(raw_args[i]) for i in range(5)]
    if spec.special_kind == "rand_rects":
        if len(raw_args) != 2:
            raise ValueError("expected [rects, draws] for #497")
        v = raw_args[0]
        return [json.loads(v) if isinstance(v, str) else v, raw_args[1]]
    if spec.special_kind == "oop_432":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #432")
        return [parse_oop_ops(432, str(raw_args[0]))]
    if spec.special_kind == "oop_460":
        if len(raw_args) != 2:
            raise ValueError("expected [capacity, ops] for #460")
        return [raw_args[0], parse_oop_ops(460, str(raw_args[1]))]
    if spec.special_kind == "rand_weight":
        return raw_args
    if spec.special_kind == "quad_tree_or":
        if len(raw_args) != 2:
            raise ValueError("expected [first, second] for #558")
        grids = []
        for g in raw_args:
            if isinstance(g, str):
                s = g.strip()
                if s.startswith("["):
                    grids.append(json.loads(s))
                else:
                    grids.append([[int(c) for c in row.strip() if c in "01"] for row in s.split("/") if row.strip()])
            else:
                grids.append(g)
        return grids
    if spec.special_kind == "nary_max_depth":
        if len(raw_args) != 1:
            raise ValueError("expected [parents] for #559")
        v = raw_args[0]
        if isinstance(v, list):
            return [v]
        s = str(v).strip()
        if not s or s.lower() == "null":
            return [[]]
        if s.lower() == "root":
            return [[-1]]
        return [[-1] + [int(x.strip()) for x in s.split(",") if x.strip()]]
    if spec.special_kind in ("oop_622", "oop_622_c"):
        if len(raw_args) != 2:
            raise ValueError("expected [k, ops] for #622")
        return [raw_args[0], parse_oop_ops(622, str(raw_args[1]))]
    if spec.special_kind == "oop_641":
        if len(raw_args) != 2:
            raise ValueError("expected [k, ops] for #641")
        return [raw_args[0], parse_oop_ops(641, str(raw_args[1]))]
    if spec.special_kind == "oop_676":
        if len(raw_args) != 2:
            raise ValueError("expected [dictionary, queries] for #676")
        def _parse_str_list(v: Any) -> list[str]:
            if isinstance(v, list):
                return [str(x) for x in v]
            s = str(v).strip()
            if not s:
                return []
            if s.startswith("["):
                return [str(x) for x in json.loads(s)]
            return [x.strip() for x in s.split(",") if x.strip()]
        return [_parse_str_list(raw_args[0]), _parse_str_list(raw_args[1])]
    if spec.special_kind == "oop_677":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #677")
        return [parse_oop_ops(677, str(raw_args[0]))]
    if spec.special_kind == "oop_703":
        if len(raw_args) != 3:
            raise ValueError("expected [k, nums, ops] for #703")
        nums = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [int(raw_args[0]), nums, parse_oop_ops(703, str(raw_args[2]))]
    if spec.special_kind in ("oop_705", "oop_706", "oop_707", "oop_715", "oop_729", "oop_731", "oop_732"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [ops] for #{spec.prob_id}")
        return [parse_oop_ops(spec.prob_id, str(raw_args[0]))]
    if spec.special_kind == "oop_710":
        if len(raw_args) != 3:
            raise ValueError("expected [n, blacklist, ops] for #710")
        bl = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [int(raw_args[0]), bl, parse_oop_ops(710, str(raw_args[2]))]
    if spec.special_kind == "split_list_parts":
        if len(raw_args) != 2:
            raise ValueError("expected [head, k] for #725")
        head = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [head, int(raw_args[1])]
    if spec.special_kind == "next_greatest_letter":
        if len(raw_args) != 2:
            raise ValueError("expected [letters, target] for #744")
        letters = json.loads(raw_args[0]) if isinstance(raw_args[0], str) and raw_args[0].strip().startswith("[") else raw_args[0]
        return [letters, str(raw_args[1])]
    if spec.special_kind == "shortest_to_char":
        if len(raw_args) != 2:
            raise ValueError("expected [s, c] for #821")
        return [str(raw_args[0]), str(raw_args[1])]
    if spec.special_kind == "guess_word":
        if len(raw_args) != 2:
            raise ValueError("expected [secret, words] for #843")
        words = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [str(raw_args[0]), words]
    if spec.special_kind == "oop_855":
        if len(raw_args) != 2:
            raise ValueError("expected [n, ops] for #855")
        return [int(raw_args[0]), parse_oop_ops(855, str(raw_args[1]))]
    if spec.special_kind == "distance_k_tree":
        if len(raw_args) != 3:
            raise ValueError("expected [root, target, k] for #863")
        root_arr = parse_tree_str(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [root_arr, int(raw_args[1]), int(raw_args[2])]
    if spec.special_kind == "oop_895":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #895")
        return [parse_oop_ops(895, str(raw_args[0]))]
    if spec.special_kind == "oop_900":
        if len(raw_args) != 2:
            raise ValueError("expected [encoding, ops] for #900")
        enc = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [enc, parse_oop_ops(900, str(raw_args[1]))]
    if spec.special_kind in ("oop_901", "oop_933", "oop_981"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [ops] for #{spec.prob_id}")
        return [parse_oop_ops(spec.prob_id, str(raw_args[0]))]
    if spec.special_kind == "oop_911":
        if len(raw_args) != 3:
            raise ValueError("expected [persons, times, ops] for #911")
        persons = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        times = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [persons, times, parse_oop_ops(911, str(raw_args[2]))]
    if spec.special_kind == "oop_919":
        if len(raw_args) != 2:
            raise ValueError("expected [root, ops] for #919")
        root_arr = parse_tree_str(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [root_arr, parse_oop_ops(919, str(raw_args[1]))]
    if spec.special_kind == "oop_1032":
        if len(raw_args) != 2:
            raise ValueError("expected [words, ops] for #1032")
        words = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [words, parse_oop_ops(1032, str(raw_args[1]))]
    if spec.special_kind == "mountain_array":
        if len(raw_args) != 2:
            raise ValueError("expected [target, mountainArr] for #1095")
        arr = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [int(raw_args[0]), arr]
    if spec.special_kind in ("oop_1115", "oop_1116"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [n] for #{spec.prob_id}")
        return [int(raw_args[0])]
    if spec.special_kind == "oop_1117":
        if len(raw_args) != 1:
            raise ValueError("expected [water] for #1117")
        return [str(raw_args[0])]
    if spec.special_kind == "oop_1146":
        if len(raw_args) != 2:
            raise ValueError("expected [length, ops] for #1146")
        return [int(raw_args[0]), parse_oop_ops(1146, str(raw_args[1]))]
    if spec.special_kind == "oop_1157":
        if len(raw_args) != 2:
            raise ValueError("expected [arr, ops] for #1157")
        arr = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [arr, parse_oop_ops(1157, str(raw_args[1]))]
    if spec.special_kind == "oop_1172":
        if len(raw_args) != 2:
            raise ValueError("expected [capacity, ops] for #1172")
        return [int(raw_args[0]), parse_oop_ops(1172, str(raw_args[1]))]
    if spec.special_kind == "can_make_pali":
        if len(raw_args) != 2:
            raise ValueError("expected [s, queries] for #1177")
        qs = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [str(raw_args[0]), qs]
    if spec.special_kind in ("oop_1195", "oop_1226"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [n] for #{spec.prob_id}")
        return [int(raw_args[0])]
    if spec.special_kind == "oop_1206":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #1206")
        return [parse_oop_ops(1206, str(raw_args[0]))]
    if spec.special_kind == "custom_function":
        if len(raw_args) != 2:
            raise ValueError("expected [function_id, z] for #1237")
        return [int(raw_args[0]), int(raw_args[1])]
    if spec.special_kind == "oop_1261":
        if len(raw_args) != 2:
            raise ValueError("expected [root, ops] for #1261")
        root = parse_tree_str(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [root, parse_oop_ops(1261, str(raw_args[1]))]
    if spec.special_kind == "oop_1286":
        if len(raw_args) != 3:
            raise ValueError("expected [characters, combinationLength, ops] for #1286")
        return [str(raw_args[0]), int(raw_args[1]), parse_oop_ops(1286, str(raw_args[2]))]
    if spec.special_kind == "sum_even_grandparent":
        if len(raw_args) != 1:
            raise ValueError("expected [root] for #1315")
        return [parse_tree_str(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]]
    if spec.special_kind in ("oop_1348", "oop_1352"):
        if len(raw_args) != 1:
            raise ValueError(f"expected [ops] for #{spec.prob_id}")
        return [parse_oop_ops(spec.prob_id, str(raw_args[0]))]
    if spec.special_kind == "max_students":
        if len(raw_args) != 1:
            raise ValueError("expected [seats] for #1349")
        return [json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]]
    if spec.special_kind == "oop_1357":
        if len(raw_args) != 5:
            raise ValueError("expected [n, discount, products, prices, bills] for #1357")
        bills = json.loads(raw_args[4]) if isinstance(raw_args[4], str) else raw_args[4]
        return [int(raw_args[0]), int(raw_args[1]), raw_args[2], raw_args[3], bills]
    if spec.special_kind == "days_between_dates":
        if len(raw_args) != 2:
            raise ValueError("expected [date1, date2] for #1360")
        return [str(raw_args[0]), str(raw_args[1])]
    if spec.special_kind == "cloned_tree_target":
        if len(raw_args) != 2:
            raise ValueError("expected [root, targetVal] for #1379")
        root_arr = parse_tree_str(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [root_arr, int(raw_args[1])]
    if spec.special_kind == "oop_1381":
        if len(raw_args) != 2:
            raise ValueError("expected [maxSize, ops] for #1381")
        return [int(raw_args[0]), parse_oop_ops(1381, str(raw_args[1]))]
    if spec.special_kind == "oop_1396":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #1396")
        return [parse_oop_ops(1396, str(raw_args[0]))]
    if spec.special_kind == "min_time_apples":
        if len(raw_args) != 3:
            raise ValueError("expected [n, edges, hasApple] for #1443")
        edges = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        has_apple = json.loads(raw_args[2]) if isinstance(raw_args[2], str) else raw_args[2]
        return [int(raw_args[0]), edges, [bool(x) for x in has_apple]]
    if spec.special_kind == "oop_1472":
        if len(raw_args) != 2:
            raise ValueError("expected [homepage, ops] for #1472")
        return [str(raw_args[0]), parse_oop_ops(1472, str(raw_args[1]))]
    if spec.special_kind == "oop_1476":
        if len(raw_args) != 2:
            raise ValueError("expected [rectangle, ops] for #1476")
        rect = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [rect, parse_oop_ops(1476, str(raw_args[1]))]
    if spec.special_kind == "oop_1483":
        if len(raw_args) != 3:
            raise ValueError("expected [n, parent, ops] for #1483")
        parent = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [int(raw_args[0]), parent, parse_oop_ops(1483, str(raw_args[2]))]
    if spec.special_kind == "min_semesters":
        if len(raw_args) != 3:
            raise ValueError("expected [n, relations, k] for #1494")
        rels = json.loads(raw_args[1]) if isinstance(raw_args[1], str) else raw_args[1]
        return [int(raw_args[0]), rels, int(raw_args[2])]
    if spec.special_kind == "reformat_date":
        if len(raw_args) != 1:
            raise ValueError("expected [date] for #1507")
        return [str(raw_args[0])]
    if spec.special_kind == "service_centre":
        if len(raw_args) != 1:
            raise ValueError("expected [positions] for #1515")
        pos = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [pos]
    if spec.special_kind == "is_printable":
        if len(raw_args) != 1:
            raise ValueError("expected [targetGrid] for #1591")
        grid = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        return [grid]
    if spec.special_kind == "oop_1600":
        if len(raw_args) != 2:
            raise ValueError("expected [kingName, ops] for #1600")
        return [str(raw_args[0]), parse_oop_ops(1600, str(raw_args[1]))]
    if spec.special_kind == "oop_1603":
        if len(raw_args) != 4:
            raise ValueError("expected [big, medium, small, ops] for #1603")
        return [int(raw_args[0]), int(raw_args[1]), int(raw_args[2]), parse_oop_ops(1603, str(raw_args[3]))]
    if spec.special_kind == "visible_points":
        if len(raw_args) != 3:
            raise ValueError("expected [points, angle, location] for #1610")
        pts = json.loads(raw_args[0]) if isinstance(raw_args[0], str) else raw_args[0]
        loc = json.loads(raw_args[2]) if isinstance(raw_args[2], str) else raw_args[2]
        return [pts, int(raw_args[1]), loc]
    if spec.special_kind == "oop_1622":
        if len(raw_args) != 1:
            raise ValueError("expected [ops] for #1622")
        return [parse_oop_ops(1622, str(raw_args[0]))]
    if spec.special_kind == "employee_imp":
        if len(raw_args) != 2:
            raise ValueError("expected [employees, id] for #690")
        v = raw_args[0]
        return [json.loads(v) if isinstance(v, str) else v, raw_args[1]]

    if spec.prob_id == 209 and len(raw_args) == 2 and isinstance(raw_args[0], list):
        raw_args = [raw_args[1], raw_args[0]]
    if spec.prob_id == 222 and len(raw_args) == 1 and is_exact_int(raw_args[0]):
        return [list(range(1, raw_args[0] + 1))]
    if spec.prob_id == 388 and len(raw_args) == 1 and isinstance(raw_args[0], str):
        return [raw_args[0].replace("\\n", "\n").replace("\\t", "\t")]
    if spec.prob_id == 399 and len(raw_args) == 2 and isinstance(raw_args[0], str) and isinstance(raw_args[1], str):
        eqs: list[list[str]] = []
        vals: list[float] = []
        for tok in re.split(r"[,;\n]+", raw_args[0]):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"([^/=\s]+)\s*/\s*([^/=\s]+)\s*=\s*(-?\d+(?:\.\d+)?)", tok)
            if not m:
                raise ValueError(f"Unrecognized equation: {tok!r}")
            eqs.append([m.group(1), m.group(2)])
            vals.append(float(m.group(3)))
        qs: list[list[str]] = []
        for tok in re.split(r"[,;\n]+", raw_args[1]):
            tok = tok.strip()
            if not tok:
                continue
            m = re.fullmatch(r"([^/=\s]+)\s*/\s*([^/=\s]+)", tok)
            if not m:
                raise ValueError(f"Unrecognized query: {tok!r}")
            qs.append([m.group(1), m.group(2)])
        return [eqs, vals, qs]

    in_params = [p for p in spec.params if not p.is_out_size and not p.is_out_col_sizes]
    if len(raw_args) != len(in_params):
        raise ValueError(f"arg count mismatch: js={len(raw_args)}, cpp={len(in_params)}")
    adapted: list[Any] = []
    for p, val in zip(in_params, raw_args):
        nt = p.norm_type
        if nt == "vector<ListNode*>" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            else:
                groups = []
                for seg in s.split("|"):
                    seg = seg.strip()
                    if not seg:
                        groups.append([])
                    else:
                        groups.append([int(x.strip()) for x in seg.split(",") if x.strip()])
                adapted.append(groups)
        elif nt == "vector<vector<char>>" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            else:
                if "/" in s:
                    sep = "/"
                elif ";" in s:
                    sep = ";"
                elif "," in s and all(len(tok.strip()) > 1 for tok in s.split(",") if tok.strip()):
                    sep = ","
                else:
                    sep = "\n"
                rows = []
                for row in s.split(sep):
                    row = row.strip()
                    if not row:
                        continue
                    if sep != "," and "," in row:
                        rows.append([c.strip() for c in row.split(",") if c.strip()])
                    else:
                        rows.append(list(row))
                adapted.append(rows)
        elif (nt == "vector<vector<int>>" or p.is_c_matrix) and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            elif spec.prob_id == 310:
                rows = []
                for tok in re.split(r"[,;\n]+", s):
                    tok = tok.strip()
                    if not tok:
                        continue
                    m = re.fullmatch(r"(-?\d+)\s*-\s*(-?\d+)", tok)
                    if not m:
                        raise ValueError(f"Unrecognized #310 edge: {tok!r}")
                    rows.append([int(m.group(1)), int(m.group(2))])
                adapted.append(rows)
            elif spec.prob_id == 354 and "x" in s.lower():
                rows = []
                for tok in re.split(r"[,;\n]+", s):
                    tok = tok.strip()
                    if not tok:
                        continue
                    m = re.fullmatch(r"(-?\d+)\s*[xX]\s*(-?\d+)", tok)
                    if not m:
                        raise ValueError(f"Unrecognized #354 envelope: {tok!r}")
                    rows.append([int(m.group(1)), int(m.group(2))])
                adapted.append(rows)
            else:
                sep = ";" if ";" in s else "/"
                rows = []
                for row in s.split(sep):
                    row = row.strip()
                    if not row:
                        continue
                    if spec.prob_id in (289, 542, 547) and "," not in row:
                        rows.append([int(c) for c in row if c in "01"])
                    else:
                        rows.append([int(x.strip()) for x in row.split(",") if x.strip()])
                adapted.append(rows)
        elif nt == "vector<vector<string>>" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            elif spec.prob_id == 332:
                rows = []
                for tok in re.split(r"[,;\n]+", s):
                    tok = tok.strip()
                    if not tok:
                        continue
                    m = re.fullmatch(r"([^-]+)-([^-]+)", tok)
                    if not m:
                        raise ValueError(f"Unrecognized #332 ticket: {tok!r}")
                    rows.append([m.group(1).strip(), m.group(2).strip()])
                adapted.append(rows)
            else:
                adapted.append(json.loads(s))
        elif nt == "vector<char>" and isinstance(val, str):
            s = val.strip()
            if s.startswith("["):
                adapted.append([str(x) for x in json.loads(s)])
            else:
                adapted.append(list(val))
        elif nt == "vector<string>" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            elif spec.prob_id == 609:
                adapted.append([x.strip() for x in re.split(r"[;\n]+", s) if x.strip()])
            else:
                toks = []
                for x in s.split(","):
                    t = x.strip()
                    if not t:
                        continue
                    if len(t) >= 2 and ((t[0] == '"' and t[-1] == '"') or (t[0] == "'" and t[-1] == "'")):
                        t = t[1:-1]
                    toks.append(t)
                adapted.append(toks)
        elif nt == "vector<int>" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            else:
                adapted.append([int(x.strip()) for x in s.split(",") if x.strip()])
        elif nt == "ListNode*" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            elif s.startswith("["):
                adapted.append(json.loads(s))
            else:
                adapted.append([int(x.strip()) for x in s.split(",") if x.strip()])
        elif nt == "TreeNode*" and isinstance(val, str):
            adapted.append(parse_tree_str(val))
        else:
            adapted.append(val)
    return adapted


def strip_trailing_nulls(arr: list[Any]) -> list[Any]:
    out = list(arr)
    while out and out[-1] is None:
        out.pop()
    return out


def validate_explicit_result(val: Any, target_type: str) -> tuple[bool, Any, str]:
    """Strict non-lossy validation for explicit `last.result` fields."""
    t = "string" if target_type == "char*" else target_type
    if t == "multi_k_nums":
        if not isinstance(val, dict) or "k" not in val or "nums" not in val:
            return False, None, f"expected {{k, nums}} object, got {val!r}"
        k = val["k"]
        nums = val["nums"]
        if not (is_exact_int(k) and k >= 0):
            return False, None, f"expected non-negative int k, got {k!r}"
        ok, arr, err = validate_explicit_result(nums, "vector<int>")
        if not ok:
            return False, None, err
        if len(arr) != k:
            return False, None, f"expected len(nums) == k ({k}), got {len(arr)}"
        return True, {"k": k, "nums": arr}, ""
    if t == "multi_k_chars":
        if not isinstance(val, dict) or "k" not in val or "chars" not in val:
            return False, None, f"expected {{k, chars}} object, got {val!r}"
        k = val["k"]
        chars = val["chars"]
        if not (is_exact_int(k) and k >= 0):
            return False, None, f"expected non-negative int k, got {k!r}"
        ok, arr, err = validate_explicit_result(chars, "vector<char>")
        if not ok:
            return False, None, err
        if len(arr) != k:
            return False, None, f"expected len(chars) == k ({k}), got {len(arr)}"
        return True, {"k": k, "chars": arr}, ""
    if t == "quad_tree":
        if not isinstance(val, list):
            return False, None, f"expected quad tree array, got {val!r}"
        for item in val:
            if item is None:
                continue
            if not (
                isinstance(item, list)
                and len(item) == 2
                and is_exact_int(item[0]) and item[0] in (0, 1)
                and is_exact_int(item[1]) and item[1] in (0, 1)
            ):
                return False, None, f"expected [isLeaf, val] or null in quad tree, got {item!r}"
        return True, strip_trailing_nulls(val), ""
    if t == "oop_results_str":
        if isinstance(val, list) and all(x is None or isinstance(x, str) for x in val):
            return True, list(val), ""
        return False, None, f"expected array of str|null, got {val!r}"
    if t == "oop_results_str_nested":
        if isinstance(val, list) and all(
            x is None or (isinstance(x, list) and all(isinstance(s, str) for s in x))
            for x in val
        ):
            return True, [list(x) if isinstance(x, list) else None for x in val], ""
        return False, None, f"expected array of array<str>|null, got {val!r}"
    if t == "oop_results_float":
        if isinstance(val, list) and all(x is None or is_finite_number(x) for x in val):
            return True, [None if x is None else float(x) for x in val], ""
        return False, None, f"expected array of number|null, got {val!r}"
    if t == "oop_results_mixed":
        if isinstance(val, list) and all(x is None or isinstance(x, (str, bool)) for x in val):
            return True, list(val), ""
        return False, None, f"expected array of str|bool|null, got {val!r}"
    if t == "int":
        if is_exact_int(val) and INT32_MIN <= val <= INT32_MAX:
            return True, val, ""
        return False, None, f"expected int32, got {val!r}"
    if t == "nullable_int":
        if val is None or (is_exact_int(val) and INT32_MIN <= val <= INT32_MAX):
            return True, val, ""
        return False, None, f"expected int32|null, got {val!r}"
    if t == "uint32_t":
        if is_exact_int(val) and 0 <= val <= UINT32_MAX:
            return True, val, ""
        return False, None, f"expected uint32, got {val!r}"
    if t == "next_right_tree":
        if isinstance(val, list) and all(x == "#" or (is_exact_int(x) and INT32_MIN <= x <= INT32_MAX) for x in val):
            return True, list(val), ""
        return False, None, f"expected array of int32|'#', got {val!r}"
    if t == "oop_results":
        if isinstance(val, list) and all(x is None or isinstance(x, bool) or (is_exact_int(x) and INT32_MIN <= x <= INT32_MAX) for x in val):
            return True, list(val), ""
        return False, None, f"expected array of int32|bool|null, got {val!r}"
    if t in ("long", "long long"):
        if is_exact_int(val) and INT64_MIN <= val <= INT64_MAX:
            return True, val, ""
        return False, None, f"expected int64, got {val!r}"
    if t == "double":
        if is_finite_number(val):
            return True, float(val), ""
        return False, None, f"expected finite number, got {val!r}"
    if t == "bool":
        if isinstance(val, bool):
            return True, val, ""
        return False, None, f"expected boolean, got {val!r}"
    if t == "string":
        if isinstance(val, str):
            return True, val, ""
        return False, None, f"expected string, got {val!r}"
    if t == "char":
        if isinstance(val, str) and len(val) == 1:
            return True, val, ""
        return False, None, f"expected 1-char string, got {val!r}"
    if t == "vector<char>":
        if isinstance(val, list) and all(isinstance(x, str) and len(x) == 1 for x in val):
            return True, list(val), ""
        return False, None, f"expected array<1-char string>, got {val!r}"
    if t == "nested_int":
        def _ok_ni(x: Any) -> bool:
            if is_exact_int(x) and INT32_MIN <= x <= INT32_MAX:
                return True
            if isinstance(x, list):
                return all(_ok_ni(e) for e in x)
            return False
        if _ok_ni(val):
            return True, val, ""
        return False, None, f"expected nested int32/array, got {val!r}"
    if t == "oop_results_nested":
        if isinstance(val, list) and all(
            x is None
            or isinstance(x, bool)
            or (is_exact_int(x) and INT32_MIN <= x <= INT32_MAX)
            or (isinstance(x, list) and all(is_exact_int(e) and INT32_MIN <= e <= INT32_MAX for e in x))
            for x in val
        ):
            return True, [list(x) if isinstance(x, list) else x for x in val], ""
        return False, None, f"expected array of int32|bool|null|array<int32>, got {val!r}"
    if t in ("vector<int>", "ListNode*"):
        if isinstance(val, list) and all(is_exact_int(x) and INT32_MIN <= x <= INT32_MAX for x in val):
            return True, list(val), ""
        return False, None, f"expected int32 array, got {val!r}"
    if t == "vector<double>":
        if isinstance(val, list) and all(is_finite_number(x) for x in val):
            return True, [float(x) for x in val], ""
        return False, None, f"expected finite number array, got {val!r}"
    if t == "TreeNode*":
        if isinstance(val, list) and all(x is None or (is_exact_int(x) and INT32_MIN <= x <= INT32_MAX) for x in val):
            return True, strip_trailing_nulls(val), ""
        return False, None, f"expected level-order int32|null array, got {val!r}"
    if t == "vector<TreeNode*>":
        if not isinstance(val, list):
            return False, None, f"expected array of TreeNode* arrays, got {val!r}"
        norm_trees = []
        for row in val:
            ok, tree, err = validate_explicit_result(row, "TreeNode*")
            if not ok:
                return False, None, err
            norm_trees.append(tree)
        return True, norm_trees, ""
    if t == "vector<bool>":
        if isinstance(val, list) and all(isinstance(x, bool) for x in val):
            return True, list(val), ""
        return False, None, f"expected boolean array, got {val!r}"
    if t == "vector<string>":
        if isinstance(val, list) and all(isinstance(x, str) for x in val):
            return True, list(val), ""
        return False, None, f"expected string array, got {val!r}"
    if t == "vector<vector<int>>":
        if isinstance(val, list) and all(
            isinstance(row, list) and all(is_exact_int(x) and INT32_MIN <= x <= INT32_MAX for x in row)
            for row in val
        ):
            return True, [list(r) for r in val], ""
        return False, None, f"expected array<array<int32>>, got {val!r}"
    if t == "vector<vector<char>>":
        if isinstance(val, list) and all(
            isinstance(row, list) and all(isinstance(x, str) and len(x) == 1 for x in row)
            for row in val
        ):
            return True, [list(r) for r in val], ""
        return False, None, f"expected array<array<1-char string>>, got {val!r}"
    if t == "vector<vector<string>>":
        if isinstance(val, list) and all(isinstance(row, list) and all(isinstance(x, str) for x in row) for row in val):
            return True, [list(r) for r in val], ""
        return False, None, f"expected array<array<string>>, got {val!r}"
    return False, None, f"unsupported explicit result type: {target_type}"


def coerce_heuristic(val: Any, target_type: str) -> tuple[bool, Any]:
    """Permissive display-string coercion reserved strictly for legacy heuristics."""
    if val is None:
        return False, None
    t = "string" if target_type == "char*" else target_type
    if t == "int":
        if is_exact_int(val) and INT32_MIN <= val <= INT32_MAX:
            return True, val
        if isinstance(val, str):
            m = re.fullmatch(r"\s*(-?\d+)\s*", val)
            if m:
                iv = int(m.group(1))
                if INT32_MIN <= iv <= INT32_MAX:
                    return True, iv
        return False, None
    if t == "double":
        if is_finite_number(val):
            return True, float(val)
        if isinstance(val, str):
            m = re.fullmatch(r"\s*(-?\d+(?:\.\d+)?)\s*", val)
            if m:
                return True, float(m.group(1))
        return False, None
    if t == "bool":
        if isinstance(val, bool):
            return True, val
        if isinstance(val, str):
            low = val.strip().lower()
            if low in ("true", "false"):
                return True, low == "true"
        return False, None
    if t == "string":
        return (True, val) if isinstance(val, str) else (False, None)
    if t in ("vector<int>", "ListNode*"):
        if isinstance(val, list) and all(is_exact_int(x) for x in val):
            return True, list(val)
        if isinstance(val, str):
            s = val.strip()
            if s.startswith("{") and s.endswith("}"):
                s = "[" + s[1:-1] + "]"
            try:
                parsed = json.loads(s)
                ok, out, _ = validate_explicit_result(parsed, t)
                if ok:
                    return True, out
            except Exception:
                return False, None
        return False, None
    if t == "vector<vector<int>>":
        if isinstance(val, str):
            try:
                val = json.loads(val.strip())
            except Exception:
                return False, None
        ok, out, _ = validate_explicit_result(val, t)
        return (True, out) if ok else (False, None)
    return False, None


def extract_js_result(case: dict[str, Any], target_type: str, strict: bool) -> tuple[str, Any, str]:
    """Returns (source, value, err) where source is EXPLICIT | EXPLICIT_INVALID | HEURISTIC | MISSING."""
    if case.get("hasExplicitResult"):
        ok, val, err = validate_explicit_result(case.get("explicitResult"), target_type)
        if ok:
            return "EXPLICIT", val, ""
        return "EXPLICIT_INVALID", None, err

    if strict:
        return "MISSING", None, ""

    vars_obj = case.get("lastVars") if isinstance(case.get("lastVars"), dict) else {}
    # Narrowed preferred keys to reduce unrelated-var overrides.
    for k in ("result", "median", "bestArea", "closest", "prefix", "total"):
        if k in vars_obj:
            ok, coerced = coerce_heuristic(vars_obj[k], target_type)
            if ok:
                return "HEURISTIC", coerced, ""

    # Unambiguous terminal-return title patterns only.
    title = str(case.get("lastTitle") or "").strip()
    t = "string" if target_type == "char*" else target_type
    if t == "vector<int>":
        m = re.search(r"\breturn\s*\{([-\d,\s]*)\}\s*$", title, re.I)
        if m:
            inner = m.group(1).strip()
            return "HEURISTIC", ([] if not inner else [int(x.strip()) for x in inner.split(",")]), ""
    elif t == "ListNode*":
        m = re.search(r"\breturn\b[^\[\]]*\[([-\d,\s]*)\]\s*`?$", title, re.I)
        if m:
            inner = m.group(1).strip()
            return "HEURISTIC", ([] if not inner else [int(x.strip()) for x in inner.split(",")]), ""
    elif t == "bool":
        m = re.search(r"(?:\breturn\b.*?(?:->|\\to|=)|\bresult\b.*=)\s*`?(true|false)`?\s*$", title, re.I)
        if m:
            return "HEURISTIC", m.group(1).lower() == "true", ""
    elif t in ("int", "long", "long long"):
        m = re.search(r"^(?:return|result|complete)\b[^=]*=\s*`?(-?\d+)`?\s*$", title, re.I) or re.search(
            r"^return\s+`?(-?\d+)`?\s*$", title, re.I
        )
        if m:
            return "HEURISTIC", int(m.group(1)), ""
    elif t == "double":
        m = re.search(r"^(?:return|result|complete)\b[^=]*=\s*`?(-?\d+(?:\.\d+)?)`?\s*$", title, re.I)
        if m:
            return "HEURISTIC", float(m.group(1)), ""
    elif t == "string":
        m = re.search(r'^return\s+(?:[^"]*\s=\s*)?["\u201c]([^"\u201d]*)["\u201d]\s*$', title, re.I)
        if m:
            return "HEURISTIC", m.group(1), ""

    return "MISSING", None, ""


def is_palindrome(s: str) -> bool:
    return s == s[::-1]


def compare_results(prob_id: int, ret_type: str, args: list[Any], cpp_val: Any, js_val: Any) -> bool:
    if prob_id == 1:
        nums, target = args[0], args[1]
        cpp_ok, cpp_pair, _ = validate_explicit_result(cpp_val, "vector<int>")
        js_ok, js_pair, _ = validate_explicit_result(js_val, "vector<int>")
        if not cpp_ok or not js_ok:
            return False
        cpp_empty = len(cpp_pair) == 0
        js_empty = len(js_pair) == 0
        if cpp_empty != js_empty:
            return False
        if cpp_empty:
            return True
        if len(cpp_pair) != 2 or len(js_pair) != 2:
            return False
        def valid_pair(pair: list[int]) -> bool:
            i, j = pair
            return i != j and 0 <= i < len(nums) and 0 <= j < len(nums) and nums[i] + nums[j] == target
        return valid_pair(cpp_pair) and valid_pair(js_pair)

    if prob_id == 4:
        if not (is_finite_number(cpp_val) and is_finite_number(js_val)):
            return False
        return math.isclose(float(cpp_val), float(js_val), rel_tol=0.0, abs_tol=1e-9)

    if prob_id == 50:
        if not (is_finite_number(cpp_val) and is_finite_number(js_val)):
            return False
        return math.isclose(float(cpp_val), float(js_val), rel_tol=1e-5, abs_tol=1e-5)

    if ret_type == "double":
        if not (is_finite_number(cpp_val) and is_finite_number(js_val)):
            return False
        tol = 1e-5 if prob_id == 1515 else (
            1e-6 if prob_id in (643, 688, 808, 812, 813, 837, 857, 963, 1227, 1344, 1377, 1467, 1491, 1514, 1619) else 1e-9
        )
        return math.isclose(float(cpp_val), float(js_val), rel_tol=tol, abs_tol=tol)

    if prob_id == 5:
        s = args[0]
        return (
            isinstance(cpp_val, str)
            and isinstance(js_val, str)
            and js_val in s
            and is_palindrome(js_val)
            and len(js_val) == len(cpp_val)
        )

    if prob_id in (15, 18):
        k = 3 if prob_id == 15 else 4
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        if not all(len(r) == k for r in c_arr) or not all(len(r) == k for r in j_arr):
            return False
        return sorted(sorted(x) for x in c_arr) == sorted(sorted(x) for x in j_arr)

    if prob_id in (39, 40, 77, 78, 90):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(sorted(x) for x in c_arr) == sorted(sorted(x) for x in j_arr)

    if prob_id in (46, 47):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (17, 22, 93):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 30:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (49, 609):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<string>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<string>>")
        if not c_ok or not j_ok:
            return False
        return sorted(sorted(x) for x in c_arr) == sorted(sorted(x) for x in j_arr)

    if prob_id == 51:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<string>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<string>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (26, 80):
        c_ok, c_obj, _ = validate_explicit_result(cpp_val, "multi_k_nums")
        j_ok, j_obj, _ = validate_explicit_result(js_val, "multi_k_nums")
        if not c_ok or not j_ok:
            return False
        return c_obj["k"] == j_obj["k"] and c_obj["nums"] == j_obj["nums"]

    if prob_id == 27:
        c_ok, c_obj, _ = validate_explicit_result(cpp_val, "multi_k_nums")
        j_ok, j_obj, _ = validate_explicit_result(js_val, "multi_k_nums")
        if not c_ok or not j_ok:
            return False
        return c_obj["k"] == j_obj["k"] and sorted(c_obj["nums"]) == sorted(j_obj["nums"])

    if prob_id == 89:
        n = args[0]
        j_ok, seq, _ = validate_explicit_result(js_val, "vector<int>")
        if not j_ok or not is_exact_int(n) or n < 0:
            return False
        expected_len = 1 << n
        if len(seq) != expected_len or seq[0] != 0 or set(seq) != set(range(expected_len)):
            return False
        for i in range(expected_len):
            diff = seq[i] ^ seq[(i + 1) % expected_len]
            if diff <= 0 or (diff & (diff - 1)) != 0:
                return False
        return True

    if prob_id in (95, 652, 894, 1110):
        c_ok, c_trees, _ = validate_explicit_result(cpp_val, "vector<TreeNode*>")
        j_ok, j_trees, _ = validate_explicit_result(js_val, "vector<TreeNode*>")
        if not c_ok or not j_ok:
            return False
        return sorted(json.dumps(t) for t in c_trees) == sorted(json.dumps(t) for t in j_trees)

    if prob_id == 99:
        c_ok, c_tree, _ = validate_explicit_result(cpp_val, "TreeNode*")
        j_ok, j_tree, _ = validate_explicit_result(js_val, "TreeNode*")
        if not c_ok or not j_ok:
            return False
        return c_tree == j_tree

    if prob_id in (105, 106, 114):
        c_ok, c_tree, _ = validate_explicit_result(cpp_val, "TreeNode*")
        j_ok, j_tree, _ = validate_explicit_result(js_val, "TreeNode*")
        if not c_ok or not j_ok:
            return False
        return c_tree == j_tree

    if prob_id in (108, 109, 1382):
        c_ok, c_tree, _ = validate_explicit_result(cpp_val, "TreeNode*")
        j_ok, j_tree, _ = validate_explicit_result(js_val, "TreeNode*")
        if not c_ok or not j_ok:
            return False
        if c_tree == j_tree:
            return True
        # Accept any valid height-balanced BST with identical inorder traversal.
        def tree_inorder_balanced(arr: list[Any]) -> tuple[bool, list[int]]:
            if not arr:
                return True, []
            nodes = [arr[0]]
            # Rebuild level-order links cleanly
            children: dict[int, list[int | None]] = {}
            q = [0]
            i = 1
            while q and i < len(arr):
                idx = q.pop(0)
                lc = i if i < len(arr) and arr[i] is not None else None
                i += 1
                rc = i if i < len(arr) and arr[i] is not None else None
                i += 1
                children[idx] = [lc, rc]
                if lc is not None:
                    q.append(lc)
                if rc is not None:
                    q.append(rc)
            order: list[int] = []
            def dfs(idx: int | None) -> tuple[bool, int]:
                if idx is None:
                    return True, 0
                lc, rc = children.get(idx, [None, None])
                lok, lh = dfs(lc)
                order.append(arr[idx])
                rok, rh = dfs(rc)
                return lok and rok and abs(lh - rh) <= 1, 1 + max(lh, rh)
            ok, _ = dfs(0)
            return ok and all(order[k] < order[k + 1] for k in range(len(order) - 1)), order
        c_bal, c_in = tree_inorder_balanced(c_tree)
        j_bal, j_in = tree_inorder_balanced(j_tree)
        return c_bal and j_bal and c_in == j_in

    if prob_id in (113,):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (126, 131):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<string>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<string>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (140, 187):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 133:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return [sorted(r) for r in c_arr] == [sorted(r) for r in j_arr]

    if prob_id in (
        146, 155, 173, 208, 211, 225, 232, 284, 460,
        622, 641, 676, 677,
        703, 705, 706, 707, 715, 729, 731, 732,
        855, 895, 900, 901, 911, 919, 933, 981, 1032, 1146,
        1157, 1172, 1206, 1261, 1286, 1348, 1352, 1381,
        1472, 1476, 1483, 1600, 1603, 1622,
    ):
        if not isinstance(cpp_val, list) or not isinstance(js_val, list) or len(cpp_val) != len(js_val):
            return False
        return all(type(a) is type(b) and a == b for a, b in zip(cpp_val, js_val))

    if prob_id == 1576:
        s = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        def _valid_mod(t: str) -> bool:
            if len(t) != len(s):
                return False
            for i, ch in enumerate(t):
                if not ("a" <= ch <= "z"):
                    return False
                if s[i] != "?" and ch != s[i]:
                    return False
                if i > 0 and t[i] == t[i - 1]:
                    return False
            return True
        return _valid_mod(cpp_val) and _valid_mod(js_val)

    if prob_id == 1605:
        row_sum, col_sum = args[0], args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        m, n = len(row_sum), len(col_sum)
        def _valid_mat(mat: list[list[int]]) -> bool:
            if len(mat) != m or any(len(r) != n or any(x < 0 for x in r) for r in mat):
                return False
            if [sum(r) for r in mat] != row_sum:
                return False
            return [sum(mat[i][j] for i in range(m)) for j in range(n)] == col_sum
        return _valid_mat(c_arr) and _valid_mat(j_arr)

    if prob_id == 1488:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        if not c_arr:
            return not j_arr
        rains = args[0]
        def _valid_flood(arr: list[int]) -> bool:
            if len(arr) != len(rains):
                return False
            full: set[int] = set()
            for r, a in zip(rains, arr):
                if r > 0:
                    if a != -1 or r in full:
                        return False
                    full.add(r)
                else:
                    if a < 1:
                        return False
                    full.discard(a)
            return True
        return _valid_flood(c_arr) and _valid_flood(j_arr)

    if prob_id == 1489:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok or len(c_arr) != 2 or len(j_arr) != 2:
            return False
        return [sorted(c_arr[0]), sorted(c_arr[1])] == [sorted(j_arr[0]), sorted(j_arr[1])]

    if prob_id == 1396:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "oop_results_float")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "oop_results_float")
        if not c_ok or not j_ok or len(c_arr) != len(j_arr):
            return False
        for a, b in zip(c_arr, j_arr):
            if a is None or b is None:
                if a is not b:
                    return False
            elif not math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-6):
                return False
        return True

    if prob_id == 1405:
        a_lim, b_lim, c_lim = int(args[0]), int(args[1]), int(args[2])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(cpp_val) != len(js_val):
            return False
        def _valid_happy(t: str) -> bool:
            if any(sub in t for sub in ("aaa", "bbb", "ccc")):
                return False
            cnt = Counter(t)
            if any(ch not in ("a", "b", "c") for ch in cnt):
                return False
            return cnt["a"] <= a_lim and cnt["b"] <= b_lim and cnt["c"] <= c_lim
        return _valid_happy(cpp_val) and _valid_happy(js_val)

    if prob_id == 1417:
        s = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if cpp_val == "":
            return js_val == ""
        def _valid_reformat(t: str) -> bool:
            return Counter(t) == Counter(s) and all(t[i].isalpha() != t[i + 1].isalpha() for i in range(len(t) - 1))
        return _valid_reformat(cpp_val) and _valid_reformat(js_val)

    if prob_id == 710:
        n, blacklist, ops = args[0], set(args[1]), args[2]
        if not isinstance(cpp_val, list) or not isinstance(js_val, list):
            return False
        if len(cpp_val) != len(ops) or len(js_val) != len(ops):
            return False
        return (
            all(is_exact_int(x) and 0 <= x < n and x not in blacklist for x in cpp_val)
            and all(is_exact_int(x) and 0 <= x < n and x not in blacklist for x in js_val)
        )

    if prob_id == 721:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<string>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<string>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 753:
        n, k = int(args[0]), int(args[1])
        target_len = (k ** n) + n - 1
        valid_digits = {chr(ord("0") + d) for d in range(k)}
        def _valid_debruijn(s: Any) -> bool:
            if not isinstance(s, str) or len(s) != target_len:
                return False
            if any(ch not in valid_digits for ch in s):
                return False
            seen = {s[i : i + n] for i in range(len(s) - n + 1)}
            return len(seen) == (k ** n)
        return _valid_debruijn(cpp_val) and _valid_debruijn(js_val)

    if prob_id == 767:
        s = str(args[0])
        if not isinstance(cpp_val, str) or not isinstance(js_val, str):
            return False
        if cpp_val == "":
            return js_val == ""
        def _valid_reorg(t: str) -> bool:
            return Counter(t) == Counter(s) and all(t[i] != t[i + 1] for i in range(len(t) - 1))
        return _valid_reorg(cpp_val) and _valid_reorg(js_val)

    if prob_id == 784:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (811, 816, 1408, 1447, 1520):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 791:
        order, s = str(args[0]), str(args[1])
        rank = {ch: i for i, ch in enumerate(order)}
        def _valid_custom(t: Any) -> bool:
            if not isinstance(t, str) or Counter(t) != Counter(s):
                return False
            seq = [rank[ch] for ch in t if ch in rank]
            return all(seq[i] <= seq[i + 1] for i in range(len(seq) - 1))
        return _valid_custom(cpp_val) and _valid_custom(js_val)

    if prob_id == 797:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 842:
        num = str(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        if len(c_arr) == 0:
            return len(j_arr) == 0
        if len(j_arr) < 3:
            return False
        if any(x < 0 or x > INT32_MAX for x in j_arr):
            return False
        if "".join(str(x) for x in j_arr) != num:
            return False
        return all(j_arr[i] == j_arr[i - 1] + j_arr[i - 2] for i in range(2, len(j_arr)))

    if prob_id == 863:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 870:
        nums1, nums2 = args[0], args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(j_arr) != len(nums2):
            return False
        if Counter(j_arr) != Counter(nums1):
            return False
        c_adv = sum(1 for a, b in zip(c_arr, nums2) if a > b)
        j_adv = sum(1 for a, b in zip(j_arr, nums2) if a > b)
        return c_adv == j_adv

    if prob_id == 884:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 888:
        alice, bob = args[0], args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(j_arr) != 2:
            return False
        a, b = j_arr[0], j_arr[1]
        return a in alice and b in bob and sum(alice) - a + b == sum(bob) - b + a

    if prob_id == 889:
        preorder, postorder = args[0], args[1]
        j_ok, j_arr, _ = validate_explicit_result(js_val, "TreeNode*")
        if not j_ok:
            return False
        if not j_arr or j_arr[0] is None:
            return len(preorder) == 0 and len(postorder) == 0
        # Rebuild binary tree from level-order array and verify preorder & postorder
        nodes: list[dict[str, Any]] = [{"v": j_arr[0], "l": None, "r": None}]
        q_idx = 0
        i = 1
        while q_idx < len(nodes) and i < len(j_arr):
            cur = nodes[q_idx]
            q_idx += 1
            if j_arr[i] is not None:
                ln = {"v": j_arr[i], "l": None, "r": None}
                cur["l"] = ln
                nodes.append(ln)
            i += 1
            if i < len(j_arr) and j_arr[i] is not None:
                rn = {"v": j_arr[i], "l": None, "r": None}
                cur["r"] = rn
                nodes.append(rn)
            i += 1
        got_pre: list[int] = []
        got_post: list[int] = []
        def _walk(node: dict[str, Any] | None) -> None:
            if node is None:
                return
            got_pre.append(node["v"])
            _walk(node["l"])
            _walk(node["r"])
            got_post.append(node["v"])
        _walk(nodes[0])
        return got_pre == preorder and got_post == postorder

    if prob_id == 905:
        nums = args[0]
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not j_ok or Counter(j_arr) != Counter(nums):
            return False
        seen_odd = False
        for x in j_arr:
            if x % 2 == 1:
                seen_odd = True
            elif seen_odd:
                return False
        return True

    if prob_id == 916:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 922:
        nums = args[0]
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not j_ok or Counter(j_arr) != Counter(nums):
            return False
        return all((v % 2) == (i % 2) for i, v in enumerate(j_arr))

    if prob_id == 932:
        n = int(args[0])
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not j_ok or len(j_arr) != n or set(j_arr) != set(range(1, n + 1)):
            return False
        pos = {v: i for i, v in enumerate(j_arr)}
        for i in range(n):
            for j in range(i + 2, n):
                s = j_arr[i] + j_arr[j]
                if s % 2 == 0:
                    mid_val = s // 2
                    if i < pos.get(mid_val, -1) < j:
                        return False
        return True

    if prob_id == 936:
        stamp, target = str(args[0]), str(args[1])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        if len(c_arr) == 0:
            return len(j_arr) == 0
        if len(j_arr) > 10 * len(target):
            return False
        buf = ["?"] * len(target)
        for idx in j_arr:
            if idx < 0 or idx + len(stamp) > len(target):
                return False
            for k, ch in enumerate(stamp):
                buf[idx + k] = ch
        return "".join(buf) == target

    if prob_id == 942:
        s = str(args[0])
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not j_ok or len(j_arr) != len(s) + 1 or set(j_arr) != set(range(len(s) + 1)):
            return False
        return all((j_arr[i] < j_arr[i + 1]) if ch == "I" else (j_arr[i] > j_arr[i + 1]) for i, ch in enumerate(s))

    if prob_id == 943:
        words = args[0]
        if not isinstance(cpp_val, str) or not isinstance(js_val, str):
            return False
        return len(js_val) == len(cpp_val) and all(w in js_val for w in words)

    if prob_id in (967, 970):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 969:
        arr = list(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        target = sorted(arr)
        n = len(arr)
        def _valid_flips(flips: list[int]) -> bool:
            if len(flips) > 10 * n:
                return False
            sim = list(arr)
            for k in flips:
                if not is_exact_int(k) or not (1 <= k <= n):
                    return False
                sim[:k] = reversed(sim[:k])
            return sim == target
        return _valid_flips(c_arr) and _valid_flips(j_arr)

    if prob_id == 973:
        points, k = args[0], int(args[1])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok or len(c_arr) != k or len(j_arr) != k:
            return False
        if not all(len(p) == 2 for p in c_arr) or not all(len(p) == 2 for p in j_arr):
            return False
        pt_cnt = Counter((p[0], p[1]) for p in points)
        c_cnt = Counter((p[0], p[1]) for p in c_arr)
        j_cnt = Counter((p[0], p[1]) for p in j_arr)
        if (c_cnt - pt_cnt) or (j_cnt - pt_cnt):
            return False
        return sorted(p[0] * p[0] + p[1] * p[1] for p in c_arr) == sorted(p[0] * p[0] + p[1] * p[1] for p in j_arr)

    if prob_id == 984:
        a, b = int(args[0]), int(args[1])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        want = Counter("a" * a + "b" * b)
        return (
            Counter(cpp_val) == want and "aaa" not in cpp_val and "bbb" not in cpp_val
            and Counter(js_val) == want and "aaa" not in js_val and "bbb" not in js_val
        )

    if prob_id == 1002:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 1030:
        rows, cols, r0, c0 = int(args[0]), int(args[1]), int(args[2]), int(args[3])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        expected_cells = {(r, c) for r in range(rows) for c in range(cols)}
        def _valid_dist_order(arr: list[list[int]]) -> bool:
            if len(arr) != rows * cols or not all(len(p) == 2 for p in arr):
                return False
            if {(p[0], p[1]) for p in arr} != expected_cells:
                return False
            dists = [abs(p[0] - r0) + abs(p[1] - c0) for p in arr]
            return all(dists[i] <= dists[i + 1] for i in range(len(dists) - 1))
        return _valid_dist_order(c_arr) and _valid_dist_order(j_arr)

    if prob_id == 1042:
        n, paths = int(args[0]), args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        def _valid_coloring(arr: list[int]) -> bool:
            if len(arr) != n or not all(is_exact_int(x) and 1 <= x <= 4 for x in arr):
                return False
            return all(arr[u - 1] != arr[v - 1] for u, v in paths)
        return _valid_coloring(c_arr) and _valid_coloring(j_arr)

    if prob_id == 1044:
        s = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(js_val) != len(cpp_val):
            return False
        def _is_dup(sub: str) -> bool:
            if sub == "":
                return True
            pos = s.find(sub)
            return pos != -1 and s.find(sub, pos + 1) != -1
        return _is_dup(cpp_val) and _is_dup(js_val)

    if prob_id == 1054:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        want = Counter(args[0])
        def _valid_barcodes(arr: list[int]) -> bool:
            return Counter(arr) == want and all(arr[i] != arr[i + 1] for i in range(len(arr) - 1))
        return _valid_barcodes(c_arr) and _valid_barcodes(j_arr)

    if prob_id == 1092:
        s1, s2 = str(args[0]), str(args[1])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(js_val) != len(cpp_val):
            return False
        def _is_subseq(sub: str, sup: str) -> bool:
            it = iter(sup)
            return all(ch in it for ch in sub)
        return _is_subseq(s1, cpp_val) and _is_subseq(s2, cpp_val) and _is_subseq(s1, js_val) and _is_subseq(s2, js_val)

    if prob_id == 1111:
        seq = str(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        def _split_depth(arr: list[int]) -> int | None:
            if len(arr) != len(seq) or not all(is_exact_int(x) and x in (0, 1) for x in arr):
                return None
            da = db = ma = mb = 0
            for ch, b in zip(seq, arr):
                if b == 0:
                    da += 1 if ch == "(" else -1
                    if da < 0: return None
                    ma = max(ma, da)
                else:
                    db += 1 if ch == "(" else -1
                    if db < 0: return None
                    mb = max(mb, db)
            if da != 0 or db != 0:
                return None
            return max(ma, mb)
        cd, jd = _split_depth(c_arr), _split_depth(j_arr)
        return cd is not None and jd is not None and cd == jd

    if prob_id == 1117:
        water = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(cpp_val) != len(water) or len(js_val) != len(water) or len(water) % 3 != 0:
            return False
        def _valid_h2o(out: str) -> bool:
            return all(Counter(out[i:i + 3]) == {"H": 2, "O": 1} for i in range(0, len(out), 3))
        return _valid_h2o(cpp_val) and _valid_h2o(js_val)

    if prob_id == 1125:
        req_skills, people = set(args[0]), args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(c_arr) != len(j_arr):
            return False
        def _valid_team(arr: list[int]) -> bool:
            if len(set(arr)) != len(arr):
                return False
            covered: set[str] = set()
            for idx in arr:
                if not is_exact_int(idx) or not (0 <= idx < len(people)):
                    return False
                covered.update(people[idx])
            return req_skills.issubset(covered)
        return _valid_team(c_arr) and _valid_team(j_arr)

    if prob_id == 1138:
        target = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(js_val) != len(cpp_val):
            return False
        def _sim_board(path: str) -> str | None:
            r = c = 0
            out: list[str] = []
            for ch in path:
                if ch == "U": r -= 1
                elif ch == "D": r += 1
                elif ch == "L": c -= 1
                elif ch == "R": c += 1
                elif ch == "!": out.append(chr(ord("a") + r * 5 + c)); continue
                else: return None
                if not ((0 <= r <= 4 and 0 <= c <= 4) or (r == 5 and c == 0)):
                    return None
            return "".join(out)
        return _sim_board(cpp_val) == target and _sim_board(js_val) == target

    if prob_id in (1169, 1233):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 1171:
        head = list(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        def _has_zero_subarray(arr: list[int]) -> bool:
            seen = {0}
            s = 0
            for v in arr:
                s += v
                if s in seen:
                    return True
                seen.add(s)
            return False
        def _can_delete_zero(arr: list[int]) -> bool:
            if _has_zero_subarray(arr):
                return False
            n, m = len(head), len(arr)
            pref = [0] * (n + 1)
            for i, v in enumerate(head):
                pref[i + 1] = pref[i] + v
            dp = [[False] * (m + 1) for _ in range(n + 1)]
            dp[0][0] = True
            for i in range(n):
                for j in range(m + 1):
                    if not dp[i][j]:
                        continue
                    if j < m and head[i] == arr[j]:
                        dp[i + 1][j + 1] = True
                    for k in range(i + 1, n + 1):
                        if pref[k] == pref[i]:
                            dp[k][j] = True
            return dp[n][m]
        return _can_delete_zero(c_arr) and _can_delete_zero(j_arr)

    if prob_id == 1192:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(sorted(e) for e in c_arr) == sorted(sorted(e) for e in j_arr)

    if prob_id == 1203:
        n, m, group, before_items = int(args[0]), int(args[1]), args[2], args[3]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        if len(c_arr) == 0:
            return len(j_arr) == 0
        def _valid_order(arr: list[int]) -> bool:
            if len(arr) != n or set(arr) != set(range(n)):
                return False
            pos = {item: idx for idx, item in enumerate(arr)}
            for u, befores in enumerate(before_items):
                for b in befores:
                    if pos[b] >= pos[u]:
                        return False
            seen_closed: set[int] = set()
            prev_g = -1
            for item in arr:
                g = group[item]
                if g != prev_g:
                    if prev_g != -1:
                        seen_closed.add(prev_g)
                    if g != -1 and g in seen_closed:
                        return False
                    prev_g = g
            return True
        return _valid_order(c_arr) and _valid_order(j_arr)

    if prob_id in (1222, 1237):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 1226:
        n = int(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        def _valid_dining(ops: list[list[int]]) -> bool:
            if len(ops) != 25 * n or not all(len(o) == 3 for o in ops):
                return False
            fork_owner = [-1] * 5
            holding: list[set[int]] = [set() for _ in range(5)]
            ate = [0] * 5
            for p, fork, act in ops:
                if not (is_exact_int(p) and 0 <= p < 5 and is_exact_int(fork) and is_exact_int(act)):
                    return False
                fidx = p if fork == 1 else ((p + 1) % 5 if fork == 2 else -1)
                if act == 1 and fidx != -1:
                    if fork_owner[fidx] != -1:
                        return False
                    fork_owner[fidx] = p
                    holding[p].add(fidx)
                elif act == 2 and fidx != -1:
                    if fork_owner[fidx] != p:
                        return False
                    fork_owner[fidx] = -1
                    holding[p].discard(fidx)
                elif act == 3 and fork == 0:
                    if p not in holding[p] or ((p + 1) % 5) not in holding[p]:
                        return False
                    ate[p] += 1
                else:
                    return False
            return all(o == -1 for o in fork_owner) and all(c == n for c in ate)
        return _valid_dining(c_arr) and _valid_dining(j_arr)

    if prob_id == 1238:
        n, start = int(args[0]), int(args[1])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        size = 1 << n
        def _valid_perm(arr: list[int]) -> bool:
            if len(arr) != size or arr[0] != start or set(arr) != set(range(size)):
                return False
            for i in range(size):
                diff = arr[i] ^ arr[(i + 1) % size]
                if diff <= 0 or (diff & (diff - 1)) != 0:
                    return False
            return True
        return _valid_perm(c_arr) and _valid_perm(j_arr)

    if prob_id == 1249:
        s = str(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        if len(js_val) != len(cpp_val):
            return False
        def _valid_parens(out: str) -> bool:
            it = iter(s)
            if not all(ch in it for ch in out):
                return False
            d = 0
            for ch in out:
                if ch == "(": d += 1
                elif ch == ")":
                    d -= 1
                    if d < 0: return False
            return d == 0
        return _valid_parens(cpp_val) and _valid_parens(js_val)

    if prob_id == 1253:
        upper, lower, colsum = int(args[0]), int(args[1]), args[2]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        if len(c_arr) == 0:
            return len(j_arr) == 0
        n = len(colsum)
        def _valid_mat(mat: list[list[int]]) -> bool:
            if len(mat) != 2 or len(mat[0]) != n or len(mat[1]) != n:
                return False
            if not all(v in (0, 1) for row in mat for v in row):
                return False
            return sum(mat[0]) == upper and sum(mat[1]) == lower and all(mat[0][i] + mat[1][i] == colsum[i] for i in range(n))
        return _valid_mat(c_arr) and _valid_mat(j_arr)

    if prob_id == 1282:
        gs = args[0]
        n = len(gs)
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        def _valid_groups(groups: list[list[int]]) -> bool:
            flat = [x for g in groups for x in g]
            if len(flat) != n or set(flat) != set(range(n)):
                return False
            return all(len(g) == gs[x] for g in groups for x in g)
        return _valid_groups(c_arr) and _valid_groups(j_arr)

    if prob_id == 1304:
        n = int(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return (
            len(c_arr) == n and len(set(c_arr)) == n and sum(c_arr) == 0
            and len(j_arr) == n and len(set(j_arr)) == n and sum(j_arr) == 0
        )

    if prob_id == 1317:
        n = int(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        def _valid_pair(arr: list[int]) -> bool:
            return (
                len(arr) == 2 and arr[0] > 0 and arr[1] > 0
                and arr[0] + arr[1] == n
                and "0" not in str(arr[0]) and "0" not in str(arr[1])
            )
        return _valid_pair(c_arr) and _valid_pair(j_arr)

    if prob_id == 1362:
        num = int(args[0])
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        def _valid_div(arr: list[int]) -> bool:
            return len(arr) == 2 and arr[0] > 0 and arr[1] > 0 and arr[0] * arr[1] in (num + 1, num + 2)
        return _valid_div(c_arr) and _valid_div(j_arr) and abs(c_arr[0] - c_arr[1]) == abs(j_arr[0] - j_arr[1])

    if prob_id == 1374:
        n = int(args[0])
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        def _valid_odd(s: str) -> bool:
            return len(s) == n and all("a" <= ch <= "z" for ch in s) and all(v % 2 == 1 for v in Counter(s).values())
        return _valid_odd(cpp_val) and _valid_odd(js_val)

    if prob_id in (160, 235, 236, 1379):
        if cpp_val is None or js_val is None:
            return cpp_val is js_val
        return is_exact_int(cpp_val) and is_exact_int(js_val) and cpp_val == js_val

    if prob_id == 210:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        if len(c_arr) == 0:
            return len(j_arr) == 0
        num_courses, prereqs = args[0], args[1]
        if len(j_arr) != num_courses or set(j_arr) != set(range(num_courses)):
            return False
        pos = {c: i for i, c in enumerate(j_arr)}
        return all(pos[b] < pos[a] for a, b in prereqs)

    if prob_id in (212, 257, 282):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 216:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(sorted(x) for x in c_arr) == sorted(sorted(x) for x in j_arr)

    if prob_id in (229, 241, 260, 1380, 1471, 1557, 1606):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (295, 399, 480) or (ret_type == "vector<double>" and prob_id != 478):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<double>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<double>")
        if not c_ok or not j_ok or len(c_arr) != len(j_arr):
            return False
        tol = 1e-6 if prob_id in (399, 480, 637, 1093, 1357) else 1e-9
        return all(math.isclose(a, b, rel_tol=tol, abs_tol=tol) for a, b in zip(c_arr, j_arr))

    if prob_id == 301:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (310, 349, 350):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 324:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        target_sorted = sorted(args[0])
        if sorted(c_arr) != target_sorted or sorted(j_arr) != target_sorted:
            return False
        return all((j_arr[i] < j_arr[i + 1] if i % 2 == 0 else j_arr[i] > j_arr[i + 1]) for i in range(len(j_arr) - 1))

    if prob_id == 336:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 347:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        k = args[1]
        if len(j_arr) != len(c_arr) or len(j_arr) != k or len(set(j_arr)) != len(j_arr):
            return False
        cnt = Counter(args[0])
        if not all(x in cnt for x in j_arr):
            return False
        return sorted(cnt[x] for x in j_arr) == sorted(cnt[x] for x in c_arr)

    if prob_id == 368:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(j_arr) != len(c_arr):
            return False
        src_cnt = Counter(args[0])
        if Counter(j_arr) - src_cnt:
            return False
        sj = sorted(j_arr)
        return all(sj[i + 1] % sj[i] == 0 for i in range(len(sj) - 1))

    if prob_id == 373:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        if sorted(c_arr) == sorted(j_arr):
            return True
        if len(j_arr) != len(c_arr) or not all(len(r) == 2 for r in j_arr) or not all(len(r) == 2 for r in c_arr):
            return False
        if sorted(a + b for a, b in j_arr) != sorted(a + b for a, b in c_arr):
            return False
        c1 = Counter(args[0])
        c2 = Counter(args[1])
        pair_cnt = Counter((a, b) for a, b in j_arr)
        return all(v <= c1[a] * c2[b] for (a, b), v in pair_cnt.items())

    if prob_id in (307, 355):
        if not isinstance(cpp_val, list) or not isinstance(js_val, list) or len(cpp_val) != len(js_val):
            return False
        def _eq_strict(a: Any, b: Any) -> bool:
            if type(a) is not type(b):
                return False
            if isinstance(a, list):
                return len(a) == len(b) and all(_eq_strict(x, y) for x, y in zip(a, b))
            return a == b
        return all(_eq_strict(a, b) for a, b in zip(cpp_val, js_val))

    if prob_id in (380, 381):
        ops = args[0]
        if not isinstance(cpp_val, list) or not isinstance(js_val, list) or len(cpp_val) != len(ops) or len(js_val) != len(ops):
            return False
        counts: Counter[int] = Counter()
        for op, c, j in zip(ops, cpp_val, js_val):
            kind = op[0]
            if kind == "insert":
                v = op[1]
                expected = counts[v] == 0
                if prob_id == 380:
                    if expected:
                        counts[v] = 1
                else:
                    counts[v] += 1
                if not (type(c) is bool and type(j) is bool and c == j == expected):
                    return False
            elif kind == "remove":
                v = op[1]
                expected = counts[v] > 0
                if expected:
                    counts[v] -= 1
                if not (type(c) is bool and type(j) is bool and c == j == expected):
                    return False
            elif kind == "getRandom":
                if not (is_exact_int(c) and is_exact_int(j) and counts[c] > 0 and counts[j] > 0):
                    return False
            else:
                return False
        return True

    if prob_id == 382:
        return is_exact_int(cpp_val) and is_exact_int(js_val) and cpp_val in args[0] and js_val in args[0]

    if prob_id == 384:
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        ts = sorted(args[0])
        return sorted(c_arr) == ts and sorted(j_arr) == ts

    if prob_id == 385:
        def _eq_ni(a: Any, b: Any) -> bool:
            if type(a) is not type(b):
                return False
            if isinstance(a, list):
                return len(a) == len(b) and all(_eq_ni(x, y) for x, y in zip(a, b))
            return a == b
        return _eq_ni(cpp_val, js_val)

    if prob_id == 398:
        nums, target = args[0], args[1]
        return (
            is_exact_int(cpp_val)
            and is_exact_int(js_val)
            and 0 <= cpp_val < len(nums)
            and 0 <= js_val < len(nums)
            and nums[cpp_val] == target
            and nums[js_val] == target
        )

    if prob_id in (401, 472, 500, 599):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<string>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<string>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (417, 491, 587):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<vector<int>>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<vector<int>>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id in (427, 558):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "quad_tree")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "quad_tree")
        if not c_ok or not j_ok or len(c_arr) != len(j_arr):
            return False
        for c, j in zip(c_arr, j_arr):
            if c is None or j is None:
                if c is not j:
                    return False
                continue
            if c[0] != j[0]:
                return False
            if c[0] == 1 and c[1] != j[1]:
                return False
        return True

    if prob_id == 432:
        ops = args[0]
        if not isinstance(cpp_val, list) or not isinstance(js_val, list) or len(cpp_val) != len(ops) or len(js_val) != len(ops):
            return False
        counts_s: dict[str, int] = {}
        for op, c, j in zip(ops, cpp_val, js_val):
            kind = op[0]
            if kind == "inc":
                if c is not None or j is not None:
                    return False
                k = op[1]
                counts_s[k] = counts_s.get(k, 0) + 1
            elif kind == "dec":
                if c is not None or j is not None:
                    return False
                k = op[1]
                nv = counts_s.get(k, 0) - 1
                if nv <= 0:
                    counts_s.pop(k, None)
                else:
                    counts_s[k] = nv
            elif kind in ("max", "min"):
                if not counts_s:
                    if c != "" or j != "":
                        return False
                else:
                    target_cnt = max(counts_s.values()) if kind == "max" else min(counts_s.values())
                    if not (isinstance(c, str) and isinstance(j, str) and counts_s.get(c) == target_cnt and counts_s.get(j) == target_cnt):
                        return False
            else:
                return False
        return True

    if prob_id in (438, 442, 448, 501, 508):
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok:
            return False
        return sorted(c_arr) == sorted(j_arr)

    if prob_id == 443:
        c_ok, c_obj, _ = validate_explicit_result(cpp_val, "multi_k_chars")
        j_ok, j_obj, _ = validate_explicit_result(js_val, "multi_k_chars")
        if not c_ok or not j_ok:
            return False
        return c_obj["k"] == j_obj["k"] and c_obj["chars"] == j_obj["chars"]

    if prob_id == 450:
        c_ok, c_tree, _ = validate_explicit_result(cpp_val, "TreeNode*")
        j_ok, j_tree, _ = validate_explicit_result(js_val, "TreeNode*")
        if not c_ok or not j_ok:
            return False
        if c_tree == j_tree:
            return True
        def _bst_inorder(arr: list[Any]) -> tuple[bool, list[int]]:
            if not arr:
                return True, []
            children: dict[int, list[int | None]] = {}
            q = [0]
            i = 1
            while q and i < len(arr):
                idx = q.pop(0)
                lc = i if i < len(arr) and arr[i] is not None else None
                i += 1
                rc = i if i < len(arr) and arr[i] is not None else None
                i += 1
                children[idx] = [lc, rc]
                if lc is not None:
                    q.append(lc)
                if rc is not None:
                    q.append(rc)
            order: list[int] = []
            def dfs(idx: int | None) -> None:
                if idx is None:
                    return
                lc, rc = children.get(idx, [None, None])
                dfs(lc)
                order.append(arr[idx])
                dfs(rc)
            dfs(0)
            return all(order[k] < order[k + 1] for k in range(len(order) - 1)), order
        c_ok_b, c_in = _bst_inorder(c_tree)
        j_ok_b, j_in = _bst_inorder(j_tree)
        return c_ok_b and j_ok_b and c_in == j_in

    if prob_id == 451:
        if not (isinstance(cpp_val, str) and isinstance(js_val, str)):
            return False
        src_cnt = Counter(args[0])
        if Counter(js_val) != src_cnt:
            return False
        runs: list[int] = []
        i = 0
        while i < len(js_val):
            j = i
            while j < len(js_val) and js_val[j] == js_val[i]:
                j += 1
            runs.append(j - i)
            i = j
        return len(runs) == len(src_cnt) and all(runs[k] >= runs[k + 1] for k in range(len(runs) - 1))

    if prob_id == 478:
        c_ok, c_pt, _ = validate_explicit_result(cpp_val, "vector<double>")
        j_ok, j_pt, _ = validate_explicit_result(js_val, "vector<double>")
        if not c_ok or not j_ok or len(c_pt) != 2 or len(j_pt) != 2:
            return False
        r, xc, yc = args[0], args[1], args[2]
        return (
            (c_pt[0] - xc) ** 2 + (c_pt[1] - yc) ** 2 <= r * r + 1e-6
            and (j_pt[0] - xc) ** 2 + (j_pt[1] - yc) ** 2 <= r * r + 1e-6
        )

    if prob_id == 497:
        c_ok, c_pt, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_pt, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(c_pt) != 2 or len(j_pt) != 2:
            return False
        rects = args[0]
        def _in_rects(pt: list[int]) -> bool:
            return any(a <= pt[0] <= c2 and b <= pt[1] <= d for a, b, c2, d in rects)
        return _in_rects(c_pt) and _in_rects(j_pt)

    if prob_id == 519:
        m, n, draws = args[0], args[1], args[2]
        if not isinstance(cpp_val, list) or not isinstance(js_val, list) or len(cpp_val) != len(draws) or len(js_val) != len(draws):
            return False
        seen_c: set[tuple[int, int]] = set()
        seen_j: set[tuple[int, int]] = set()
        for d, c, j in zip(draws, cpp_val, js_val):
            if d == -1:
                if c is not None or j is not None:
                    return False
                seen_c.clear()
                seen_j.clear()
            else:
                if not (isinstance(c, list) and len(c) == 2 and is_exact_int(c[0]) and is_exact_int(c[1]) and 0 <= c[0] < m and 0 <= c[1] < n):
                    return False
                if not (isinstance(j, list) and len(j) == 2 and is_exact_int(j[0]) and is_exact_int(j[1]) and 0 <= j[0] < m and 0 <= j[1] < n):
                    return False
                tc_pair = (c[0], c[1])
                tj_pair = (j[0], j[1])
                if tc_pair in seen_c or tj_pair in seen_j:
                    return False
                seen_c.add(tc_pair)
                seen_j.add(tj_pair)
        return True

    if prob_id == 528:
        w, draw = args[0], args[1]
        if not (is_exact_int(cpp_val) and is_exact_int(js_val)):
            return False
        if not (0 <= cpp_val < len(w) and w[cpp_val] > 0):
            return False
        total_w = sum(w)
        if total_w <= 0:
            return False
        ticket = (draw % total_w) + 1
        acc = 0
        expected_idx = 0
        for idx, wt in enumerate(w):
            acc += wt
            if acc >= ticket:
                expected_idx = idx
                break
        return js_val == expected_idx

    if prob_id == 667:
        n, k = args[0], args[1]
        c_ok, c_arr, _ = validate_explicit_result(cpp_val, "vector<int>")
        j_ok, j_arr, _ = validate_explicit_result(js_val, "vector<int>")
        if not c_ok or not j_ok or len(c_arr) != n or len(j_arr) != n:
            return False
        if set(c_arr) != set(range(1, n + 1)) or set(j_arr) != set(range(1, n + 1)):
            return False
        c_diffs = {abs(c_arr[i + 1] - c_arr[i]) for i in range(n - 1)}
        j_diffs = {abs(j_arr[i + 1] - j_arr[i]) for i in range(n - 1)}
        return len(c_diffs) == k and len(j_diffs) == k

    # Strict type-aware equality (prevent Python True == 1).
    if type(cpp_val) is not type(js_val):
        return False
    return cpp_val == js_val


def run_self_tests() -> int:
    # 1. Two Sum rejects valid JS pair when oracle returns empty
    assert compare_results(1, "vector<int>", [[2, 7], 9], [], [0, 1]) is False
    assert compare_results(1, "vector<int>", [[2, 7], 9], [0, 1], [1, 0]) is True
    assert compare_results(1, "vector<int>", [[1, 2], 9], [], []) is True
    assert compare_results(1, "vector<int>", [[2, 7], 9], [0, 1], [0, 0]) is False
    # 2. Median rejects large relative-error drift
    assert compare_results(4, "double", [[100000], [100000]], 100000.0, 100001.0) is False
    assert compare_results(4, "double", [[2, 3], []], 2.5, 2.5) is True
    # 3. Strict explicit validation rejects lossy coercions
    assert validate_explicit_result([False, 1.8], "vector<int>")[0] is False
    assert validate_explicit_result("true", "bool")[0] is False
    assert validate_explicit_result("42", "int")[0] is False
    assert validate_explicit_result(True, "int")[0] is False
    assert validate_explicit_result([1, "x"], "vector<int>")[0] is False
    assert validate_explicit_result([1, 2], "vector<int>")[0] is True
    # 4. Strict equality rejects bool == int
    assert compare_results(3, "int", ["a"], 1, True) is False
    # 5. Heuristic does not grab unrelated intermediate int
    src, val, _ = extract_js_result(
        {"hasExplicitResult": False, "lastVars": {}, "lastTitle": "i = 2, return 9"},
        "int",
        False,
    )
    assert src == "MISSING" or val == 9, f"Bad heuristic extraction: {(src, val)}"
    # 6. Malformed 3Sum row does not crash comparator
    assert compare_results(15, "vector<vector<int>>", [[0, 0, 0]], [[0, 0, 0]], [["bad"]]) is False
    # 7. Token-aware LP64 long rewriter skips comments and strings
    rw = rewrite_lp64_long('long x = 0; // long comment\nconst char* s = "long"; unsigned long y = 1; long long z = 2;')
    assert "int64_t x = 0;" in rw
    assert "// long comment" in rw
    assert '"long"' in rw
    assert "uint64_t y = 1;" in rw
    assert "long long z = 2;" in rw
    # 8. Extended #21-#100 comparators & validators
    assert compare_results(26, "int", [[1, 1, 2]], {"k": 2, "nums": [1, 2]}, {"k": 2, "nums": [1, 3]}) is False
    assert compare_results(26, "int", [[1, 1, 2]], {"k": 2, "nums": [1, 2]}, {"k": 2, "nums": [1, 2]}) is True
    assert compare_results(27, "int", [[3, 2, 2, 3], 3], {"k": 2, "nums": [2, 2]}, {"k": 2, "nums": [2, 2]}) is True
    assert compare_results(27, "int", [[0, 1, 2, 3], 0], {"k": 3, "nums": [1, 2, 3]}, {"k": 3, "nums": [3, 1, 2]}) is True
    assert compare_results(46, "vector<vector<int>>", [[1, 2]], [[1, 2], [2, 1]], [[2, 1], [1, 2]]) is True
    assert compare_results(46, "vector<vector<int>>", [[1, 2]], [[1, 2], [2, 1]], [[1, 2], [1, 2]]) is False
    assert compare_results(49, "vector<vector<string>>", [["ab", "ba"]], [["ab", "ba"]], [["ba", "ab"]]) is True
    assert compare_results(89, "vector<int>", [2], [0, 1, 3, 2], [0, 2, 3, 1]) is True
    assert compare_results(89, "vector<int>", [2], [0, 1, 3, 2], [0, 3, 1, 2]) is False
    assert validate_explicit_result([1, 2, None, None], "TreeNode*") == (True, [1, 2], "")
    assert validate_explicit_result([["a", "b"]], "vector<vector<char>>")[0] is True
    assert validate_explicit_result([["ab"]], "vector<vector<char>>")[0] is False
    # 9. #101-#200 extensions
    assert validate_explicit_result(4294967295, "uint32_t")[0] is True
    assert validate_explicit_result(-1, "uint32_t")[0] is False
    assert validate_explicit_result([1, "#", 2, 3, "#"], "next_right_tree")[0] is True
    assert validate_explicit_result([None, -1, True], "oop_results")[0] is True
    assert compare_results(146, "oop_ops", [], [None, 1, None, -1], [None, 1, None, -1]) is True
    assert compare_results(146, "oop_ops", [], [None, 1], [None, True]) is False
    assert compare_results(160, "int", [], None, None) is True
    assert compare_results(160, "int", [], 8, None) is False
    assert compare_results(133, "vector<vector<int>>", [], [[2, 4], [1, 3]], [[4, 2], [3, 1]]) is True
    # 10. #201-#300 extensions
    assert compare_results(210, "vector<int>", [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], [0, 1, 2, 3], [0, 2, 1, 3]) is True
    assert compare_results(210, "vector<int>", [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], [0, 1, 2, 3], [1, 0, 2, 3]) is False
    assert compare_results(210, "vector<int>", [2, [[1, 0], [0, 1]]], [], []) is True
    assert compare_results(241, "vector<int>", ["2-1-1"], [0, 2], [2, 0]) is True
    assert compare_results(241, "vector<int>", ["2*3-4*5"], [-34, -14, -10, -10, 10], [-34, -14, -10, 10]) is False
    assert compare_results(295, "oop_ops", [], [1.0, 1.5, 2.0], [1, 1.5, 2]) is True
    assert compare_results(295, "oop_ops", [], [1.0, 1.5], [1.0, 1.6]) is False
    assert parse_oop_ops(208, "insert apple; search app; startsWith app") == [["insert", "apple"], ["search", "app"], ["startsWith", "app"]]
    assert parse_oop_ops(211, "add:bad, search:.ad, addWord(cat), search c..") == [["addWord", "bad"], ["search", ".ad"], ["addWord", "cat"], ["search", "c.."]]
    assert parse_oop_ops(225, "push 1, top, pop, empty") == [["push", 1], ["top"], ["pop"], ["empty"]]
    assert parse_oop_ops(232, "push 2, peek, pop, empty") == [["push", 2], ["peek"], ["pop"], ["empty"]]
    assert parse_oop_ops(284, "peek(), next, hasNext()") == ["peek", "next", "hasNext"]
    gol_spec = SolutionSpec(289, 0, "cpp", "", "void", "gameOfLife", [ParamSpec("vector<vector<int>>&", "vector<vector<int>>", "board", is_ref=True)], in_place_idx=0)
    assert adapt_js_args(gol_spec, ["010; 001; 111; 000"]) == [[[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]]
    # 11. #301-#400 extensions
    assert compare_results(324, "void", [[1, 5, 1, 1, 6, 4]], [1, 6, 1, 5, 1, 4], [1, 4, 1, 5, 1, 6]) is True
    assert compare_results(324, "void", [[1, 5, 1, 1, 6, 4]], [1, 6, 1, 5, 1, 4], [1, 1, 5, 4, 6, 1]) is False
    assert compare_results(347, "vector<int>", [[1, 1, 2, 2, 3], 1], [1], [2]) is True
    assert compare_results(347, "vector<int>", [[1, 1, 2, 2, 3], 1], [1], [3]) is False
    assert compare_results(368, "vector<int>", [[1, 2, 3]], [1, 2], [1, 3]) is True
    assert compare_results(368, "vector<int>", [[1, 2, 3]], [1, 2], [2, 3]) is False
    ops380 = [["insert", 1], ["insert", 2], ["remove", 1], ["getRandom"]]
    assert compare_results(380, "oop_ops", [ops380, 42], [True, True, True, 2], [True, True, True, 2]) is True
    assert compare_results(380, "oop_ops", [ops380, 42], [True, True, True, 2], [True, True, True, 1]) is False
    ops381 = [["insert", 1], ["insert", 1], ["remove", 1], ["getRandom"]]
    assert compare_results(381, "oop_ops", [ops381, 19], [True, False, True, 1], [True, False, True, 1]) is True
    assert compare_results(382, "int", [[10, 20, 30], 42], 10, 30) is True
    assert compare_results(382, "int", [[10, 20, 30], 42], 10, 99) is False
    assert compare_results(384, "vector<int>", [[1, 2, 3], 0], [3, 1, 2], [2, 3, 1]) is True
    assert compare_results(384, "vector<int>", [[1, 2, 3], 0], [3, 1, 2], [1, 1, 2]) is False
    assert compare_results(398, "int", [[1, 2, 3, 3, 3], 3, 7], 2, 4) is True
    assert compare_results(398, "int", [[1, 2, 3, 3, 3], 3, 7], 2, 1) is False
    assert validate_explicit_result([1, [2, -3], []], "nested_int")[0] is True
    assert validate_explicit_result([1, "bad"], "nested_int")[0] is False
    pp_spec = SolutionSpec(336, 0, "cpp", "", "vector<vector<int>>", "palindromePairs", [ParamSpec("vector<string>&", "vector<string>", "words", is_ref=True)])
    assert adapt_js_args(pp_spec, ['a, ""']) == [["a", ""]]
    lp_spec = SolutionSpec(388, 0, "cpp", "", "int", "lengthLongestPath", [ParamSpec("string", "string", "input")])
    assert adapt_js_args(lp_spec, ["dir\\n\\tsub\\n\\t\\tfile.ext"]) == ["dir\n\tsub\n\t\tfile.ext"]
    # 12. #401-#520 extensions
    assert compare_results(427, "Node*", [], [[0, 1], [1, 0], [1, 1], [1, 1], [1, 0]], [[0, 0], [1, 0], [1, 1], [1, 1], [1, 0]]) is True
    assert compare_results(427, "Node*", [], [[0, 1], [1, 0], [1, 1], [1, 1], [1, 0]], [[0, 1], [1, 1], [1, 1], [1, 1], [1, 0]]) is False
    ops432 = [["inc", "a"], ["inc", "b"], ["max"], ["dec", "a"], ["min"]]
    assert compare_results(432, "oop_ops", [ops432], [None, None, "a", None, "b"], [None, None, "b", None, "b"]) is True
    assert compare_results(432, "oop_ops", [ops432], [None, None, "a", None, "b"], [None, None, "c", None, "b"]) is False
    assert compare_results(443, "int", [], {"k": 4, "chars": ["a", "2", "b", "2"]}, {"k": 4, "chars": ["a", "2", "b", "2"]}) is True
    assert validate_explicit_result({"k": 2, "chars": ["a"]}, "multi_k_chars")[0] is False
    assert compare_results(450, "TreeNode*", [], [5, 4, 6, 2, None, None, 7], [5, 2, 6, None, 4, None, 7]) is True
    assert compare_results(451, "string", ["tree"], "eert", "eetr") is True
    assert compare_results(451, "string", ["tree"], "eert", "etre") is False
    assert compare_results(478, "vector<double>", [2.0, 1.0, -1.0], [1.0, 1.0], [2.5, -1.0]) is True
    assert compare_results(478, "vector<double>", [2.0, 1.0, -1.0], [1.0, 1.0], [5.0, 5.0]) is False
    assert compare_results(497, "vector<int>", [[[1, 1, 3, 3], [5, 5, 6, 6]]], [2, 2], [6, 5]) is True
    assert compare_results(497, "vector<int>", [[[1, 1, 3, 3], [5, 5, 6, 6]]], [2, 2], [4, 4]) is False
    assert compare_results(519, "void", [2, 2, [0, 0, -1, 0]], [[0, 0], [0, 1], None, [0, 0]], [[1, 1], [1, 0], None, [1, 1]]) is True
    assert compare_results(519, "void", [2, 2, [0, 0]], [[0, 0], [0, 1]], [[1, 1], [1, 1]]) is False
    # 13. #521-#563 extensions
    assert compare_results(528, "int", [[1, 3, 2], 3], 0, 1) is True
    assert compare_results(528, "int", [[1, 3, 2], 3], 0, 2) is False
    assert compare_results(558, "Node*", [], [[0, 1], [1, 1], [1, 0], [1, 1], [1, 0]], [[0, 0], [1, 1], [1, 0], [1, 1], [1, 0]]) is True
    nary_spec = SolutionSpec(559, 0, "cpp", "", "int", "maxDepth", [], special_kind="nary_max_depth")
    assert adapt_js_args(nary_spec, ["null"]) == [[]]
    assert adapt_js_args(nary_spec, ["root"]) == [[-1]]
    assert adapt_js_args(nary_spec, ["0,0,0,1,1"]) == [[-1, 0, 0, 0, 1, 1]]
    mat542_spec = SolutionSpec(542, 0, "cpp", "", "vector<vector<int>>", "updateMatrix", [ParamSpec("vector<vector<int>>&", "vector<vector<int>>", "mat", is_ref=True)])
    assert adapt_js_args(mat542_spec, ["011/111/110"]) == [[[0, 1, 1], [1, 1, 1], [1, 1, 0]]]
    mat547_spec = SolutionSpec(547, 0, "cpp", "", "int", "findCircleNum", [ParamSpec("vector<vector<int>>&", "vector<vector<int>>", "isConnected", is_ref=True)])
    assert adapt_js_args(mat547_spec, ["110/110/001"]) == [[[1, 1, 0], [1, 1, 0], [0, 0, 1]]]
    # 14. #564-#600 extensions
    assert compare_results(587, "vector<vector<int>>", [], [[1, 1], [2, 0], [4, 2]], [[4, 2], [1, 1], [2, 0]]) is True
    assert compare_results(599, "vector<string>", [], ["Shogun", "KFC"], ["KFC", "Shogun"]) is True
    assert compare_results(599, "vector<string>", [], ["Shogun"], ["KFC"]) is False
    # 15. #601-#700 extensions
    assert compare_results(609, "vector<vector<string>>", [], [["a/1", "b/2"], ["c/3", "d/4"]], [["d/4", "c/3"], ["b/2", "a/1"]]) is True
    assert compare_results(652, "vector<TreeNode*>", [], [[4], [2, 4]], [[2, 4], [4]]) is True
    assert compare_results(667, "vector<int>", [3, 2], [1, 3, 2], [3, 1, 2]) is True
    assert compare_results(667, "vector<int>", [3, 2], [1, 3, 2], [1, 2, 3]) is False
    assert parse_oop_ops(622, "enQueue(1); Rear(); isFull(); deQueue(); Front(); isEmpty()") == [["enQueue", 1], ["Rear"], ["isFull"], ["deQueue"], ["Front"], ["isEmpty"]]
    assert parse_oop_ops(641, "insertFront(1); insertLast(2); deleteFront(); deleteLast(); getFront(); getRear()") == [["insertFront", 1], ["insertLast", 2], ["deleteFront"], ["deleteLast"], ["getFront"], ["getRear"]]
    assert parse_oop_ops(677, "insert(apple,3); sum(ap); insert app 2; sum ap") == [["insert", "apple", 3], ["sum", "ap"], ["insert", "app", 2], ["sum", "ap"]]
    # 16. #701-#752 extensions
    assert parse_oop_ops(703, "add(3); add(5)") == [["add", 3], ["add", 5]]
    assert parse_oop_ops(705, "add(1); remove(1); contains(2)") == [["add", 1], ["remove", 1], ["contains", 2]]
    assert parse_oop_ops(706, "put(1,2); get(1); remove(1)") == [["put", 1, 2], ["get", 1], ["remove", 1]]
    assert parse_oop_ops(707, "addAtHead(1); addAtTail(3); addAtIndex(1,2); get(1); deleteAtIndex(1)") == [["addAtHead", 1], ["addAtTail", 3], ["addAtIndex", 1, 2], ["get", 1], ["deleteAtIndex", 1]]
    assert parse_oop_ops(710, "pick(); pick()") == [["pick"], ["pick"]]
    assert parse_oop_ops(715, "addRange(10,20); removeRange(14,16); queryRange(10,14)") == [["addRange", 10, 20], ["removeRange", 14, 16], ["queryRange", 10, 14]]
    assert parse_oop_ops(729, "book(10,20); book(15,25)") == [["book", 10, 20], ["book", 15, 25]]
    assert compare_results(710, "oop_results", [5, [1, 3], [["pick"], ["pick"]]], [0, 4], [2, 0]) is True
    assert compare_results(710, "oop_results", [5, [1, 3], [["pick"], ["pick"]]], [0, 4], [1, 0]) is False
    assert compare_results(721, "vector<vector<string>>", [], [["Mary", "m@x"], ["John", "a@x", "b@x"]], [["John", "a@x", "b@x"], ["Mary", "m@x"]]) is True
    assert compare_results(721, "vector<vector<string>>", [], [["John", "a@x", "b@x"]], [["John", "b@x", "a@x"]]) is False
    # 17. #753-#799 extensions
    assert compare_results(753, "string", [2, 2], "00110", "01100") is True
    assert compare_results(753, "string", [2, 2], "00110", "00100") is False
    assert compare_results(767, "string", ["aab"], "aba", "aba") is True
    assert compare_results(767, "string", ["aab"], "aba", "aab") is False
    assert compare_results(767, "string", ["aaab"], "", "") is True
    assert compare_results(784, "vector<string>", ["a1b2"], ["a1b2", "A1b2"], ["A1b2", "a1b2"]) is True
    assert compare_results(791, "string", ["cba", "abcd"], "cbad", "dcba") is True
    assert compare_results(791, "string", ["cba", "abcd"], "cbad", "abcd") is False
    assert compare_results(797, "vector<vector<int>>", [], [[0, 1, 3], [0, 2, 3]], [[0, 2, 3], [0, 1, 3]]) is True
    # 18. #801-#841 extensions
    assert compare_results(811, "vector<string>", [], ["9001 com", "9001 leetcode.com"], ["9001 leetcode.com", "9001 com"]) is True
    assert compare_results(811, "vector<string>", [], ["9001 com"], ["9002 com"]) is False
    assert compare_results(816, "vector<string>", [], ["(1, 23)", "(12, 3)"], ["(12, 3)", "(1, 23)"]) is True
    assert compare_results(816, "vector<string>", [], ["(1, 23)"], ["(1, 2.3)"]) is False
    # 19. #842-#900 extensions
    assert parse_oop_ops(855, "seat(); leave(4); seat()") == [["seat"], ["leave", 4], ["seat"]]
    assert parse_oop_ops(895, "push(5); pop()") == [["push", 5], ["pop"]]
    assert parse_oop_ops(900, "next(2); next(1)") == [["next", 2], ["next", 1]]
    assert compare_results(842, "vector<int>", ["112358"], [1, 1, 2, 3, 5, 8], [1, 1, 2, 3, 5, 8]) is True
    assert compare_results(842, "vector<int>", ["112358"], [1, 1, 2, 3, 5, 8], [11, 2, 3]) is False
    assert compare_results(863, "vector<int>", [], [7, 4, 1], [1, 7, 4]) is True
    assert compare_results(870, "vector<int>", [[1, 2, 10, 20], [5, 6, 7, 8]], [1, 2, 10, 20], [2, 1, 20, 10]) is True
    assert compare_results(870, "vector<int>", [[2, 7, 11, 15], [1, 10, 4, 11]], [2, 11, 7, 15], [15, 11, 7, 2]) is False
    assert compare_results(884, "vector<string>", [], ["sweet", "sour"], ["sour", "sweet"]) is True
    assert compare_results(888, "vector<int>", [[1, 2, 5], [2, 4]], [5, 4], [5, 4]) is True
    assert compare_results(888, "vector<int>", [[1, 2, 5], [2, 4]], [5, 4], [1, 2]) is False
    assert compare_results(889, "TreeNode*", [[1, 2, 3], [2, 3, 1]], [1, 2, 3], [1, 2, 3]) is True
    assert compare_results(889, "TreeNode*", [[1, 2, 3], [2, 3, 1]], [1, 2, 3], [1, 3, 2]) is False
    assert compare_results(894, "vector<TreeNode*>", [], [[0, 0, 0], [0]], [[0], [0, 0, 0]]) is True
    # 20. #901-#950 extensions
    assert parse_oop_ops(901, "next(100); next(80)") == [["next", 100], ["next", 80]]
    assert parse_oop_ops(911, "q(3); q(12)") == [["q", 3], ["q", 12]]
    assert parse_oop_ops(919, "insert(3); get_root()") == [["insert", 3], ["get_root"]]
    assert parse_oop_ops(933, "ping(1); ping(3001)") == [["ping", 1], ["ping", 3001]]
    assert compare_results(905, "vector<int>", [[3, 1, 2, 4]], [2, 4, 3, 1], [4, 2, 1, 3]) is True
    assert compare_results(905, "vector<int>", [[3, 1, 2, 4]], [2, 4, 3, 1], [2, 3, 4, 1]) is False
    assert compare_results(916, "vector<string>", [], ["apple", "google"], ["google", "apple"]) is True
    assert compare_results(922, "vector<int>", [[4, 2, 5, 7]], [4, 5, 2, 7], [2, 7, 4, 5]) is True
    assert compare_results(922, "vector<int>", [[4, 2, 5, 7]], [4, 5, 2, 7], [5, 4, 2, 7]) is False
    assert compare_results(932, "vector<int>", [4], [1, 3, 2, 4], [2, 4, 1, 3]) is True
    assert compare_results(932, "vector<int>", [4], [1, 3, 2, 4], [1, 2, 3, 4]) is False
    assert compare_results(936, "vector<int>", ["abc", "ababc"], [0, 2], [0, 2]) is True
    assert compare_results(936, "vector<int>", ["abc", "ababc"], [0, 2], [2, 0]) is False
    assert compare_results(942, "vector<int>", ["IDID"], [0, 4, 1, 3, 2], [0, 4, 1, 3, 2]) is True
    assert compare_results(942, "vector<int>", ["IDID"], [0, 4, 1, 3, 2], [4, 0, 1, 3, 2]) is False
    assert compare_results(943, "string", [["cat", "ate", "tea"]], "catea", "teacat") is False
    assert compare_results(943, "string", [["cat", "ate", "tea"]], "catea", "catea") is True
    # 21. #951-#1000 extensions
    assert parse_oop_ops(981, "set(foo,bar,1); get(foo,1); get(foo,3)") == [
        ["set", "foo", "bar", 1], ["get", "foo", 1], ["get", "foo", 3],
    ]
    assert compare_results(981, "oop_results_str", [], [None, "bar", "bar"], [None, "bar", "bar"]) is True
    assert compare_results(981, "oop_results_str", [], [None, "bar", ""], [None, "bar", "bar"]) is False
    assert compare_results(967, "vector<int>", [3, 7], [181, 292, 707, 818, 929], [929, 181, 818, 292, 707]) is True
    assert compare_results(967, "vector<int>", [3, 7], [181, 292], [181, 293]) is False
    assert compare_results(969, "vector<int>", [[3, 2, 4, 1]], [4, 2, 4, 3], [3, 4, 2, 3, 2]) is True
    assert compare_results(969, "vector<int>", [[3, 2, 4, 1]], [4, 2, 4, 3], [2]) is False
    assert compare_results(970, "vector<int>", [2, 3, 10], [2, 3, 4, 5, 7, 9, 10], [10, 2, 9, 3, 7, 4, 5]) is True
    assert compare_results(970, "vector<int>", [2, 3, 10], [2, 3, 4], [2, 3, 5]) is False
    assert compare_results(973, "vector<vector<int>>", [[[1, 3], [-2, 2], [2, -2]], 2], [[1, 3], [-2, 2]], [[2, -2], [-2, 2]]) is False
    assert compare_results(973, "vector<vector<int>>", [[[1, 3], [-2, 2], [2, -2]], 1], [[-2, 2]], [[2, -2]]) is True
    assert compare_results(973, "vector<vector<int>>", [[[1, 3], [-2, 2]], 1], [[-2, 2]], [[0, 0]]) is False
    assert compare_results(984, "string", [4, 1], "aabaa", "aabaa") is True
    assert compare_results(984, "string", [4, 1], "aabaa", "aaaba") is False
    assert compare_results(984, "string", [4, 1], "aabaa", "abaaa") is False
    # 22. #1001-#1052 extensions
    assert validate_explicit_result([True, False, True], "vector<bool>") == (True, [True, False, True], "")
    assert validate_explicit_result([1, 0], "vector<bool>")[0] is False
    assert parse_oop_ops(1032, "query(a); query(b); query(c)") == [["query", "a"], ["query", "b"], ["query", "c"]]
    assert compare_results(1032, "oop_results", [], [False, False, True], [False, False, True]) is True
    assert compare_results(1032, "oop_results", [], [False, False, True], [False, True, True]) is False
    assert compare_results(1002, "vector<string>", [], ["e", "l", "l"], ["l", "e", "l"]) is True
    assert compare_results(1002, "vector<string>", [], ["e", "l", "l"], ["e", "l"]) is False
    assert compare_results(1030, "vector<vector<int>>", [2, 2, 0, 1], [[0, 1], [0, 0], [1, 1], [1, 0]], [[0, 1], [1, 1], [0, 0], [1, 0]]) is True
    assert compare_results(1030, "vector<vector<int>>", [2, 2, 0, 1], [[0, 1], [0, 0], [1, 1], [1, 0]], [[1, 0], [0, 1], [0, 0], [1, 1]]) is False
    assert compare_results(1042, "vector<int>", [3, [[1, 2], [2, 3], [3, 1]]], [1, 2, 3], [4, 2, 1]) is True
    assert compare_results(1042, "vector<int>", [3, [[1, 2], [2, 3], [3, 1]]], [1, 2, 3], [1, 1, 2]) is False
    assert compare_results(1042, "vector<int>", [3, [[1, 2]]], [1, 2, 1], [1, 5, 1]) is False
    assert compare_results(1044, "string", ["banana"], "ana", "ana") is True
    assert compare_results(1044, "string", ["abab"], "ab", "ab") is True
    assert compare_results(1044, "string", ["banana"], "ana", "ban") is False
    assert compare_results(1044, "string", ["banana"], "ana", "an") is False
    # 23. #1053-#1156 extensions
    assert parse_oop_ops(1146, "set(0,5); snap(); set(0,6); get(0,0)") == [
        ["set", 0, 5], ["snap"], ["set", 0, 6], ["get", 0, 0],
    ]
    assert compare_results(1146, "oop_results", [], [None, 0, None, 5], [None, 0, None, 5]) is True
    assert compare_results(1146, "oop_results", [], [None, 0, None, 5], [None, 0, None, 6]) is False
    assert compare_results(1054, "vector<int>", [[1, 1, 1, 2, 2, 2]], [2, 1, 2, 1, 2, 1], [1, 2, 1, 2, 1, 2]) is True
    assert compare_results(1054, "vector<int>", [[1, 1, 1, 2, 2, 2]], [2, 1, 2, 1, 2, 1], [1, 1, 2, 2, 1, 2]) is False
    assert compare_results(1092, "string", ["abac", "cab"], "cabac", "cabac") is True
    assert compare_results(1092, "string", ["abac", "cab"], "cabac", "abacb") is False
    assert compare_results(1093, "vector<double>", [], [1.0, 3.0, 2.0, 2.0, 2.0], [1.0, 3.0, 2.0000001, 2.0, 2.0]) is True
    assert compare_results(1093, "vector<double>", [], [1.0, 3.0, 2.0, 2.0, 2.0], [1.0, 3.0, 2.5, 2.0, 2.0]) is False
    assert compare_results(1110, "vector<TreeNode*>", [], [[1, 2], [4]], [[4], [1, 2]]) is True
    assert compare_results(1111, "vector<int>", ["(()())"], [0, 1, 1, 1, 1, 0], [1, 0, 0, 0, 0, 1]) is True
    assert compare_results(1111, "vector<int>", ["(()())"], [0, 1, 1, 1, 1, 0], [0, 0, 0, 0, 0, 0]) is False
    assert compare_results(1117, "string", ["OOHHHH"], "HHOOHH", "OOOHHH") is False
    assert compare_results(1117, "string", ["OOHHHH"], "HHOOHH", "HOHHHO") is True
    assert compare_results(1125, "vector<int>", [["java", "nodejs", "reactjs"], [["java"], ["nodejs"], ["nodejs", "reactjs"]]], [0, 2], [2, 0]) is True
    assert compare_results(1125, "vector<int>", [["java", "nodejs", "reactjs"], [["java"], ["nodejs"], ["nodejs", "reactjs"]]], [0, 2], [0, 1]) is False
    assert compare_results(1138, "string", ["az"], "!DDDDD!", "!DDDDD!") is True
    assert compare_results(1138, "string", ["az"], "!DDDDD!", "!DRDDDL!") is False
    # 24. #1157-#1248 extensions
    assert parse_oop_ops(1157, "query(0,5,4); query(0,3,3)") == [["query", 0, 5, 4], ["query", 0, 3, 3]]
    assert parse_oop_ops(1172, "push(1); pop(); popAtStack(0)") == [["push", 1], ["pop"], ["popAtStack", 0]]
    assert parse_oop_ops(1206, "add(1); search(1); erase(1)") == [["add", 1], ["search", 1], ["erase", 1]]
    assert compare_results(1157, "oop_results", [], [1, -1], [1, -1]) is True
    assert compare_results(1172, "oop_results", [], [None, 1, -1], [None, 1, -1]) is True
    assert compare_results(1206, "oop_results", [], [None, True, True], [None, True, False]) is False
    assert compare_results(1169, "vector<string>", [], ["a", "b"], ["b", "a"]) is True
    assert compare_results(1171, "vector<int>", [[1, 2, -3, 3, 1]], [3, 1], [3, 1]) is True
    assert compare_results(1171, "vector<int>", [[1, 2, -3, 3, 1]], [3, 1], [1, 2, -3, 3, 1]) is False
    assert compare_results(1192, "vector<vector<int>>", [], [[1, 3]], [[3, 1]]) is True
    assert compare_results(1192, "vector<vector<int>>", [], [[1, 3]], [[1, 2]]) is False
    assert compare_results(1203, "vector<int>", [4, 2, [0, 0, 1, 1], [[], [0], [], [2]]], [0, 1, 2, 3], [2, 3, 0, 1]) is True
    assert compare_results(1203, "vector<int>", [4, 2, [0, 0, 1, 1], [[], [0], [], [2]]], [0, 1, 2, 3], [0, 2, 1, 3]) is False
    assert compare_results(1222, "vector<vector<int>>", [], [[0, 1], [1, 0]], [[1, 0], [0, 1]]) is True
    assert compare_results(1233, "vector<string>", [], ["/a", "/c/d"], ["/c/d", "/a"]) is True
    assert compare_results(1237, "vector<vector<int>>", [], [[1, 4], [2, 3]], [[2, 3], [1, 4]]) is True
    assert compare_results(1238, "vector<int>", [2, 3], [3, 2, 0, 1], [3, 1, 0, 2]) is True
    assert compare_results(1238, "vector<int>", [2, 3], [3, 2, 0, 1], [3, 0, 2, 1]) is False
    _dp_ok = [op for p in range(5) for op in ([p, 1, 1], [p, 2, 1], [p, 0, 3], [p, 1, 2], [p, 2, 2])]
    assert compare_results(1226, "vector<vector<int>>", [1], _dp_ok, _dp_ok) is True
    assert compare_results(1226, "vector<vector<int>>", [1], _dp_ok, [[0, 0, 3]] + _dp_ok[1:]) is False
    # 25. #1249-#1316 extensions
    assert validate_explicit_result(["ab", True, False, None], "oop_results_mixed")[0] is True
    assert validate_explicit_result([123], "oop_results_mixed")[0] is False
    assert parse_oop_ops(1261, "find(1); find(5)") == [["find", 1], ["find", 5]]
    assert parse_oop_ops(1286, "next(); hasNext()") == [["next"], ["hasNext"]]
    assert compare_results(1261, "oop_results", [], [False, True], [False, True]) is True
    assert compare_results(1286, "oop_results_mixed", [], ["ab", True], ["ab", True]) is True
    assert compare_results(1286, "oop_results_mixed", [], ["ab", True], ["ab", False]) is False
    assert compare_results(1249, "string", ["a)b(c)d"], "ab(c)d", "ab(c)d") is True
    assert compare_results(1249, "string", ["a)b(c)d"], "ab(c)d", "a)b(cd") is False
    assert compare_results(1253, "vector<vector<int>>", [2, 1, [1, 1, 1]], [[1, 1, 0], [0, 0, 1]], [[1, 0, 1], [0, 1, 0]]) is True
    assert compare_results(1253, "vector<vector<int>>", [2, 1, [1, 1, 1]], [[1, 1, 0], [0, 0, 1]], [[1, 1, 1], [0, 0, 0]]) is False
    assert compare_results(1282, "vector<vector<int>>", [[2, 1, 3, 3, 3, 2]], [[1], [0, 5], [2, 3, 4]], [[0, 5], [2, 4, 3], [1]]) is True
    assert compare_results(1282, "vector<vector<int>>", [[2, 1, 3, 3, 3, 2]], [[1], [0, 5], [2, 3, 4]], [[0, 1], [2, 3, 4], [5]]) is False
    assert compare_results(1304, "vector<int>", [5], [-7, -1, 1, 3, 4], [-2, -1, 0, 1, 2]) is True
    assert compare_results(1304, "vector<int>", [5], [-7, -1, 1, 3, 4], [0, 0, 0, 0, 0]) is False
    # 26. #1317-#1376 extensions
    assert parse_oop_ops(1348, "recordTweet(tweet3,0); getTweetCountsPerFrequency(minute,tweet3,0,59)") == [
        ["recordTweet", "tweet3", 0], ["getTweetCountsPerFrequency", "minute", "tweet3", 0, 59],
    ]
    assert parse_oop_ops(1352, "add(3); add(0); getProduct(2)") == [["add", 3], ["add", 0], ["getProduct", 2]]
    assert compare_results(1317, "vector<int>", [11], [2, 9], [3, 8]) is True
    assert compare_results(1317, "vector<int>", [11], [2, 9], [1, 10]) is False
    assert compare_results(1348, "oop_results_nested", [], [None, [2]], [None, [2]]) is True
    assert compare_results(1352, "oop_results", [], [None, None, 0], [None, None, 0]) is True
    assert compare_results(1357, "vector<double>", [], [100.0, 50.0], [100.0, 50.0000001]) is True
    assert compare_results(1362, "vector<int>", [8], [3, 3], [3, 3]) is True
    assert compare_results(1362, "vector<int>", [8], [3, 3], [1, 9]) is False
    assert compare_results(1374, "string", [4], "aaab", "cccd") is True
    assert compare_results(1374, "string", [4], "aaab", "aabb") is False
    # 27. #1377-#1441 extensions
    assert compare_results(1377, "double", [7, [[1, 2], [1, 3]], 2, 2], 1.0 / 3.0, 0.333333) is True
    assert compare_results(1377, "double", [7, [[1, 2], [1, 3]], 2, 2], 1.0 / 3.0, 0.5) is False
    assert compare_results(1379, "nullable_int", [[7, 4, 3, None, None, 6, 19], 3], 3, 3) is True
    assert compare_results(1379, "nullable_int", [[7, 4, 3, None, None, 6, 19], 3], 3, 4) is False
    assert compare_results(1380, "vector<int>", [[[1, 10, 4, 2], [9, 3, 8, 7], [15, 16, 17, 12]]], [12], [12]) is True
    assert parse_oop_ops(1381, "push(1); inc(5,100); increment(2,10); pop()") == [
        ["push", 1], ["increment", 5, 100], ["increment", 2, 10], ["pop"],
    ]
    assert compare_results(1381, "oop_results", [], [None, None, None, 111], [None, None, None, 111]) is True
    assert compare_results(1382, "TreeNode*", [[1, None, 2, None, 3, None, 4]], [2, 1, 3, None, None, None, 4], [3, 2, 4, 1]) is True
    assert compare_results(1382, "TreeNode*", [[1, None, 2, None, 3, None, 4]], [2, 1, 3, None, None, None, 4], [1, None, 2, None, 3, None, 4]) is False
    assert parse_oop_ops(1396, "checkIn(45,'Leyton',3); checkOut(45, 'Waterloo', 15); getAverageTime(Leyton, Waterloo)") == [
        ["checkIn", 45, "Leyton", 3], ["checkOut", 45, "Waterloo", 15], ["getAverageTime", "Leyton", "Waterloo"],
    ]
    assert compare_results(1396, "oop_results_float", [], [None, None, 12.0], [None, None, 12.0000001]) is True
    assert compare_results(1396, "oop_results_float", [], [None, None, 12.0], [None, None, None]) is False
    assert compare_results(1405, "string", [1, 1, 7], "ccaccbcc", "ccbccacc") is True
    assert compare_results(1405, "string", [1, 1, 7], "ccaccbcc", "ccacccbc") is False
    assert compare_results(1408, "vector<string>", [["mass", "as", "hero", "superhero"]], ["as", "hero"], ["hero", "as"]) is True
    assert compare_results(1417, "string", ["a0b1c2"], "0a1b2c", "a0b1c2") is True
    assert compare_results(1417, "string", ["a0b1c2"], "0a1b2c", "01ab2c") is False
    assert compare_results(1417, "string", ["leetcode"], "", "") is True
    # 28. #1442-#1504 extensions
    assert compare_results(1447, "vector<string>", [3], ["1/2", "1/3", "2/3"], ["2/3", "1/2", "1/3"]) is True
    assert compare_results(1467, "double", [[1, 1]], 1.0, 0.9999999) is True
    assert compare_results(1471, "vector<int>", [[1, 2, 3, 4, 5], 2], [5, 1], [1, 5]) is True
    assert parse_oop_ops(1472, "visit('google.com'); back(1); forward(1)") == [
        ["visit", "google.com"], ["back", 1], ["forward", 1],
    ]
    assert compare_results(1472, "oop_results_str", [], [None, "a.com", "google.com"], [None, "a.com", "google.com"]) is True
    assert parse_oop_ops(1476, "updateSubrectangle(0,0,1,1,5); get(1,1)") == [
        ["updateSubrectangle", 0, 0, 1, 1, 5], ["getValue", 1, 1],
    ]
    assert compare_results(1476, "oop_results", [], [None, 5], [None, 5]) is True
    assert parse_oop_ops(1483, "getKthAncestor(3,1); get(5,2)") == [["getKthAncestor", 3, 1], ["getKthAncestor", 5, 2]]
    assert compare_results(1483, "oop_results", [], [1, 0], [1, 0]) is True
    assert compare_results(1488, "vector<int>", [[1, 2, 0, 0, 2, 1]], [-1, -1, 2, 1, -1, -1], [-1, -1, 1, 2, -1, -1]) is True
    assert compare_results(1488, "vector<int>", [[1, 2, 0, 0, 2, 1]], [-1, -1, 2, 1, -1, -1], [-1, -1, 1, 1, -1, -1]) is False
    assert compare_results(1489, "vector<vector<int>>", [4, []], [[0, 1], [2, 3]], [[1, 0], [3, 2]]) is True
    assert compare_results(1491, "double", [[4000, 3000, 1000, 2000]], 2500.0, 2500.0000001) is True
    # 29. #818 & #1505-#1569 extensions
    assert compare_results(1514, "double", [], 0.25, 0.2500001) is True
    assert compare_results(1515, "double", [], 4.0, 4.000005) is True
    assert compare_results(1515, "double", [], 4.0, 4.01) is False
    assert compare_results(1520, "vector<string>", ["adefaddaccc"], ["e", "f", "ccc"], ["ccc", "e", "f"]) is True
    assert compare_results(1557, "vector<int>", [6, []], [0, 3], [3, 0]) is True
    # 30. #1572-#1637 extensions
    assert compare_results(1576, "string", ["?zs"], "azs", "bzs") is True
    assert compare_results(1576, "string", ["?zs"], "azs", "zzs") is False
    assert parse_oop_ops(1600, "birth('king','andy'); death('andy'); getInheritanceOrder()") == [
        ["birth", "king", "andy"], ["death", "andy"], ["getInheritanceOrder"],
    ]
    assert compare_results(1600, "oop_results_str_nested", [], [None, None, ["king"]], [None, None, ["king"]]) is True
    assert parse_oop_ops(1603, "addCar(1); addCar(2)") == [["addCar", 1], ["addCar", 2]]
    assert compare_results(1603, "oop_results", [], [True, False], [True, False]) is True
    assert compare_results(1605, "vector<vector<int>>", [[3, 8], [4, 7]], [[3, 0], [1, 7]], [[0, 3], [4, 4]]) is True
    assert compare_results(1605, "vector<vector<int>>", [[3, 8], [4, 7]], [[3, 0], [1, 7]], [[2, 1], [1, 7]]) is False
    assert compare_results(1606, "vector<int>", [3, [], []], [1, 2], [2, 1]) is True
    assert compare_results(1619, "double", [], 2.0, 2.0000001) is True
    assert parse_oop_ops(1622, "append(2); addAll(3); multAll(2); getIndex(0)") == [
        ["append", 2], ["addAll", 3], ["multAll", 2], ["getIndex", 0],
    ]
    assert compare_results(1622, "oop_results", [], [None, None, None, 10], [None, None, None, 10]) is True
    print("SELF-TEST OK: all negative & positive regression checks passed")
    return 0


def discover_ids(
    ids: list[int] | None,
    id_range: tuple[int, int] | None,
    by_id: dict[int, dict[str, Any]],
) -> tuple[list[int], list[int]]:
    if ids:
        unique = sorted({int(x) for x in ids})
        found = [x for x in unique if x in by_id and (DEMOS_DIR / f"{x}.js").is_file()]
        missing = [x for x in unique if x not in found]
        return found, missing
    lo, hi = id_range if id_range else (1, 20)
    found = [pid for pid in range(lo, hi + 1) if pid in by_id and (DEMOS_DIR / f"{pid}.js").is_file()]
    return found, []


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify demos/*.js results against compiled C/C++ solutions in 0/*.md")
    parser.add_argument("--ids", nargs="*", type=int, help="Specific problem IDs")
    parser.add_argument("--range", nargs=2, type=int, metavar=("LO", "HI"), help="Inclusive problem ID range")
    parser.add_argument("--trials", type=int, default=2, help="Random input trials per approach")
    parser.add_argument("--strict", action="store_true", help="Require explicit last.result (disallow heuristics)")
    parser.add_argument("--no-cache", action="store_true", help="Recompile all oracle binaries")
    parser.add_argument("--jobs", type=int, default=4, help="Parallel MSVC compile workers")
    parser.add_argument("--json", action="store_true", help="Output raw JSON report")
    parser.add_argument("--self-test", action="store_true", help="Run built-in regression self-tests and exit")
    args = parser.parse_args()

    if args.self_test:
        return run_self_tests()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_id = {int(p["id"]): p for p in manifest["problems"]}
    demo_ids, missing_ids = discover_ids(args.ids, tuple(args.range) if args.range else None, by_id)

    summary_rows: list[dict[str, Any]] = []
    counts = {
        "PASS_EXPLICIT": 0,
        "PASS_HEURISTIC": 0,
        "NEEDS_RESULT_FIELD": 0,
        "EXPLICIT_INVALID": 0,
        "CAPPED_INCOMPLETE": 0,
        "MISMATCH": 0,
        "ERROR": 0,
    }

    for mid in missing_ids:
        counts["ERROR"] += 1
        summary_rows.append({"id": mid, "status": "ERROR", "detail": "Requested ID missing from manifest or demos/"})

    if not demo_ids:
        print("No matching problem IDs found.", file=sys.stderr)
        return 1

    env = load_msvc_env()
    js_report = run_js_cases(demo_ids, args.trials)
    if "__fatal__" in js_report:
        print(f"FATAL JS RUNNER ERROR:\n{js_report['__fatal__']}", file=sys.stderr)
        return 2

    # Extract all solution specs and compile in parallel before matching cases.
    extracted: dict[int, list[SolutionSpec]] = {}
    compile_targets: list[tuple[int, int, SolutionSpec]] = []
    for pid in demo_ids:
        md_path = ROOT / by_id[pid]["path"]
        js_entry = js_report.get(str(pid), {})
        if not js_entry.get("ok"):
            continue
        try:
            specs = extract_solutions(pid, md_path)
            extracted[pid] = specs
            if len(specs) == len(js_entry["approaches"]):
                for spec in specs:
                    compile_targets.append((pid, spec.approach_idx, spec))
        except Exception as exc:
            counts["ERROR"] += 1
            summary_rows.append({"id": pid, "status": "ERROR", "detail": f"Extract error: {exc}"})

    compiled_exes: dict[tuple[int, int], Path] = {}
    compile_errs: dict[tuple[int, int], str] = {}
    if compile_targets:
        workers = max(1, min(args.jobs, len(compile_targets)))
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
            fut_map = {
                pool.submit(compile_oracle, spec, env, not args.no_cache): (pid, aidx)
                for pid, aidx, spec in compile_targets
            }
            for fut in concurrent.futures.as_completed(fut_map):
                key = fut_map[fut]
                try:
                    compiled_exes[key] = fut.result()
                except Exception as exc:
                    compile_errs[key] = str(exc)

    for pid in demo_ids:
        js_entry = js_report.get(str(pid), {})
        if not js_entry.get("ok"):
            counts["ERROR"] += 1
            summary_rows.append({"id": pid, "status": "ERROR", "detail": js_entry.get("error", "JS error")})
            continue
        if pid not in extracted:
            continue
        specs = extracted[pid]
        app_list = js_entry["approaches"]
        if len(specs) != len(app_list):
            counts["ERROR"] += 1
            summary_rows.append({
                "id": pid,
                "status": "ERROR",
                "detail": f"Approach count mismatch: md={len(specs)}, js={len(app_list)}",
            })
            continue

        for spec, js_app in zip(specs, app_list):
            ckey = (pid, spec.approach_idx)
            if ckey in compile_errs:
                counts["ERROR"] += 1
                summary_rows.append({
                    "id": pid,
                    "approach": js_app["name"],
                    "status": "ERROR",
                    "detail": f"Compile error: {compile_errs[ckey]}",
                })
                continue
            exe = compiled_exes[ckey]

            cases = js_app["cases"]
            if not cases:
                counts["ERROR"] += 1
                summary_rows.append({
                    "id": pid,
                    "approach": js_app["name"],
                    "status": "ERROR",
                    "detail": "Empty test case set",
                })
                continue

            for ec in [c for c in cases if c.get("error")]:
                counts["ERROR"] += 1
                summary_rows.append({
                    "id": pid,
                    "approach": js_app["name"],
                    "case": ec["label"],
                    "status": "ERROR",
                    "detail": f"JS case error: {ec['error']}",
                })

            raw_valid_cases = [c for c in cases if not c.get("error")]
            valid_cases: list[dict[str, Any]] = []
            oracle_in: list[list[Any]] = []
            for c in raw_valid_cases:
                try:
                    adapted = adapt_js_args(spec, c["args"])
                    valid_cases.append(c)
                    oracle_in.append(adapted)
                except Exception as exc:
                    counts["ERROR"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": c["label"],
                        "status": "ERROR",
                        "detail": f"Input adapter error: {exc}",
                    })
            if not valid_cases:
                continue

            try:
                oracle_out = run_oracle(exe, oracle_in)
            except Exception as exc:
                counts["ERROR"] += 1
                summary_rows.append({
                    "id": pid,
                    "approach": js_app["name"],
                    "status": "ERROR",
                    "detail": f"Oracle error: {exc}",
                })
                continue

            if len(oracle_out) != len(valid_cases):
                counts["ERROR"] += 1
                summary_rows.append({
                    "id": pid,
                    "approach": js_app["name"],
                    "status": "ERROR",
                    "detail": f"Oracle output cardinality mismatch: got {len(oracle_out)}, expected {len(valid_cases)}",
                })
                continue

            cmp_type = effective_cmp_type(spec)
            for case, adapted_args, out in zip(valid_cases, oracle_in, oracle_out):
                if not out.get("ok"):
                    counts["ERROR"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "status": "ERROR",
                        "detail": f"Oracle exception: {out.get('error')}",
                    })
                    continue

                if not case.get("computationComplete", True):
                    counts["CAPPED_INCOMPLETE"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "status": "CAPPED_INCOMPLETE",
                        "detail": "Computation stopped early at step budget",
                    })
                    continue

                source, js_val, err = extract_js_result(case, cmp_type, args.strict)
                if source == "EXPLICIT_INVALID":
                    counts["EXPLICIT_INVALID"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "status": "EXPLICIT_INVALID",
                        "detail": err,
                        "explicitResult": case.get("explicitResult"),
                    })
                    continue
                if source == "MISSING":
                    counts["NEEDS_RESULT_FIELD"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "status": "NEEDS_RESULT_FIELD",
                        "expected": out["value"],
                        "lastTitle": case["lastTitle"],
                        "lastVars": case["lastVars"],
                    })
                    continue

                if compare_results(pid, spec.ret_type, adapted_args, out["value"], js_val):
                    key = "PASS_EXPLICIT" if source == "EXPLICIT" else "PASS_HEURISTIC"
                    counts[key] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "provenance": case.get("provenance"),
                        "status": key,
                        "expected": out["value"],
                        "actual": js_val,
                    })
                else:
                    counts["MISMATCH"] += 1
                    summary_rows.append({
                        "id": pid,
                        "approach": js_app["name"],
                        "case": case["label"],
                        "provenance": case.get("provenance"),
                        "status": "MISMATCH",
                        "input": case["input"],
                        "expected": out["value"],
                        "actual": js_val,
                        "source": source,
                        "lastTitle": case["lastTitle"],
                    })

    if args.json:
        print(json.dumps({"counts": counts, "rows": summary_rows}, indent=2, ensure_ascii=False))
    else:
        print("Equivalence Summary: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
        by_prob: dict[int, list[dict[str, Any]]] = {}
        for r in summary_rows:
            by_prob.setdefault(r["id"], []).append(r)
        for pid in sorted(set(demo_ids) | set(missing_ids)):
            rows = by_prob.get(pid, [])
            st: dict[str, int] = {}
            for r in rows:
                st[r["status"]] = st.get(r["status"], 0) + 1
            parts = ", ".join(f"{k}:{v}" for k, v in sorted(st.items()))
            print(f"  #{pid:3d}: {parts}")
            for r in rows:
                if r["status"] in ("MISMATCH", "ERROR", "EXPLICIT_INVALID"):
                    print(
                        f"        -> [{r['status']}] {r.get('approach','')} {r.get('case','')}: "
                        f"expected={r.get('expected')} actual={r.get('actual')} {r.get('detail','')}"
                    )

    if counts["MISMATCH"] > 0 or counts["ERROR"] > 0 or counts["EXPLICIT_INVALID"] > 0:
        return 1
    if args.strict and (
        counts["NEEDS_RESULT_FIELD"] > 0
        or counts["PASS_HEURISTIC"] > 0
        or counts["CAPPED_INCOMPLETE"] > 0
    ):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
