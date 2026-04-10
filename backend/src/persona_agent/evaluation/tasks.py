"""Task configurations and prompt templates for each LaMP benchmark task.

Each ``TaskConfig`` bundles the system prompt, input template, label set,
and profile-item formatter for one LaMP task.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class TaskConfig:
    """Configuration for a LaMP evaluation task."""

    task_name: str
    task_type: str  # "classification" | "regression"
    system_prompt: str
    input_template: str
    labels: list[str] = field(default_factory=list)
    profile_item_template: str = "{text}"

    def format_input(self, input_text: str) -> str:
        return self.input_template.format(input=input_text)

    def format_profile_item(self, item: dict) -> str:
        try:
            return self.profile_item_template.format(**item)
        except KeyError:
            return str(item.get("text", str(item)))


TASK_CONFIGS: dict[str, TaskConfig] = {
    "LaMP-1": TaskConfig(
        task_name="LaMP-1",
        task_type="classification",
        system_prompt=(
            "You are a citation recommendation expert. Given a paper's title and abstract, "
            "determine whether the user would cite this paper based on their publication history. "
            "Respond with ONLY '1' (would cite) or '0' (would not cite)."
        ),
        input_template="Would the user cite this paper?\n\n{input}",
        labels=["0", "1"],
        profile_item_template="Title: {title}, Abstract: {abstract}",
    ),
    "LaMP-2M": TaskConfig(
        task_name="LaMP-2M",
        task_type="classification",
        system_prompt=(
            "You are a movie categorization expert. Based on the user's movie tagging history, "
            "predict the most appropriate tag for the given movie. "
            "Respond with ONLY the tag name."
        ),
        input_template="What tag would the user assign to this movie?\n\n{input}",
        labels=[],  # open label set
        profile_item_template="Movie: {title}, Tag: {tag}",
    ),
    "LaMP-2N": TaskConfig(
        task_name="LaMP-2N",
        task_type="classification",
        system_prompt=(
            "You are a news categorization expert. Based on the user's reading history, "
            "predict the category of the given news article. "
            "Respond with ONLY the category name."
        ),
        input_template="What category would the user assign to this article?\n\n{input}",
        labels=[],  # open label set
        profile_item_template="Title: {title}, Category: {category}",
    ),
    "LaMP-3": TaskConfig(
        task_name="LaMP-3",
        task_type="regression",
        system_prompt=(
            "You are a product review expert. Based on the user's review history, "
            "predict the rating (1-5) the user would give to the described product. "
            "Respond with ONLY a single number from 1 to 5."
        ),
        input_template="What rating (1-5) would the user give this product?\n\n{input}",
        labels=["1", "2", "3", "4", "5"],
        profile_item_template="Product: {text}, Rating: {score}",
    ),
}
