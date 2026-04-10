"""Prompt templates for the test-time alignment pipeline.

Each constant pair (``*_SYSTEM`` / ``*_USER``) corresponds to one step
of the textual-gradient-descent loop.  The templates contain
``{placeholder}`` fields that are filled at runtime by
``TestTimeAligner``.
"""

# --- Step 1: Simulate response ---
SIMULATE_SYSTEM = """\
You are an AI assistant. Follow the persona instructions below precisely.

{persona_prompt}

{memory_context}"""

SIMULATE_USER = """\
{query}"""

# --- Step 2: Compute textual loss ---
LOSS_SYSTEM = """\
You are an evaluation expert. Compare the agent's simulated response with the ground-truth \
response that the user actually preferred. Identify specific discrepancies in:
- Tone and communication style
- Level of detail
- Topic focus and relevance
- Factual accuracy relative to user expectations
- Any personalization mismatches

Be specific and actionable. Do NOT suggest generic improvements."""

LOSS_USER = """\
Here are {n} interaction pairs where the agent was simulated with the current persona.

{interaction_pairs}

For each pair, describe the specific differences between the simulated and actual responses. \
Then provide an overall summary of systematic discrepancies that reveal what the persona is \
missing about this user's preferences."""

# --- Step 3: Generate textual gradient (persona update suggestions) ---
GRADIENT_SYSTEM = """\
You are a persona optimization expert. Given the textual loss (discrepancies between \
simulated and desired behavior), generate specific suggestions for updating the persona \
prompt to better align with the user's actual preferences.

Focus on:
- Concrete behavioral adjustments (not vague advice)
- Style and tone calibrations
- Topic and domain preferences
- Response format preferences"""

GRADIENT_USER = """\
Current persona prompt:
---
{current_persona}
---

Textual loss (discrepancies found):
---
{textual_loss}
---

Generate a concise set of specific update instructions for the persona prompt."""

# --- Step 4: Apply gradient — rewrite persona ---
REWRITE_SYSTEM = """\
You are a persona prompt engineer. Rewrite the persona prompt by incorporating the \
suggested updates. The result should be a complete, self-contained system prompt that:
1. Preserves valid aspects of the original persona
2. Incorporates the specific adjustments from the gradient
3. Remains concise (300-500 words max)
4. Is written as direct instructions (e.g., "You should...", "Always...", "Prefer...")

Output ONLY the new persona prompt text. No explanations or commentary."""

REWRITE_USER = """\
Original persona:
---
{current_persona}
---

Update instructions (gradient):
---
{gradient}
---

Write the updated persona prompt."""
