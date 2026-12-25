"""Run the whole project on this computer: the database, the API and the site.

    python run.py                 start what is not running, then open the site; Ctrl+C stops it
    python run.py --no-browser    the same, without opening the browser

For Windows, after the one-time setup in infra/local/README.md. It needs nothing beyond Python 3.10.
"""

import shutil
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser
from dataclasses import dataclass
from pathlib import Path

REPO = Path(__file__).resolve().parent
WEB = REPO / "apps" / "web"
NEXT = WEB / "node_modules" / "next" / "dist" / "bin" / "next"
API_SCRIPT = REPO / "infra" / "local" / "api.mjs"
SITE = "http://localhost:3000"
START_SECONDS = 180
STOP_SECONDS = 15


@dataclass(frozen=True)
class Part:
    name: str
    url: str
    command: tuple[str, ...]
    folder: Path


# Next.js is started without pnpm, whose Windows script asks a question of its own on Ctrl+C.
PARTS = (
    Part("API", "http://127.0.0.1:8000/v1/health", (str(API_SCRIPT), "start"), REPO),
    Part("Site", f"{SITE}/en", (str(NEXT), "dev", "--port", "3000"), WEB),
)


def answers(url: str) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            return response.status == 200
    except (urllib.error.URLError, OSError):
        return False


def missing() -> str | None:
    """What has to be done before the project can run, if anything."""
    if sys.platform != "win32":
        return "This script is for Windows. Elsewhere, see 'Run it locally' in README.md."
    if not shutil.which("node"):
        return "Install Node.js 22 or newer first: https://nodejs.org"
    if not NEXT.exists():
        return "Install the packages first: pnpm install"
    return None


def start(part: Part) -> subprocess.Popen[bytes]:
    # A group of its own, so that stop() can reach the part and everything it started.
    return subprocess.Popen(
        ("node", *part.command),
        cwd=part.folder,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP,
    )


def wait_until_ready(part: Part, process: subprocess.Popen[bytes]) -> None:
    deadline = time.monotonic() + START_SECONDS
    while not answers(part.url):
        if process.poll() is not None:
            raise RuntimeError(f"{part.name} could not start. The reason is above.")
        if time.monotonic() > deadline:
            raise RuntimeError(f"{part.name} did not answer in {START_SECONDS} seconds.")
        time.sleep(1)


def stop(process: subprocess.Popen[bytes]) -> None:
    """Ask first, so the API can close the database properly; force it only if that fails."""
    if process.poll() is not None:
        return
    process.send_signal(signal.CTRL_BREAK_EVENT)
    try:
        process.wait(STOP_SECONDS)
    except subprocess.TimeoutExpired:
        subprocess.run(
            ("taskkill", "/PID", str(process.pid), "/T", "/F"), capture_output=True, check=False
        )


def run(open_browser: bool) -> None:
    running: dict[str, subprocess.Popen[bytes]] = {}
    try:
        for part in PARTS:
            if answers(part.url):
                print(f"{part.name} is already running.", flush=True)
                continue
            print(f"Starting the {part.name} ...", flush=True)
            running[part.name] = start(part)
        for part in PARTS:
            if part.name in running:
                wait_until_ready(part, running[part.name])

        print(f"\nReady: {SITE}", flush=True)
        if open_browser:
            webbrowser.open(SITE)
        if not running:
            return
        print("Press Ctrl+C here to stop.\n", flush=True)
        while True:
            for name, process in running.items():
                if process.poll() is not None:
                    raise RuntimeError(f"{name} stopped. The reason is above.")
            time.sleep(1)
    finally:
        if running:
            print("\nStopping ...", flush=True)
        for process in reversed(running.values()):
            stop(process)


def main() -> int:
    problem = missing()
    if problem:
        print(problem)
        return 1
    signal.signal(signal.SIGBREAK, signal.default_int_handler)
    try:
        run(open_browser="--no-browser" not in sys.argv[1:])
    except KeyboardInterrupt:
        print("Stopped.")
    except RuntimeError as error:
        print(error)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
