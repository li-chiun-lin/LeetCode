/**
 * Markdown, KaTeX math, section splitting, syntax highlighting, and Mermaid rendering.
 * Note: authored problem and algorithm Markdown files are trusted repository content
 * (static build lint rejects executable HTML, inline event handlers, and javascript: URLs).
 */

import { encodePath, escapeHtml } from "./state.js?v=26c2e1187b";

const PURE_IDENT_RE = /^(?:[A-Za-z][A-Za-z0-9]{1,}|[A-Za-z]{2,}(?:_[A-Za-z]{2,})+)$/;
const SIMPLE_ACCESS_RE = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*|\[[A-Za-z0-9_.,+\-\s]+\])+$/;
const MATH_OPS = new Set([
    "log", "ln", "min", "max", "gcd", "lcm",
    "sin", "cos", "tan", "exp", "lim", "sup", "inf", "det", "dim", "mod",
]);
const LANG_LABELS = {
    cpp: "C++",
    "c++": "C++",
    c: "C",
    py: "Python",
    python: "Python",
    js: "JavaScript",
    javascript: "JavaScript",
    ts: "TypeScript",
    typescript: "TypeScript",
    java: "Java",
    sql: "SQL",
    bash: "Shell",
    sh: "Shell",
};

function normalizeLatex(expr) {
    return expr.replace(
        /(\\(?:text|mathrm|texttt|mathbf|mathit|operatorname|begin|end)\s*\{[^}]*\}|\\[A-Za-z]+|(?<![A-Za-z0-9_])[A-Za-z]{2,}(?:_[A-Za-z]{2,})+|(?<![A-Za-z0-9_])[A-Za-z]{2,}[0-9]*)/g,
        (tok) => {
            if (tok.startsWith("\\")) return tok;
            if (tok.includes("_")) {
                return `\\mathrm{${tok.replace(/_/g, "\\_")}}`;
            }
            if (MATH_OPS.has(tok)) {
                if (tok === "lcm") return "\\operatorname{lcm}";
                if (tok === "mod") return "\\bmod";
                return `\\${tok}`;
            }
            return `\\mathrm{${tok}}`;
        }
    );
}

function renderInlineMathToken(expr) {
    if (!expr.includes("\\") && (PURE_IDENT_RE.test(expr) || SIMPLE_ACCESS_RE.test(expr))) {
        return `<code class="md-var">${escapeHtml(expr)}</code>`;
    }
    if (!window.katex) {
        return `<code class="md-var">${escapeHtml(expr)}</code>`;
    }
    const rendered = window.katex.renderToString(normalizeLatex(expr), {
        displayMode: false,
        throwOnError: false,
    });
    return `<span class="md-math">${rendered}</span>`;
}

