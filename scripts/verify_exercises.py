"""Headless-Chrome/Edge verifier for Algorithm Guide parametric exercises.

Checks per exercise module under site/exercises/<slug>.js:
  1. Registry parity and module contract (slug, title, generators[], generate(rng)).
  2. Deterministic seeded generation (--trials per generator) with zero NaN/undefined/Infinity.
  3. Independent oracle validation for every pilot generator using instance.meta.
  4. Optional answer checker tests (canonical right answer, wrong answer, malformed input).
  5. Safe DOM rendering checks (zero <script>/inline handlers) + disclosure reset smoke test.
  6. LeetCode-independence lint via build_index.lint_algo_text() on source & generated text.
"""

from __future__ import annotations

import argparse
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_index  # noqa: E402

EXERCISES_DIR = ROOT / "site" / "exercises"

BROWSER_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_browser() -> str:
    for candidate in BROWSER_CANDIDATES:
        if os.path.isfile(candidate):
            return candidate
    for name in ("chrome", "chromium", "msedge", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    raise FileNotFoundError("No Chromium/Chrome/Edge browser executable found.")


def discover_slugs(explicit: list[str] | None) -> list[str]:
    all_slugs = sorted(build_index.discover_exercise_slugs(EXERCISES_DIR))
    if not explicit:
        return all_slugs
    wanted = set(explicit)
    missing = sorted(wanted - set(all_slugs))
    if missing:
        raise FileNotFoundError(f"Unknown exercise slug(s): {missing}")
    return sorted(wanted)


def build_runner_html(slugs: list[str], trials: int) -> str:
    slugs_json = json.dumps(slugs)
    return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Exercise Verifier</title></head>
<body>
<div id="sandbox" style="max-width:390px;overflow-x:auto;"></div>
<script type="module">
import {{ EXERCISE_SLUGS, hasExercises, loadExercises }} from "/site/exercises/registry.js";
import {{
    assertValidInstance,
    extractPlainText,
    makeSeededRng,
    renderStructuredBlocks,
}} from "/site/exercises/helpers.js";

const SLUGS = {slugs_json};
const TRIALS = {int(trials)};
const sandbox = document.getElementById("sandbox");

function assert(cond, msg) {{
    if (!cond) throw new Error(msg);
}}

function lowerBoundOracle(values, target) {{
    for (let i = 0; i < values.length; i += 1) {{
        if (values[i] >= target) return i;
    }}
    return values.length;
}}

function exactMidOracle(values, target) {{
    let lo = 0, hi = values.length;
    const mids = [];
    let foundIdx = -1;
    while (lo < hi) {{
        const mid = lo + Math.floor((hi - lo) / 2);
        mids.push(mid);
        if (values[mid] === target) {{ foundIdx = mid; break; }}
        if (values[mid] < target) lo = mid + 1;
        else hi = mid;
    }}
    return {{ mids, foundIdx }};
}}

function knapsackBruteOracle(capacity, items) {{
    const m = items.length;
    let best = 0;
    for (let mask = 0; mask < (1 << m); mask += 1) {{
        let w = 0, v = 0;
        for (let i = 0; i < m; i += 1) {{
            if ((mask >> i) & 1) {{
                w += items[i].weight;
                v += items[i].value;
            }}
        }}
        if (w <= capacity && v > best) best = v;
    }}
    return best;
}}

function amortizedOracle(n) {{
    let size = 0, cap = 0, writes = 0, copies = 0, bank = 0;
    for (let i = 0; i < n; i += 1) {{
        if (size === cap) {{
            const next = cap === 0 ? 1 : cap * 2;
            copies += size;
            bank -= size;
            cap = next;
        }}
        size += 1;
        writes += 1;
        bank += 2;
        assert(bank >= 0, `amortized bank went negative (${{bank}}) at push ${{i + 1}}`);
    }}
    return {{ writes, copies, total: writes + copies, bank }};
}}

function gcdTrialOracle(a, b) {{
    const x = Math.abs(a), y = Math.abs(b);
    if (x === 0) return y;
    if (y === 0) return x;
    for (let d = Math.min(x, y); d >= 1; d -= 1) {{
        if (x % d === 0 && y % d === 0) return d;
    }}
    return 1;
}}

function gcdStepsOracle(a, b) {{
    let x = Math.abs(a), y = Math.abs(b), steps = 0;
    while (y !== 0) {{
        const rem = x % y;
        x = y;
        y = rem;
        steps += 1;
    }}
    return {{ gcd: x, steps }};
}}

function hasCycleDfs(n, edges) {{
    const adj = Array.from({{ length: n }}, () => []);
    for (const [u, v] of edges) adj[u].push(v);
    const color = Array(n).fill(0);
    function dfs(u) {{
        color[u] = 1;
        for (const v of adj[u]) {{
            if (color[v] === 1) return true;
            if (color[v] === 0 && dfs(v)) return true;
        }}
        color[u] = 2;
        return false;
    }}
    for (let i = 0; i < n; i += 1) {{
        if (color[i] === 0 && dfs(i)) return true;
    }}
    return false;
}}

function isValidTopoOrder(n, edges, order) {{
    if (!Array.isArray(order) || order.length !== n) return false;
    const pos = Array(n).fill(-1);
    for (let i = 0; i < n; i += 1) {{
        const v = order[i];
        if (!Number.isInteger(v) || v < 0 || v >= n || pos[v] !== -1) return false;
        pos[v] = i;
    }}
    return edges.every(([u, v]) => pos[u] < pos[v]);
}}

function grundyOracle(moves, maxN) {{
    const g = Array(maxN + 1).fill(0);
    for (let k = 1; k <= maxN; k += 1) {{
        const seen = new Set();
        for (const s of moves) {{
            if (s <= k) seen.add(g[k - s]);
        }}
        let m = 0;
        while (seen.has(m)) m += 1;
        g[k] = m;
    }}
    return g;
}}

function gameWinOracle(moves, piles) {{
    const memo = new Map();
    function solve(state) {{
        const key = state.slice().sort((a, b) => a - b).join(",");
        if (memo.has(key)) return memo.get(key);
        for (let i = 0; i < state.length; i += 1) {{
            for (const s of moves) {{
                if (s <= state[i]) {{
                    const next = state.slice();
                    next[i] -= s;
                    if (!solve(next)) {{
                        memo.set(key, true);
                        return true;
                    }}
                }}
            }}
        }}
        memo.set(key, false);
        return false;
    }}
    return solve(piles);
}}

function minCutOracle(n, matrix) {{
    const t = n - 1;
    let best = Infinity;
    const inner = n - 2;
    for (let mask = 0; mask < (1 << inner); mask += 1) {{
        const inS = Array(n).fill(false);
        inS[0] = true;
        for (let i = 0; i < inner; i += 1) {{
            if ((mask >> i) & 1) inS[i + 1] = true;
        }}
        let cap = 0;
        for (let u = 0; u < n; u += 1) {{
            if (!inS[u]) continue;
            for (let v = 0; v < n; v += 1) {{
                if (!inS[v]) cap += matrix[u][v];
            }}
        }}
        if (cap < best) best = cap;
    }}
    return best;
}}

function firstBfsOracle(n, matrix) {{
    const t = n - 1;
    const parent = Array(n).fill(-1);
    parent[0] = 0;
    const q = [0];
    while (q.length > 0) {{
        const u = q.shift();
        for (let v = 0; v < n; v += 1) {{
            if (parent[v] === -1 && matrix[u][v] > 0) {{
                parent[v] = u;
                q.push(v);
            }}
        }}
    }}
    if (parent[t] === -1) return {{ path: [], bottleneck: 0 }};
    const path = [];
    let cur = t;
    while (cur !== 0) {{ path.push(cur); cur = parent[cur]; }}
    path.push(0);
    path.reverse();
    let bottleneck = Infinity;
    for (let i = 0; i < path.length - 1; i += 1) {{
        bottleneck = Math.min(bottleneck, matrix[path[i]][path[i + 1]]);
    }}
    return {{ path, bottleneck }};
}}

const BIG_O_RANK = {{
    "1": 0,
    "log n": 1,
    "n": 2,
    "n log n": 3,
    "n^2": 4,
    "n^3": 5,
}};

function checkExactLoopOracle(meta) {{
    const {{ pattern, params, expected }} = meta;
    let ops = 0;
    const n = params.n;
    if (pattern === "halving" || pattern === "halving-loop") {{
        for (let k = n; k > 1; k = Math.floor(k / params.b)) ops += 1;
    }} else if (pattern === "triangular") {{
        const offset = params.offset ?? 1;
        for (let i = 0; i < n; i += 1)
            for (let j = i + offset; j < n; j += 1) ops += 1;
    }} else if (pattern === "triangular-inclusive") {{
        for (let i = 0; i < n; i += 1)
            for (let j = i; j < n; j += 1) ops += 1;
    }} else if (pattern === "strided" || pattern === "strided-loop") {{
        for (let i = params.start; i < n; i += params.step) ops += 1;
    }} else if (pattern === "sequential" || pattern === "linear-plus-halving") {{
        for (let i = 0; i < n; i += 1) ops += 1;
        for (let k = n; k > 1; k = Math.floor(k / (params.b ?? 2))) ops += 1;
    }} else {{
        throw new Error(`Unknown complexity loop pattern in meta: ${{JSON.stringify(meta)}}`);
    }}
    assert(ops === expected, `exact-loop-count mismatch for ${{pattern}}: expected ${{expected}}, oracle ${{ops}}`);
}}

function verifyOracle(slug, genId, inst) {{
    const m = inst.meta;
    assert(m && typeof m === "object", `${{slug}}/${{genId}}: missing meta`);

    if (slug === "binary-search") {{
        if (m.kind === "lower-bound-index") {{
            const exp = lowerBoundOracle(m.values, m.target);
            assert(m.expected === exp, `bs lower-bound: ${{m.expected}} != ${{exp}}`);
            assert(inst.input.check(String(exp)).status === "correct", "bs lower-bound canonical rejected");
            assert(inst.input.check(String(exp + 1)).status === "incorrect", "bs lower-bound wrong accepted");
            assert(inst.input.check("abc").status === "invalid", "bs lower-bound malformed not invalid");
        }} else if (m.kind === "exact-mid-sequence") {{
            const oracle = exactMidOracle(m.values, m.target);
            assert(JSON.stringify(m.expectedMids) === JSON.stringify(oracle.mids), `bs mids mismatch`);
            assert(m.foundIdx === oracle.foundIdx, `bs foundIdx mismatch`);
            assert(inst.input.check(oracle.mids.join(", ")).status === "correct", "bs mids canonical rejected");
            assert(inst.input.check("999").status === "incorrect", "bs mids wrong accepted");
            assert(inst.input.check("").status === "invalid", "bs mids empty not invalid");
        }} else throw new Error(`Unknown bs kind: ${{m.kind}}`);
    }} else if (slug === "prefix-sum") {{
        if (m.kind === "range-sum-from-prefix") {{
            let sum = 0;
            for (let i = m.l; i <= m.r; i += 1) sum += m.values[i];
            assert(m.expected === sum, `prefix range-sum: ${{m.expected}} != ${{sum}}`);
            assert(inst.input.check(String(sum)).status === "correct", "prefix range-sum canonical rejected");
            assert(inst.input.check(String(sum + 1)).status === "incorrect", "prefix range-sum wrong accepted");
            assert(inst.input.check("nope").status === "invalid", "prefix malformed not invalid");
        }} else if (m.kind === "build-prefix-entry") {{
            let sum = 0;
            for (let i = 0; i < m.k; i += 1) sum += m.values[i];
            assert(m.expected === sum, `prefix build: ${{m.expected}} != ${{sum}}`);
            assert(inst.input.check(String(sum)).status === "correct", "prefix build canonical rejected");
            assert(inst.input.check(String(sum - 1)).status === "incorrect", "prefix build wrong accepted");
        }} else throw new Error(`Unknown prefix kind: ${{m.kind}}`);
    }} else if (slug === "0-1-knapsack") {{
        if (m.kind === "max-value") {{
            const exp = knapsackBruteOracle(m.capacity, m.items);
            assert(m.expected === exp, `knapsack max-value: ${{m.expected}} != ${{exp}}`);
            assert(inst.input.check(String(exp)).status === "correct", "knapsack canonical rejected");
            assert(inst.input.check(String(exp + 1)).status === "incorrect", "knapsack wrong accepted");
            assert(inst.input.check("xyz").status === "invalid", "knapsack malformed not invalid");
        }} else if (m.kind === "single-item-reverse-step") {{
            const prev = m.prevDp.slice();
            const exp = Math.max(prev[m.targetW], prev[m.targetW - m.item.weight] + m.item.value);
            assert(m.expected === exp, `knapsack reverse-step: ${{m.expected}} != ${{exp}}`);
            assert(inst.input.check(String(exp)).status === "correct", "knapsack step canonical rejected");
            assert(inst.input.check(String(exp + 2)).status === "incorrect", "knapsack step wrong accepted");
        }} else throw new Error(`Unknown knapsack kind: ${{m.kind}}`);
    }} else if (slug === "amortized-analysis") {{
        const sim = amortizedOracle(m.n);
        if (m.kind === "doubling-total-work") {{
            const exp = m.askTotal ? sim.total : sim.copies;
            assert(m.expected === exp, `amortized work: ${{m.expected}} != ${{exp}}`);
            assert(inst.input.check(String(exp)).status === "correct", "amortized work canonical rejected");
            assert(inst.input.check(String(exp + 1)).status === "incorrect", "amortized work wrong accepted");
            assert(inst.input.check("-1").status === "invalid", "amortized negative not invalid");
        }} else if (m.kind === "accounting-coin-bank") {{
            assert(m.expected === sim.bank, `amortized bank: ${{m.expected}} != ${{sim.bank}}`);
            assert(inst.input.check(String(sim.bank)).status === "correct", "amortized bank canonical rejected");
            assert(inst.input.check(String(sim.bank + 1)).status === "incorrect", "amortized bank wrong accepted");
        }} else throw new Error(`Unknown amortized kind: ${{m.kind}}`);
    }} else if (slug === "time-and-space-complexity") {{
        if (m.kind === "exact-loop-count") {{
            checkExactLoopOracle(m);
            assert(inst.input.check(String(m.expected)).status === "correct", "complexity loop canonical rejected");
            assert(inst.input.check(String(m.expected + 1)).status === "incorrect", "complexity loop wrong accepted");
            assert(inst.input.check("bad").status === "invalid", "complexity malformed not invalid");
        }} else if (m.kind === "simplify-big-o") {{
            let bestClass = null, bestRank = -1;
            for (const t of m.terms) {{
                const r = BIG_O_RANK[t.classId];
                assert(r !== undefined, `unknown classId: ${{t.classId}}`);
                if (r > bestRank) {{ bestRank = r; bestClass = t.classId; }}
            }}
            assert(m.expectedClass === bestClass, `simplify-big-o: ${{m.expectedClass}} != ${{bestClass}}`);
            assert(inst.input.check(`O(${{bestClass}})`).status === "correct", `big-o O(${{bestClass}}) rejected`);
            assert(inst.input.check(bestClass).status === "correct", `big-o bare ${{bestClass}} rejected`);
            const wrong = bestClass === "n^3" ? "O(n^2)" : "O(n^3)";
            assert(inst.input.check(wrong).status === "incorrect", `big-o wrong ${{wrong}} accepted`);
            assert(inst.input.check("").status === "invalid", "big-o empty not invalid");
        }} else throw new Error(`Unknown complexity kind: ${{m.kind}}`);
    }} else if (slug === "topological-sort") {{
        if (m.kind === "valid-order-or-cycle") {{
            const cyc = hasCycleDfs(m.n, m.edges);
            assert(m.hasCycle === cyc, `topo hasCycle mismatch: ${{m.hasCycle}} != ${{cyc}}`);
            if (cyc) {{
                assert(inst.input.check("cycle").status === "correct", "topo cycle rejected");
                assert(inst.input.check("CYCLE").status === "correct", "topo CYCLE rejected");
                assert(inst.input.check("0 1 2").status === "incorrect", "topo order accepted on cyclic graph");
            }} else {{
                assert(isValidTopoOrder(m.n, m.edges, m.sampleOrder), "topo sampleOrder invalid");
                assert(inst.input.check(m.sampleOrder.join(" ")).status === "correct", "topo sample rejected");
                assert(inst.input.check("cycle").status === "incorrect", "topo cycle accepted on DAG");
                if (m.edges.length > 0) {{
                    const rev = m.sampleOrder.slice().reverse();
                    if (!isValidTopoOrder(m.n, m.edges, rev)) {{
                        assert(inst.input.check(rev.join(",")).status === "incorrect", "topo invalid reverse accepted");
                    }}
                }}
            }}
            assert(inst.input.check("").status === "invalid", "topo empty not invalid");
        }} else if (m.kind === "initial-ready-vertices") {{
            const deg = Array(m.n).fill(0);
            for (const [, v] of m.edges) deg[v] += 1;
            const exp = [];
            for (let i = 0; i < m.n; i += 1) if (deg[i] === 0) exp.push(i);
            assert(JSON.stringify(m.expected) === JSON.stringify(exp), `topo ready mismatch`);
            if (exp.length === 0) {{
                assert(inst.input.check("none").status === "correct", "topo none rejected");
                assert(inst.input.check("0").status === "incorrect", "topo 0 accepted when none");
            }} else {{
                assert(inst.input.check(exp.join(", ")).status === "correct", "topo ready rejected");
            }}
        }} else throw new Error(`Unknown topo kind: ${{m.kind}}`);
    }} else if (slug === "euclidean-algorithm") {{
        if (m.kind === "compute-gcd") {{
            const exp = gcdTrialOracle(m.a, m.b);
            assert(m.expected === exp, `gcd mismatch: ${{m.expected}} != ${{exp}}`);
            assert(inst.input.check(String(exp)).status === "correct", "gcd canonical rejected");
            assert(inst.input.check(String(exp + 1)).status === "incorrect", "gcd wrong accepted");
        }} else if (m.kind === "iteration-count") {{
            const oracle = gcdStepsOracle(m.a, m.b);
            assert(m.expected === oracle.steps && m.gcd === oracle.gcd, `gcd steps mismatch`);
            assert(inst.input.check(String(oracle.steps)).status === "correct", "gcd steps canonical rejected");
            assert(inst.input.check(String(oracle.steps + 1)).status === "incorrect", "gcd steps wrong accepted");
        }} else throw new Error(`Unknown euclidean kind: ${{m.kind}}`);
    }} else if (slug === "spraguegrundy-theorem") {{
        if (m.kind === "compute-grundy-value") {{
            const tbl = grundyOracle(m.moves, m.n);
            assert(m.expected === tbl[m.n], `grundy mismatch: ${{m.expected}} != ${{tbl[m.n]}}`);
            assert(JSON.stringify(m.table) === JSON.stringify(tbl), `grundy table mismatch`);
            assert(inst.input.check(String(tbl[m.n])).status === "correct", "grundy canonical rejected");
            assert(inst.input.check(String(tbl[m.n] + 1)).status === "incorrect", "grundy wrong accepted");
        }} else if (m.kind === "nim-xor-verdict") {{
            const maxP = Math.max(...m.piles);
            const tbl = grundyOracle(m.moves, maxP);
            const xorVal = m.piles.reduce((acc, p) => acc ^ tbl[p], 0);
            assert(m.xorValue === xorVal, `nim xor mismatch: ${{m.xorValue}} != ${{xorVal}}`);
            const winByXor = xorVal !== 0;
            const winByTree = gameWinOracle(m.moves, m.piles);
            assert(winByXor === winByTree, `nim xor vs game-tree mismatch on ${{JSON.stringify(m)}}`);
            const expStr = winByXor ? "win" : "loss";
            assert(m.expected === expStr, `nim verdict mismatch: ${{m.expected}} != ${{expStr}}`);
            assert(inst.input.check(expStr).status === "correct", `nim ${{expStr}} rejected`);
            assert(inst.input.check(winByXor ? "loss" : "win").status === "incorrect", "nim opposite accepted");
            assert(inst.input.check("maybe").status === "invalid", "nim malformed not invalid");
        }} else throw new Error(`Unknown spraguegrundy kind: ${{m.kind}}`);
    }} else if (slug === "edmondskarp-algorithm") {{
        if (m.kind === "max-flow-value") {{
            const minCut = minCutOracle(m.n, m.matrix);
            assert(m.expected === minCut, `max-flow ${{m.expected}} != min-cut ${{minCut}}`);
            assert(inst.input.check(String(minCut)).status === "correct", "max-flow canonical rejected");
            assert(inst.input.check(String(minCut + 1)).status === "incorrect", "max-flow wrong accepted");
        }} else if (m.kind === "first-augmenting-bottleneck") {{
            const first = firstBfsOracle(m.n, m.matrix);
            assert(m.expected === first.bottleneck, `first-bfs bottleneck ${{m.expected}} != ${{first.bottleneck}}`);
            assert(JSON.stringify(m.firstPath) === JSON.stringify(first.path), `first-bfs path mismatch`);
            assert(inst.input.check(String(first.bottleneck)).status === "correct", "first-bfs canonical rejected");
            assert(inst.input.check(String(first.bottleneck + 1)).status === "incorrect", "first-bfs wrong accepted");
        }} else throw new Error(`Unknown edmondskarp kind: ${{m.kind}}`);
    }}
}}

async function main() {{
    const report = {{ ok: true, slugCount: SLUGS.length, trials: TRIALS, samples: {{}}, errors: [] }};
    try {{
        assert(SLUGS.every((s) => EXERCISE_SLUGS.has(s) && hasExercises(s)), "registry missing slug(s)");
        for (const slug of SLUGS) {{
            const spec = await loadExercises(slug);
            report.samples[slug] = [];
            for (const gen of spec.generators) {{
                const rng = makeSeededRng(20270102 ^ slug.length ^ gen.id.length);
                for (let t = 0; t < TRIALS; t += 1) {{
                    const inst = assertValidInstance(gen.generate(rng), `${{slug}}/${{gen.id}}#${{t}}`);
                    verifyOracle(slug, gen.id, inst);

                    // Render safety check on first 3 trials
                    if (t < 3) {{
                        sandbox.innerHTML = "";
                        sandbox.appendChild(renderStructuredBlocks(inst.promptBlocks));
                        sandbox.appendChild(renderStructuredBlocks(inst.explanationBlocks));
                        assert(!sandbox.querySelector("script,iframe,object,embed"), `${{slug}}/${{gen.id}}: unsafe tag rendered`);
                        for (const el of sandbox.querySelectorAll("*")) {{
                            for (const attr of el.attributes) {{
                                assert(!/^on/i.test(attr.name), `${{slug}}/${{gen.id}}: inline event attr ${{attr.name}}`);
                            }}
                        }}
                        report.samples[slug].push(
                            extractPlainText(inst.promptBlocks) + "\\n" + inst.answerSummary + "\\n" + extractPlainText(inst.explanationBlocks)
                        );
                    }}
                }}
            }}
        }}
    }} catch (err) {{
        report.ok = false;
        report.errors.push(err instanceof Error ? (err.stack || err.message) : String(err));
    }}
    const bodyEl = document.createElement("pre");
    bodyEl.id = "result-json";
    bodyEl.textContent = JSON.stringify(report);
    document.body.appendChild(bodyEl);
    await fetch("/__verify_report__", {{
        method: "POST",
        headers: {{ "Content-Type": "application/json" }},
        body: JSON.stringify(report),
    }});
}}

main();
</script>
</body>
</html>
"""


def run_browser_checks(slugs: list[str], trials: int, timeout_s: int = 120) -> dict:
    browser = find_browser()
    runner_html = build_runner_html(slugs, trials).encode("utf-8")
    result_holder: dict[str, dict] = {}
    done = threading.Event()

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, format: str, *args) -> None:  # noqa: A002
            pass

        def do_GET(self):
            if self.path.split("?", 1)[0] == "/__verify__.html":
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(runner_html)
                return
            super().do_GET()

        def do_POST(self):
            if self.path == "/__verify_report__":
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length)
                result_holder["report"] = json.loads(raw.decode("utf-8"))
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"ok":true}')
                done.set()
                return
            self.send_response(404)
            self.end_headers()

    class ReusableServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    server = ReusableServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    temp_dir = tempfile.mkdtemp(prefix="ex_verify_")
    proc = None
    try:
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            "--disable-extensions",
            f"--user-data-dir={temp_dir}",
            f"http://127.0.0.1:{port}/__verify__.html",
        ]
        proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if not done.wait(timeout=timeout_s):
            raise TimeoutError(f"Headless exercise verification timed out after {timeout_s}s")
    finally:
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
        server.shutdown()
        server.server_close()
        shutil.rmtree(temp_dir, ignore_errors=True)

    return result_holder["report"]


def lint_exercises(slugs: list[str], samples: dict[str, list[str]]) -> tuple[list[str], list[str]]:
    manifest = json.loads((ROOT / "site" / "problems.json").read_text(encoding="utf-8"))
    solved_titles = [p["title"] for p in manifest["problems"] if p["solved"]]
    errors: list[str] = []
    warnings: list[str] = []

    for name in ("helpers.js", "registry.js", *(f"{s}.js" for s in slugs)):
        path = EXERCISES_DIR / name
        src = path.read_text(encoding="utf-8")
        errs, warns = build_index.lint_algo_text(src, f"site/exercises/{name}", solved_titles, is_markdown=False)
        errors.extend(errs)
        warnings.extend(warns)

    for slug in slugs:
        for idx, text in enumerate(samples.get(slug, [])):
            errs, warns = build_index.lint_algo_text(
                text, f"generated:{slug}#{idx}", solved_titles, is_markdown=False
            )
            errors.extend(errs)
            warnings.extend(warns)

    return errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Algorithm Guide parametric exercise modules.")
    parser.add_argument("--slugs", nargs="*", help="Optional subset of exercise slugs to test.")
    parser.add_argument("--trials", type=int, default=100, help="Seeded trials per generator (default: 100).")
    args = parser.parse_args()

    slugs = discover_slugs(args.slugs)
    print(f"Verifying {len(slugs)} exercise module(s) x {args.trials} seeded trials per generator...")
    report = run_browser_checks(slugs, args.trials)
    if not report.get("ok"):
        print("FAIL — runtime/oracle errors:", file=sys.stderr)
        for err in report.get("errors", []):
            print(err, file=sys.stderr)
        return 1

    lint_errors, lint_warnings = lint_exercises(slugs, report.get("samples", {}))
    if lint_warnings:
        print(f"Lint warnings ({len(lint_warnings)}):")
        for w in lint_warnings:
            print(f"  [WARN] {w}")
    if lint_errors:
        print("FAIL — independence lint errors:", file=sys.stderr)
        for e in lint_errors:
            print(f"  [ERR] {e}", file=sys.stderr)
        return 1

    print(f"PASS — all {len(slugs)} modules passed oracle, checker, DOM safety, and independence lint checks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
