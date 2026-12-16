"""
NITA JARVIS — Cloud-connected Smart Security Monitor

Requires: pip install opencv-python requests customtkinter pillow
Telegram bot credentials stay on the backend relay; never add them to this file.
"""
import io
import json
import math
import os
import platform
import subprocess
import sys
import queue
import re
import threading
import time
import ctypes
import tkinter as tk
import webbrowser
from datetime import datetime
from pathlib import Path

import cv2
import requests
import customtkinter as ctk
from PIL import Image, ImageTk

try:
    import winsound
except ImportError:  # not on Windows
    winsound = None


if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

# -------------------- SETTINGS --------------------
ARM_DELAY_SECONDS = 20            # countdown after pressing Start monitoring
PHOTO_COUNT = 5
PHOTO_INTERVAL_SECONDS = 1.0
QUIET_SECONDS = 3.0               # minimum gap between two alerts
MOTION_MIN_AREA = 3000            # smallest moving blob (pixels) that counts as motion
LIGHT_CHANGE_FRACTION = 0.6       # if >60% of the frame "moves" it's a lighting change, ignore
WARMUP_FRAMES = 30                # frames the background model learns before detecting
MAX_QUEUED_PHOTOS = 50            # oldest photos are dropped beyond this (limits RAM use offline)
TELEGRAM_RETRY_START_SECONDS = 5
TELEGRAM_RETRY_MAX_SECONDS = 60
_SESSION_LOCK = threading.Lock()


def _session_file_path() -> Path:
    """Return a permanent user-writable path for session.json (PyInstaller-safe)."""
    base_dir = os.environ.get("LOCALAPPDATA")
    if not base_dir:
        if platform.system() == "Darwin":
            base_dir = os.path.join(os.path.expanduser("~"), "Library", "Application Support")
        else:
            base_dir = os.path.expanduser("~")
    return Path(base_dir) / "NITA-JARVIS" / "session.json"


def _load_session_data() -> dict:
    path = _session_file_path()
    with _SESSION_LOCK:
        if not path.is_file():
            return {}
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}


def _save_session_data(updates: dict) -> None:
    path = _session_file_path()
    with _SESSION_LOCK:
        current = {}
        if path.is_file():
            try:
                loaded = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    current = loaded
            except Exception:
                current = {}
        current.update(updates)
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = path.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(current, indent=2), encoding="utf-8")
        os.replace(tmp_path, path)
        if platform.system() != "Windows":
            try:
                os.chmod(path, 0o600)
            except Exception:
                pass


def _clear_session_fields(*keys: str, extra_updates: dict | None = None) -> None:
    path = _session_file_path()
    with _SESSION_LOCK:
        current = {}
        if path.is_file():
            try:
                loaded = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    current = loaded
            except Exception:
                current = {}
        for k in keys:
            current.pop(k, None)
        if extra_updates:
            current.update(extra_updates)
        if not current:
            try:
                if path.exists():
                    path.unlink()
            except Exception:
                pass
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = path.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(current, indent=2), encoding="utf-8")
        os.replace(tmp_path, path)


def _bundle_search_dirs():
    dirs = []
    meipass = getattr(sys, "_MEIPASS", None)
    if meipass:
        dirs.append(Path(meipass))
    if getattr(sys, "frozen", False):
        exe_dir = Path(sys.executable).resolve().parent
        dirs.append(exe_dir)
        dirs.append(exe_dir.parent / "Resources")
        dirs.append(exe_dir.parent / "Frameworks")
    dirs.append(Path(__file__).resolve().parent)
    dirs.append(Path.cwd())
    return dirs


def _resource_path(rel_path: str) -> Path:
    """Resolve bundled PyInstaller (_MEIPASS / macOS .app) or source-relative resource paths."""
    for base in _bundle_search_dirs():
        candidate = base / rel_path
        if candidate.exists():
            return candidate
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent)) / rel_path


def _load_env_file() -> None:
    """Populate os.environ from bundled or local .env files without overriding existing vars."""
    candidates = [d / ".env" for d in _bundle_search_dirs()]

    seen = set()
    for env_path in candidates:
        try:
            resolved = env_path.resolve()
        except Exception:
            resolved = env_path
        if resolved in seen or not env_path.is_file():
            continue
        seen.add(resolved)
        try:
            for raw_line in env_path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key:
                    os.environ.setdefault(key, val)
        except Exception:
            pass


_load_env_file()

SUPABASE_URL = (
    os.getenv("NITA_SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL") or ""
).strip()

SUPABASE_KEY = (
    os.getenv("NITA_SUPABASE_PUBLISHABLE_KEY")
    or os.getenv("VITE_SUPABASE_PUBLISHABLE_KEY")
    or ""
).strip()
# Windows: keep the system awake while monitoring (screen may still turn off).
ES_CONTINUOUS = 0x80000000
ES_SYSTEM_REQUIRED = 0x00000001

# -------------------- THEME (Synced with NITA-JARVIS Acid-Pop Web UI) --------------------
BG = "#000000"
SURFACE = "#161616"
PANEL = "#101012"
PANEL_ALT = "#1a1a20"
BORDER = "#2c2c34"
TEXT = "#faf3e0"
MUTED = "#a69d8c"
LIME = "#c1ff00"
PINK = "#ff16be"
BLUE = "#4461ff"
GREEN = "#00a65b"
RED = "#ff2c2c"

# Semantic aliases preserved for status transitions
CYAN = LIME
AMBER = PINK
VIOLET = PINK

# OpenCV uses BGR
BGR_LIME = (0, 255, 193)
BGR_PINK = (190, 22, 255)
BGR_GREEN = (91, 166, 0)
BGR_RED = (44, 44, 255)
BGR_CREAM = (224, 243, 250)

BGR_CYAN = BGR_LIME
BGR_AMBER = BGR_PINK

CURRENT_OS = platform.system()
DISPLAY_FONT = "Arial Black" if CURRENT_OS == "Windows" else "Helvetica Neue"
FONT = "Helvetica Neue" if CURRENT_OS == "Darwin" else "Segoe UI"
MONO = "Menlo" if CURRENT_OS == "Darwin" else "Consolas"


# -------------------- HELPERS --------------------
def timestamp():
    return datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S %Z (%z)")


def redact(text):
    """Remove anything that looks like a Telegram bot token from log text."""
    text = re.sub(r"bot\d+:[\w-]+", "bot***", str(text))
    return text


def encode_jpeg(frame):
    ok, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
    if not ok:
        return None
    return buffer.tobytes()


def beep(freq=1000, ms=150):
    def _run():
        try:
            if CURRENT_OS == "Windows" and winsound is not None:
                winsound.Beep(freq, ms)
            elif CURRENT_OS == "Darwin":
                sound = "/System/Library/Sounds/Glass.aiff" if freq >= 1200 else "/System/Library/Sounds/Tink.aiff"
                if os.path.exists(sound):
                    subprocess.run(["/usr/bin/afplay", sound], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=3)
        except Exception:
            pass
    threading.Thread(target=_run, daemon=True).start()


def put_text_outlined(img, text, org, scale, color, thickness=1):
    cv2.putText(img, text, org, cv2.FONT_HERSHEY_SIMPLEX, scale, (0, 0, 0), thickness + 3, cv2.LINE_AA)
    cv2.putText(img, text, org, cv2.FONT_HERSHEY_SIMPLEX, scale, color, thickness, cv2.LINE_AA)