export function renderMarkdownWithMath(rawMd, bucket) {
    const strippedMd = rawMd.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "");
    const lines = strippedMd.split("\n");
    const firstNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
    if (firstNonEmptyIdx !== -1 && /^\s*#\s*(easy|mediu+m|hard)\b/i.test(lines[firstNonEmptyIdx])) {
        lines.splice(firstNonEmptyIdx, 1);
        const nextNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
        if (nextNonEmptyIdx !== -1 && /^\s*\*\*Tags:\*\*\s*.+$/i.test(lines[nextNonEmptyIdx])) {
            lines.splice(nextNonEmptyIdx, 1);
        }
    }

    let text = lines.join("\n");
    const codeBlocks = [];
    const inlineCodes = [];
    const mathBlocks = [];
    const mathInlines = [];

    text = text.replace(/(^|\n)(```[\s\S]*?\n```|~~~[\s\S]*?\n~~~)/g, (_, prefix, block) => {
        const token = `@@CODE_BLOCK_${codeBlocks.length}@@`;
        codeBlocks.push(block);
        return `${prefix}${token}`;
    });

    text = text.replace(/(`+)([\s\S]*?)\1/g, (full) => {
        const token = `@@CODE_INLINE_${inlineCodes.length}@@`;
        inlineCodes.push(full);
        return token;
    });

    text = text.replace(/\\\$/g, "@@ESCAPED_DOLLAR@@");

    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
        const token = `%%MATH_BLOCK_${mathBlocks.length}%%`;
        mathBlocks.push(expr.trim());
        return token;
    });

    text = text.replace(/\$([^\n$]+?)\$/g, (_, expr) => {
        const token = `%%MATH_INLINE_${mathInlines.length}%%`;
        mathInlines.push(expr.trim());
        return token;
    });

    text = text.replace(/@@ESCAPED_DOLLAR@@/g, "\\$");
    text = text.replace(/@@CODE_INLINE_(\d+)@@/g, (_, idx) => inlineCodes[Number(idx)]);
    text = text.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);

    let html = window.marked ? window.marked.parse(text) : `<pre>${escapeHtml(text)}</pre>`;

    html = html.replace(/%%MATH_BLOCK_(\d+)%%/g, (_, idx) => {
        const expr = mathBlocks[Number(idx)];
        if (!window.katex) return `<pre class="math-block">${escapeHtml(expr)}</pre>`;
        const rendered = window.katex.renderToString(normalizeLatex(expr), {
            displayMode: true,
            throwOnError: false,
        });
        return `<div class="math-block">${rendered}</div>`;
    });

    html = html.replace(/%%MATH_INLINE_(\d+)%%/g, (_, idx) => renderInlineMathToken(mathInlines[Number(idx)]));

    const container = document.createElement("div");
    container.innerHTML = html;

    container.querySelectorAll("img").forEach((img) => {
        const src = img.getAttribute("src");
        if (src && src.startsWith("img/")) {
            img.setAttribute("src", `${bucket}/img/${encodePath(src.slice(4))}`);
        }
    });

    return container;
}

function makeProblemSectionCard(kickerText, cardClass, nodes, options = {}) {
    const section = document.createElement("section");
    section.className = `problem-card ${cardClass}`;

    if (options.collapsible) {
        const startCollapsed = Boolean(options.defaultCollapsed);
        section.classList.add("is-collapsible");
        if (startCollapsed) {
            section.classList.add("is-collapsed");
        }
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "card-kicker-toggle";
        toggleBtn.setAttribute("aria-expanded", String(!startCollapsed));

        const kicker = document.createElement("span");
        kicker.className = "card-kicker";
        kicker.textContent = kickerText;
        toggleBtn.appendChild(kicker);

        const indicator = document.createElement("span");
        indicator.className = "card-toggle-indicator";
        indicator.setAttribute("aria-hidden", "true");
        indicator.textContent = startCollapsed ? "Show ▸" : "Hide ▾";
        toggleBtn.appendChild(indicator);

        toggleBtn.addEventListener("click", () => {
            const collapsed = section.classList.toggle("is-collapsed");
            toggleBtn.setAttribute("aria-expanded", String(!collapsed));
            indicator.textContent = collapsed ? "Show ▸" : "Hide ▾";
        });
        section.appendChild(toggleBtn);
    } else {
        const kicker = document.createElement("div");
        kicker.className = "card-kicker";
        kicker.textContent = kickerText;
        section.appendChild(kicker);
    }

    const body = document.createElement("div");
    body.className = "markdown-body";
    for (const node of nodes) body.appendChild(node);
    section.appendChild(body);

    return section;
}

export function splitProblemSections(parsedContainer) {
    const allNodes = Array.from(parsedContainer.children);
    const promptHeadIdx = allNodes.findIndex(
        (child) => child.tagName === "H2" && /^(?:ai\s+)?prompt$/i.test((child.textContent || "").trim())
    );
    const nodes = promptHeadIdx === -1 ? allNodes : allNodes.slice(0, promptHeadIdx);
    const promptNodes = promptHeadIdx === -1 ? [] : allNodes.slice(promptHeadIdx + 1);
    const solHeadIdx = nodes.findIndex((child) => {
        if (child.tagName === "H2" || child.tagName === "H3") {
            return /solution|approach|explanation/i.test(child.textContent || "");
        }
        return false;
    });

    let lastPreIdx = -1;
    nodes.forEach((child, idx) => {
        if (child.tagName === "PRE") lastPreIdx = idx;
    });

    const isCodePre = (child) => {
        if (child.tagName !== "PRE") return false;
        const code = child.querySelector("code");
        return !(code && code.classList.contains("language-text"));
    };

    let descNodes = [];
    let explanationNodes = [];
    let codeNodes = [];
    const approachSections = [];

    if (solHeadIdx !== -1) {
        descNodes = nodes.slice(0, solHeadIdx);
        const afterSol = nodes.slice(solHeadIdx + 1);
        const h3Indices = [];
        afterSol.forEach((child, idx) => {
            if (child.tagName === "H3") h3Indices.push(idx);
        });

        let codeBearingH3Count = 0;
        for (let k = 0; k < h3Indices.length; k += 1) {
            const start = h3Indices[k];
            const end = k + 1 < h3Indices.length ? h3Indices[k + 1] : afterSol.length;
            if (afterSol.slice(start + 1, end).some((child) => isCodePre(child))) {
                codeBearingH3Count += 1;
            }
        }

        if (codeBearingH3Count >= 2) {
            if (h3Indices[0] > 0) {
                explanationNodes = afterSol.slice(0, h3Indices[0]);
            }
            for (let k = 0; k < h3Indices.length; k += 1) {
                const start = h3Indices[k];
                const end = k + 1 < h3Indices.length ? h3Indices[k + 1] : afterSol.length;
                const headingText = (afterSol[start].textContent || "").trim();
                const rawSliceNodes = afterSol.slice(start + 1, end);
                const h4PromptIdx = rawSliceNodes.findIndex(
                    (child) => child.tagName === "H4" && /^(?:ai\s+)?prompt$/i.test((child.textContent || "").trim())
                );
                const sliceNodes = h4PromptIdx === -1 ? rawSliceNodes : rawSliceNodes.slice(0, h4PromptIdx);
                const subPromptNodes = h4PromptIdx === -1 ? [] : rawSliceNodes.slice(h4PromptIdx + 1);
                const codeIdx = sliceNodes.findIndex((child) => isCodePre(child));
                const expNodes = codeIdx === -1 ? sliceNodes : sliceNodes.slice(0, codeIdx);
                const subCodeNodes = codeIdx === -1 ? [] : sliceNodes.slice(codeIdx);

                const group = document.createElement("div");
                group.className = "approach-group";
                const heading = document.createElement("h2");
                heading.className = "approach-heading";
                heading.textContent = headingText;
                group.appendChild(heading);

                if (expNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Solution", "explanation-card", expNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                if (subCodeNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Source Code", "solution-card", subCodeNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                if (subPromptNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Prompt", "prompt-card", subPromptNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                approachSections.push(group);
            }
        } else {
            const codeIdx = afterSol.findIndex((child) => isCodePre(child));
            if (codeIdx !== -1) {
                explanationNodes = afterSol.slice(0, codeIdx);
                codeNodes = afterSol.slice(codeIdx);
            } else {
                explanationNodes = afterSol;
            }
        }
    } else {
        const codeIdx =
            lastPreIdx === -1
                ? -1
                : nodes.findIndex(
                      (child, idx) =>
                          isCodePre(child) && ((child.textContent || "").includes("{") || idx === lastPreIdx)
                  );
        if (codeIdx !== -1) {
            descNodes = nodes.slice(0, codeIdx);
            codeNodes = nodes.slice(codeIdx);
        } else {
            descNodes = nodes;
        }
    }

    return {
        descCard: descNodes.length > 0 ? makeProblemSectionCard("Problem Description", "desc-card", descNodes) : null,
        approachSections,
        explanationCard:
            explanationNodes.length > 0
                ? makeProblemSectionCard("Solution", "explanation-card", explanationNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
        codeCard:
            codeNodes.length > 0
                ? makeProblemSectionCard("Source Code", "solution-card", codeNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
        promptCard:
            promptNodes.length > 0
                ? makeProblemSectionCard("Prompt", "prompt-card", promptNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
    };
}

let mermaidObserverStarted = false;

export async function renderMermaidInto(host, source, idPrefix = "mermaid-svg") {
    host.dataset.mermaidSource = source;
    host.dataset.mermaidPrefix = idPrefix;
    const { default: mermaid } = await import(
        "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs"
    );
    mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: document.documentElement.dataset.theme === "dark" ? "dark" : "default",
    });
    const { svg } = await mermaid.render(`${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, source);
    if (host.isConnected) {
        host.innerHTML = svg;
        const svgEl = host.querySelector("svg");
        const vb = svgEl?.viewBox?.baseVal;
        if (svgEl && vb && vb.width > 0) {
            svgEl.style.setProperty("--mermaid-w", `${Math.ceil(vb.width)}px`);
        }
    }
    ensureMermaidThemeObserver();
}

function ensureMermaidThemeObserver() {
    if (mermaidObserverStarted || typeof MutationObserver === "undefined") return;
    mermaidObserverStarted = true;
    const observer = new MutationObserver(() => {
        const nodes = document.querySelectorAll("[data-mermaid-source]");
        nodes.forEach((node) => {
            if (!node.isConnected) return;
            const src = node.dataset.mermaidSource;
            const prefix = node.dataset.mermaidPrefix || "mermaid-svg";
            if (!src) return;
            renderMermaidInto(node, src, prefix).catch(() => {});
        });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

export async function enhanceCodeAndDiagrams(root) {
    if (!root) return;
    const mermaidNodes = [];
    root.querySelectorAll("pre").forEach((pre) => {
        const code = pre.querySelector("code");
        if (!code) return;

        if (code.classList.contains("language-mermaid")) {
            mermaidNodes.push({ pre, source: code.textContent || "" });
            return;
        }

        const langClass = Array.from(code.classList).find((c) => c.startsWith("language-"));
        const rawLang = langClass ? langClass.slice(9).toLowerCase() : "";
        const isPrompt =
            Boolean(pre.closest(".prompt-card")) &&
            (rawLang === "text" || rawLang === "prompt" || rawLang === "");
        const langLabel = isPrompt ? "Plain Text" : LANG_LABELS[rawLang] || (rawLang ? rawLang.toUpperCase() : "Code");
        const copyLabel = isPrompt ? "Copy Prompt" : "Copy Code";

        const rawText = code.textContent || "";

        if (!isPrompt && window.hljs) {
            window.hljs.highlightElement(code);
        }

        const frame = document.createElement("div");
        frame.className = isPrompt ? "code-frame prompt-frame" : "code-frame";

        const header = document.createElement("div");
        header.className = "code-frame-header";

        const langSpan = document.createElement("span");
        langSpan.className = "code-lang";
        langSpan.textContent = langLabel;
        header.appendChild(langSpan);

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-code-btn";
        copyBtn.textContent = copyLabel;
        copyBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code.textContent || "");
                copyBtn.textContent = "Copied!";
                setTimeout(() => {
                    copyBtn.textContent = copyLabel;
                }, 1500);
            } catch {
                copyBtn.textContent = "Failed";
                setTimeout(() => {
                    copyBtn.textContent = copyLabel;
                }, 1500);
            }
        });
        header.appendChild(copyBtn);

        const body = document.createElement("div");
        body.className = "code-body";
        if (!isPrompt && rawLang !== "text") {
            const normalized = rawText.replace(/\r\n/g, "\n").replace(/\n$/, "");
            const lineCount = Math.max(1, normalized ? normalized.split("\n").length : 1);
            const gutter = document.createElement("div");
            gutter.className = "code-line-nums";
            gutter.setAttribute("aria-hidden", "true");
            gutter.textContent = Array.from({ length: lineCount }, (_, idx) => idx + 1).join("\n");
            body.appendChild(gutter);
        }

        pre.replaceWith(frame);
        frame.appendChild(header);
        body.appendChild(pre);
        frame.appendChild(body);
    });

    if (mermaidNodes.length > 0) {
        for (let i = 0; i < mermaidNodes.length; i += 1) {
            const { pre, source } = mermaidNodes[i];
            const wrap = document.createElement("div");
            wrap.className = "mermaid-wrap";
            // Keep readable source intact until Mermaid succeeds; on failure, preserve fallback per diagram.
            const fallbackPre = pre.cloneNode(true);
            wrap.appendChild(fallbackPre);
            // Mount wrapper with readable fallback intact before rendering so host.isConnected is true
            // and theme changes / race guards work seamlessly.
            pre.replaceWith(wrap);
            try {
                await renderMermaidInto(wrap, source, `mermaid-svg-${i}`);
            } catch (err) {
                delete wrap.dataset.mermaidSource;
                console.warn(`Mermaid diagram ${i} rendering failed; preserving source fallback:`, err);
            }
        }
    }
}
