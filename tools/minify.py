"""
Minify style.css, app.js, share-card.js, fun-days.js, and icons.js into *.min.* files.
Usage:
  python tools/minify.py
"""
import os
import re

root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

try:
    import rcssmin
    import rjsmin

    def minify_css(content):
        return rcssmin.cssmin(content)

    def minify_js(content):
        return rjsmin.jsmin(content)

except ImportError:
    # Lexer-safe fallback minifiers when rcssmin / rjsmin are not installed
    def minify_css(content):
        out = []
        i = 0
        n = len(content)
        while i < n:
            ch = content[i]
            # Preserve string literals verbatim
            if ch in ("'", '"'):
                quote = ch
                out.append(ch)
                i += 1
                while i < n:
                    c = content[i]
                    out.append(c)
                    i += 1
                    if c == "\\" and i < n:
                        out.append(content[i])
                        i += 1
                    elif c == quote:
                        break
            # Strip block comments
            elif ch == "/" and i + 1 < n and content[i + 1] == "*":
                i += 2
                while i + 1 < n and not (content[i] == "*" and content[i + 1] == "/"):
                    i += 1
                i += 2
            # Collapse whitespace outside strings (preserve single space so nested selectors & calc() stay valid)
            elif ch in " \t\r\n":
                while i < n and content[i] in " \t\r\n":
                    i += 1
                if out and out[-1] not in ("{", "}", ";", ",", " ") and i < n and content[i] not in ("{", "}", ";", ","):
                    out.append(" ")
            else:
                out.append(ch)
                i += 1
        return "".join(out).strip()

    REGEX_PRECEDERS = set("([=:,!&|?{};+-*%^~<>")
    REGEX_KEYWORDS = {"return", "typeof", "void", "delete", "throw", "case", "in", "of", "yield", "await"}

    def _can_start_regex(out):
        # Scan backwards over spaces/newlines in output to inspect previous token
        j = len(out) - 1
        while j >= 0 and out[j] in (" ", "\t", "\n"):
            j -= 1
        if j < 0:
            return True
        prev = out[j]
        if prev in REGEX_PRECEDERS:
            return True
        if prev.isalpha() or prev == "_":
            end = j + 1
            while j >= 0 and (out[j].isalnum() or out[j] in ("_", "$")):
                j -= 1
            word = "".join(out[j + 1:end])
            return word in REGEX_KEYWORDS
        return False

    def minify_js(content):
        out = []
        i = 0
        n = len(content)
        # Stack for template literal ${ ... } nesting: each entry is brace depth inside expression
        tpl_brace_stack = []

        def consume_template_body(idx):
            while idx < n:
                c = content[idx]
                out.append(c)
                idx += 1
                if c == "\\" and idx < n:
                    out.append(content[idx])
                    idx += 1
                elif c == "`":
                    return idx, False
                elif c == "$" and idx < n and content[idx] == "{":
                    out.append("{")
                    idx += 1
                    return idx, True
            return idx, False

        while i < n:
            ch = content[i]

            # Single or double quoted string
            if ch in ("'", '"'):
                quote = ch
                out.append(ch)
                i += 1
                while i < n:
                    c = content[i]
                    out.append(c)
                    i += 1
                    if c == "\\" and i < n:
                        out.append(content[i])
                        i += 1
                    elif c == quote:
                        break

            # Template literal start
            elif ch == "`":
                out.append(ch)
                i += 1
                i, entered_expr = consume_template_body(i)
                if entered_expr:
                    tpl_brace_stack.append(0)

            # Template literal ${ ... } expression tracking
            elif tpl_brace_stack and ch == "{":
                tpl_brace_stack[-1] += 1
                out.append(ch)
                i += 1

            elif tpl_brace_stack and ch == "}":
                if tpl_brace_stack[-1] == 0:
                    tpl_brace_stack.pop()
                    out.append(ch)
                    i += 1
                    i, entered_expr = consume_template_body(i)
                    if entered_expr:
                        tpl_brace_stack.append(0)
                else:
                    tpl_brace_stack[-1] -= 1
                    out.append(ch)
                    i += 1

            # Single-line comment
            elif ch == "/" and i + 1 < n and content[i + 1] == "/":
                i += 2
                while i < n and content[i] != "\n":
                    i += 1

            # Multi-line comment
            elif ch == "/" and i + 1 < n and content[i + 1] == "*":
                has_nl = False
                i += 2
                while i + 1 < n and not (content[i] == "*" and content[i + 1] == "/"):
                    if content[i] == "\n":
                        has_nl = True
                    i += 1
                i += 2
                if has_nl and (not out or out[-1] != "\n"):
                    out.append("\n")
                elif out and out[-1] not in (" ", "\n"):
                    out.append(" ")

            # Regex literal
            elif ch == "/" and _can_start_regex(out):
                out.append(ch)
                i += 1
                in_class = False
                while i < n:
                    c = content[i]
                    out.append(c)
                    i += 1
                    if c == "\\" and i < n:
                        out.append(content[i])
                        i += 1
                    elif c == "[":
                        in_class = True
                    elif c == "]":
                        in_class = False
                    elif c == "/" and not in_class:
                        while i < n and content[i].isalpha():
                            out.append(content[i])
                            i += 1
                        break

            # Horizontal whitespace
            elif ch in (" ", "\t", "\r"):
                while i < n and content[i] in (" ", "\t", "\r"):
                    i += 1
                if out and out[-1] not in (" ", "\n", "(", "[", "{", ";", ",") and i < n and content[i] not in ("\n", ")", "]", "}", ";", ","):
                    out.append(" ")

            # Newlines (preserve at most one newline for ASI safety)
            elif ch == "\n":
                while i < n and content[i] in (" ", "\t", "\r", "\n"):
                    i += 1
                if out and out[-1] == " ":
                    out.pop()
                if out and out[-1] != "\n":
                    out.append("\n")

            else:
                out.append(ch)
                i += 1

        return "".join(out).strip()

tasks = [
    ("style.css", "style.min.css", minify_css),
    ("i18n.js", "i18n.min.js", minify_js),
    ("app.js", "app.min.js", minify_js),
    ("share-card.js", "share-card.min.js", minify_js),
    ("icons.js", "icons.min.js", minify_js),
    ("fun-days.js", "fun-days.min.js", minify_js),
]

for src_name, dst_name, minifier in tasks:
    src_path = os.path.join(root_dir, src_name)
    dst_path = os.path.join(root_dir, dst_name)
    with open(src_path, "r", encoding="utf-8") as f:
        src_code = f.read()
    min_code = minifier(src_code)
    with open(dst_path, "w", encoding="utf-8") as f:
        f.write(min_code)
    reduction = (1 - len(min_code) / len(src_code)) * 100
    print(f"{src_name} ({len(src_code):,} B) -> {dst_name} ({len(min_code):,} B) [{reduction:.1f}% reduction]")
