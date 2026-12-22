#!/usr/bin/env python3
"""Discourage apply_patch edits from the two SDD review roles."""
import json
import sys


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": reason,
    }}))


try:
    event = json.load(sys.stdin)
    if not isinstance(event, dict):
        raise ValueError("event must be an object")
    has_id = "agent_id" in event
    has_type = "agent_type" in event
    if has_id != has_type:
        raise ValueError("incomplete agent identity")
    if has_id and (not isinstance(event["agent_id"], str) or not isinstance(event["agent_type"], str)):
        raise ValueError("invalid agent identity")
    if has_id and event["agent_type"] in {"plan-reviewer", "implementation-reviewer"}:
        deny("SDD review roles must not edit files.")
except (ValueError, TypeError):
    deny("Invalid review hook input.")
