"""Code Review Agent — uses the Microsoft Agent Framework to review source code.

This script creates a multi-agent review system:
* **StyleReviewAgent** — checks coding style, naming, and conventions.
* **SecurityReviewAgent** — scans for security anti-patterns (OWASP).
* **ArchitectureReviewAgent** — validates architectural consistency.
* **TriageAgent** — orchestrates the above and produces a consolidated report.

Usage::

    # Requires a configured LLM backend (set env vars first)
    python -m tools.review_agent [--path backend/src]

The agent reads every ``*.py`` file under the target path, feeds them to
the specialist agents, and writes the report to stdout.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path
from typing import Annotated

from agent_framework import Agent, tool

# ── Bootstrap ──────────────────────────────────────────────────────
# Allow running from the repo root even when not installed.
_BACKEND_SRC = Path(__file__).resolve().parent.parent / "backend" / "src"
if str(_BACKEND_SRC) not in sys.path:
    sys.path.insert(0, str(_BACKEND_SRC))

from persona_agent.llm.service import create_chat_client  # noqa: E402


# ── File reader tools ──────────────────────────────────────────────
def _create_source_reader_tools(root: Path) -> list:
    """Create tool functions that expose the source tree to review agents."""
    files: dict[str, str] = {}
    for p in sorted(root.rglob("*.py")):
        rel = p.relative_to(root)
        files[str(rel)] = p.read_text(encoding="utf-8", errors="replace")

    @tool(description="List all Python source files available for review.")
    def list_files() -> str:
        """Return a newline-separated list of all discoverable Python files."""
        return "\n".join(files)

    @tool(description="Read the contents of a source file.")
    def read_file(path: Annotated[str, "Relative path to the file"]) -> str:
        """Return the full text of *path*, or an error message."""
        content = files.get(path)
        if content is None:
            return f"ERROR: file not found — {path}"
        return content

    return [list_files, read_file]


# ── Agent definitions ──────────────────────────────────────────────

_STYLE_INSTRUCTIONS = """\
You are a Python code-style reviewer.  For each file provided, check:
• PEP-8 naming conventions (snake_case functions, PascalCase classes).
• Consistent use of type hints and `from __future__ import annotations`.
• Docstring presence and quality (Google / numpy style).
• Import ordering (stdlib → third-party → local with blank lines).
• Line length (max 120).
Report issues grouped by file with line numbers where possible."""

_SECURITY_INSTRUCTIONS = """\
You are a security reviewer specialising in OWASP Top-10 for Python
web applications (FastAPI).  Check for:
• SQL injection (parameterised queries required).
• Missing input validation / sanitisation on API boundaries.
• Credential leaks (API keys, secrets).
• Unsafe deserialisation (pickle, eval, exec).
• Missing authentication / authorisation on sensitive endpoints.
Report findings with severity (HIGH / MEDIUM / LOW)."""

_ARCHITECTURE_INSTRUCTIONS = """\
You are a software architect reviewing a Python codebase that
implements the PersonaAgent paper on the Microsoft Agent Framework.
Check for:
• Proper separation of concerns (memory / persona / agent / API).
• Correct use of Agent, AgentSession, and @tool patterns.
• Dependency direction (no circular imports, clean DAG).
• Consistent async patterns (no blocking calls on the event loop).
• Configuration best-practices (no hard-coded secrets, env-driven).
Give actionable recommendations."""

_TRIAGE_INSTRUCTIONS = """\
You are a lead reviewer consolidating feedback from three specialist
reviewers (Style, Security, Architecture).  Produce a single
markdown report with:
1. **Executive Summary** — one paragraph.
2. **Critical Issues** — must-fix before merge.
3. **Recommendations** — nice-to-have improvements.
4. **Praise** — things done well.
Keep it concise and actionable."""


async def run_review(source_root: Path) -> str:
    """Execute the full multi-agent code review and return the report."""
    chat_client = create_chat_client()
    reader_tools = _create_source_reader_tools(source_root)

    style_agent = Agent(
        client=chat_client,
        name="StyleReviewAgent",
        instructions=_STYLE_INSTRUCTIONS,
        tools=reader_tools,
    )
    security_agent = Agent(
        client=chat_client,
        name="SecurityReviewAgent",
        instructions=_SECURITY_INSTRUCTIONS,
        tools=reader_tools,
    )
    architecture_agent = Agent(
        client=chat_client,
        name="ArchitectureReviewAgent",
        instructions=_ARCHITECTURE_INSTRUCTIONS,
        tools=reader_tools,
    )

    review_prompt = (
        "Review all Python source files in this project.  "
        "Use list_files to discover files, then read_file for each one.  "
        "Produce your findings as a structured list."
    )

    # Run specialist reviews in parallel
    style_resp, security_resp, arch_resp = await asyncio.gather(
        style_agent.run(review_prompt),
        security_agent.run(review_prompt),
        architecture_agent.run(review_prompt),
    )

    # Triage agent consolidates
    triage_agent = Agent(
        client=chat_client,
        name="TriageAgent",
        instructions=_TRIAGE_INSTRUCTIONS,
    )
    consolidated_input = (
        f"## Style Review\n{style_resp.text}\n\n"
        f"## Security Review\n{security_resp.text}\n\n"
        f"## Architecture Review\n{arch_resp.text}"
    )
    report = await triage_agent.run(consolidated_input)
    return report.text


def main() -> None:
    """CLI entry point."""
    parser = argparse.ArgumentParser(description="PersonaAgent Code Review Agent")
    parser.add_argument(
        "--path",
        type=Path,
        default=Path("backend/src"),
        help="Root directory to review (default: backend/src)",
    )
    args = parser.parse_args()
    print(asyncio.run(run_review(args.path)))


if __name__ == "__main__":
    main()
