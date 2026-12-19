"""Embed the media configured in film.js into a portable viewing page."""
import base64
import json
import mimetypes
import re
from pathlib import Path

root = Path(__file__).resolve().parent
script = (root / "film.js").read_text(encoding="utf-8")
match = re.search(r"const MEDIA = (\{[\s\S]*?\});", script)
if not match:
    raise ValueError("Не найдена конфигурация MEDIA в film.js")
config = json.loads(match.group(1))
media = {}
for name in [config["audioSrc"], *config["photoSrcs"]]:
    path = (root / name).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError(f"Не найден файл проекта {name}")
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    media[name] = f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")

html = (root / "index.html").read_text(encoding="utf-8")
embedded = json.dumps(media, ensure_ascii=True, separators=(",", ":"))
html = html.replace(
    '<script src="film.js"></script>',
    f"<script>window.EMBEDDED_MEDIA={embedded};</script>\n<script>{script}</script>",
)
(root / "Sonya_Anton.html").write_text(html, encoding="utf-8")
