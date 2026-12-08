#!/usr/bin/env python3
"""Print the CHANGELOG.md section for one version (used by the release workflow): changelog_section.py luna-1.12"""
import os, re, sys
v = sys.argv[1]
text = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "CHANGELOG.md"), encoding="utf-8").read()
m = re.search(r"^## %s\b.*?\n(.*?)(?=^## |\Z)" % re.escape(v), text, re.S | re.M)
print(m.group(1).strip() if m else "See CHANGELOG.md.")
