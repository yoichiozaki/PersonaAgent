"""LaMP benchmark data loader.

Downloads question and gold-label JSON files from the official LaMP
host and parses them into ``EvalSample`` objects ready for evaluation.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path

import httpx

from persona_agent.models import EvalSample

logger = logging.getLogger(__name__)

# LaMP dataset download URLs (user-output split)
LAMP_URLS: dict[str, dict[str, str]] = {
    "LaMP-1": {
        "questions": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_1/dev/dev_questions.json",
        "outputs": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_1/dev/dev_outputs.json",
    },
    "LaMP-2M": {
        "questions": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_2/dev/dev_questions.json",
        "outputs": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_2/dev/dev_outputs.json",
    },
    "LaMP-2N": {
        "questions": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_2/new/dev/dev_questions.json",
        "outputs": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_2/new/dev/dev_outputs.json",
    },
    "LaMP-3": {
        "questions": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_3/dev/dev_questions.json",
        "outputs": "https://ciir.cs.umass.edu/downloads/LaMP/LaMP_3/dev/dev_outputs.json",
    },
}

DATA_DIR = Path(__file__).resolve().parent.parent.parent.parent / "data"


async def download_file(url: str, dest: Path) -> None:
    """Download a file if it doesn't exist."""
    if dest.exists():
        logger.info("File already exists: %s", dest)
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    logger.info("Downloading %s -> %s", url, dest)
    async with httpx.AsyncClient(timeout=300) as client:
        response = await client.get(url, follow_redirects=True)
        response.raise_for_status()
        dest.write_bytes(response.content)


async def download_task(task_name: str) -> tuple[Path, Path]:
    """Download question and output files for a task."""
    urls = LAMP_URLS.get(task_name)
    if urls is None:
        raise ValueError(f"Unknown task: {task_name}. Available: {list(LAMP_URLS.keys())}")

    task_dir = DATA_DIR / task_name
    q_path = task_dir / "dev_questions.json"
    o_path = task_dir / "dev_outputs.json"

    await download_file(urls["questions"], q_path)
    await download_file(urls["outputs"], o_path)
    return q_path, o_path


def load_task_data(task_name: str, sample_size: int | None = None) -> list[EvalSample]:
    """Load and merge question + output data for a task."""
    task_dir = DATA_DIR / task_name
    q_path = task_dir / "dev_questions.json"
    o_path = task_dir / "dev_outputs.json"

    if not q_path.exists() or not o_path.exists():
        raise FileNotFoundError(
            f"Data files not found for {task_name}. Run download_task('{task_name}') first."
        )

    with open(q_path, "r") as f:
        questions_data = json.load(f)
    with open(o_path, "r") as f:
        outputs_data = json.load(f)

    # Build output lookup
    output_map: dict[str, str] = {}
    golds = outputs_data.get("golds", outputs_data.get("data", []))
    for item in golds:
        output_map[item["id"]] = item["output"]

    samples: list[EvalSample] = []
    items = questions_data if isinstance(questions_data, list) else questions_data.get("data", [])

    for item in items:
        sample_id = item["id"]
        output = output_map.get(sample_id, "")
        if not output:
            continue

        samples.append(
            EvalSample(
                id=sample_id,
                input=item.get("input", item.get("question", "")),
                output=output,
                profile=item.get("profile", []),
            )
        )

    if sample_size and sample_size < len(samples):
        samples = samples[:sample_size]

    logger.info("Loaded %d samples for %s", len(samples), task_name)
    return samples
