"""Automated equivalence verifier: compiled C/C++ solutions vs demos/*.js outputs.

SECURITY NOTE:
    This tool compiles and executes native C/C++ code extracted directly from
    repository Markdown files (`0/*.md`, etc.). Treat those sources as trusted
    code; run inside an isolated environment when reviewing untrusted PRs.
"""

from __future__ import annotations

import argparse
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
INT64_MIN = -(2**63)
INT64_MAX = 2**63 - 1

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
                        r"^(?:virtual\s+|static\s+|inline\s+)*([A-Za-z_][A-Za-z0-9_:<>*&\s,]*?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*(?:const\s*)?$",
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
                    r"^(?:static\s+|inline\s+)*([A-Za-z_][A-Za-z0-9_*\s]*?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*$",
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


def extract_solutions(prob_id: int, md_path: Path) -> list[SolutionSpec]:
    md = md_path.read_text(encoding="utf-8")
    sm = re.search(r"^##\s+Solution\b", md, re.M)
    section = md[sm.start() :] if sm else md
    fences = re.findall(r"```(cpp|c\+\+|c)\s*\n([\s\S]*?)```", section, re.I)
    specs: list[SolutionSpec] = []
    for lang_raw, body in fences:
        lang = "c" if lang_raw.lower() == "c" else "cpp"
        if lang == "cpp" and re.search(r"\bclass\s+Solution\b", body):
            specs.append(parse_cpp_solution(prob_id, len(specs), body))
        elif lang == "c" and "{" in body and "}" in body:
            specs.append(parse_c_solution(prob_id, len(specs), body))
    if not specs:
        raise ValueError(f"No C/C++ solution block found under ## Solution in {md_path}")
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
static inline string to_json(long long v) { return to_string(v); }
static inline string to_json(bool v) { return v ? "true" : "false"; }
static inline string to_json(double v) {
    if (!isfinite(v)) throw runtime_error("non-finite double output");
    ostringstream os; os << setprecision(numeric_limits<double>::max_digits10) << v; return os.str();
}
static inline string to_json(const string& v) { return j_escape(v); }
static inline string to_json(const char* v) { return v ? j_escape(string(v)) : "null"; }
static inline string to_json(const vector<int>& v) {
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

TYPE_CONVERTER = {
    "int": ("int", "j_int"),
    "long long": ("long long", "j_ll"),
    "long": ("long long", "j_ll"),
    "double": ("double", "j_double"),
    "bool": ("bool", "j_bool"),
    "string": ("string", "j_str"),
    "vector<int>": ("vector<int>", "j_vi"),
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
    if spec.prob_id in MULTI_OUTPUT_PROBLEMS:
        return "multi_k_nums"
    if spec.ret_type == "void":
        return spec.params[spec.in_place_idx].norm_type
    if spec.lang == "c" and spec.ret_type == "int*":
        return "vector<int>"
    if spec.lang == "c" and spec.ret_type == "int**":
        return "vector<vector<int>>"
    return spec.ret_type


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
    else:
        stmt = f"auto res = {callee}({args_str}); string out_j = to_json(res);"

    sol_decl = "Solution sol;" if spec.lang == "cpp" else ""
    return f"""
        try {{
            if (tc.kind != JVal::Arr || tc.arr.size() != {arg_idx})
                throw runtime_error("arity mismatch");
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
        drv_src = f'#include "equiv_runtime.hpp"\n\n{spec.code}\n\n{main_cpp}\n'
        c_src = ""
        key_material = f"cpp|{cl_exe}|/std:c++20|/EHsc|/O2|{RUNTIME_HPP}|{drv_src}"
    else:
        c_src = transform_c_code_for_msvc(spec.code)
        extern_decl = build_c_extern_decl(spec)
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


def adapt_js_args(spec: SolutionSpec, raw_args: list[Any]) -> list[Any]:
    """Convert string-encoded JS preset/random inputs into canonical JSON structures for C/C++."""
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
            else:
                sep = "/" if "/" in s else ";"
                rows = []
                for row in s.split(sep):
                    row = row.strip()
                    if not row:
                        continue
                    if "," in row:
                        rows.append([c.strip() for c in row.split(",") if c.strip()])
                    else:
                        rows.append(list(row))
                adapted.append(rows)
        elif (nt == "vector<vector<int>>" or p.is_c_matrix) and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            else:
                sep = ";" if ";" in s else "/"
                rows = []
                for row in s.split(sep):
                    row = row.strip()
                    if not row:
                        continue
                    rows.append([int(x.strip()) for x in row.split(",") if x.strip()])
                adapted.append(rows)
        elif nt == "vector<string>" and isinstance(val, str):
            s = val.strip()
            adapted.append([] if not s else [x.strip() for x in s.split(",") if x.strip()])
        elif nt == "TreeNode*" and isinstance(val, str):
            s = val.strip()
            if not s:
                adapted.append([])
            else:
                nodes: list[int | None] = []
                for tok in s.split(","):
                    tok = tok.strip()
                    if not tok or tok.lower() in ("null", "none"):
                        nodes.append(None)
                    else:
                        nodes.append(int(tok))
                adapted.append(nodes)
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
    if t == "int":
        if is_exact_int(val) and INT32_MIN <= val <= INT32_MAX:
            return True, val, ""
        return False, None, f"expected int32, got {val!r}"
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
    if t in ("vector<int>", "ListNode*"):
        if isinstance(val, list) and all(is_exact_int(x) and INT32_MIN <= x <= INT32_MAX for x in val):
            return True, list(val), ""
        return False, None, f"expected int32 array, got {val!r}"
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
        return math.isclose(float(cpp_val), float(js_val), rel_tol=1e-9, abs_tol=1e-9)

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

    if prob_id == 49:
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

    if prob_id == 95:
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
