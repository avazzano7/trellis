import sys
from pathlib import Path

import webview

from trellis.window_bridge import WindowBridge

INTERFACE_URL = "http://localhost:5173"
WINDOW_ICON = Path(__file__).parent / "trellis_icon.ico"


def open_window():
    use_own_taskbar_icon()
    bridge = WindowBridge()
    window = webview.create_window(
        "Trellis",
        INTERFACE_URL,
        js_api=bridge,
        width=1280,
        height=800,
        background_color="#121312",
        text_select=True,
    )
    window.events.closing += bridge.close
    webview.start(icon=str(WINDOW_ICON))


def use_own_taskbar_icon():
    # Without its own name, Windows would show Trellis with Python's icon.
    if sys.platform == "win32":
        import ctypes

        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("Trellis")


if __name__ == "__main__":
    open_window()
