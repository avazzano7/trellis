import webview

from trellis.window_bridge import WindowBridge

INTERFACE_URL = "http://localhost:5173"


def open_window():
    webview.create_window("Trellis", INTERFACE_URL, js_api=WindowBridge(), width=1280, height=800)
    webview.start()


if __name__ == "__main__":
    open_window()