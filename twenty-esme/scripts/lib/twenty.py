"""Client minimal pour l'API Twenty (REST, GraphQL, métadonnées).

- Lit TWENTY_URL / TWENTY_API_KEY dans twenty-esme/.env (jamais en dur).
- Respecte la limite de débit (offre Pro : 50 appels/minute) et réessaie sur 429.
- Mode TWENTY_KEY_VIA_PROXY=1 : la clé est injectée par le proxy de la session
  cloud (secret réseau) ; on envoie alors un jeton factice que le proxy remplace.
"""
from __future__ import annotations

import os
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]  # twenty-esme/
MIN_INTERVAL_S = 1.3  # ~46 appels/minute, sous la limite de l'offre Pro


def load_env(path: Path = ROOT / ".env") -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


class TwentyError(RuntimeError):
    pass


class Twenty:
    def __init__(self) -> None:
        load_env()
        self.base = (os.environ.get("TWENTY_URL") or "https://api.twenty.com").rstrip("/")
        key = os.environ.get("TWENTY_API_KEY", "")
        via_proxy = os.environ.get("TWENTY_KEY_VIA_PROXY", "0") == "1"
        if not key and not via_proxy:
            raise TwentyError(
                "TWENTY_API_KEY est vide dans twenty-esme/.env "
                "(ou mettre TWENTY_KEY_VIA_PROXY=1 si la clé est un secret réseau de la session)."
            )
        self.session = requests.Session()
        self.session.headers.update(
            {
                "Authorization": f"Bearer {key or 'injected-by-proxy'}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            }
        )
        self._last = 0.0

    # -- bas niveau ---------------------------------------------------------
    def _request(self, method: str, path: str, **kw) -> requests.Response:
        for attempt in range(5):
            wait = MIN_INTERVAL_S - (time.monotonic() - self._last)
            if wait > 0:
                time.sleep(wait)
            self._last = time.monotonic()
            resp = self.session.request(method, f"{self.base}{path}", timeout=60, **kw)
            if resp.status_code == 429:
                time.sleep(15 * (attempt + 1))
                continue
            return resp
        raise TwentyError(f"429 persistant sur {method} {path}")

    def get(self, path: str, params: dict | None = None, ok=(200,)) -> dict:
        resp = self._request("GET", path, params=params)
        if resp.status_code not in ok:
            raise TwentyError(f"GET {path} -> {resp.status_code}: {resp.text[:500]}")
        return resp.json() if resp.content else {}

    def _send(self, method: str, path: str, body: dict | None, ok=(200, 201)) -> dict:
        for _ in range(30):
            resp = self._request(method, path, json=body)
            # Après une création d'objet, Twenty finit des opérations de schéma en arrière-plan
            if resp.status_code >= 500 and "deferred schema operation" in resp.text:
                time.sleep(5)
                continue
            break
        if resp.status_code not in ok:
            raise TwentyError(f"{method} {path} -> {resp.status_code}: {resp.text[:800]}")
        return resp.json() if resp.content else {}

    def post(self, path: str, body: dict) -> dict:
        return self._send("POST", path, body)

    def patch(self, path: str, body: dict) -> dict:
        return self._send("PATCH", path, body)

    def delete(self, path: str) -> dict:
        return self._send("DELETE", path, None)

    def graphql(self, query: str, variables: dict | None = None, metadata: bool = False) -> dict:
        path = "/metadata" if metadata else "/graphql"
        resp = self._request("POST", path, json={"query": query, "variables": variables or {}})
        data = resp.json() if resp.content else {}
        if resp.status_code != 200 or data.get("errors"):
            raise TwentyError(f"GraphQL {path} -> {resp.status_code}: {str(data.get('errors') or resp.text)[:500]}")
        return data["data"]

    # -- lecture paginée (REST) --------------------------------------------
    def list_records(self, plural: str, limit: int = 60, max_pages: int = 50) -> list[dict]:
        out: list[dict] = []
        cursor = None
        for _ in range(max_pages):
            params = {"limit": limit}
            if cursor:
                params["starting_after"] = cursor
            data = self.get(f"/rest/{plural}", params=params)
            payload = data.get("data", {})
            items = payload.get(plural, []) if isinstance(payload, dict) else []
            out.extend(items)
            page = data.get("pageInfo", {})
            if not page.get("hasNextPage") or not items:
                break
            cursor = page.get("endCursor")
        return out
