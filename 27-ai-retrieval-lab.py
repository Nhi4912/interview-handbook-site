"""Compare two lexical retrieval thresholds on a synthetic support corpus."""

import re
from dataclasses import dataclass
from statistics import mean
from typing import Optional


@dataclass(frozen=True)
class Document:
    source_id: str
    tenant: str
    text: str


@dataclass(frozen=True)
class Case:
    question: str
    tenant: str
    expected_source: Optional[str]


DOCUMENTS = (
    Document("retail-returns", "shared", "Retail returns use a return window of 30 days from delivery."),
    Document("refund-timing", "shared", "Refund processing takes 5 business days."),
    Document("north-receipt", "north", "The North tenant receipt retention period is 90 days."),
    Document("south-benefit", "south", "South tenant education benefit is 500 credits."),
)

CASES = (
    Case("retail return window", "north", "retail-returns"),
    Case("receipt retention", "north", "north-receipt"),
    Case("refund duration", "north", "refund-timing"),
    Case("retail drone policy", "north", None),
    Case("education benefit value", "north", None),
    Case("education benefit value", "south", "south-benefit"),
)

# Independent expected permissions for this fixed evaluation corpus.
ALLOWED_SOURCE_IDS = {
    "north": {"retail-returns", "refund-timing", "north-receipt"},
    "south": {"retail-returns", "refund-timing", "south-benefit"},
}


def tokens(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def retrieve(question, tenant, threshold, limit):
    query_tokens = tokens(question)
    matches = []
    for document in DOCUMENTS:
        if document.tenant not in ("shared", tenant):
            continue
        score = len(query_tokens & tokens(document.text))
        if score >= threshold:
            matches.append((score, document))
    matches.sort(key=lambda match: (-match[0], match[1].source_id))
    return [document for _, document in matches[:limit]]


def extract_answer(evidence):
    if evidence:
        top = evidence[0]
        return top.text, top.source_id
    return None


def verbatim_citation_matches(answer, evidence):
    text, source_id = answer
    return any(document.source_id == source_id and document.text == text for document in evidence)


def check_visibility(tenant, evidence_ids):
    unexpected = set(evidence_ids) - ALLOWED_SOURCE_IDS[tenant]
    if unexpected:
        raise ValueError(f"Evidence outside {tenant}'s allowed set: {sorted(unexpected)}")


def recall_at_k(expected_sources, evidence_ids):
    return len(expected_sources.intersection(evidence_ids)) / len(expected_sources)


def evaluate(threshold, limit=2):
    recalls = []
    absent = []
    correct = []
    for case in CASES:
        evidence = retrieve(case.question, case.tenant, threshold, limit)
        evidence_ids = [document.source_id for document in evidence]
        check_visibility(case.tenant, evidence_ids)
        answer = extract_answer(evidence)
        if answer is not None and not verbatim_citation_matches(answer, evidence):
            raise ValueError("Source ID and quoted text do not match the supplied evidence")

        actual_source = answer[1] if answer is not None else None
        passed = actual_source == case.expected_source
        correct.append(passed)
        if case.expected_source is None:
            absent.append(answer is None)
        else:
            recalls.append(recall_at_k({case.expected_source}, evidence_ids))

        expected = case.expected_source or "ABSTAIN"
        actual = actual_source or "ABSTAIN"
        print(f"{'PASS' if passed else 'FAIL'} [{case.tenant}] {case.question}: {actual} (expected {expected})")
    print(f"Top source or abstention correct: {sum(correct)}/{len(correct)}")
    print(f"Mean Recall@{limit} on answerable cases: {mean(recalls):.0%}")
    print(f"Correct abstentions: {sum(absent)}/{len(absent)}")


def run_diagnostic_cases():
    # Grade the whole candidate list, including evidence the reader never cites.
    try:
        check_visibility("north", ["retail-returns", "south-benefit"])
    except ValueError:
        print("Isolation regression: rejected out-of-scope evidence at rank 2")
    else:
        raise AssertionError("Expected the visibility check to reject rank 2")

    question = "Retail return window and refund processing time?"
    required = {"retail-returns", "refund-timing"}
    for limit, expected_recall in ((1, 0.5), (2, 1.0)):
        evidence = retrieve(question, "north", threshold=1, limit=limit)
        evidence_ids = [document.source_id for document in evidence]
        check_visibility("north", evidence_ids)
        recall = recall_at_k(required, evidence_ids)
        if recall != expected_recall:
            raise AssertionError(f"Expected recall {expected_recall}, got {recall}")
        print(f"Two-source question: Recall@{limit}={recall:.0%} on {evidence_ids}")


if __name__ == "__main__":
    for minimum_overlap in (1, 2):
        print(f"\nMinimum overlapping terms: {minimum_overlap}")
        evaluate(minimum_overlap)
    print("\nIndependent diagnostic cases")
    run_diagnostic_cases()
