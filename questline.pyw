"""Windows desktop launcher for Questline.

Uses only Python's standard library (Python 3.10+, Windows 10/11).
Double-click this file (or run `pythonw.exe questline.pyw`) to launch Questline
in its own Microsoft Edge (or Chrome) app window.

Run with `--shortcut` to create a Desktop shortcut using Questline's icon.
Run with `--preview-loading` to see the loading screen without building anything.
"""

from __future__ import annotations

import base64
import collections
import contextlib
import ctypes
import datetime as _dt
import os
from pathlib import Path
import re
import shutil
import socket
import struct
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
import zipfile

try:
    import tkinter as tk
    from tkinter import font as tkfont
    from tkinter import messagebox, ttk
except Exception:  # pragma: no cover - fallback only if Tcl/Tk missing
    tk = None  # type: ignore[assignment]
    tkfont = None  # type: ignore[assignment]
    messagebox = None  # type: ignore[assignment]
    ttk = None  # type: ignore[assignment]

APP_NAME = "Questline"
PORT = 3000
HOST = "127.0.0.1"
LOCAL_URL = f"http://localhost:{PORT}"
PROBE_URL = f"http://{HOST}:{PORT}"
STARTUP_TIMEOUT_SECONDS = 60
MIN_NODE_MAJOR = 22

PROJECT_DIR = Path(__file__).resolve().parent
LOG_FILE = PROJECT_DIR / "questline.log"
ICON_PNG = PROJECT_DIR / "public" / "pwa-192x192.png"
LOADING_FRAMES = PROJECT_DIR / "launcher" / "loading-screen.zip"

IS_WINDOWS = sys.platform == "win32"
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000) if IS_WINDOWS else 0
CREATE_NEW_PROCESS_GROUP = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0x00000200) if IS_WINDOWS else 0

_SECRET_PATTERNS = [
    re.compile(r"AIza[0-9A-Za-z_\-]{20,}"),
    re.compile(r"(GEMINI_API_KEY\s*[=:]\s*)([^\s\"']+)"),
    re.compile(r"(API_KEY\s*[=:]\s*)([^\s\"']+)"),
    re.compile(r"(Bearer\s+)[A-Za-z0-9._\-]+"),
]


def _redact(text: str) -> str:
    cleaned = text
    for pattern in _SECRET_PATTERNS:
        if pattern.groups >= 2:
            cleaned = pattern.sub(r"\1[REDACTED]", cleaned)
        elif pattern.groups == 1:
            cleaned = pattern.sub(r"\1[REDACTED]", cleaned)
        else:
            cleaned = pattern.sub("[REDACTED]", cleaned)
    return cleaned


def log_message(level: str, message: str) -> None:
    timestamp = _dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    safe_msg = _redact(str(message)).rstrip()
    try:
        with LOG_FILE.open("a", encoding="utf-8") as handle:
            handle.write(f"[{timestamp}] [{level}] {safe_msg}\n")
    except OSError:
        pass


def _hidden_startupinfo() -> subprocess.STARTUPINFO | None:
    if not IS_WINDOWS:
        return None
    info = subprocess.STARTUPINFO()
    info.dwFlags |= subprocess.STARTF_USESHOWWINDOW
    info.wShowWindow = 0  # SW_HIDE
    return info


