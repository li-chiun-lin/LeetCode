import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                paint(state, { svg, label, tile, pill });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ s, lens, parts, errors, results, tried, height }, { svg, label, tile, pill }) {
    drawCard(svg, 32, 58, 856, 211);
    const dx = Math.min(56, 812 / Math.max(1, s.length));
    if (!s.length) label(460, 95, "Empty input", 300);
    s.split("").forEach((ch, i) => {
        const group = lens.findIndex((_, j) => i < lens.slice(0, j + 1).reduce((a, b) => a + b));
        tile(460 + (i - (s.length - 1) / 2) * dx, 96, dx - 4, 42, ch, ["indigo", "teal", "brass", "emerald"][group] ?? "neutral");
    });
    for (let j = 0; j < 4; ++j) {
        const x = 154 + j * 204;
        const tone = errors[j] ? "crimson" : parts.length ? "teal" : "neutral";
        pill(x, 148, 130, "abcd"[j] + " = " + (lens[j] ?? "1…3"), tone);
        tile(x, 195, 174, 45, parts[j] ?? "·", tone, 22);
        label(x, 241, errors[j] || (parts.length ? "valid" : "–"), 174, TONES[tone].fg, 14);
        if (j < 3) label(x + 102, 199, ".", 20, P.brass, 23);
    }
    drawCard(svg, 32, 280, 856, height - 383);
    pill(235, 306, 288, tried + " / 81 length tuples");
    pill(685, 306, 288, results.length + " accepted", "emerald");
    if (!results.length) label(460, 348, "No addresses collected", 480, P.textMuted);
    results.forEach((ip, i) => tile(151 + i % 4 * 206, 348 + Math.floor(i / 4) * 37,
        198, 31, ip, ip === parts.join(".") ? "emerald" : "neutral", 15));
}

function validateInput(input) {
    const s = String(input?.s ?? "").trim();
    if (!/^[0-9]*$/.test(s)) {
        throw new Error("s must contain only digits (0-9).");
    }
    if (s.length > 16) {
        throw new Error("s must be at most 16 digits long for this visualization.");
    }
    return s;
}

export default {
    stageOnly: true,
    id: "93",
    title: "Restore IP Addresses",
    subtitle:
        "Enumerates all $3^4 = 81$ segment-length tuples `(a, b, c, d)` in $[1, 3]$, checking range $[0, 255]$ and no leading zeros via length comparison.",
    presets: [
        { name: "25525511135", input: { s: "25525511135" } },
        { name: "0000", input: { s: "0000" } },
        { name: "101023", input: { s: "101023" } },
        { name: "123 (too short)", input: { s: "123" } },
    ],
    fields: [{ key: "s", label: "s (digits)", type: "text", placeholder: "e.g. 25525511135" }],
    code: [
        "vector<string> restoreIpAddresses(string s) {",
        "    vector<string> result;",
        "    string candidate;",
        "    for (int a = 1; a <= 3; a++)",
        "    for (int b = 1; b <= 3; b++)",
        "    for (int c = 1; c <= 3; c++)",
        "    for (int d = 1; d <= 3; d++)",
        "        if (a + b + c + d == s.length()) {",
        "            int seg1 = stoi(s.substr(0, a));",
        "            int seg2 = stoi(s.substr(a, b));",
        "            int seg3 = stoi(s.substr(a + b, c));",
        "            int seg4 = stoi(s.substr(a + b + c, d));",
        "            if (seg1 <= 255 && seg2 <= 255 && seg3 <= 255 && seg4 <= 255) {",
        "                candidate = to_string(seg1) + \".\" + to_string(seg2) + \".\" +",
        "                            to_string(seg3) + \".\" + to_string(seg4);",
        "                if (candidate.length() == s.length() + 3)",
        "                    result.push_back(candidate);",
        "            }",
        "        }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const s = validateInput(input);
        const n = s.length;
        const result = [];
        const steps = [];
        let tried = 0, matchingLengths = 0;
        function emit(line, title, note, badge, lens = [], parts = [], errors = []) {
            const height = 440 + 37 * Math.max(1, Math.ceil(result.length / 4));
            steps.push(frame(line, title, note, { tried, matchingLengths, lengths: lens.join(","), accepted: result.length },
                { s, lens, parts, errors, tried, results: [...result], height }, badge,
                errors.some(Boolean) ? "crimson" : result.length ? "emerald" : "brass"));
        }
        emit(3, "Choose four lengths from 1 to 3", "Only tuples covering all " + n + " digits reach the octet checks.", "ENUMERATE");
        for (let a = 1; a <= 3; ++a)
        for (let b = 1; b <= 3; ++b)
        for (let c = 1; c <= 3; ++c)
        for (let d = 1; d <= 3; ++d) {
            ++tried;
            if (a + b + c + d !== n) continue;
            ++matchingLengths;
            const lens = [a, b, c, d];
            const parts = [s.slice(0, a), s.slice(a, a+b), s.slice(a+b, a+b+c), s.slice(a+b+c)];
            const nums = parts.map(Number);
            const range = nums.every(v => v <= 255);
            const candidate = range ? nums.join(".") : "";
            const valid = range && candidate.length === n + 3;
            const errors = nums.map((v, j) => v > 255 ? "> 255" : String(v) !== parts[j] ? "leading zero" : "");
            if (valid) result.push(candidate);
            emit(valid ? 16 : range ? 15 : 12, (valid ? "Collect " : "Reject ") + parts.join("."),
                !range ? "An octet exceeds 255." : valid ? "Formatting preserves every digit and adds three dots." :
                    "Formatting gives " + candidate + ", which loses a leading zero.",
                valid ? "ACCEPT" : "REJECT", lens, parts, errors);
        }
        emit(19, "Return " + result.length + " addresses", matchingLengths + " tuples covered the input. Skip the other " + (81 - matchingLengths) + " before parsing.", "FINISHED");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
