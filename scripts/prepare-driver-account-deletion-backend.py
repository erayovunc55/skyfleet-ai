#!/usr/bin/env python3
"""Dry-run by default. Copy JUST the new backend files into a newer staged checkout.
Does not migrate, clear route cache, reload services, delete accounts or deploy.
"""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
from datetime import datetime, timezone

FILES = (
    "app/Http/Controllers/Api/DriverAccountDeletionController.php",
    "app/Console/Commands/DriverAccountDeletionRequests.php",
    "database/migrations/2026_12_25_060000_create_driver_account_deletion_requests.php",
    "routes/driver-account-deletion.php",
)
INCLUDE = "require __DIR__ . '/driver-account-deletion.php';"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--target", type=Path, required=True, help="Absolute path of separately staged backend, not production")
parser.add_argument("--php", required=True, help="Path to PHP executable for lint")
parser.add_argument("--apply-to-staging", action="store_true")
args = parser.parse_args()
source = Path(__file__).resolve().parent.parent / "backend"
target = args.target.resolve(strict=True)
if target == Path("/srv/skyfleet/backend") or target == source:
    raise SystemExit("Refusing to patch production or the release source. Use a separate staging copy.")
if not (target / "artisan").is_file():
    raise SystemExit("Not a Laravel backend.")
api = target / "routes/api.php"
original = api.read_text(encoding="utf-8")
if not original.startswith("<?php") or "?>" in original or INCLUDE in original:
    raise SystemExit("Unexpected API file or existing include; inspect manually.")
if not all(re.search(r"['\"]" + re.escape(route) + r"['\"]", original) for route in ("driver/dashboard", "driver/transfers")):
    raise SystemExit("Expected root driver routes not found; inspect manually.")
bootstrap = (target / "bootstrap/app.php").read_text(encoding="utf-8")
if not re.search(r"apiPrefix\s*:\s*['\"]{2}", bootstrap):
    raise SystemExit("Root API prefix not confirmed; inspect manually.")
if "account-deletion" in original or "DriverAccountDeletionController" in original:
    raise SystemExit("A possible existing account-deletion flow found.")
for relative in FILES:
    src, dst = source / relative, target / relative
    if not src.is_file() or dst.exists() or not dst.parent.is_dir():
        raise SystemExit("Source missing, destination exists, or parent missing: " + relative)
    subprocess.run([args.php, "-l", str(src)], check=True)
subprocess.run([args.php, "-l", str(api)], check=True)
print("New files:", *FILES, sep="\n")
print("Append only:", INCLUDE)
print("No migrations or runtime changes will be performed.")
if not args.apply_to_staging:
    raise SystemExit(0)
backup = target.parent / ("driver-deletion-api-backup-" + datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S%f") + ".php")
shutil.copy2(api, backup)
written = []
temp_api = api.with_name(".api.php.driver-deletion.tmp")
try:
    for relative in FILES:
        dst = target / relative
        # Exclusive creation guards against a concurrent staging patch.
        with dst.open("xb") as fh:
            written.append(dst)
            fh.write((source / relative).read_bytes())
    with temp_api.open("x", encoding="utf-8") as fh:
        fh.write(original.rstrip() + "\n\n" + INCLUDE + "\n")
    subprocess.run([args.php, "-l", str(temp_api)], check=True)
    if api.read_text(encoding="utf-8") != original:
        raise RuntimeError("API file changed concurrently; not replacing it.")
    shutil.copystat(api, temp_api)
    temp_api.replace(api)
except Exception:
    for dst in written:
        dst.unlink(missing_ok=True)
    temp_api.unlink(missing_ok=True)
    raise
print("Staging source patch ready. API backup:", backup)
print("Next: review diff, confirm live schema and routes, and run isolated tests per documentation.")