def _data_dir() -> Path:
    base = os.environ.get("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    target = Path(base) / APP_NAME
    target.mkdir(parents=True, exist_ok=True)
    return target


def _with_hidden_root() -> tk.Tk | None:
    if tk is None:
        return None
    root = tk.Tk()
    root.withdraw()
    try:
        root.attributes("-topmost", True)
    except tk.TclError:
        pass
    return root


def show_error(title: str, message: str, log_detail: str | None = None) -> None:
    if log_detail:
        log_message("ERROR", f"{title}: {message}\n{log_detail}")
    else:
        log_message("ERROR", f"{title}: {message}")
    if tk is None or messagebox is None:
        return
    root = _with_hidden_root()
    try:
        messagebox.showerror(title, message, parent=root)
    finally:
        if root is not None:
            root.destroy()


def show_info(title: str, message: str) -> None:
    if tk is None or messagebox is None:
        return
    root = _with_hidden_root()
    try:
        messagebox.showinfo(title, message, parent=root)
    finally:
        if root is not None:
            root.destroy()


def show_node_missing_dialog(found_version: str | None = None) -> None:
    if found_version:
        body = (
            f"Questline needs Node.js {MIN_NODE_MAJOR} or newer, "
            f"but version {found_version} is currently installed.\n\n"
            "Please download and install the latest Node.js LTS release from nodejs.org, "
            "then open Questline again."
        )
    else:
        body = (
            f"Node.js {MIN_NODE_MAJOR} or newer is required to run Questline, "
            "and it was not found on this computer.\n\n"
            "Please download and install Node.js from nodejs.org, then open Questline again."
        )
    log_message("ERROR", body)

    if tk is None:
        return

    root = tk.Tk()
    root.title("Questline — Node.js Required")
    root.resizable(False, False)
    try:
        root.attributes("-topmost", True)
    except tk.TclError:
        pass

    frame = ttk.Frame(root, padding=20)
    frame.pack(fill="both", expand=True)

    ttk.Label(
        frame,
        text="Node.js 22 or newer is required",
        font=("Segoe UI", 11, "bold"),
    ).pack(anchor="w")

    ttk.Label(
        frame,
        text=body,
        wraplength=390,
        justify="left",
    ).pack(anchor="w", pady=(8, 14))

    buttons = ttk.Frame(frame)
    buttons.pack(fill="x")

    def open_site() -> None:
        webbrowser.open("https://nodejs.org/")

    ttk.Button(buttons, text="Open nodejs.org", command=open_site).pack(side="left")
    ttk.Button(buttons, text="Close", command=root.destroy).pack(side="right")

    _center_window(root, 430, 195)
    root.mainloop()


def _center_window(win: tk.Tk, width: int, height: int) -> None:
    win.update_idletasks()
    screen_w = win.winfo_screenwidth()
    screen_h = win.winfo_screenheight()
    x = max(0, (screen_w - width) // 2)
    y = max(0, (screen_h - height) // 2)
    win.geometry(f"{width}x{height}+{x}+{y}")


def _candidate_node_paths() -> list[Path]:
    paths: list[Path] = []
    which = shutil.which("node.exe" if IS_WINDOWS else "node")
    if which:
        paths.append(Path(which))
    if IS_WINDOWS:
        for env_key in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
            base = os.environ.get(env_key)
            if not base:
                continue
            p = Path(base) / "nodejs" / "node.exe"
            if p not in paths:
                paths.append(p)
            p_alt = Path(base) / "Programs" / "nodejs" / "node.exe"
            if p_alt not in paths:
                paths.append(p_alt)
    return paths


def find_node() -> tuple[Path | None, str | None, int]:
    """Return (node_path, version_string, major_version), preferring Node >= MIN_NODE_MAJOR."""
    fallback: tuple[Path | None, str | None, int] = (None, None, 0)
    for candidate in _candidate_node_paths():
        if not candidate.is_file():
            continue
        try:
            proc = subprocess.run(
                [str(candidate), "--version"],
                capture_output=True,
                text=True,
                timeout=10,
                stdin=subprocess.DEVNULL,
                creationflags=CREATE_NO_WINDOW,
                startupinfo=_hidden_startupinfo(),
            )
        except OSError:
            continue
        out = (proc.stdout or proc.stderr or "").strip()
        match = re.search(r"v?(\d+)\.(\d+)\.(\d+)", out)
        if match:
            major = int(match.group(1))
            ver = f"{match.group(1)}.{match.group(2)}.{match.group(3)}"
            if major >= MIN_NODE_MAJOR:
                return candidate, ver, major
            if fallback[0] is None:
                fallback = (candidate, ver, major)
    return fallback


def find_npm_command(node_path: Path) -> list[str] | None:
    """Return command prefix to invoke npm safely without cmd.exe when possible."""
    npm_cli = node_path.parent / "node_modules" / "npm" / "bin" / "npm-cli.js"
    if npm_cli.is_file():
        return [str(node_path), str(npm_cli)]
    sibling_names = ("npm.cmd", "npm") if IS_WINDOWS else ("npm",)
    for name in sibling_names:
        sib = node_path.parent / name
        if sib.is_file():
            return [str(sib)]
    for name in sibling_names:
        which = shutil.which(name)
        if which:
            return [which]
    return None


def _build_env(node_path: Path, production_server: bool = False) -> dict[str, str]:
    env = os.environ.copy()
    node_dir = str(node_path.parent)
    current_path = env.get("PATH", "")
    if node_dir.lower() not in current_path.lower().split(os.pathsep):
        env["PATH"] = f"{node_dir}{os.pathsep}{current_path}" if current_path else node_dir
    if production_server:
        env["NODE_ENV"] = "production"
        env["PORT"] = str(PORT)
        env["HOST"] = HOST
    return env


def _latest_mtime(target: Path) -> float:
    if not target.exists():
        return 0.0
    if target.is_file():
        try:
            return target.stat().st_mtime
        except OSError:
            return 0.0
    newest = 0.0
    for root, _dirs, files in os.walk(target):
        for fname in files:
            try:
                mtime = os.stat(os.path.join(root, fname)).st_mtime
            except OSError:
                continue
            if mtime > newest:
                newest = mtime
    return newest


def needs_install() -> bool:
    return not (PROJECT_DIR / "node_modules").is_dir()


def needs_build() -> bool:
    dist_dir = PROJECT_DIR / "dist"
    if not (dist_dir / "index.html").is_file():
        return True
    dist_mtime = _latest_mtime(dist_dir)
    src_mtime = _latest_mtime(PROJECT_DIR / "src")
    for extra in ("index.html", "vite.config.ts", "package.json"):
        src_mtime = max(src_mtime, _latest_mtime(PROJECT_DIR / extra))
    return src_mtime > dist_mtime


def _run_hidden_command(cmd: list[str], env: dict[str, str]) -> tuple[int, str]:
    proc = subprocess.run(
        cmd,
        cwd=str(PROJECT_DIR),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        stdin=subprocess.DEVNULL,
        creationflags=CREATE_NO_WINDOW,
        startupinfo=_hidden_startupinfo(),
    )
    combined = "\n".join(part for part in (proc.stdout, proc.stderr) if part).strip()
    return proc.returncode, _redact(combined)


@contextlib.contextmanager
def _sharp_window():
    """Let windows made inside use real screen pixels, so they aren't blurry when scaled."""
    previous = None
    if IS_WINDOWS:
        try:
            user32 = ctypes.windll.user32
            user32.SetThreadDpiAwarenessContext.restype = ctypes.c_void_p
            user32.SetThreadDpiAwarenessContext.argtypes = [ctypes.c_void_p]
            previous = user32.SetThreadDpiAwarenessContext(ctypes.c_void_p(-2))
        except (AttributeError, OSError):
            previous = None
    try:
        yield
    finally:
        if previous:
            ctypes.windll.user32.SetThreadDpiAwarenessContext(previous)


def _screen_scale() -> float:
    if IS_WINDOWS:
        try:
            return max(1.0, ctypes.windll.user32.GetDpiForSystem() / 96)
        except (AttributeError, OSError):
            pass
    return 1.0


def _animations_on() -> bool:
    """Follow the Windows "Animation effects" setting."""
    if IS_WINDOWS:
        try:
            value = ctypes.c_int(1)
            if ctypes.windll.user32.SystemParametersInfoW(0x1042, 0, ctypes.byref(value), 0):
                return bool(value.value)
        except (AttributeError, OSError):
            pass
    return True


class LoadingScreen:
    """A sleepy compass that breathes while Questline installs or builds."""

    BACKGROUND = "#1F4480"
    SOFT = "#BCCBE3"
    BREATH_SECONDS = 4.0

    def __init__(self, root: tk.Tk) -> None:
        self.root = root
        self.started = time.monotonic()
        self.timer: str | None = None
        self.shown = -1
        self.names: list[str] = []
        self.frames: dict[int, tk.PhotoImage] = {}
        self.archive: zipfile.ZipFile | None = None

        scale = min(1.5, _screen_scale())
        size = next((s for s in (100, 125, 150) if s / 100 >= scale - 0.01), 150)
        px = lambda value: round(value * size / 100)  # noqa: E731

        root.title("Questline")
        root.configure(bg=self.BACKGROUND)
        root.resizable(False, False)
        try:
            self.icon = tk.PhotoImage(file=str(ICON_PNG))
            root.iconphoto(True, self.icon)
        except tk.TclError:
            pass

        installed = set(tkfont.families(root))
        family = next(
            (
                name
                for name in ("SF Pro Display", "Segoe UI Variable Display", "Segoe UI")
                if name in installed
            ),
            "TkDefaultFont",
        )

        # Negative font sizes are pixels, so text and picture grow together.
        def label(size_px: int, color: str, weight: str = "normal", **options) -> tk.Label:
            return tk.Label(
                root,
                bg=self.BACKGROUND,
                fg=color,
                font=(family, -px(size_px), weight),
                wraplength=px(440),
                **options,
            )

        label(34, "#FFFFFF", "bold", text="Take a breath").pack(pady=(px(44), 0))
        self.status = tk.StringVar(value="Preparing first-time setup…")
        label(16, self.SOFT, textvariable=self.status).pack(pady=(px(8), 0))
        self.picture = tk.Label(root, bg=self.BACKGROUND, bd=0, highlightthickness=0)
        self.picture.pack(pady=(px(10), 0))
        self.cue = tk.StringVar(value="Breathe in")
        label(20, "#FFFFFF", textvariable=self.cue).pack(pady=(px(4), 0))
        label(13, self.SOFT, text="Questline opens by itself when it's ready.").pack(
            side="bottom", pady=(0, px(28))
        )

        try:
            self.archive = zipfile.ZipFile(LOADING_FRAMES)
            self.names = sorted(n for n in self.archive.namelist() if n.startswith(f"{size}/"))
        except (OSError, zipfile.BadZipFile) as exc:
            log_message("WARN", f"Loading picture not available: {exc!r}")

        _center_window(root, px(520), px(560))
        if _animations_on():
            self._tick()
        else:
            self.cue.set("")
            self._show(len(self.names) - 1)

    def _show(self, index: int) -> None:
        if not self.names or index == self.shown or self.archive is None:
            return
        try:
            if index not in self.frames:
                data = base64.b64encode(self.archive.read(self.names[index]))
                self.frames[index] = tk.PhotoImage(master=self.root, data=data)
            self.picture.configure(image=self.frames[index])
            self.shown = index
        except (OSError, KeyError, zipfile.BadZipFile, tk.TclError) as exc:
            log_message("WARN", f"Loading picture stopped: {exc!r}")
            self.names = []

    def _tick(self) -> None:
        breath, along = divmod((time.monotonic() - self.started) / self.BREATH_SECONDS, 1)
        breathing_in = int(breath) % 2 == 0
        eased = along * along * (3 - 2 * along)
        self._show(round((eased if breathing_in else 1 - eased) * (len(self.names) - 1)))
        cue = "Breathe in" if breathing_in else "Breathe out"
        if self.cue.get() != cue:
            self.cue.set(cue)
        self.timer = self.root.after(33, self._tick)

    def close(self) -> None:
        if self.timer is not None:
            self.root.after_cancel(self.timer)
            self.timer = None
        if self.archive is not None:
            self.archive.close()
            self.archive = None
        self.root.destroy()


def preview_loading_screen(seconds: int = 16) -> None:
    """Show the loading screen on its own, without installing or building anything."""
    if tk is None:
        return
    with _sharp_window():
        root = tk.Tk()
        screen = LoadingScreen(root)
        screen.status.set("Building Questline for desktop use…")
        root.protocol("WM_DELETE_WINDOW", screen.close)
        root.after(seconds * 1000, screen.close)
        root.mainloop()


def run_first_time_setup(node_path: Path) -> bool:
    do_install = needs_install()
    do_build = do_install or needs_build()
    if not do_install and not do_build:
        return True

    npm_cmd = find_npm_command(node_path)
    if npm_cmd is None:
        show_error(
            "Questline Setup Error",
            "npm was not found next to Node.js. Please reinstall Node.js 22 or newer from nodejs.org.",
        )
        return False

    env = _build_env(node_path, production_server=False)
    result: dict[str, object] = {"ok": False, "title": "", "message": "", "detail": ""}

    if tk is None:
        # Fallback if tkinter is unavailable
        if do_install:
            code, out = _run_hidden_command([*npm_cmd, "install", "--legacy-peer-deps"], env)
            if code != 0:
                log_message("ERROR", f"npm install failed:\n{out}")
                return False
        if do_build:
            code, out = _run_hidden_command([*npm_cmd, "run", "build"], env)
            if code != 0:
                log_message("ERROR", f"npm run build failed:\n{out}")
                return False
        return True

    with _sharp_window():
        _run_setup_window(npm_cmd, env, do_install, do_build, result)

    if not result["ok"]:
        show_error(
            str(result["title"]),
            str(result["message"]),
            str(result["detail"]),
        )
        return False
    return True


def _run_setup_window(
    npm_cmd: list[str],
    env: dict[str, str],
    do_install: bool,
    do_build: bool,
    result: dict[str, object],
) -> None:
    root = tk.Tk()
    root.protocol("WM_DELETE_WINDOW", lambda: None)
    try:
        root.attributes("-topmost", True)
    except tk.TclError:
        pass
    screen = LoadingScreen(root)

    def set_status(text: str) -> None:
        try:
            root.after(0, screen.status.set, text)
        except tk.TclError:
            pass

    def finish() -> None:
        try:
            screen.close()
        except tk.TclError:
            pass

    def worker() -> None:
        try:
            if do_install:
                set_status("Installing app packages (this only happens once)…")
                code, out = _run_hidden_command(
                    [*npm_cmd, "install", "--legacy-peer-deps"], env
                )
                if code != 0:
                    result.update(
                        {
                            "title": "Questline Setup Failed",
                            "message": (
                                "Questline could not finish installing its required packages. "
                                "Check your internet connection and see questline.log for details."
                            ),
                            "detail": out[-4000:],
                        }
                    )
                    return

            if do_build:
                set_status("Building Questline for desktop use…")
                code, out = _run_hidden_command([*npm_cmd, "run", "build"], env)
                if code != 0:
                    result.update(
                        {
                            "title": "Questline Build Failed",
                            "message": (
                                "Questline could not finish building the app. "
                                "Please see questline.log for details."
                            ),
                            "detail": out[-4000:],
                        }
                    )
                    return

            result["ok"] = True
        except Exception as exc:  # pragma: no cover
            result.update(
                {
                    "title": "Questline Setup Failed",
                    "message": "An unexpected error occurred during setup. See questline.log for details.",
                    "detail": repr(exc),
                }
            )
        finally:
            try:
                root.after(0, finish)
            except tk.TclError:
                pass

    threading.Thread(target=worker, daemon=True).start()
    root.mainloop()


def is_port_in_use(host: str = HOST, port: int = PORT) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.6):
            return True
    except OSError:
        return False


def probe_http(timeout: float = 2.0) -> tuple[bool, bool]:
    """Return (responded, looks_like_questline)."""
    try:
        req = urllib.request.Request(PROBE_URL, headers={"User-Agent": "Questline-Launcher"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(65536).decode("utf-8", errors="ignore")
            is_questline = resp.status < 500 and "questline" in body.lower()
            return True, is_questline
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read(16384).decode("utf-8", errors="ignore")
        except Exception:
            body = ""
        return True, "questline" in body.lower()
    except Exception:
        return False, False


def _drain_stream(stream, buf: collections.deque[str]) -> None:
    try:
        for line in iter(stream.readline, ""):
            if line:
                buf.append(_redact(line.rstrip()))
    except Exception:
        pass
    finally:
        try:
            stream.close()
        except Exception:
            pass


def start_server(node_path: Path) -> tuple[subprocess.Popen[str], collections.deque[str]]:
    env = _build_env(node_path, production_server=True)
    log_buf: collections.deque[str] = collections.deque(maxlen=200)
    cmd = [str(node_path), "--import", "tsx", "server.ts"]

    proc = subprocess.Popen(
        cmd,
        cwd=str(PROJECT_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        stdin=subprocess.DEVNULL,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=CREATE_NO_WINDOW | CREATE_NEW_PROCESS_GROUP,
        startupinfo=_hidden_startupinfo(),
    )

    if proc.stdout is not None:
        threading.Thread(target=_drain_stream, args=(proc.stdout, log_buf), daemon=True).start()
    if proc.stderr is not None:
        threading.Thread(target=_drain_stream, args=(proc.stderr, log_buf), daemon=True).start()

    return proc, log_buf


def wait_for_server(proc: subprocess.Popen[str], timeout_seconds: int = STARTUP_TIMEOUT_SECONDS) -> bool:
    deadline = time.monotonic() + timeout_seconds
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            return False
        responded, _ = probe_http(timeout=1.5)
        if responded:
            return True
        time.sleep(0.35)
    return False


def stop_server(proc: subprocess.Popen[str] | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    try:
        if IS_WINDOWS:
            subprocess.run(
                ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                capture_output=True,
                stdin=subprocess.DEVNULL,
                timeout=10,
                creationflags=CREATE_NO_WINDOW,
                startupinfo=_hidden_startupinfo(),
            )
        else:
            proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
    except Exception as exc:
        log_message("WARN", f"Failed to stop server cleanly: {exc!r}")


def find_browser() -> Path | None:
    edge_candidates: list[Path] = []
    which_edge = shutil.which("msedge.exe" if IS_WINDOWS else "msedge")
    if which_edge:
        edge_candidates.append(Path(which_edge))
    if IS_WINDOWS:
        for env_key in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            base = os.environ.get(env_key)
            if base:
                edge_candidates.append(Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe")

    for candidate in edge_candidates:
        if candidate.is_file():
            return candidate

    chrome_candidates: list[Path] = []
    which_chrome = shutil.which("chrome.exe" if IS_WINDOWS else "chrome")
    if which_chrome:
        chrome_candidates.append(Path(which_chrome))
    if IS_WINDOWS:
        for env_key in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
            base = os.environ.get(env_key)
            if base:
                chrome_candidates.append(Path(base) / "Google" / "Chrome" / "Application" / "chrome.exe")

    for candidate in chrome_candidates:
        if candidate.is_file():
            return candidate

    return None


def launch_app_window(browser_path: Path) -> subprocess.Popen[bytes]:
    profile_dir = _data_dir()
    cmd = [
        str(browser_path),
        f"--app={LOCAL_URL}",
        f"--user-data-dir={profile_dir}",
        "--no-first-run",
        "--no-default-browser-check",
    ]
    return subprocess.Popen(
        cmd,
        cwd=str(PROJECT_DIR),
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def convert_png_to_ico(png_path: Path, ico_path: Path) -> Path:
    """Wrap a PNG image in a valid Windows ICO container using only stdlib."""
    data = png_path.read_bytes()
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"{png_path.name} is not a valid PNG image.")

    width, height = struct.unpack(">II", data[16:24])
    w_byte = 0 if width >= 256 else width
    h_byte = 0 if height >= 256 else height

    # ICONDIR (6 bytes) + ICONDIRENTRY (16 bytes) + raw PNG bytes (supported on Windows Vista+)
    header = struct.pack("<HHH", 0, 1, 1)
    entry = struct.pack("<BBBBHHII", w_byte, h_byte, 0, 0, 1, 32, len(data), 22)
    ico_path.parent.mkdir(parents=True, exist_ok=True)
    ico_path.write_bytes(header + entry + data)
    return ico_path


def find_pythonw() -> Path:
    exe = Path(sys.executable)
    if IS_WINDOWS and exe.name.lower() == "python.exe":
        candidate = exe.with_name("pythonw.exe")
        if candidate.is_file():
            return candidate
    return exe


def create_desktop_shortcut() -> None:
    if not IS_WINDOWS:
        show_error(
            "Questline Shortcut",
            "Desktop shortcut creation is only supported on Windows 10 and 11.",
        )
        return

    if not ICON_PNG.is_file():
        show_error(
            "Questline Shortcut Error",
            "Could not find public/pwa-192x192.png to build the desktop icon.",
        )
        return

    try:
        ico_path = convert_png_to_ico(ICON_PNG, _data_dir() / "questline.ico")
    except Exception as exc:
        show_error(
            "Questline Shortcut Error",
            "Could not convert the Questline icon into a Windows .ico file.",
            repr(exc),
        )
        return

    pythonw_path = find_pythonw()
    script_path = Path(__file__).resolve()

    ps_script = (
        "$ErrorActionPreference = 'Stop'; "
        "$desktop = [Environment]::GetFolderPath('Desktop'); "
        "$linkPath = Join-Path $desktop 'Questline.lnk'; "
        "$ws = New-Object -ComObject WScript.Shell; "
        "$shortcut = $ws.CreateShortcut($linkPath); "
        "$shortcut.TargetPath = $env:QL_TARGET; "
        "$shortcut.Arguments = '\"' + $env:QL_SCRIPT + '\"'; "
        "$shortcut.WorkingDirectory = $env:QL_CWD; "
        "$shortcut.IconLocation = $env:QL_ICON + ',0'; "
        "$shortcut.Description = 'Launch Questline desktop app'; "
        "$shortcut.Save(); "
        "Write-Output $linkPath"
    )

    env = os.environ.copy()
    env["QL_TARGET"] = str(pythonw_path)
    env["QL_SCRIPT"] = str(script_path)
    env["QL_CWD"] = str(PROJECT_DIR)
    env["QL_ICON"] = str(ico_path)

    powershell = shutil.which("powershell.exe") or "powershell.exe"
    proc = subprocess.run(
        [powershell, "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ps_script],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
        stdin=subprocess.DEVNULL,
        creationflags=CREATE_NO_WINDOW,
        startupinfo=_hidden_startupinfo(),
    )

    if proc.returncode != 0:
        detail = _redact("\n".join(part for part in (proc.stdout, proc.stderr) if part).strip())
        show_error(
            "Questline Shortcut Error",
            "Windows could not create the Desktop shortcut. See questline.log for details.",
            detail,
        )
        return

    created = (proc.stdout or "").strip() or "Desktop\\Questline.lnk"
    show_info("Questline Shortcut Created", f"Shortcut added to your desktop:\n{created}")


def main() -> int:
    if "--shortcut" in sys.argv[1:]:
        create_desktop_shortcut()
        return 0
    if "--preview-loading" in sys.argv[1:]:
        preview_loading_screen()
        return 0

    try:
        node_path, node_version, node_major = find_node()
        if node_path is None or node_major < MIN_NODE_MAJOR:
            show_node_missing_dialog(node_version)
            return 1

        browser_path = find_browser()
        if browser_path is None:
            show_error(
                "Browser Not Found",
                "Questline needs Microsoft Edge or Google Chrome to open its desktop window. "
                "Please install one of them and try again.",
            )
            return 1

        # Check if port 3000 is already occupied before trying to start the server.
        if is_port_in_use():
            _, is_questline = probe_http(timeout=2.0)
            if is_questline:
                launch_app_window(browser_path)
                return 0
            show_error(
                "Port 3000 Already in Use",
                "Another program on your computer is already using port 3000. "
                "Please close that program and try opening Questline again.",
            )
            return 1

        if not run_first_time_setup(node_path):
            return 1

        server_proc: subprocess.Popen[str] | None = None
        try:
            server_proc, log_buf = start_server(node_path)
            ready = wait_for_server(server_proc, STARTUP_TIMEOUT_SECONDS)
            if not ready:
                tail = "\n".join(log_buf)
                stop_server(server_proc)
                if server_proc.poll() is not None:
                    show_error(
                        "Questline Could Not Start",
                        "The Questline server stopped unexpectedly while starting up. "
                        "Check your .env file and see questline.log for details.",
                        tail,
                    )
                else:
                    show_error(
                        "Questline Timed Out",
                        "Questline did not respond within 60 seconds. "
                        "Please see questline.log for details and try again.",
                        tail,
                    )
                return 1

            browser_proc = launch_app_window(browser_path)
            # Keep the background server alive until the user closes the Questline window.
            browser_proc.wait()
            return 0
        finally:
            stop_server(server_proc)

    except Exception as exc:
        show_error(
            "Questline Error",
            "Questline ran into an unexpected problem. Please see questline.log for details.",
            repr(exc),
        )
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
