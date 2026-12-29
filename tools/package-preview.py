#!/usr/bin/env python3
"""Build and verify an unsigned MediaDL package for Firefox."""
import argparse
import json
import os
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import BadZipFile, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def build():
    """Run the production build, including its privacy and bundle checks."""
    if not shutil.which("node"):
        raise RuntimeError("Install Node.js 24 or later to build MediaDL.")
    if shutil.which("corepack"):
        yarn = ["corepack", "yarn"]
    elif shutil.which("yarn"):
        yarn = ["yarn"]
    else:
        raise RuntimeError("Install Corepack or the Yarn version pinned in package.json.")

    env = dict(os.environ, YARN_ENABLE_TELEMETRY="0")
    for args in [
        ["install", "--immutable", "--mode=skip-build"],
        ["build:tools"],
        ["build:firefox:all"],
    ]:
        subprocess.run(yarn + args, cwd=ROOT, env=env, check=True)

    # Use Webpack's naming helper, even if dist/ contains older releases.
    release = subprocess.check_output(
        ["node", "utils/make-release-name.mjs", "--browser=firefox"],
        cwd=ROOT,
        text=True,
    ).strip()
    return ROOT / "dist" / (release + ".zip")


def verify(package):
    """Check the Firefox manifest and compare every file to the checked build."""
    firefox = ROOT / "build" / "firefox"
    files = {
        path.relative_to(firefox).as_posix(): path
        for path in firefox.rglob("*")
        if path.is_file()
        and path.suffix != ".map"
        and not any(part.startswith(".") for part in path.relative_to(firefox).parts)
    }
    with ZipFile(package) as archive:
        names = [item.filename for item in archive.infolist() if not item.is_dir()]
        if sorted(names) != sorted(files) or "manifest.json" not in files:
            raise ValueError("Archive contents differ from the Firefox build.")
        for name, path in files.items():
            # Reading each member also checks its ZIP checksum.
            if archive.read(name) != path.read_bytes():
                raise ValueError(f"Stale archive member: {name}")

        manifest = json.loads(archive.read("manifest.json"))
        action = manifest["action"]
        required = [
            *manifest["background"]["scripts"],
            *manifest["icons"].values(),
            *action["default_icon"].values(),
            urlsplit(action["default_popup"]).path,
            urlsplit(manifest["options_ui"]["page"]).path,
            f"_locales/{manifest['default_locale']}/messages.json",
            "LICENSE",
        ]
        for script in manifest["content_scripts"]:
            required.extend(script.get("js", []))
            required.extend(script.get("css", []))
        for name in required:
            if name not in files:
                raise ValueError(f"Missing Firefox package file: {name}")


def publish(source, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    # Stage on the destination filesystem for an atomic replacement.
    with TemporaryDirectory(dir=output.parent) as directory:
        staged = Path(directory) / output.name
        shutil.copyfile(source, staged)
        verify(staged)
        staged.replace(output)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output", nargs="?", type=Path, default=Path("~/Downloads"),
        help="destination folder or .zip/.xpi file (default: ~/Downloads/mediadl.zip)",
    )
    parser.add_argument(
        "--xpi", action="store_true", help="use mediadl.xpi as the default filename"
    )
    args = parser.parse_args(argv)
    output = args.output.expanduser()
    if output.is_dir() or not output.suffix:
        output /= "mediadl.xpi" if args.xpi else "mediadl.zip"
    output = output.parent.resolve() / output.name
    if output.suffix.lower() not in {".zip", ".xpi"}:
        parser.error("Output must be a directory or a .zip or .xpi file.")
    if args.xpi and output.suffix.lower() != ".xpi":
        parser.error("--xpi requires an .xpi filename or a directory.")
    if (ROOT / "build" / "firefox").resolve() in output.parents:
        parser.error("Output must be outside build/firefox/.")

    try:
        publish(build(), output)
    except (OSError, RuntimeError, ValueError, KeyError, BadZipFile,
            subprocess.CalledProcessError) as error:
        parser.exit(1, f"MediaDL packaging failed: {error}\n")
    print(output)


if __name__ == "__main__":
    main()