def draw_hud(frame, armed, remaining, alert_active, preview=False):
    """Acid-Pop HUD overlay: corner brackets, status, timestamp, arming countdown, alert banner."""
    h, w = frame.shape[:2]
    color = BGR_GREEN if armed else (BGR_PINK if preview else BGR_LIME)
    inset, length = 16, 38
    for (cx, cy, dx, dy) in ((inset, inset, 1, 1), (w - inset, inset, -1, 1),
                             (inset, h - inset, 1, -1), (w - inset, h - inset, -1, -1)):
        cv2.line(frame, (cx, cy), (cx + dx * length, cy), color, 3, cv2.LINE_AA)
        cv2.line(frame, (cx, cy), (cx, cy + dy * length), color, 3, cv2.LINE_AA)

    status = "ARMED · LIVE" if armed else ("PREVIEW ONLY" if preview else "ARMING")
    put_text_outlined(frame, f"● {status}", (28, 54 if alert_active else 42), 0.72, color, 2)
    put_text_outlined(frame, "MARK-I SENTINEL", (max(28, w - 195), 42), 0.55, BGR_CREAM, 1)
    put_text_outlined(frame, datetime.now().strftime("%d %b %Y  %H:%M:%S"),
                      (28, h - 24), 0.55, BGR_CREAM, 1)

    if preview:
        put_text_outlined(frame, "Preview only - press ARM MY ROOM to arm.",
                          (28, 72), 0.5, BGR_CREAM, 1)

    if not armed and not preview:
        text = str(max(1, math.ceil(remaining)))
        (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_DUPLEX, 4.2, 6)
        put_text_outlined(frame, text, ((w - tw) // 2, (h + th) // 2), 4.2, BGR_LIME, 6)
        sub = "Leave the room - monitoring starts soon"
        (sw, _), _ = cv2.getTextSize(sub, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2)
        put_text_outlined(frame, sub, ((w - sw) // 2, (h + th) // 2 + 46), 0.7, BGR_CREAM, 2)

    if alert_active:
        cv2.rectangle(frame, (0, 0), (w, 42), BGR_RED, -1)
        label = "MOTION DETECTED"
        (lw, _), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.85, 2)
        cv2.putText(frame, label, ((w - lw) // 2, 29), cv2.FONT_HERSHEY_SIMPLEX, 0.85,
                    BGR_CREAM, 2, cv2.LINE_AA)


# -------------------- ROI SELECTOR (replaces cv2.selectROI) --------------------
class RoiSelector(ctk.CTkToplevel):
    MAX_W, MAX_H = 900, 600

    def __init__(self, parent, frame, on_done):
        super().__init__(parent)
        self.title("NITA JARVIS — Door Mapping")
        self.configure(fg_color=BG)
        self.resizable(False, False)
        self.on_done = on_done

        fh, fw = frame.shape[:2]
        self.scale = min(self.MAX_W / fw, self.MAX_H / fh, 1.0)
        self.dw, self.dh = int(fw * self.scale), int(fh * self.scale)
        rgb = cv2.cvtColor(cv2.resize(frame, (self.dw, self.dh)), cv2.COLOR_BGR2RGB)
        self.photo = ImageTk.PhotoImage(Image.fromarray(rgb))

        ctk.CTkLabel(
            self, text="DRAG A RECTANGLE AROUND THE DOORWAY",
            font=ctk.CTkFont(family=DISPLAY_FONT, size=16, weight="bold"), text_color=TEXT
        ).pack(pady=(16, 2))
        ctk.CTkLabel(
            self, text="Motion is only checked inside this box. Confirm when you're happy.",
            font=ctk.CTkFont(family=FONT, size=12), text_color=MUTED
        ).pack(pady=(0, 10))

        self.canvas = tk.Canvas(self, width=self.dw, height=self.dh, highlightthickness=2,
                                highlightbackground=LIME, bg="#000000", cursor="crosshair")
        self.canvas.pack(padx=18)
        self.canvas.create_image(0, 0, image=self.photo, anchor="nw")

        self.rect_id = None
        self.start = None
        self.box = None
        self.canvas.bind("<ButtonPress-1>", self._press)
        self.canvas.bind("<B1-Motion>", self._drag)
        self.canvas.bind("<ButtonRelease-1>", self._release)

        row = ctk.CTkFrame(self, fg_color="transparent")
        row.pack(pady=14)
        ctk.CTkButton(row, text="CONFIRM", width=130, corner_radius=20, fg_color=LIME,
                      hover_color="#a8e000", text_color="#000000",
                      font=ctk.CTkFont(family=FONT, weight="bold"),
                      command=self._confirm).pack(side="left", padx=6)
        ctk.CTkButton(row, text="Use full frame", width=130, corner_radius=20, fg_color=PANEL_ALT,
                      hover_color=BORDER, text_color=TEXT,
                      command=self._full_frame).pack(side="left", padx=6)
        ctk.CTkButton(row, text="Cancel", width=100, corner_radius=20, fg_color="transparent",
                      border_width=1, border_color=BORDER, hover_color=PANEL_ALT, text_color=MUTED,
                      command=self.destroy).pack(side="left", padx=6)

        self.transient(parent)
        self.after(200, self._focus)

    def _focus(self):
        try:
            if not self.winfo_exists():
                return
            self.lift()
            if CURRENT_OS == "Darwin":
                self.focus_set()
            else:
                self.focus_force()
                self.grab_set()
        except tk.TclError:
            pass

    def _clamp(self, x, y):
        return max(0, min(x, self.dw)), max(0, min(y, self.dh))

    def _press(self, event):
        self.start = self._clamp(event.x, event.y)
        if self.rect_id:
            self.canvas.delete(self.rect_id)
        self.rect_id = self.canvas.create_rectangle(*self.start, *self.start, outline=LIME, width=2, dash=(6, 3))

    def _drag(self, event):
        if self.start and self.rect_id:
            x, y = self._clamp(event.x, event.y)
            self.canvas.coords(self.rect_id, self.start[0], self.start[1], x, y)

    def _release(self, event):
        if not self.start:
            return
        x, y = self._clamp(event.x, event.y)
        x0, x1 = sorted((self.start[0], x))
        y0, y1 = sorted((self.start[1], y))
        self.box = (x0, y0, x1 - x0, y1 - y0) if (x1 - x0) >= 10 and (y1 - y0) >= 10 else None

    def _confirm(self):
        if not self.box:
            return
        x, y, w, h = self.box
        s = self.scale
        self.on_done((int(x / s), int(y / s), int(w / s), int(h / s)))
        self.destroy()

    def _full_frame(self):
        self.on_done(None)
        self.destroy()


# -------------------- MAIN APP --------------------
class NitaJarvisApp(ctk.CTk):
    def __init__(self):
        super().__init__()

        self.title("NITA JARVIS — Mark-I Hostel Sentinel")
        sw = max(800, self.winfo_screenwidth())
        sh = max(600, self.winfo_screenheight())
        win_w = min(1380, max(960, sw - 48))
        win_h = min(860, max(640, sh - 96))
        min_w = min(1160, max(820, sw - 80))
        min_h = min(740, max(560, sh - 120))
        self.geometry(f"{win_w}x{min(win_h, sh - 60)}")
        self.minsize(min_w, min_h)
        self.configure(fg_color=BG)
        if CURRENT_OS == "Windows":
            try:
                ico = _resource_path("nita-jarviis-icon.ico")
                if ico.is_file():
                    self.iconbitmap(str(ico))
            except Exception:
                pass
        else:
            try:
                png = _resource_path("Nita Jarvis Security Shield.png")
                if png.is_file():
                    self._icon_photo = tk.PhotoImage(file=str(png))
                    self.iconphoto(True, self._icon_photo)
            except Exception:
                pass
        ctk.set_appearance_mode("dark")
        ctk.set_default_color_theme("blue")

        self.shutdown_event = threading.Event()
        self.stop_camera_event = threading.Event()
        self.camera_thread = None

        self.latest_frame = None      # frame with overlays (for preview)
        self.latest_clean = None      # raw frame (for doorway selection)
        self.frame_counter = 0
        self._shown_counter = -1
        self.frame_lock = threading.Lock()
        self.roi = None
        self.roi_lock = threading.Lock()

        self.photo_queue = queue.Queue(maxsize=MAX_QUEUED_PHOTOS)
        self.ui_queue = queue.Queue()
        self.activity_lines = queue.Queue()

        self.supabase_access_token = ""
        self.supabase_refresh_token = ""
        self.supabase_user_email = ""
        self.supabase_authenticated = False
        self.telegram_linked = False
        self.auth_lock = threading.Lock()

        self.motion_events = 0
        self.last_motion_time = "—"

        # Arming timer state
        self.monitoring_active = False
        self.arm_deadline = None      # time.monotonic() value
        self._armed_ui = False
        self._last_beep_sec = None

        self.hostel_name = "RNT hostel"
        self.block_number = ""
        self.room_number = ""

        self.cards = {}
        self.badge_state = "offline"
        self._pulse_on = False
        self._preview_ctk_image = None
        self._preview_size = (0, 0)

        self.blank_image = ctk.CTkImage(Image.new("RGBA", (2, 2), (0, 0, 0, 0)), size=(2, 2))

        self._build_ui()
        self._set_card("camera", "Stopped", MUTED)
        self._set_card("motion", "Waiting", MUTED)
        self._set_card("telegram", "Not connected", MUTED)

        self.sender_thread = threading.Thread(target=self._telegram_sender_loop, daemon=True)
        self.sender_thread.start()

        self.after(50, self._drain_ui)
        self.after(33, self._refresh_preview)
        self.after(200, self._drain_activity)
        self.after(100, self._tick_countdown)
        self.after(500, self._pulse)
        self.protocol("WM_DELETE_WINDOW", self._on_close)
        if CURRENT_OS == "Darwin":
            try:
                self.createcommand("::tk::mac::Quit", self._on_close)
            except tk.TclError:
                pass
        self._log("Welcome to NITA Jarvis. Sign in once — your Cloud Sync session and Telegram link restore automatically.", "info")
        threading.Thread(target=self._restore_session_worker, daemon=True).start()

    # -------------------- thread-safe UI calls --------------------
    def _ui(self, fn):
        """Queue a function to run on the Tk main thread (safe from any thread)."""
        if not self.shutdown_event.is_set():
            self.ui_queue.put(fn)

    def _drain_ui(self):
        if self.shutdown_event.is_set():
            return
        while True:
            try:
                fn = self.ui_queue.get_nowait()
            except queue.Empty:
                break
            try:
                fn()
            except Exception as exc:
                self._log(f"UI error: {exc}", "err")
        self.after(50, self._drain_ui)

    # -------------------- UI ARCHITECTURE (Single-Screen Above-the-Fold Hero Hub) --------------------
    def _build_ui(self):
        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(2, weight=1)

        # ---------- 1. Top Hero Command Bar (#161616) ----------
        topbar = ctk.CTkFrame(self, height=78, corner_radius=0, fg_color=SURFACE)
        topbar.grid(row=0, column=0, sticky="ew")
        topbar.grid_columnconfigure(1, weight=1)
        topbar.grid_propagate(False)

        brand = ctk.CTkFrame(topbar, fg_color="transparent")
        brand.grid(row=0, column=0, sticky="w", padx=22, pady=12)
        mark = ctk.CTkFrame(brand, width=44, height=44, corner_radius=12, fg_color=BG,
                            border_width=2, border_color=LIME)
        mark.pack(side="left")
        mark.pack_propagate(False)
        ctk.CTkLabel(mark, text="◉", text_color=LIME,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=21, weight="bold")).place(relx=0.5, rely=0.5, anchor="center")

        brand_txt = ctk.CTkFrame(brand, fg_color="transparent")
        brand_txt.pack(side="left", padx=(12, 0))
        title_line = ctk.CTkFrame(brand_txt, fg_color="transparent")
        title_line.pack(anchor="w")
        ctk.CTkLabel(title_line, text="NITA ", text_color=TEXT,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=20, weight="bold")).pack(side="left")
        ctk.CTkLabel(title_line, text="JARVIS", text_color=LIME,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=20, weight="bold")).pack(side="left")
        ctk.CTkLabel(brand_txt, text="MARK-I HOSTEL SENTINEL  ·  COMMAND CENTER", text_color=MUTED,
                     font=ctk.CTkFont(family=MONO, size=9, weight="bold")).pack(anchor="w")

        # Center-Right Telemetry + #1 Hero Control: ARM MY ROOM
        right_bar = ctk.CTkFrame(topbar, fg_color="transparent")
        right_bar.grid(row=0, column=2, sticky="e", padx=22)

        status_stack = ctk.CTkFrame(right_bar, fg_color="transparent")
        status_stack.pack(side="left", padx=(0, 18))
        self.live_badge = ctk.CTkLabel(
            status_stack, text="● DISARMED · OFFLINE", text_color=MUTED,
            font=ctk.CTkFont(family=MONO, size=11, weight="bold")
        )
        self.live_badge.pack(anchor="e")
        self.clock_label = ctk.CTkLabel(
            status_stack, text="", text_color=TEXT,
            font=ctk.CTkFont(family=MONO, size=12, weight="bold")
        )
        self.clock_label.pack(anchor="e")
        self._update_clock()

        self.quick_arm_button = ctk.CTkButton(
            right_bar, text="⚡  ARM MY ROOM", width=210, height=48, corner_radius=24,
            fg_color=LIME, hover_color="#a8e000", text_color="#000000",
            text_color_disabled="#10291c",
            font=ctk.CTkFont(family=DISPLAY_FONT, size=15, weight="bold"),
            command=self.start_monitoring
        )
        self.quick_arm_button.pack(side="left")

        ctk.CTkFrame(self, height=1, fg_color=BORDER, corner_radius=0).grid(row=0, column=0, sticky="sew")

        # ---------- 2. Compact Telemetry & Hostel Location Strip ----------
        strip = ctk.CTkFrame(self, fg_color="transparent")
        strip.grid(row=1, column=0, sticky="ew", padx=22, pady=(10, 6))
        strip.grid_columnconfigure((0, 1, 2), weight=1)
        strip.grid_columnconfigure(3, weight=2)

        self._status_card(strip, 0, "camera", "CAMERA", "◉", "Stopped")
        self._status_card(strip, 1, "motion", "MOTION", "≋", "Waiting")
        self._status_card(strip, 2, "telegram", "TELEGRAM", "✈", "Not connected")

        # Compact inline Hostel Location bar (always accessible, never competes with hero controls)
        loc_bar = ctk.CTkFrame(strip, fg_color=SURFACE, corner_radius=14,
                               border_width=1, border_color=BORDER)
        loc_bar.grid(row=0, column=3, sticky="nsew", padx=(8, 0), pady=2)

        loc_top = ctk.CTkFrame(loc_bar, fg_color="transparent")
        loc_top.pack(fill="x", padx=10, pady=(7, 4))
        self.hostel_picker = ctk.CTkSegmentedButton(
            loc_top, values=["RNT hostel", "Aryabhatta hostel", "Gargi hostel"],
            selected_color=BLUE, selected_hover_color="#334ee6",
            unselected_color=BG, unselected_hover_color=PANEL_ALT,
            text_color=TEXT, fg_color=BG, height=28,
            font=ctk.CTkFont(family=FONT, size=11, weight="bold"),
            command=self._hostel_selection_changed
        )
        self.hostel_picker.set("RNT hostel")
        self.hostel_picker.pack(fill="x")

        loc_bot = ctk.CTkFrame(loc_bar, fg_color="transparent")
        loc_bot.pack(fill="x", padx=10, pady=(0, 7))
        entry_sm = dict(fg_color=BG, border_color=BORDER, text_color=TEXT,
                        placeholder_text_color=MUTED, corner_radius=8, height=28,
                        font=ctk.CTkFont(family=FONT, size=11))
        self.block_entry = ctk.CTkEntry(loc_bot, placeholder_text="Block", width=80, **entry_sm)
        self.block_entry.pack(side="left", padx=(0, 6))
        self.room_entry = ctk.CTkEntry(loc_bot, placeholder_text="Room", width=80, **entry_sm)
        self.room_entry.pack(side="left", padx=(0, 6))
        self.apply_location_button = ctk.CTkButton(
            loc_bot, text="APPLY", width=70, height=28, corner_radius=14,
            fg_color=PANEL_ALT, hover_color=LIME, text_color=LIME,
            border_width=1, border_color=LIME,
            font=ctk.CTkFont(family=MONO, size=10, weight="bold"),
            command=self._apply_location
        )
        self.apply_location_button.pack(side="left", padx=(0, 8))
        self.location_status = ctk.CTkLabel(
            loc_bot, text="RNT hostel · Block — · Room —",
            text_color=MUTED, font=ctk.CTkFont(family=MONO, size=10), anchor="w"
        )
        self.location_status.pack(side="left", fill="x", expand=True)

        # ---------- 3. Main Single-Screen Workspace (All 5 Core Controls Visible!) ----------
        workspace = ctk.CTkFrame(self, fg_color="transparent")
        workspace.grid(row=2, column=0, sticky="nsew", padx=22, pady=(4, 8))
        workspace.grid_columnconfigure(0, weight=13)
        workspace.grid_columnconfigure(1, weight=9)
        workspace.grid_rowconfigure(0, weight=1)

        # LEFT: Live Camera Feed + Prominent Controls #2 (Start/Stop Monitoring) & #3 (Door Mapping)
        camera_panel = ctk.CTkFrame(workspace, fg_color=SURFACE, corner_radius=20,
                                    border_width=2, border_color=BORDER)
        camera_panel.grid(row=0, column=0, sticky="nsew", padx=(0, 10))
        camera_panel.grid_columnconfigure(0, weight=1)
        camera_panel.grid_rowconfigure(2, weight=1)

        cam_hdr = ctk.CTkFrame(camera_panel, fg_color="transparent")
        cam_hdr.grid(row=0, column=0, sticky="ew", padx=18, pady=(12, 6))
        ctk.CTkLabel(cam_hdr, text="LIVE WEBCAM SENTINEL", text_color=TEXT,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=15, weight="bold")).pack(side="left")
        self.countdown_label = ctk.CTkLabel(cam_hdr, text="", text_color=LIME,
                                            font=ctk.CTkFont(family=MONO, size=13, weight="bold"))
        self.countdown_label.pack(side="right")

        self.arm_progress = ctk.CTkProgressBar(camera_panel, height=6, corner_radius=3,
                                               fg_color=BG, progress_color=LIME)
        self.arm_progress.set(0)
        self.arm_progress.grid(row=1, column=0, sticky="ew", padx=18, pady=(0, 8))
        self.arm_progress.grid_remove()

        self.preview_holder = ctk.CTkFrame(camera_panel, fg_color=BG, corner_radius=14,
                                           border_width=1, border_color=BORDER, width=480, height=280)
        self.preview_holder.grid(row=2, column=0, sticky="nsew", padx=16, pady=(0, 10))
        self.preview_label = ctk.CTkLabel(self.preview_holder, text="", fg_color="transparent",
                                          text_color=MUTED, font=ctk.CTkFont(family=FONT, size=14))
        self.preview_label.place(relx=0.5, rely=0.5, anchor="center")
        self._show_placeholder()

        # High-Visibility Primary Action Dock (#2 Start/Stop Monitoring + #3 Door Mapping)
        action_dock = ctk.CTkFrame(camera_panel, fg_color=BG, corner_radius=16,
                                   border_width=2, border_color=BORDER)
        action_dock.grid(row=3, column=0, sticky="ew", padx=16, pady=(0, 14))
        action_dock.grid_columnconfigure((0, 1, 2), weight=1)

        self.start_button = ctk.CTkButton(
            action_dock, text="▶  START MONITORING", height=48, corner_radius=24,
            fg_color=LIME, hover_color="#a8e000", text_color="#000000",
            text_color_disabled="#3a3a42",
            font=ctk.CTkFont(family=FONT, size=13, weight="bold"),
            command=self.start_monitoring
        )
        self.start_button.grid(row=0, column=0, sticky="ew", padx=(10, 5), pady=10)

        self.stop_button = ctk.CTkButton(
            action_dock, text="■  STOP MONITORING", height=48, corner_radius=24,
            fg_color=PANEL_ALT, hover_color=RED, text_color=RED,
            border_width=2, border_color=RED,
            text_color_disabled="#4a4a55",
            font=ctk.CTkFont(family=FONT, size=13, weight="bold"),
            command=self.stop_monitoring, state="disabled"
        )
        self.stop_button.grid(row=0, column=1, sticky="ew", padx=5, pady=10)

        self.roi_button = ctk.CTkButton(
            action_dock, text="⌖  DOOR MAPPING", height=48, corner_radius=24,
            fg_color=SURFACE, hover_color=PINK, text_color=TEXT,
            border_width=2, border_color=PINK,
            font=ctk.CTkFont(family=FONT, size=13, weight="bold"),
            command=self.select_doorway
        )
        self.roi_button.grid(row=0, column=2, sticky="ew", padx=(5, 10), pady=10)

        # RIGHT COLUMN: Top Priority Cards (#4 Account Login / Cloud Sync + #5 Telegram Linking) + Subordinate Log
        right_col = ctk.CTkFrame(workspace, fg_color="transparent")
        right_col.grid(row=0, column=1, sticky="nsew")
        right_col.grid_columnconfigure(0, weight=1)
        right_col.grid_rowconfigure(1, weight=1)

        cards_row = ctk.CTkFrame(right_col, fg_color="transparent")
        cards_row.grid(row=0, column=0, sticky="ew", pady=(0, 10))
        cards_row.grid_columnconfigure((0, 1), weight=1)

        # #4 ACCOUNT LOGIN / CLOUD SYNC CARD (Zero "Supabase" wording!)
        auth_card = ctk.CTkFrame(cards_row, fg_color=SURFACE, corner_radius=18,
                                 border_width=2, border_color=BLUE)
        auth_card.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
        ctk.CTkLabel(auth_card, text="⬡  CLOUD SYNC", text_color=BLUE,
                     font=ctk.CTkFont(family=MONO, size=10, weight="bold")).pack(anchor="w", padx=16, pady=(14, 2))
        ctk.CTkLabel(auth_card, text="ACCOUNT LOGIN", text_color=TEXT,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=16, weight="bold")).pack(anchor="w", padx=16)

        self.auth_status_label = ctk.CTkLabel(
            auth_card, text="● SIGNED OUT", text_color=MUTED,
            font=ctk.CTkFont(family=MONO, size=10, weight="bold")
        )
        self.auth_status_label.pack(anchor="w", padx=16, pady=(2, 10))

        self.email_entry = ctk.CTkEntry(
            auth_card, placeholder_text="Email address", height=36,
            fg_color=BG, border_color=BORDER, text_color=TEXT,
            placeholder_text_color=MUTED, corner_radius=10
        )
        self.email_entry.pack(fill="x", padx=16, pady=(0, 8))
        self.password_entry = ctk.CTkEntry(
            auth_card, placeholder_text="Password", show="●", height=36,
            fg_color=BG, border_color=BORDER, text_color=TEXT,
            placeholder_text_color=MUTED, corner_radius=10
        )
        self.password_entry.pack(fill="x", padx=16, pady=(0, 12))

        auth_actions = ctk.CTkFrame(auth_card, fg_color="transparent")
        auth_actions.pack(fill="x", padx=16, pady=(0, 16))
        auth_actions.grid_columnconfigure(0, weight=1)

        self.login_button = ctk.CTkButton(
            auth_actions, text="USER SIGN-IN", height=42, corner_radius=21,
            fg_color=BLUE, hover_color="#334ee6", text_color=TEXT,
            font=ctk.CTkFont(family=FONT, size=13, weight="bold"),
            command=self.handle_login
        )
        self.login_button.grid(row=0, column=0, sticky="ew", padx=(0, 6))

        self.logout_button = ctk.CTkButton(
            auth_actions, text="SIGN OUT", width=92, height=42, corner_radius=21,
            fg_color=BG, hover_color=RED, text_color=MUTED,
            border_width=1, border_color=BORDER, text_color_disabled="#4a4a55",
            font=ctk.CTkFont(family=MONO, size=10, weight="bold"),
            command=self.handle_sign_out, state="disabled"
        )
        self.logout_button.grid(row=0, column=1, sticky="e")

        # #5 TELEGRAM LINKING CARD
        tg_card = ctk.CTkFrame(cards_row, fg_color=SURFACE, corner_radius=18,
                               border_width=2, border_color=PINK)
        tg_card.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
        ctk.CTkLabel(tg_card, text="✈  ALERT BOT", text_color=PINK,
                     font=ctk.CTkFont(family=MONO, size=10, weight="bold")).pack(anchor="w", padx=16, pady=(14, 2))
        ctk.CTkLabel(tg_card, text="TELEGRAM LINKING", text_color=TEXT,
                     font=ctk.CTkFont(family=DISPLAY_FONT, size=16, weight="bold")).pack(anchor="w", padx=16)

        self.tg_status_pill = ctk.CTkLabel(
            tg_card, text="● NOT CONNECTED", text_color=MUTED,
            font=ctk.CTkFont(family=MONO, size=10, weight="bold")
        )
        self.tg_status_pill.pack(anchor="w", padx=16, pady=(2, 8))

        ctk.CTkLabel(
            tg_card,
            text="Sign in first, open your bot link, press Start in Telegram, then verify.",
            justify="left", wraplength=220, text_color=MUTED,
            font=ctk.CTkFont(family=FONT, size=11)
        ).pack(anchor="w", padx=16, pady=(0, 14))

        self.connect_button = ctk.CTkButton(
            tg_card, text="LINK TELEGRAM", height=42, corner_radius=21,
            fg_color=PINK, hover_color="#d90fa0", text_color=TEXT,
            font=ctk.CTkFont(family=FONT, size=13, weight="bold"),
            command=self.create_telegram_link
        )
        self.connect_button.pack(fill="x", padx=16, pady=(0, 8))

        tg_sub_row = ctk.CTkFrame(tg_card, fg_color="transparent")
        tg_sub_row.pack(fill="x", padx=16, pady=(0, 16))
        tg_sub_row.grid_columnconfigure(0, weight=1)

        self.status_button = ctk.CTkButton(
            tg_sub_row, text="CHECK STATUS", height=36, corner_radius=18,
            fg_color=BG, hover_color=PANEL_ALT, text_color=LIME,
            border_width=1, border_color=LIME,
            font=ctk.CTkFont(family=MONO, size=11, weight="bold"),
            command=self.check_telegram_link
        )
        self.status_button.grid(row=0, column=0, sticky="ew", padx=(0, 6))

        self.unlink_tg_button = ctk.CTkButton(
            tg_sub_row, text="UNLINK", width=78, height=36, corner_radius=18,
            fg_color=BG, hover_color=RED, text_color=MUTED,
            border_width=1, border_color=BORDER, text_color_disabled="#4a4a55",
            font=ctk.CTkFont(family=MONO, size=10, weight="bold"),
            command=self.unlink_telegram, state="disabled"
        )
        self.unlink_tg_button.grid(row=0, column=1, sticky="e")

        # Subordinate Activity Log (visually quieter than the 5 hero controls)
        log_panel = ctk.CTkFrame(right_col, fg_color=PANEL, corner_radius=16,
                                 border_width=1, border_color=BORDER)
        log_panel.grid(row=1, column=0, sticky="nsew")
        log_panel.grid_columnconfigure(0, weight=1)
        log_panel.grid_rowconfigure(2, weight=1)

        log_hdr = ctk.CTkFrame(log_panel, fg_color="transparent")
        log_hdr.grid(row=0, column=0, sticky="ew", padx=14, pady=(10, 2))
        ctk.CTkLabel(log_hdr, text="ACTIVITY LOG", text_color=MUTED,
                     font=ctk.CTkFont(family=MONO, size=11, weight="bold")).pack(side="left")
        ctk.CTkButton(log_hdr, text="CLEAR", width=56, height=22, corner_radius=11,
                      fg_color=BG, hover_color=PANEL_ALT, text_color=MUTED,
                      border_width=1, border_color=BORDER,
                      font=ctk.CTkFont(family=MONO, size=9, weight="bold"),
                      command=self._clear_log).pack(side="right")

        self.activity_summary = ctk.CTkLabel(
            log_panel, text="Motion events: 0  ·  Last event: —",
            text_color=LIME, font=ctk.CTkFont(family=MONO, size=10, weight="bold"), anchor="w"
        )
        self.activity_summary.grid(row=1, column=0, sticky="ew", padx=14, pady=(0, 6))

        self.activity_box = ctk.CTkTextbox(
            log_panel, fg_color=BG, text_color=TEXT, corner_radius=10,
            font=ctk.CTkFont(family=MONO, size=11), wrap="word", border_width=1, border_color=BORDER
        )
        self.activity_box.grid(row=2, column=0, sticky="nsew", padx=12, pady=(0, 12))
        for level, color in (("ok", LIME), ("warn", TEXT), ("err", RED),
                             ("alert", PINK), ("info", MUTED)):
            self.activity_box.tag_config(level, foreground=color)
        self.activity_box.configure(state="disabled")

        # ---------- 4. Footer Privacy Strip ----------
        footer = ctk.CTkFrame(self, fg_color="transparent")
        footer.grid(row=3, column=0, sticky="ew", padx=24, pady=(0, 8))
        footer.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(
            footer,
            text="PRIVACY: Local OpenCV processing only. Use this camera only where you have permission. Alerts require internet access.",
            text_color=MUTED, font=ctk.CTkFont(family=MONO, size=10)
        ).grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            footer,
            text=f"ARM DELAY: {ARM_DELAY_SECONDS}s  ·  5-SHOT BURST",
            text_color=MUTED, font=ctk.CTkFont(family=MONO, size=10, weight="bold")
        ).grid(row=0, column=1, sticky="e")

    def _status_card(self, parent, column, key, title, icon, initial):
        card = ctk.CTkFrame(parent, fg_color=SURFACE, corner_radius=14, border_width=1, border_color=BORDER)
        card.grid(row=0, column=column, sticky="nsew", padx=(0 if column == 0 else 6, 0), pady=2)
        bar = ctk.CTkFrame(card, width=4, corner_radius=2, fg_color=MUTED)
        bar.pack(side="left", fill="y", padx=(10, 0), pady=10)
        body = ctk.CTkFrame(card, fg_color="transparent")
        body.pack(side="left", fill="both", expand=True, padx=10, pady=8)
        ctk.CTkLabel(body, text=f"{icon}  {title}", text_color=MUTED,
                     font=ctk.CTkFont(family=MONO, size=9, weight="bold")).pack(anchor="w")
        value = ctk.CTkLabel(body, text=initial, text_color=TEXT,
                             font=ctk.CTkFont(family=FONT, size=14, weight="bold"))
        value.pack(anchor="w", pady=(1, 0))
        self.cards[key] = (value, bar, card)

    def _set_card(self, key, text, color):
        value, bar, card = self.cards[key]
        value.configure(text=text, text_color=color)
        bar.configure(fg_color=color)
        card.configure(border_color=color if color != MUTED else BORDER)

    def _set_badge(self, state):
        self.badge_state = state
        texts = {
            "offline": ("● DISARMED · OFFLINE", MUTED),
            "preview": ("● DOOR PREVIEW", PINK),
            "arming": ("● ARMING...", LIME),
            "armed": ("● ROOM ARMED · LIVE", GREEN),
        }
        text, color = texts[state]
        self.live_badge.configure(text=text, text_color=color)

    def _pulse(self):
        if self.shutdown_event.is_set():
            return
        self._pulse_on = not self._pulse_on
        if self.badge_state == "armed":
            self.live_badge.configure(text_color=GREEN if self._pulse_on else "#0b5231")
        elif self.badge_state == "arming":
            self.live_badge.configure(text_color=LIME if self._pulse_on else "#6f9200")
        self.after(500, self._pulse)

    def _show_placeholder(self):
        self._preview_ctk_image = None
        self._preview_size = (0, 0)
        self.preview_label.configure(
            image=self.blank_image,
            text=f"◉  OPTICAL SENSOR OFFLINE\n\nClick “ARM MY ROOM” or “START MONITORING” ({ARM_DELAY_SECONDS}s exit delay)\nor click “DOOR MAPPING” to frame your doorway."
        )

    # -------------------- location --------------------
    def _hostel_selection_changed(self, value):
        # The chosen hostel is applied when the user presses Apply.
        return

    def _apply_location(self):
        self.hostel_name = self.hostel_picker.get().strip() or "RNT hostel"
        self.block_number = self.block_entry.get().strip()
        self.room_number = self.room_entry.get().strip()
        block = self.block_number or "—"
        room = self.room_number or "—"
        self.location_status.configure(text=f"{self.hostel_name} · Blk {block} · Rm {room}")
        self._log(f"Alert location updated: {self.hostel_name}, Block {block}, Room {room}.", "ok")

    def _location_for_alert(self):
        block = self.block_number or "Not set"
        room = self.room_number or "Not set"
        return f"Hostel: {self.hostel_name}\nBlock: {block}\nRoom: {room}"

    # -------------------- logging / clock --------------------
    def _log(self, message, level="info"):
        line = f"[{datetime.now().strftime('%H:%M:%S')}] {redact(message)}"
        self.activity_lines.put((line, level))

    def _clear_log(self):
        self.activity_box.configure(state="normal")
        self.activity_box.delete("1.0", "end")
        self.activity_box.configure(state="disabled")

    def _drain_activity(self):
        if self.shutdown_event.is_set():
            return
        items = []
        while True:
            try:
                items.append(self.activity_lines.get_nowait())
            except queue.Empty:
                break
        if items:
            self.activity_box.configure(state="normal")
            for line, level in items:
                self.activity_box.insert("end", line + "\n", level)
            self.activity_box.see("end")
            self.activity_box.configure(state="disabled")
        self.after(200, self._drain_activity)

    def _update_clock(self):
        if self.shutdown_event.is_set():
            return
        self.clock_label.configure(text=datetime.now().strftime("%a %d %b  •  %I:%M:%S %p"))
        self.after(1000, self._update_clock)

    # -------------------- arming countdown --------------------
    def _tick_countdown(self):
        if self.shutdown_event.is_set():
            return
        if self.monitoring_active and self.arm_deadline is not None:
            remaining = self.arm_deadline - time.monotonic()
            if remaining > 0:
                secs = math.ceil(remaining)
                self.countdown_label.configure(text=f"ARMS IN {secs:02d}s", text_color=LIME)
                self.arm_progress.set(max(0.0, min(1.0, 1 - remaining / ARM_DELAY_SECONDS)))
                self._set_card("motion", f"Arming in {secs}s", LIME)
                self.quick_arm_button.configure(text=f"⏳  ARMING ({secs:02d}S)", fg_color=LIME)
                if self.badge_state != "arming":
                    self._set_badge("arming")
                if secs <= 3 and secs != self._last_beep_sec:
                    self._last_beep_sec = secs
                    beep(800, 90)
            elif not self._armed_ui:
                self._armed_ui = True
                self.arm_progress.grid_remove()
                self.countdown_label.configure(text="ARMED", text_color=GREEN)
                self.quick_arm_button.configure(text="●  ROOM ARMED", fg_color=GREEN)
                self._set_card("motion", "Armed — watching", GREEN)
                self._set_badge("armed")
                beep(1400, 250)
        self.after(100, self._tick_countdown)

    # -------------------- Cloud Sync authentication and Telegram linking --------------------
    def _auth_headers(self):
        with self.auth_lock:
            access = self.supabase_access_token
        return {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {access}",
                "Content-Type": "application/json"}

    def _restore_session_worker(self):
        if self.shutdown_event.is_set() or not SUPABASE_URL or not SUPABASE_KEY:
            return
        saved = _load_session_data()
        saved_access = (saved.get("access_token") or "").strip()
        saved_refresh = (saved.get("refresh_token") or "").strip()
        saved_email = (saved.get("email") or "").strip()
        explicitly_unlinked = bool(saved.get("telegram_unlinked"))

        if not saved_refresh and not saved_access:
            return

        self._ui(lambda: self.auth_status_label.configure(text="● RESTORING SESSION…", text_color=LIME))

        restored_access = ""
        restored_refresh = saved_refresh
        restored_email = saved_email

        try:
            if saved_refresh:
                response = requests.post(
                    f"{SUPABASE_URL}/auth/v1/token?grant_type=refresh_token",
                    headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
                    json={"refresh_token": saved_refresh},
                    timeout=15,
                )
                if response.ok:
                    data = response.json()
                    restored_access = data.get("access_token", "")
                    restored_refresh = data.get("refresh_token", saved_refresh)
                    user_info = data.get("user") if isinstance(data.get("user"), dict) else {}
                    restored_email = user_info.get("email") or restored_email
                elif response.status_code in (400, 401, 403):
                    _clear_session_fields("access_token", "refresh_token", "email", "telegram_linked")
                    self._ui(self._restore_expired_ui)
                    return
                else:
                    raise RuntimeError(f"HTTP {response.status_code}")
            elif saved_access:
                response = requests.get(
                    f"{SUPABASE_URL}/auth/v1/user",
                    headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {saved_access}"},
                    timeout=15,
                )
                if response.ok:
                    user_info = response.json()
                    restored_access = saved_access
                    restored_email = user_info.get("email") or restored_email
                elif response.status_code in (401, 403):
                    _clear_session_fields("access_token", "refresh_token", "email", "telegram_linked")
                    self._ui(self._restore_expired_ui)
                    return
                else:
                    raise RuntimeError(f"HTTP {response.status_code}")
        except Exception as exc:
            self._ui(lambda m=type(exc).__name__: self._restore_offline_ui(m))
            return

        if not restored_access:
            self._ui(self._restore_expired_ui)
            return

        with self.auth_lock:
            self.supabase_access_token = restored_access
            self.supabase_refresh_token = restored_refresh
            self.supabase_user_email = restored_email
            self.supabase_authenticated = True

        _save_session_data({
            "email": restored_email,
            "access_token": restored_access,
            "refresh_token": restored_refresh,
        })
        self._ui(lambda e=restored_email: self._restore_login_ui(e))

        if explicitly_unlinked:
            return

        # Automatically validate & reconnect saved Telegram link
        try:
            tg_resp = requests.post(
                f"{SUPABASE_URL}/functions/v1/telegram-link-status",
                headers=self._auth_headers(),
                json={},
                timeout=15,
            )
            if tg_resp.status_code == 401 and self.refresh_supabase_session():
                tg_resp = requests.post(
                    f"{SUPABASE_URL}/functions/v1/telegram-link-status",
                    headers=self._auth_headers(),
                    json={},
                    timeout=15,
                )
            if tg_resp.ok:
                linked = bool(tg_resp.json().get("linked"))
                _save_session_data({"telegram_linked": linked, "telegram_unlinked": False})
                self._ui(lambda v=linked: self._telegram_status_ui(v, restored=True))
        except Exception:
            if saved.get("telegram_linked"):
                self._ui(lambda: self._telegram_status_ui(True, restored=True))

    def _restore_login_ui(self, email):
        if email and not self.email_entry.get().strip():
            self.email_entry.insert(0, email)
        label = email or "Account active"
        self.login_button.configure(state="normal", text="CLOUD SYNCED ✓", fg_color=GREEN)
        self.logout_button.configure(state="normal", border_color=RED, text_color=RED)
        self.auth_status_label.configure(text=f"● SYNCED: {label}", text_color=GREEN)
        self._log(f"Cloud Sync session restored automatically ({label}).", "ok")

    def _restore_expired_ui(self):
        self.auth_status_label.configure(text="● SIGNED OUT", text_color=MUTED)
        self.login_button.configure(state="normal", text="USER SIGN-IN", fg_color=BLUE)
        self.logout_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
        self._log("Saved Cloud Sync session expired — please sign in again.", "warn")

    def _restore_offline_ui(self, err_name):
        self.auth_status_label.configure(text="● SIGNED OUT", text_color=MUTED)
        self._log(f"Could not auto-restore Cloud Sync session ({err_name}).", "warn")

    def handle_sign_out(self):
        if self.monitoring_active or self._camera_alive():
            self.stop_monitoring()
        with self.auth_lock:
            self.supabase_access_token = ""
            self.supabase_refresh_token = ""
            self.supabase_user_email = ""
            self.supabase_authenticated = False
            self.telegram_linked = False
        _clear_session_fields(
            "email", "access_token", "refresh_token",
            "telegram_linked", "telegram_unlinked", "telegram_bot_token", "telegram_chat_id",
        )
        self.password_entry.delete(0, "end")
        self.auth_status_label.configure(text="● SIGNED OUT", text_color=MUTED)
        self.login_button.configure(state="normal", text="USER SIGN-IN", fg_color=BLUE)
        self.logout_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
        self.tg_status_pill.configure(text="● NOT CONNECTED", text_color=MUTED)
        self.connect_button.configure(state="normal", text="LINK TELEGRAM")
        self.unlink_tg_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
        self._set_card("telegram", "Not connected", MUTED)
        self._log("Signed out and cleared saved Cloud Sync credentials.", "info")

    def unlink_telegram(self):
        self.telegram_linked = False
        _clear_session_fields(
            "telegram_linked", "telegram_bot_token", "telegram_chat_id",
            extra_updates={"telegram_unlinked": True},
        )
        self.tg_status_pill.configure(text="● NOT CONNECTED", text_color=MUTED)
        self.connect_button.configure(state="normal", text="LINK TELEGRAM")
        self.unlink_tg_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
        self._set_card("telegram", "Not linked", PINK)
        self._log("Telegram credentials cleared from this device. Click Link Telegram to reconnect.", "info")

    def handle_login(self):
        email = self.email_entry.get().strip()
        password = self.password_entry.get()
        if not SUPABASE_URL or not SUPABASE_KEY:
            self._log("Cloud Sync settings are missing. Check your environment configuration.", "err")
            return
        if not email or not password:
            self._log("Enter your email and password first.", "warn")
            return
        self.login_button.configure(state="disabled", text="SIGNING IN…")
        threading.Thread(target=self._login_worker, args=(email, password), daemon=True).start()

    def _login_worker(self, email, password):
        try:
            response = requests.post(f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
                headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
                json={"email": email, "password": password}, timeout=20)
            if not response.ok:
                raise RuntimeError(response.json().get("msg") or response.json().get("message") or f"Login failed (HTTP {response.status_code})")
            data = response.json()
            access = data["access_token"]
            refresh = data.get("refresh_token", "")
            with self.auth_lock:
                self.supabase_access_token = access
                self.supabase_refresh_token = refresh
                self.supabase_user_email = email
                self.supabase_authenticated = True
            _save_session_data({
                "email": email,
                "access_token": access,
                "refresh_token": refresh,
            })
            self._ui(lambda: self._login_success_ui(email))
            # Check whether this account already has Telegram linked
            saved = _load_session_data()
            if not saved.get("telegram_unlinked"):
                self._check_link_worker()
        except Exception as exc:
            msg = str(exc)
            self._ui(lambda m=msg: self._login_failed_ui(m))

    def _login_success_ui(self, email):
        self.login_button.configure(state="normal", text="CLOUD SYNCED ✓", fg_color=GREEN)
        self.logout_button.configure(state="normal", border_color=RED, text_color=RED)
        self.auth_status_label.configure(text=f"● SYNCED: {email}", text_color=GREEN)
        self._set_card("telegram", "Checking…", LIME)
        self._log(f"Signed in as {email}. Session saved for automatic sign-in.", "ok")

    def _login_failed_ui(self, message):
        self.login_button.configure(state="normal", text="USER SIGN-IN", fg_color=BLUE)
        self.logout_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
        self.auth_status_label.configure(text="● SIGN-IN FAILED", text_color=RED)
        self._log(f"Login failed: {message}", "err")

    def refresh_supabase_session(self):
        with self.auth_lock:
            refresh = self.supabase_refresh_token
            email = self.supabase_user_email
        if not refresh:
            return False
        try:
            response = requests.post(f"{SUPABASE_URL}/auth/v1/token?grant_type=refresh_token",
                headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
                json={"refresh_token": refresh}, timeout=20)
            if not response.ok:
                return False
            data = response.json()
            new_access = data["access_token"]
            new_refresh = data.get("refresh_token", refresh)
            with self.auth_lock:
                self.supabase_access_token = new_access
                self.supabase_refresh_token = new_refresh
            _save_session_data({
                "email": email,
                "access_token": new_access,
                "refresh_token": new_refresh,
            })
            return True
        except Exception:
            return False

    def create_telegram_link(self):
        if not self.supabase_authenticated:
            self._log("Please sign in to Account Login before linking Telegram.", "warn")
            return
        _save_session_data({"telegram_unlinked": False})
        self.connect_button.configure(state="disabled", text="CREATING LINK…")
        threading.Thread(target=self._create_link_worker, daemon=True).start()

    def _create_link_worker(self):
        try:
            response = requests.post(f"{SUPABASE_URL}/functions/v1/create-telegram-link",
                headers=self._auth_headers(), json={}, timeout=20)
            if response.status_code == 401 and self.refresh_supabase_session():
                response = requests.post(f"{SUPABASE_URL}/functions/v1/create-telegram-link",
                    headers=self._auth_headers(), json={}, timeout=20)
            if not response.ok:
                raise RuntimeError(f"Could not create Telegram link (HTTP {response.status_code}): {response.text[:250]}")
            data = response.json()
            link = data.get("bot_url") or data.get("telegram_url") or data.get("url")
            if not link:
                raise RuntimeError("The cloud relay did not return a bot link.")
            self._ui(lambda u=link: self._open_telegram_link(u))
        except Exception as exc:
            msg = str(exc)
            self._ui(lambda m=msg: self._telegram_action_failed(m))

    def _open_telegram_link(self, url):
        self.connect_button.configure(state="normal", text="OPEN BOT LINK AGAIN")
        webbrowser.open(url)
        self._log("Telegram link opened. Press Start in Telegram, then click Check Status.", "info")

    def check_telegram_link(self):
        if not self.supabase_authenticated:
            self._log("Please sign in first.", "warn")
            return
        self.status_button.configure(state="disabled", text="CHECKING…")
        threading.Thread(target=self._check_link_worker, daemon=True).start()

    def _check_link_worker(self):
        try:
            response = requests.post(f"{SUPABASE_URL}/functions/v1/telegram-link-status",
                headers=self._auth_headers(), json={}, timeout=20)
            if response.status_code == 401 and self.refresh_supabase_session():
                response = requests.post(f"{SUPABASE_URL}/functions/v1/telegram-link-status",
                    headers=self._auth_headers(), json={}, timeout=20)
            if not response.ok:
                raise RuntimeError(f"Status check failed (HTTP {response.status_code}).")
            linked = bool(response.json().get("linked"))
            _save_session_data({"telegram_linked": linked, "telegram_unlinked": False})
            self._ui(lambda value=linked: self._telegram_status_ui(value))
        except Exception as exc:
            msg = str(exc)
            self._ui(lambda m=msg: self._telegram_action_failed(m))

    def _telegram_status_ui(self, linked, restored=False):
        self.status_button.configure(state="normal", text="CHECK STATUS")
        self.telegram_linked = linked
        if linked:
            self.tg_status_pill.configure(text="● LINKED ✓", text_color=GREEN)
            self.unlink_tg_button.configure(state="normal", border_color=RED, text_color=RED)
            self._set_card("telegram", "Connected", GREEN)
            if restored:
                self._log("Telegram link restored automatically.", "ok")
            else:
                self._log("Telegram is linked. You can arm your room and start monitoring.", "ok")
        else:
            self.tg_status_pill.configure(text="● NOT LINKED", text_color=PINK)
            self.unlink_tg_button.configure(state="disabled", border_color=BORDER, text_color=MUTED)
            self._set_card("telegram", "Not linked", PINK)
            if not restored:
                self._log("Telegram is not linked yet. Click Link Telegram and press Start in the bot.", "warn")

    def _telegram_action_failed(self, message):
        self.connect_button.configure(state="normal", text="LINK TELEGRAM")
        self.status_button.configure(state="normal", text="CHECK STATUS")
        self._log(f"Telegram setup error: {message}", "err")

    def _enqueue_photo(self, item):
        try:
            self.photo_queue.put_nowait(item)
        except queue.Full:
            try:
                self.photo_queue.get_nowait()   # drop the oldest photo
            except queue.Empty:
                pass
            try:
                self.photo_queue.put_nowait(item)
            except queue.Full:
                pass
            self._log("Upload queue full (offline?) — dropped the oldest photo.", "warn")

    def _telegram_sender_loop(self):
        session = requests.Session()
        while not self.shutdown_event.is_set():
            try:
                payload, caption = self.photo_queue.get(timeout=0.5)
            except queue.Empty:
                continue
            delay = TELEGRAM_RETRY_START_SECONDS
            while not self.shutdown_event.is_set():
                if not self.supabase_authenticated or not self.telegram_linked:
                    self.shutdown_event.wait(1)
                    continue
                try:
                    headers = self._auth_headers()
                    headers.pop("Content-Type", None)  # requests sets multipart boundary
                    files = {"photo": ("motion.jpg", io.BytesIO(payload), "image/jpeg")}
                    response = session.post(f"{SUPABASE_URL}/functions/v1/send-motion-alert",
                        headers=headers, data={"caption": caption}, files=files, timeout=35)
                    if response.status_code == 401 and self.refresh_supabase_session():
                        headers = self._auth_headers()
                        headers.pop("Content-Type", None)
                        files = {"photo": ("motion.jpg", io.BytesIO(payload), "image/jpeg")}
                        response = session.post(f"{SUPABASE_URL}/functions/v1/send-motion-alert",
                            headers=headers, data={"caption": caption}, files=files, timeout=35)
                    if response.ok:
                        self._ui(lambda: self._set_card("telegram", "Connected", GREEN))
                        self._log("Photo sent through secure Telegram relay.", "ok")
                        break
                    if response.status_code in (400, 403, 404):
                        self._log(f"Alert rejected (HTTP {response.status_code}); photo dropped: {response.text[:180]}", "err")
                        break
                    if response.status_code == 401:
                        self._log("Session expired. Please sign in again; queued photo is waiting.", "warn")
                        self.supabase_authenticated = False
                        self._ui(lambda: self.auth_status_label.configure(text="● SESSION EXPIRED", text_color=RED))
                        self._ui(lambda: self.login_button.configure(state="normal", text="USER SIGN-IN", fg_color=BLUE))
                        self.shutdown_event.wait(2)
                        continue
                    raise RuntimeError(f"Cloud Sync HTTP {response.status_code}: {response.text[:180]}")
                except Exception as exc:
                    self._ui(lambda: self._set_card("telegram", "Retrying…", PINK))
                    self._log(f"Photo upload failed; retrying in {delay}s. ({type(exc).__name__}: {exc})", "warn")
                    self.shutdown_event.wait(delay)
                    delay = min(delay * 2, TELEGRAM_RETRY_MAX_SECONDS)
        session.close()

    # -------------------- Camera / motion --------------------
    def _camera_alive(self):
        return self.camera_thread is not None and self.camera_thread.is_alive()

    def _start_camera(self):
        self.stop_camera_event.clear()
        self.camera_thread = threading.Thread(target=self._camera_loop, daemon=True)
        self.camera_thread.start()
        self.stop_button.configure(state="normal")

    def start_monitoring(self):
        if not self.supabase_authenticated:
            self._log("Sign in under Account Login before arming your room.", "warn")
            return
        if not self.telegram_linked:
            self._log("Link Telegram and check status before arming your room.", "warn")
            return
        alive = self._camera_alive()
        if alive and self.stop_camera_event.is_set():
            self._log("Camera is still stopping — try again in a moment.", "warn")
            return
        if alive and self.monitoring_active:
            return
        # If the camera is already open in preview (from Door Mapping), just arm it.
        self.monitoring_active = True
        self._armed_ui = False
        self._last_beep_sec = None
        self.arm_deadline = time.monotonic() + ARM_DELAY_SECONDS
        self.arm_progress.set(0)
        self.arm_progress.grid()
        self._set_card("camera", "Running" if alive else "Starting…", GREEN if alive else LIME)
        self._set_badge("arming")
        if not alive:
            self._start_camera()
        self.start_button.configure(state="disabled")
        self.quick_arm_button.configure(state="disabled", text="⏳  ARMING...")
        self.stop_button.configure(state="normal")
        self._log(f"Monitoring requested — arming in {ARM_DELAY_SECONDS}s. Leave the room now.", "warn")

    def stop_monitoring(self):
        self.stop_camera_event.set()
        self.stop_button.configure(state="disabled")
        # Start is re-enabled only once the camera thread has really finished.
        self._log("Stopping camera…", "info")

    def select_doorway(self):
        # Already have a selector open? Just bring it to the front.
        win = getattr(self, "roi_window", None)
        try:
            if win is not None and win.winfo_exists():
                win.lift()
                win.focus_force()
                return
        except tk.TclError:
            pass

        alive = self._camera_alive()
        if alive and self.stop_camera_event.is_set():
            self._log("Camera is still stopping — try again in a moment.", "warn")
            return
        if not alive:
            # Open the camera in preview mode only: no monitoring, no alerts.
            self.monitoring_active = False
            self.arm_deadline = None
            self._set_card("camera", "Starting…", PINK)
            self._set_badge("preview")
            self._start_camera()
            self._log("Opening the camera for Door Mapping (monitoring stays off).", "info")
        self._open_roi_when_ready()

    def _open_roi_when_ready(self, tries=0):
        if self.shutdown_event.is_set():
            return
        with self.frame_lock:
            frame = None if self.latest_clean is None else self.latest_clean.copy()
        if frame is not None:
            self.roi_window = RoiSelector(self, frame, self._set_roi)
            return
        if (not self._camera_alive() and tries > 3) or tries > 150:
            self._log("Could not get an image from the camera for Door Mapping.", "err")
            return
        self.after(100, lambda: self._open_roi_when_ready(tries + 1))

    def _set_roi(self, roi):
        with self.roi_lock:
            self.roi = roi
        if roi:
            self._log("Doorway zone saved. Motion detection now focuses on that rectangle.", "ok")
        else:
            self._log("Monitoring the full frame.", "info")

    @staticmethod
    def _new_subtractor():
        return cv2.createBackgroundSubtractorMOG2(history=300, varThreshold=40, detectShadows=False)

    @staticmethod
    def _open_camera():
        if CURRENT_OS == "Windows":
            candidates = [(0, cv2.CAP_DSHOW), (0, None), (1, cv2.CAP_DSHOW)]
        elif CURRENT_OS == "Darwin":
            candidates = [(0, cv2.CAP_AVFOUNDATION), (0, None), (1, cv2.CAP_AVFOUNDATION)]
        else:
            candidates = [(0, None), (1, None)]

        for index, backend in candidates:
            cam = None
            try:
                cam = cv2.VideoCapture(index) if backend is None else cv2.VideoCapture(index, backend)
                if cam is not None and cam.isOpened():
                    if CURRENT_OS == "Darwin":
                        time.sleep(0.15)
                        for _ in range(4):
                            cam.grab()
                    return cam
            except Exception:
                pass
            if cam is not None:
                try:
                    cam.release()
                except Exception:
                    pass
        return None

    def _camera_loop(self):
        camera = None
        keep_awake_enabled = False
        keep_awake_process = None
        failed = False
        try:
            camera = self._open_camera()
            if camera is None or not camera.isOpened():
                if CURRENT_OS == "Darwin":
                    self._log(
                        "Could not open the Mac camera. Allow access in System Settings → Privacy & Security → Camera and close other apps using it.",
                        "err",
                    )
                else:
                    self._log("Could not open the webcam. Check camera permissions and close other apps using it.", "err")
                failed = True
                return

            # Keep the computer awake while the monitor is running.
            try:
                if CURRENT_OS == "Windows":
                    ctypes.windll.kernel32.SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED)
                    keep_awake_enabled = True
                    self._log("Windows sleep prevention enabled while monitoring.", "info")
                elif CURRENT_OS == "Darwin":
                    keep_awake_process = subprocess.Popen(
                        ["/usr/bin/caffeinate", "-dimsu"],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
                    )
                    keep_awake_enabled = True
                    self._log("macOS sleep prevention enabled while monitoring.", "info")
            except Exception as exc:
                self._log(f"Keep-awake request unavailable: {exc}", "warn")

            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
            subtractor = self._new_subtractor()
            last_roi = None
            frames_seen = 0
            read_failures = 0
            was_armed = False
            last_event_time = 0.0
            alert_until = 0.0
            burst_remaining = 0
            next_burst_time = 0.0

            def _camera_ready():
                if self.monitoring_active:
                    self._set_card("camera", "Running", GREEN)
                else:
                    self._set_card("camera", "Preview", PINK)
                    self._set_badge("preview")
            self._ui(_camera_ready)
            self._log("Camera is running. The background model learns the empty room.", "ok")

            while not self.stop_camera_event.is_set():
                success, frame = camera.read()
                if not success or frame is None:
                    read_failures += 1
                    if read_failures >= 20:
                        self._log("Could not read a camera frame; stopping.", "err")
                        failed = True
                        break
                    time.sleep(0.05)
                    continue
                read_failures = 0

                frame = cv2.flip(frame, 1)
                display_frame = frame.copy()
                now = time.time()
                mono = time.monotonic()

                with self.roi_lock:
                    roi = self.roi
                if roi != last_roi:           # doorway changed: relearn the background
                    subtractor = self._new_subtractor()
                    frames_seen = 0
                    last_roi = roi

                fh, fw = frame.shape[:2]
                if roi:
                    x, y, w, h = roi
                    rx = max(0, min(x, fw - 1))
                    ry = max(0, min(y, fh - 1))
                    rw = max(1, min(w, fw - rx))
                    rh = max(1, min(h, fh - ry))
                    region = frame[ry:ry + rh, rx:rx + rw]
                    cv2.rectangle(display_frame, (rx, ry), (rx + rw, ry + rh), BGR_PINK, 2)
                else:
                    rx = ry = 0
                    region = frame

                mask = subtractor.apply(cv2.GaussianBlur(region, (5, 5), 0))
                mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
                mask = cv2.dilate(mask, kernel, iterations=2)
                frames_seen += 1

                armed = self.arm_deadline is not None and mono >= self.arm_deadline
                if armed and not was_armed:
                    was_armed = True
                    self._log("ARMED — monitoring is live.", "ok")

                contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                big = [c for c in contours if cv2.contourArea(c) >= MOTION_MIN_AREA]
                lighting_shift = cv2.countNonZero(mask) > LIGHT_CHANGE_FRACTION * mask.size

                motion = False
                if big and not lighting_shift and armed:
                    for c in big:
                        bx, by, bw, bh = cv2.boundingRect(c)
                        cv2.rectangle(display_frame, (rx + bx, ry + by), (rx + bx + bw, ry + by + bh),
                                      BGR_LIME, 2)
                    motion = frames_seen > WARMUP_FRAMES

                if motion and now - last_event_time >= QUIET_SECONDS and burst_remaining == 0:
                    last_event_time = now
                    alert_until = now + 2.0
                    burst_remaining = PHOTO_COUNT
                    next_burst_time = now
                    event_stamp = timestamp()
                    self.motion_events += 1
                    self.last_motion_time = event_stamp
                    count = self.motion_events
                    self._ui(lambda: self._set_card("motion", "MOTION DETECTED", RED))
                    self._ui(lambda c=count, s=event_stamp: self.activity_summary.configure(
                        text=f"Motion events: {c}  ·  Last event: {s}"))
                    self._log(f"Motion detected at {event_stamp}. Capturing {PHOTO_COUNT} photos.", "alert")

                # One photo per second for the burst, kept in RAM only.
                if burst_remaining > 0 and now >= next_burst_time:
                    payload = encode_jpeg(frame)
                    index = PHOTO_COUNT - burst_remaining + 1
                    if payload:
                        caption = (
                            f"NITA JARVIS — MOTION ALERT\n"
                            f"{self._location_for_alert()}\n"
                            f"Photo {index}/{PHOTO_COUNT}\n"
                            f"Time: {timestamp()}"
                        )
                        self._enqueue_photo((payload, caption))
                        self._log(f"Photo {index}/{PHOTO_COUNT} queued in RAM.", "info")
                    else:
                        self._log("Could not encode a motion photo.", "err")
                    burst_remaining -= 1
                    next_burst_time = now + PHOTO_INTERVAL_SECONDS
                    if burst_remaining == 0:
                        self._ui(lambda: self._set_card("motion", "Armed — watching", GREEN))

                remaining = (self.arm_deadline - mono) if self.arm_deadline is not None else 0
                draw_hud(display_frame, armed, remaining, now < alert_until or burst_remaining > 0,
                         preview=self.arm_deadline is None)

                with self.frame_lock:
                    self.latest_frame = display_frame
                    self.latest_clean = frame
                    self.frame_counter += 1

            self._log("Camera stopped.", "info")
        except Exception as exc:
            self._log(f"Camera error: {exc}", "err")
            failed = True
        finally:
            try:
                if camera is not None:
                    camera.release()
            except Exception:
                pass
            if keep_awake_enabled:
                try:
                    if CURRENT_OS == "Windows":
                        ctypes.windll.kernel32.SetThreadExecutionState(ES_CONTINUOUS)
                    elif CURRENT_OS == "Darwin" and keep_awake_process is not None:
                        keep_awake_process.terminate()
                        try:
                            keep_awake_process.wait(timeout=2)
                        except subprocess.TimeoutExpired:
                            keep_awake_process.kill()
                except Exception:
                    pass
            self._ui(lambda f=failed: self._camera_stopped_ui(f))

    def _camera_stopped_ui(self, failed=False):
        self.monitoring_active = False
        self.arm_deadline = None
        self._armed_ui = False
        with self.frame_lock:
            self.latest_frame = None
            self.latest_clean = None
        self.start_button.configure(state="normal")
        self.quick_arm_button.configure(state="normal", text="⚡  ARM MY ROOM", fg_color=LIME)
        self.stop_button.configure(state="disabled")
        self._set_card("camera", "Camera error" if failed else "Stopped", RED if failed else MUTED)
        self._set_card("motion", "Waiting", MUTED)
        self._set_badge("offline")
        self.arm_progress.grid_remove()
        self.countdown_label.configure(text="")
        self._show_placeholder()

    def _refresh_preview(self):
        if self.shutdown_event.is_set():
            return
        with self.frame_lock:
            frame = self.latest_frame
            counter = self.frame_counter
        if frame is not None and counter != self._shown_counter:
            self._shown_counter = counter
            try:
                if not self.preview_label.winfo_exists():
                    return
                if CURRENT_OS == "Darwin":
                    scaling = 1.0
                else:
                    try:
                        scaling = self._get_window_scaling()
                    except Exception:
                        scaling = 1.0
                # Size from the holder (not the label) so the preview can shrink again.
                avail_w = (self.preview_holder.winfo_width() - 8) / scaling
                avail_h = (self.preview_holder.winfo_height() - 8) / scaling
                if avail_w > 50 and avail_h > 50:
                    fh, fw = frame.shape[:2]
                    scale = min(avail_w / fw, avail_h / fh)
                    nw, nh = max(2, int(fw * scale)), max(2, int(fh * scale))
                    interp = cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR
                    small = cv2.resize(frame, (nw, nh), interpolation=interp)
                    image = Image.fromarray(cv2.cvtColor(small, cv2.COLOR_BGR2RGB))
                    if self._preview_ctk_image is not None and self._preview_size == (nw, nh):
                        self._preview_ctk_image.configure(light_image=image, dark_image=image)
                    else:
                        self._preview_ctk_image = ctk.CTkImage(
                            light_image=image, dark_image=image, size=(nw, nh)
                        )
                        self._preview_size = (nw, nh)
                        self.preview_label.configure(image=self._preview_ctk_image, text="")
                        self.preview_label.image = self._preview_ctk_image
            except Exception:
                pass
        delay_ms = 33 if self._camera_alive() else 150
        self.after(delay_ms, self._refresh_preview)

    def _on_close(self):
        self.shutdown_event.set()
        self.stop_camera_event.set()
        if self.camera_thread and self.camera_thread.is_alive():
            self.camera_thread.join(timeout=3)
        self.destroy()


if __name__ == "__main__":
    app = NitaJarvisApp()
    app.mainloop()
