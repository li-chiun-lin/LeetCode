/**
 * Shared RNG, parsing, validation, and safe DOM rendering helpers for
 * Algorithm Guide parametric exercise modules.
 *
 * Self-contained: intentionally has zero imports from problem-page modules.
 */

export function randInt(rng, lo, hi) {
    const low = Math.ceil(lo);
    const high = Math.floor(hi);
    if (high < low) {
        throw new Error(`Invalid randInt bounds: [${lo}, ${hi}]`);
    }
    return low + Math.floor(rng() * (high - low + 1));
}

export function pick(rng, arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error("Cannot pick from an empty array.");
    }
    return arr[randInt(rng, 0, arr.length - 1)];
}

export function shuffle(rng, arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = randInt(rng, 0, i);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

export function randUniqueInts(rng, len, lo, hi) {
    const count = Math.max(0, Math.floor(len));
    const pool = [];
    for (let v = lo; v <= hi; v += 1) pool.push(v);
    if (count > pool.length) {
        throw new Error(`Cannot sample ${count} unique integers from [${lo}, ${hi}].`);
    }
    return shuffle(rng, pool).slice(0, count);
}

export function randSortedInts(rng, len, lo, hi, allowDup = true) {
    if (!allowDup) {
        return randUniqueInts(rng, len, lo, hi).sort((a, b) => a - b);
    }
    return Array.from({ length: len }, () => randInt(rng, lo, hi)).sort((a, b) => a - b);
}

export function makeSeededRng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function formatArray(arr) {
    return `[${arr.join(", ")}]`;
}

export function normalizeToken(raw) {
    return String(raw ?? "").trim().replace(/\s+/g, " ");
}

export function parseIntInput(raw) {
    const cleaned = String(raw ?? "").trim();
    if (!/^[+-]?\d+$/.test(cleaned)) return null;
    const val = Number(cleaned);
    return Number.isSafeInteger(val) ? val : null;
}

export function parseIntListInput(raw) {
    let cleaned = String(raw ?? "").trim();
    if (!cleaned) return null;
    if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
        cleaned = cleaned.slice(1, -1).trim();
    }
    if (!cleaned) return [];
    const parts = cleaned.split(/[\s,]+/).filter(Boolean);
    const nums = [];
    for (const part of parts) {
        if (!/^[+-]?\d+$/.test(part)) return null;
        const val = Number(part);
        if (!Number.isSafeInteger(val)) return null;
        nums.push(val);
    }
    return nums;
}

