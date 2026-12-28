"""Headless-Chrome L1-L3 runtime test harness for demos/*.js.

Levels verified per demo (and per approach when `demo.approaches` is present):
  L1 - Load & Render: ES module imports cleanly, required shape exists, and
       rendering the first/last steps into real DOM (including custom SVG) succeeds.
  L2 - Presets: Every preset runs trace() to a non-empty steps array and renders cleanly.
  L3 - Random Inputs: Reproducible random inputs from generateValidRandomInput() /
       demo.randomInput() run trace() and render cleanly.
"""

from __future__ import annotations

import argparse
import functools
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
DEMOS_DIR = ROOT / "demos"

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


def discover_demo_ids(ids: list[int] | None, id_range: tuple[int, int] | None, max_id: int | None) -> list[int]:
    if ids:
        return sorted({int(x) for x in ids if (DEMOS_DIR / f"{int(x)}.js").is_file()})
    found: list[int] = []
    for path in DEMOS_DIR.glob("*.js"):
        m = re.fullmatch(r"(\d+)\.js", path.name)
        if not m:
            continue
        num = int(m.group(1))
        if id_range and not (id_range[0] <= num <= id_range[1]):
            continue
        if max_id is not None and num > max_id:
            continue
        found.append(num)
    return sorted(found)


def build_runner_html(demo_ids: list[int], trials: int) -> str:
    ids_json = json.dumps(demo_ids)
    return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Demo Runtime Verifier</title></head>
<body>
<div id="sandbox" style="position:absolute;left:-9999px;top:0;width:960px;height:720px;overflow:hidden;"></div>
<script type="module">
import {{ generateValidRandomInput }} from "/site/random_inputs.js";

const IDS = {ids_json};
const TRIALS = {int(trials)};
const sandbox = document.getElementById("sandbox");

function renderStepCheck(step, stageOnly, label) {{
    if (!step || typeof step !== "object") {{
        throw new Error(`${{label}}: invalid step object`);
    }}
    const views = Array.isArray(step.views) ? step.views : [];
    for (const view of views) {{
        if (!view || typeof view !== "object") continue;
        if (view.type === "custom" && typeof view.render === "function") {{
            const host = document.createElement("div");
            sandbox.innerHTML = "";
            sandbox.appendChild(host);
            view.render(host);
            if (stageOnly) {{
                const svg = host.querySelector("svg");
                if (!svg) throw new Error(`${{label}}: stageOnly custom view did not append <svg>`);
                if (svg.childElementCount === 0) throw new Error(`${{label}}: rendered <svg> is empty`);
            }}
        }}
    }}
}}

function verifySteps(steps, stageOnly, label) {{
    if (!Array.isArray(steps) || steps.length === 0) {{
        throw new Error(`${{label}}: trace() returned empty steps`);
    }}
    renderStepCheck(steps[0], stageOnly, `${{label}} [step 0]`);
    if (steps.length > 1) {{
        renderStepCheck(steps[steps.length - 1], stageOnly, `${{label}} [step ${{steps.length - 1}}]`);
    }}
}}

