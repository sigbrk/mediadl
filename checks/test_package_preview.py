"""Regression tests for the Python Firefox build entry point."""
import importlib.util
import io
import json
import subprocess
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, mock
from zipfile import ZipFile

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "package-preview.py"
spec = importlib.util.spec_from_file_location("package_preview", SCRIPT)
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


class PackagePreviewTests(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.root = self.home / "MediaDL source"
        self.firefox = self.root / "build" / "firefox"
        self.firefox.mkdir(parents=True)
        self.source = self.root / "package.zip"
        manifest = {
            "background": {"scripts": ["sw.js"]},
            "action": {"default_popup": "index.html?tab=popup", "default_icon": {}},
            "options_ui": {"page": "index.html"},
            "content_scripts": [{"js": ["main.js"], "css": ["main.css"]}],
            "icons": {"16": "icon.png"},
            "default_locale": "en",
        }
        files = [
            "sw.js", "main.js", "main.css", "index.html", "icon.png",
            "_locales/en/messages.json", "LICENSE",
        ]
        with ZipFile(self.source, "w") as archive:
            for name in files + ["manifest.json"]:
                data = json.dumps(manifest) if name == "manifest.json" else name
                path = self.firefox / name
                path.parent.mkdir(exist_ok=True, parents=True)
                path.write_text(data, encoding="utf-8")
                archive.write(path, name)
        (self.firefox / "main.js.map").touch()
        self.stdout = io.StringIO()
        for patch in (
            mock.patch.object(preview, "ROOT", self.root),
            mock.patch.dict("os.environ", HOME=str(self.home)),
            mock.patch.object(preview, "build", return_value=self.source),
        ):
            patch.start()
            self.addCleanup(patch.stop)

    def test_destinations(self):
        for args, name in [
            ([], "Downloads/mediadl.zip"),
            (["--xpi"], "Downloads/mediadl.xpi"),
            (["~/Downloads/Custom Name.xpi"], "Downloads/Custom Name.xpi"),
            ([str(self.home)], "mediadl.zip"),
        ]:
            with self.subTest(args=args), redirect_stdout(self.stdout):
                preview.main(args)
                output = self.home / name
                self.assertEqual(output.read_bytes(), self.source.read_bytes())
                self.assertEqual(self.stdout.getvalue().splitlines()[-1], str(output))

    def test_invalid_output_rejected_before_build(self):
        for path in ["~/Downloads/file.txt", str(self.firefox / "nested.zip")]:
            with self.subTest(path=path), redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit):
                    preview.main([path])
                preview.build.assert_not_called()

    def test_bad_package_preserves_previous_download(self):
        output = self.home / "previous.zip"
        output.write_bytes(b"previous")
        with ZipFile(self.source, "a") as archive:
            archive.writestr("main.js.map", "source")
        with self.assertRaises(ValueError):
            preview.publish(self.source, output)
        self.assertEqual(output.read_bytes(), b"previous")

    def test_build_failure_does_not_publish_a_previous_release(self):
        preview.build.side_effect = subprocess.CalledProcessError(1, "build:firefox:all")
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
            preview.main([])
        self.assertEqual(error.exception.code, 1)
        self.assertFalse((self.home / "Downloads" / "mediadl.zip").exists())

    def test_stale_archive_rejected(self):
        (self.firefox / "main.js").write_text("updated", encoding="utf-8")
        with self.assertRaises(ValueError):
            preview.publish(self.source, self.home / "stale.zip")

    def test_missing_manifest_asset_rejected(self):
        (self.firefox / "icon.png").unlink()
        with ZipFile(self.source, "w") as archive:
            for path in self.firefox.rglob("*"):
                if path.is_file() and path.suffix != ".map":
                    archive.write(path, path.relative_to(self.firefox))
        with self.assertRaisesRegex(ValueError, "icon.png"):
            preview.publish(self.source, self.home / "missing-icon.zip")
