#!/usr/bin/env python3
"""Build an empty Pages artifact from a reviewed, complete file allowlist.

No downloads, Git writes, publication, source mutation or implicit directory copy.
Existing historical verifiers run separately before this assembly step.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath


def safe_relative(value):
    if not isinstance(value, str) or not value or any(c in value for c in ("\\", ":", "\x00")):
        raise ValueError("Invalid relative path")
    path = PurePosixPath(value)
    if path.is_absolute() or ".." in path.parts or str(path) != value:
        raise ValueError("Unsafe relative path: " + value)
    return Path(*path.parts)


def read_regular(root, relative):
    path = root / safe_relative(relative)
    if not path.is_file() or path.is_symlink() or any(p.is_symlink() for p in path.parents if p != root and p.is_relative_to(root)):
        raise ValueError("Missing or linked input: " + relative)
    if not path.resolve().is_relative_to(root):
        raise ValueError("Input escapes checkout: " + relative)
    return path.read_bytes()


def identity(data):
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
            "git_blob_sha1": hashlib.sha1(b"blob " + str(len(data)).encode() + b"\x00" + data).hexdigest()}


def verify(data, record, label):
    actual = identity(data)
    if not record.get("sha256") and not record.get("git_blob_sha1"):
        raise ValueError("Input lacks an expected content identity: " + label)
    for key in ("bytes", "sha256", "git_blob_sha1"):
        expected = record.get(key)
        if expected is not None and expected != "" and actual[key] != expected:
            raise ValueError("Input identity differs: " + label + " (" + key + ")")
    return actual


def assemble(checkout, manifest, output, receipt=None):
    checkout = Path(checkout).resolve(strict=True)
    output = Path(output).absolute()
    if output == checkout or output.resolve().is_relative_to(checkout):
        raise ValueError("Output must be outside the repository checkout")
    if output.exists() and (output.is_symlink() or not output.is_dir() or any(output.iterdir())):
        raise ValueError("Output must be absent or an empty regular directory")
    if receipt is not None:
        receipt = Path(receipt).absolute()
        if receipt.resolve().is_relative_to(output.resolve()) or receipt.resolve().is_relative_to(checkout):
            raise ValueError("Receipt belongs outside both checkout and public artifact")
    if manifest.get("schema") != 1 or not manifest.get("files"):
        raise ValueError("Expected a schema-1 complete file allowlist")
    baseline_count = 0
    for row in manifest.get("baseline_source_files", []):
        verify(read_regular(checkout, row["source"]), row, row["source"])
        baseline_count += 1
    seen = set()
    planned = []
    for row in manifest["files"]:
        name = row["path"]
        safe_relative(name)
        if name.casefold() in seen:
            raise ValueError("Duplicate/case-colliding artifact path: " + name)
        if any(p.startswith(".") for p in PurePosixPath(name).parts):
            raise ValueError("Hidden output would be omitted by the selected v4 upload action: " + name)
        seen.add(name.casefold())
        data = read_regular(checkout, row["source"])
        observed = verify(data, row, row["source"])
        planned.append((name, row["source"], data, observed))
    # Every source is validated before the first output file is written.
    output.mkdir(parents=True, exist_ok=True)
    completed = []
    for name, source, data, observed in planned:
        dest = output / safe_relative(name)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        if identity(dest.read_bytes()) != observed:
            raise ValueError("Copied output identity differs: " + name)
        completed.append({"path": name, "source": source, **observed})
    actual = {p.relative_to(output).as_posix() for p in output.rglob("*") if p.is_file()}
    expected = {row[0] for row in planned}
    if actual != expected:
        raise ValueError("Final artifact coverage differs from complete allowlist")
    result = {"status": "ASSEMBLED_EXACT_ALLOWLIST", "repository": manifest.get("repository"),
              "baseline_head": manifest.get("baseline_head"), "baseline_source_checks": baseline_count,
              "output_files": len(completed), "exact_coverage": True, "files": completed,
              "publication": "NOT PERFORMED"}
    if receipt is not None:
        receipt.parent.mkdir(parents=True, exist_ok=True)
        receipt.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkout", type=Path, default=Path("."))
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--receipt", type=Path)
    args = parser.parse_args()
    spec = json.loads(args.manifest.read_text(encoding="utf-8"))
    result = assemble(args.checkout, spec, args.output, args.receipt)
    print(json.dumps({key: value for key, value in result.items() if key != "files"}, indent=2))


if __name__ == "__main__":
    main()