async function runAll() {{
    let passedL1 = 0;
    let passedL2 = 0;
    let passedL3 = 0;
    const failures = [];
    const perDemo = [];

    for (const id of IDS) {{
        const entry = {{ id, l1: false, l2: false, l3: false, errors: [] }};
        try {{
            const mod = await import(`/demos/${{id}}.js`);
            const demo = mod?.default;
            if (!demo || typeof demo !== "object") {{
                throw new Error("missing default export object");
            }}
            const approaches = Array.isArray(demo.approaches) && demo.approaches.length > 0
                ? demo.approaches
                : [{{ name: "default", trace: demo.trace, fields: demo.fields, presets: demo.presets, stageOnly: demo.stageOnly }}];

            const hasTrace = approaches.every((a) => typeof a.trace === "function");
            if (!hasTrace) throw new Error("missing trace(input) function");
            const presets = Array.isArray(demo.presets) ? demo.presets : [];
            if (presets.length === 0) throw new Error("missing presets array");
            const fields = Array.isArray(demo.fields) ? demo.fields : [];
            if (fields.length === 0) throw new Error("missing fields array");

            entry.l1 = true;

            // L2: every preset across every approach
            let l2Ok = true;
            for (const [ai, app] of approaches.entries()) {{
                const appName = app.name || `approach ${{ai}}`;
                const isStageOnly = Boolean(app.stageOnly ?? demo.stageOnly);
                for (const [pi, preset] of presets.entries()) {{
                    try {{
                        const inputCopy = structuredClone(preset.input);
                        const steps = app.trace(inputCopy);
                        verifySteps(steps, isStageOnly, `L2 ${{appName}} preset[${{pi}}] (${{preset.name || preset.label || pi}})`);
                    }} catch (err) {{
                        l2Ok = false;
                        entry.errors.push(`L2 ${{appName}} preset[${{pi}}]: ${{err?.message || String(err)}}`);
                    }}
                }}
            }}
            entry.l2 = l2Ok;

            // L3: random inputs across every approach
            let l3Ok = true;
            for (const [ai, app] of approaches.entries()) {{
                const appName = app.name || `approach ${{ai}}`;
                const isStageOnly = Boolean(app.stageOnly ?? demo.stageOnly);
                let lastInput = presets[0]?.input ?? null;
                for (let t = 0; t < TRIALS; t += 1) {{
                    try {{
                        const gen = generateValidRandomInput({{
                            demo,
                            approach: app,
                            fields: app.fields ?? demo.fields,
                            presets: app.presets ?? demo.presets,
                            lastInput,
                        }});
                        if (!gen || typeof gen !== "object" || gen.input == null) {{
                            throw new Error("generateValidRandomInput returned empty result");
                        }}
                        lastInput = gen.input;
                        const steps = Array.isArray(gen.steps) && gen.steps.length > 0
                            ? gen.steps
                            : app.trace(structuredClone(gen.input));
                        verifySteps(steps, isStageOnly, `L3 ${{appName}} random[${{t}}]`);
                    }} catch (err) {{
                        l3Ok = false;
                        entry.errors.push(`L3 ${{appName}} random[${{t}}]: ${{err?.message || String(err)}}`);
                    }}
                }}
            }}
            entry.l3 = l3Ok;
        }} catch (err) {{
            entry.errors.push(`L1: ${{err?.message || String(err)}}`);
        }}

        if (entry.l1) passedL1 += 1;
        if (entry.l2) passedL2 += 1;
        if (entry.l3) passedL3 += 1;
        if (entry.errors.length > 0) failures.push(entry);
        perDemo.push(entry);
    }}

    sandbox.innerHTML = "";
    const report = {{
        tested: IDS.length,
        passedL1,
        passedL2,
        passedL3,
        failedCount: failures.length,
        failures,
    }};
    await fetch("/__verify_report__", {{
        method: "POST",
        headers: {{ "Content-Type": "application/json" }},
        body: JSON.stringify(report),
    }});
}}

runAll().catch(async (err) => {{
    await fetch("/__verify_report__", {{
        method: "POST",
        headers: {{ "Content-Type": "application/json" }},
        body: JSON.stringify({{ fatal: err?.stack || String(err) }}),
    }});
}});
</script>
</body>
</html>
"""


def run_verification(demo_ids: list[int], trials: int, timeout_s: int) -> dict:
    browser = find_browser()
    html_bytes = build_runner_html(demo_ids, trials).encode("utf-8")
    result_holder: dict = {}
    done = threading.Event()

    base_handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, format, *args):
            return

        def do_GET(self):
            if self.path == "/__verify__.html":
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(html_bytes)))
                self.end_headers()
                self.wfile.write(html_bytes)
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

    temp_dir = tempfile.mkdtemp(prefix="lc_verify_")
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
            raise TimeoutError(f"Headless verification timed out after {timeout_s}s")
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


def main() -> int:
    parser = argparse.ArgumentParser(description="Headless-Chrome L1-L3 demo runtime verifier")
    parser.add_argument("--ids", nargs="*", type=int, help="Specific demo IDs to test")
    parser.add_argument("--range", nargs=2, type=int, metavar=("LO", "HI"), help="Inclusive ID range")
    parser.add_argument("--max-id", type=int, default=None, help="Upper bound ID")
    parser.add_argument("--trials", type=int, default=2, help="Random input trials per approach")
    parser.add_argument("--timeout", type=int, default=180, help="Timeout in seconds")
    parser.add_argument("--json", action="store_true", help="Output raw JSON report")
    args = parser.parse_args()

    demo_ids = discover_demo_ids(args.ids, tuple(args.range) if args.range else None, args.max_id)
    if not demo_ids:
        print("No matching demo files found.", file=sys.stderr)
        return 1

    report = run_verification(demo_ids, args.trials, args.timeout)
    if args.json:
        print(json.dumps(report, indent=2))
    elif "fatal" in report:
        print(f"FATAL: {report['fatal']}", file=sys.stderr)
        return 2
    else:
        print(
            f"Verified {report['tested']} demos: "
            f"L1={report['passedL1']}/{report['tested']}, "
            f"L2={report['passedL2']}/{report['tested']}, "
            f"L3={report['passedL3']}/{report['tested']}, "
            f"failed={report['failedCount']}"
        )
        for fail in report["failures"][:40]:
            print(f"  FAIL #{fail['id']}: " + " | ".join(fail["errors"][:3]))
        if len(report["failures"]) > 40:
            print(f"  ... and {len(report['failures']) - 40} more failures")

    return 0 if report.get("failedCount", 1) == 0 and "fatal" not in report else 1


if __name__ == "__main__":
    raise SystemExit(main())
