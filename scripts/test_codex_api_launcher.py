"""Credential handling tests using fake providers only; no network calls."""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("codex_launcher", Path(__file__).with_name("start-with-codex-api.py"))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class LauncherTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.config = Path(self.temporary.name) / "config.toml"
        self.config.write_text('''model_provider = "selected"
model = "test-model"
model_reasoning_effort = "high"
[model_providers.selected]
name = "Test Provider"
base_url = "https://example.invalid/"
wire_api = "responses"
experimental_bearer_token = "fake-test-credential"
http_headers = { "x-test-actor" = "test" }
[model_providers.unused]
experimental_bearer_token = "wrong-credential"
''', encoding="utf-8")

    def test_selected_provider_and_sanitized_summary(self):
        environment, public = launcher.load_config(self.config)
        self.assertEqual(environment["LLM_API_KEY"], "fake-test-credential")
        self.assertEqual(environment["LLM_BASE_URL"], "https://example.invalid")
        self.assertEqual(environment["LLM_REASONING_EFFORT"], "high")
        self.assertNotIn("fake-test-credential", json.dumps(public))
        self.assertNotIn("wrong-credential", json.dumps(environment))

    def test_launch_uses_ephemeral_environment_not_arguments_or_output(self):
        output = io.StringIO()
        with patch.dict(os.environ, {"CODEX_HOME": str(self.config.parent)}), \
             patch.object(sys, "argv", ["launcher", "--skip-build"]), \
             patch.object(launcher.subprocess, "call", return_value=0) as call, \
             contextlib.redirect_stdout(output):
            self.assertEqual(launcher.main(), 0)
            self.assertNotIn("DEVCOLLAB_CODEX_LLM_CONFIG", os.environ)
        command = call.call_args.args[0]
        self.assertNotIn("fake-test-credential", " ".join(command))
        self.assertNotIn("fake-test-credential", output.getvalue())
        self.assertIn("-SkipBuild", command)
        bridge = json.loads(call.call_args.kwargs["env"]["DEVCOLLAB_CODEX_LLM_CONFIG"])
        self.assertEqual(bridge["LLM_API_KEY"], "fake-test-credential")

    def test_invalid_config_does_not_echo_source_secrets(self):
        self.config.write_text('fake-test-credential = "unterminated', encoding="utf-8")
        output = io.StringIO()
        with patch.dict(os.environ, {"CODEX_HOME": str(self.config.parent)}), \
             patch.object(sys, "argv", ["launcher", "--check"]), \
             contextlib.redirect_stderr(output):
            self.assertEqual(launcher.main(), 1)
        self.assertNotIn("fake-test-credential", output.getvalue())

    def test_proxy_selection_and_bypass(self):
        with patch.dict(os.environ, {}, clear=True), \
             patch.object(launcher, "getproxies", return_value={"https": "http://127.0.0.1:7890"}), \
             patch.object(launcher, "proxy_bypass", return_value=False):
            environment, public = launcher.load_config(self.config)
            self.assertEqual(environment["LLM_PROXY_URL"], "http://127.0.0.1:7890")
            self.assertTrue(public["proxy_enabled"])
            with patch.object(launcher, "proxy_bypass", return_value=True):
                self.assertEqual(launcher.load_config(self.config)[0]["LLM_PROXY_URL"], "")
            with patch.dict(os.environ, {"LLM_PROXY_URL": ""}):
                self.assertEqual(launcher.load_config(self.config)[0]["LLM_PROXY_URL"], "")

    def test_authenticated_proxy_is_rejected(self):
        with patch.dict(os.environ, {"LLM_PROXY_URL": "http://user:proxy-secret@127.0.0.1:7890"}):
            with self.assertRaises(ValueError) as failure:
                launcher.load_config(self.config)
            self.assertNotIn("proxy-secret", str(failure.exception))


if __name__ == "__main__":
    unittest.main()
