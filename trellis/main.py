import webview

PAGE = """
<body style="font-family: Segoe UI; padding: 40px">
  <h1>Trellis</h1>
  <p>Your Lead will live here.</p>
</body>
"""


def open_window():
    webview.create_window("Trellis", html=PAGE, width=1280, height=800)
    webview.start()


if __name__ == "__main__":
    open_window()