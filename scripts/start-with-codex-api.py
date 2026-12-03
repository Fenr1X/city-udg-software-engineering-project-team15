"""Launch the local backend with the active Codex provider, without copying secrets."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit
from urllib.request import getproxies, proxy_bypass

try:
    import tomllib
except ImportError:
    sys.exit("Python 3.11+ is required to read Codex config.toml.")

SETTINGS_PATH = Path(__file__).resolve().parent.parent / ".local-run" / "startup-settings.json"


def remember_codex_api() -> None:
    """Remember the local opt-in only; always reload credentials from Codex on launch."""
    SETTINGS_PATH.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=SETTINGS_PATH.parent,
                                         prefix="startup-settings-", suffix=".tmp", delete=False) as handle:
            temporary_path = Path(handle.name)
            handle.write(json.dumps({"useCodexApi": True}, indent=2) + "\n")
        temporary_path.replace(SETTINGS_PATH)
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


def load_config(config_path: Path) -> tuple[dict[str, str], dict]:
    with config_path.open("rb") as handle:
        config = tomllib.load(handle)
    provider_id = config.get("model_provider", "openai")
    provider = config.get("model_providers", {}).get(provider_id, {})
    base_url = provider.get("base_url", "https://api.openai.com/v1" if provider_id == "openai" else "")
    wire_api = provider.get("wire_api", "responses")
    model = config.get("model", "")
    token = provider.get("experimental_bearer_token", "")
    if not token and provider.get("env_key"):
        token = os.environ.get(provider["env_key"], "")
    if not token and provider_id == "openai":
        token = os.environ.get("OPENAI_API_KEY", "")
        auth_path = config_path.parent / "auth.json"
        if not token and auth_path.exists():
            token = json.loads(auth_path.read_text(encoding="utf-8")).get("OPENAI_API_KEY", "")
    if not base_url or not model or not token:
        raise ValueError("Active Codex provider requires a base URL, model and reusable API credential.")
    if wire_api not in ("responses", "chat", "chat_completions"):
        raise ValueError("Active Codex provider uses an unsupported wire API.")
    headers = dict(provider.get("http_headers", {}))
    for name, env_name in provider.get("env_http_headers", {}).items():
        if os.environ.get(env_name):
            headers[name] = os.environ[env_name]
    if any(k.lower() in {"authorization", "content-type", "host", "content-length"} for k in headers):
        raise ValueError("Provider headers cannot override authentication or transport headers.")
    proxy = os.environ.get("LLM_PROXY_URL")
    if proxy is None:
        upstream = urlsplit(base_url)
        proxy = "" if proxy_bypass(upstream.hostname or "") else getproxies().get(upstream.scheme, "")
    if proxy:
        parsed = urlsplit(proxy)
        port = parsed.port if parsed.port is not None else 80
        if (parsed.scheme != "http" or not parsed.hostname or parsed.username or parsed.password
                or parsed.path not in ("", "/") or parsed.query or parsed.fragment
                or not 0 < port <= 65535):
            raise ValueError("LLM proxy must be an HTTP proxy URL without credentials.")
    environment = {
        "LLM_BASE_URL": base_url.rstrip("/"),
        "LLM_API_KEY": token,
        "LLM_MODEL": model,
        "LLM_WIRE_API": "responses" if wire_api == "responses" else "chat_completions",
        "LLM_REASONING_EFFORT": config.get("model_reasoning_effort", ""),
        "LLM_HTTP_HEADERS_JSON": json.dumps(headers, ensure_ascii=True),
        "LLM_TIMEOUT_SECONDS": "90",
        "LLM_PROXY_URL": proxy,
    }
    public = {"source": "local Codex config", "provider": provider.get("name", provider_id),
              "base_url": base_url, "model": model, "wire_api": environment["LLM_WIRE_API"],
              "reasoning_effort": environment["LLM_REASONING_EFFORT"],
              "credential_loaded": True, "extra_header_count": len(headers), "proxy_enabled": bool(proxy)}
    return environment, public


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Inspect configuration without making an API call")
    parser.add_argument("--skip-build", action="store_true")
    parser.add_argument("--install", action="store_true")
    args = parser.parse_args()
    config_root = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
    try:
        llm_environment, public = load_config(config_root / "config.toml")
    except Exception:
        # Config parser errors may include source text containing a credential.
        print("Cannot load active Codex API configuration. Check the provider/model/credential locally.", file=sys.stderr)
        return 1
    print(json.dumps(public, ensure_ascii=True), flush=True)
    if args.check:
        return 0
    child_environment = os.environ.copy()
    child_environment["DEVCOLLAB_CODEX_LLM_CONFIG"] = json.dumps(llm_environment, ensure_ascii=True)
    command = ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
               str(Path(__file__).with_name("start-local.ps1"))]
    if args.skip_build:
        command.append("-SkipBuild")
    if args.install:
        command.append("-Install")
    result = subprocess.call(command, env=child_environment)
    if result == 0:
        try:
            remember_codex_api()
        except OSError:
            print("Services started, but the local API startup preference could not be saved. "
                  "Use -UseCodexApi again next time.", file=sys.stderr)
        else:
            print("Local Codex API preference saved; ordinary startup will reload it next time.")
    return result


if __name__ == "__main__":
    sys.exit(main())
