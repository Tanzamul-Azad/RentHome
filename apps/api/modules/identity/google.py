"""Sign-in with Google: OpenID Connect's authorization-code flow, run on the server.

The browser goes to Google and comes back with a one-time code; this server swaps the code for an
ID token over its own connection to Google. The client secret never reaches the browser. Three
values kept in the visitor's session tie the answer to the question: `state` (the same browser),
`nonce` (the same sign-in) and the PKCE verifier (the same code).
"""

import base64
import hashlib
import hmac
import json
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, TypedDict
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings

AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105 (an address, not a password)
ISSUERS = ("https://accounts.google.com", "accounts.google.com")
CALLBACK_PATH = "/api/v1/auth/social/google/callback"
# How long someone may take on Google's pages.
FLOW_TTL = timedelta(minutes=15)
TIMEOUT_SECONDS = 8


class GoogleError(Exception):
    """Google could not vouch for this sign-in. The message is for the log only."""


class Flow(TypedDict):
    """One sign-in on its way, kept in the visitor's session until Google sends them back."""

    state: str
    nonce: str
    verifier: str
    started: float
    lang: str
    next: str


@dataclass(frozen=True)
class GooglePerson:
    # Google's own id for the person; it stays the same when their email changes.
    subject: str
    # Set only when Google runs the mailbox, so nobody can claim someone else's address.
    email: str | None
    first_name: str


def available() -> bool:
    return bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)


def callback_url() -> str:
    return f"{str(settings.SITE_URL).rstrip('/')}{CALLBACK_PATH}"


def begin(lang: str, next_path: str, now: datetime) -> tuple[str, Flow]:
    """Google's address to send the browser to, and what to remember until it comes back."""
    flow = Flow(
        state=secrets.token_urlsafe(32),
        nonce=secrets.token_urlsafe(32),
        verifier=secrets.token_urlsafe(64),
        started=now.timestamp(),
        lang=lang,
        next=next_path,
    )
    challenge = hashlib.sha256(flow["verifier"].encode()).digest()
    query = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": callback_url(),
        "response_type": "code",
        "scope": "openid email profile",
        "state": flow["state"],
        "nonce": flow["nonce"],
        "code_challenge": base64.urlsafe_b64encode(challenge).rstrip(b"=").decode(),
        "code_challenge_method": "S256",
        "hl": lang,
        # People share phones here: always let them choose which Google account.
        "prompt": "select_account",
    }
    return f"{AUTHORIZE_URL}?{urlencode(query)}", flow


def finish(flow: Flow, state: str, code: str, now: datetime) -> GooglePerson:
    """Who came back from Google. Raises GoogleError unless every check passes."""
    if not hmac.compare_digest(flow["state"].encode(), state.encode()):
        raise GoogleError("The state is not the one this browser started with.")
    if now.timestamp() - flow["started"] > FLOW_TTL.total_seconds():
        raise GoogleError("The sign-in took too long.")
    if not code:
        raise GoogleError("Google sent no code.")
    answer = _exchange(
        {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "code": code,
            "code_verifier": flow["verifier"],
            "grant_type": "authorization_code",
            "redirect_uri": callback_url(),
        }
    )
    return _person(_claims(answer.get("id_token")), flow["nonce"], now)


def _exchange(fields: dict[str, str]) -> dict[str, Any]:
    request = Request(TOKEN_URL, data=urlencode(fields).encode(), method="POST")
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:  # noqa: S310 (a fixed https address)
            answer = json.load(response)
    except (URLError, TimeoutError, ValueError) as error:
        raise GoogleError(f"Google's token endpoint: {error}") from error
    if not isinstance(answer, dict):
        raise GoogleError("Google's answer was not an object.")
    return answer


def _claims(token: Any) -> dict[str, Any]:
    """The ID token's contents. It came straight from Google over TLS in answer to our own
    request, which OpenID Connect Core 3.1.3.7 accepts in place of checking its signature."""
    try:
        payload = str(token).split(".")[1]
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
    except (IndexError, ValueError) as error:
        raise GoogleError("The ID token cannot be read.") from error
    if not isinstance(claims, dict):
        raise GoogleError("The ID token holds no claims.")
    return claims


def _person(claims: dict[str, Any], nonce: str, now: datetime) -> GooglePerson:
    if claims.get("iss") not in ISSUERS:
        raise GoogleError("The ID token is not from Google.")
    if claims.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise GoogleError("The ID token is for another app.")
    expires = claims.get("exp")
    if not isinstance(expires, int | float) or expires < now.timestamp():
        raise GoogleError("The ID token has expired.")
    if not hmac.compare_digest(str(claims.get("nonce", "")).encode(), nonce.encode()):
        raise GoogleError("The ID token belongs to another sign-in.")
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject:
        raise GoogleError("The ID token names nobody.")
    return GooglePerson(
        subject=subject,
        email=_vouched_email(claims),
        first_name=str(claims.get("given_name") or "").strip()[:40],
    )


def _vouched_email(claims: dict[str, Any]) -> str | None:
    """The email, when Google itself runs the mailbox: a Gmail address, or a Workspace one (`hd`).
    For any other address Google only checked it once, perhaps long before it changed hands."""
    email = str(claims.get("email") or "").strip().lower()
    if not email or claims.get("email_verified") is not True:
        return None
    ours = email.endswith(("@gmail.com", "@googlemail.com")) or bool(claims.get("hd"))
    return email if ours else None
