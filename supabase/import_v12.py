"""Reconcile a V12 JSON backup against an empty shop through psql."""

import argparse
import csv
import io
import json
import os
from pathlib import Path
import subprocess
from uuid import UUID


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shop_id", type=UUID)
    parser.add_argument("backup", type=Path)
    parser.add_argument("--apply", action="store_true", help="Commit the import if it reconciles")
    args = parser.parse_args()

    backup = json.loads(args.backup.read_text(encoding="utf-8-sig"))
    row = io.StringIO()
    csv.writer(row, lineterminator="\n", quoting=csv.QUOTE_ALL).writerow(
        [json.dumps(backup, ensure_ascii=True, allow_nan=False)]
    )
    apply = "true" if args.apply else "false"
    script = (
        "begin;\n"
        "create temporary table sok_import_input (backup jsonb);\n"
        "\\copy sok_import_input (backup) from stdin with (format csv)\n"
        + row.getvalue()
        + "\\.\n"
        + f"select sok_private.import_v12('{args.shop_id}'::uuid, backup, {apply}) from sok_import_input;\n"
        + "commit;\n"
    )
    if not os.environ.get("PGDATABASE"):
        parser.error("Set PGDATABASE to the intended database name")
    result = subprocess.run(
        ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1"],
        input=script,
        text=True,
        encoding="utf-8",
        stdout=subprocess.PIPE,
    )
    if result.returncode:
        return result.returncode
    report = json.loads(result.stdout)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0 if report["reconciled"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