function appendInlineContent(parent, text) {
    const str = String(text ?? "");
    const tokenRe = /`([^`]+)`|\*\*([^*]+)\*\*|\$([^\n$]+?)\$/g;
    let lastIdx = 0;
    let match;

    while ((match = tokenRe.exec(str)) !== null) {
        if (match.index > lastIdx) {
            parent.appendChild(document.createTextNode(str.slice(lastIdx, match.index)));
        }
        if (match[1] !== undefined) {
            const code = document.createElement("code");
            code.className = "md-var";
            code.textContent = match[1];
            parent.appendChild(code);
        } else if (match[2] !== undefined) {
            const strong = document.createElement("strong");
            strong.textContent = match[2];
            parent.appendChild(strong);
        } else if (match[3] !== undefined) {
            const expr = match[3].trim();
            if (typeof window !== "undefined" && window.katex && typeof window.katex.renderToString === "function") {
                const span = document.createElement("span");
                span.className = "md-math";
                span.innerHTML = window.katex.renderToString(expr, {
                    displayMode: false,
                    throwOnError: false,
                });
                parent.appendChild(span);
            } else {
                const code = document.createElement("code");
                code.className = "md-var";
                code.textContent = expr;
                parent.appendChild(code);
            }
        }
        lastIdx = tokenRe.lastIndex;
    }

    if (lastIdx < str.length) {
        parent.appendChild(document.createTextNode(str.slice(lastIdx)));
    }
}

export function renderStructuredBlocks(blocks) {
    const frag = document.createDocumentFragment();
    if (!Array.isArray(blocks)) return frag;

    for (const block of blocks) {
        if (!block || typeof block !== "object") continue;

        if (block.type === "text") {
            const p = document.createElement("p");
            p.className = "algo-ex-text";
            appendInlineContent(p, block.text);
            frag.appendChild(p);
        } else if (block.type === "code") {
            const pre = document.createElement("pre");
            pre.className = "algo-ex-code";
            const code = document.createElement("code");
            if (block.lang) {
                code.className = `language-${String(block.lang).replace(/[^a-z0-9+#-]/gi, "")}`;
            }
            code.textContent = String(block.code ?? "");
            pre.appendChild(code);
            frag.appendChild(pre);
        } else if (block.type === "table") {
            const wrap = document.createElement("div");
            wrap.className = "algo-ex-table-wrap";
            const table = document.createElement("table");
            table.className = "algo-ex-table";
            if (block.caption) {
                const cap = document.createElement("caption");
                cap.textContent = String(block.caption);
                table.appendChild(cap);
            }
            if (Array.isArray(block.headers) && block.headers.length > 0) {
                const thead = document.createElement("thead");
                const tr = document.createElement("tr");
                for (const h of block.headers) {
                    const th = document.createElement("th");
                    appendInlineContent(th, h);
                    tr.appendChild(th);
                }
                thead.appendChild(tr);
                table.appendChild(thead);
            }
            const tbody = document.createElement("tbody");
            for (const row of Array.isArray(block.rows) ? block.rows : []) {
                const tr = document.createElement("tr");
                for (const cell of Array.isArray(row) ? row : []) {
                    const td = document.createElement("td");
                    appendInlineContent(td, cell);
                    tr.appendChild(td);
                }
                tbody.appendChild(tr);
            }
            table.appendChild(tbody);
            wrap.appendChild(table);
            frag.appendChild(wrap);
        } else if (block.type === "list") {
            const listEl = document.createElement(block.ordered ? "ol" : "ul");
            listEl.className = "algo-ex-list";
            for (const item of Array.isArray(block.items) ? block.items : []) {
                const li = document.createElement("li");
                appendInlineContent(li, item);
                listEl.appendChild(li);
            }
            frag.appendChild(listEl);
        }
    }

    return frag;
}

export function extractPlainText(blocks) {
    if (!Array.isArray(blocks)) return "";
    const parts = [];
    for (const block of blocks) {
        if (!block || typeof block !== "object") continue;
        if (block.type === "text") {
            parts.push(String(block.text ?? ""));
        } else if (block.type === "code") {
            parts.push(String(block.code ?? ""));
        } else if (block.type === "table") {
            if (block.caption) parts.push(String(block.caption));
            if (Array.isArray(block.headers)) parts.push(block.headers.map(String).join(" | "));
            for (const row of Array.isArray(block.rows) ? block.rows : []) {
                if (Array.isArray(row)) parts.push(row.map(String).join(" | "));
            }
        } else if (block.type === "list") {
            for (const item of Array.isArray(block.items) ? block.items : []) {
                parts.push(String(item ?? ""));
            }
        }
    }
    return parts.join("\n");
}

const BAD_RENDER_TOKEN_RE = /\b(?:NaN|undefined|Infinity)\b|\[object Object\]/;

export function assertValidInstance(inst, label = "exercise") {
    if (!inst || typeof inst !== "object") {
        throw new Error(`${label}: generator must return an object.`);
    }
    if (!Array.isArray(inst.promptBlocks) || inst.promptBlocks.length === 0) {
        throw new Error(`${label}: promptBlocks must be a non-empty array.`);
    }
    if (typeof inst.answerSummary !== "string" || !inst.answerSummary.trim()) {
        throw new Error(`${label}: answerSummary must be a non-empty string.`);
    }
    if (!Array.isArray(inst.explanationBlocks) || inst.explanationBlocks.length === 0) {
        throw new Error(`${label}: explanationBlocks must be a non-empty array.`);
    }
    if (inst.input !== undefined && inst.input !== null) {
        if (typeof inst.input !== "object" || typeof inst.input.check !== "function") {
            throw new Error(`${label}: input.check must be a function when input is provided.`);
        }
    }

    const renderedText = [
        extractPlainText(inst.promptBlocks),
        inst.answerSummary,
        extractPlainText(inst.explanationBlocks),
    ].join("\n");
    const bad = renderedText.match(BAD_RENDER_TOKEN_RE);
    if (bad) {
        throw new Error(`${label}: rendered text contains invalid token ${JSON.stringify(bad[0])}.`);
    }
    return inst;
}
