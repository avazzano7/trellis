import webview

from trellis.window_bridge import WindowBridge

INTERFACE_URL = "http://localhost:5173"


def open_window():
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
    window.events.closing += bridge.stop_work
    webview.start()


if __name__ == "__main__":
    open_window()
