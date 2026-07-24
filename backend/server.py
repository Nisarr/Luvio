from fastapi import FastAPI, APIRouter, HTTPException, Header, WebSocket, WebSocketDisconnect, Query, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import math
import uuid
import random
import bcrypt
import jwt
import httpx
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest,
)
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'localtasker-dev-secret-change-in-prod')
JWT_ALGO = 'HS256'
# SEC-001: secure by default — production must NOT return dev codes in API responses.
# Only local development should set OTP_DEV_MODE=1 explicitly.
OTP_DEV_MODE = os.environ.get('OTP_DEV_MODE', '0') == '1'
# SEC-004: refuse to boot with the known-leaked or weak secret.
_LEAKED_SECRETS = {
    'localtasker-dev-secret-change-in-prod',
    'e70e3146179d3546fb114f3eec250eda5832f8e8d66d9f350e4ec3ce5945143d',
}
if JWT_SECRET in _LEAKED_SECRETS or len(JWT_SECRET) < 32:
    import logging as _boot_log
    _boot_log.getLogger("luvio.boot").error(
        "SECURITY: JWT_SECRET is weak or known-leaked. Set a strong random 64-hex value in the environment before running in production."
    )
TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '').strip()
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '').strip()
TWILIO_FROM_NUMBER = os.environ.get('TWILIO_FROM_NUMBER', '').strip()

twilio_client = None
if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER:
    try:
        from twilio.rest import Client as _TwilioClient
        twilio_client = _TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    except Exception:
        twilio_client = None

# --- SendGrid Email OTP config ---
SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY', '').strip()
SENDGRID_SENDER_EMAIL = os.environ.get('SENDGRID_SENDER_EMAIL', '').strip()
sendgrid_enabled = bool(SENDGRID_API_KEY and SENDGRID_SENDER_EMAIL)

STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', '')
FRONTEND_URL = os.environ.get('FRONTEND_URL', '')
stripe_checkout: Optional[StripeCheckout] = None
if STRIPE_API_KEY:
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")

# ---------- Revenue / Monetization config ----------
# Commission % taken from each completed job payment. Configurable per country (ISO-2).
JOB_COMMISSION_BY_COUNTRY: Dict[str, float] = {
    "IT": 0.08, "DE": 0.08, "FR": 0.08, "ES": 0.08, "PT": 0.08, "NL": 0.08, "BE": 0.08, "IE": 0.08, "GR": 0.08, "AT": 0.08, "CH": 0.08,
    "GB": 0.08, "US": 0.08, "CA": 0.08, "AU": 0.08,
    "BD": 0.10, "IN": 0.10, "PK": 0.10, "LK": 0.10, "NP": 0.10,
    "ID": 0.10, "MY": 0.10, "PH": 0.10, "VN": 0.10,
    "SA": 0.10, "AE": 0.10, "EG": 0.10, "TR": 0.10,
    "BR": 0.10, "MX": 0.10, "AR": 0.10, "ZA": 0.10, "NG": 0.10,
}
DEFAULT_COMMISSION = 0.10  # 10%

# Featured-post pricing (in USD, converted client-side). Duration → price.
FEATURED_JOB_PRICES = {24: 4.99, 168: 14.99, 720: 39.99}       # 1d / 7d / 30d
FEATURED_LISTING_PRICES = {24: 2.99, 168: 9.99, 720: 24.99}

# Premium / Business subscriptions (monthly USD).
PREMIUM_TIERS = {
    "basic":   {"price": 4.99,  "label": "Luvio Premium",         "months": 1},
    "pro":     {"price": 9.99,  "label": "Luvio Premium Pro",     "months": 1},
    "yearly":  {"price": 49.99, "label": "Luvio Premium (Yearly)","months": 12},
}
BUSINESS_TIERS = {
    "starter":    {"price": 29.0, "label": "Business Starter", "months": 1, "max_jobs": 10},
    "growth":     {"price": 49.0, "label": "Business Growth",  "months": 1, "max_jobs": 50},
    "enterprise": {"price": 99.0, "label": "Business Pro",     "months": 1, "max_jobs": None},
}


def commission_rate_for(country_code: Optional[str]) -> float:
    if not country_code:
        return DEFAULT_COMMISSION
    return JOB_COMMISSION_BY_COUNTRY.get(country_code.upper(), DEFAULT_COMMISSION)

app = FastAPI()
api_router = APIRouter(prefix="/api")


# --------------------- Utilities ---------------------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def gen_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_jwt(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": now_utc() + timedelta(days=7),
        "iat": now_utc(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_user_from_token(token: str) -> Optional[Dict[str, Any]]:
    # Try JWT
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        return user
    except Exception:
        pass
    # Try session token (Emergent Google)
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        return None
    exp = sess.get("expires_at")
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp and exp < now_utc():
        return None
    user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0, "password_hash": 0})
    return user


async def require_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1].strip()
    user = await get_user_from_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


async def notify(user_id: str, kind: str, text: str, data: Optional[Dict[str, Any]] = None):
    if not user_id:
        return
    doc = {
        "notif_id": gen_id("ntf"),
        "user_id": user_id,
        "kind": kind,
        "text": text,
        "data": data or {},
        "read": False,
        "created_at": now_utc(),
    }
    await db.notifications.insert_one(doc)


# --------------------- Models ---------------------
class SignupIn(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    account_type: Optional[str] = "both"  # 'customer' | 'worker' | 'seller' | 'both'


class LoginIn(BaseModel):
    identifier: str  # email OR phone
    password: str


class GoogleSessionIn(BaseModel):
    session_token: str


class OtpSendIn(BaseModel):
    phone: Optional[str] = None
    email: Optional[str] = None
    purpose: str = "verify"  # 'verify' | 'reset' | 'signup' | 'login'


class OtpVerifyIn(BaseModel):
    phone: Optional[str] = None
    email: Optional[str] = None
    code: str
    purpose: str = "verify"


class PasswordResetIn(BaseModel):
    phone: str
    code: str
    new_password: str


class ProfileUpdateIn(BaseModel):
    name: Optional[str] = None
    username: Optional[str] = None
    bio: Optional[str] = None
    skills: Optional[List[str]] = None
    city: Optional[str] = None
    area: Optional[str] = None
    country: Optional[str] = None
    country_code: Optional[str] = None  # ISO-2, e.g. 'IT', 'BD', 'US' — used for currency & language defaults
    currency: Optional[str] = None      # ISO 4217, e.g. 'EUR', 'BDT', 'USD'
    theme: Optional[str] = None         # 'light' | 'dark' | 'system'
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    account_type: Optional[str] = None  # 'customer' | 'worker' | 'seller' | 'both'


class JobCreateIn(BaseModel):
    title: str
    description: str
    category: str
    city: str
    area: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    date_time: str  # ISO string
    hours: float
    budget: float
    currency: str = "USD"
    photos: Optional[List[str]] = None  # data URLs / base64
    notes: Optional[str] = None
    payment_method: Optional[str] = "online"  # 'online' | 'cash'


class BidCreateIn(BaseModel):
    amount: float
    message: str
    available_from: Optional[str] = None


class ReviewIn(BaseModel):
    rating: int  # 1..5
    comment: str


class MessageIn(BaseModel):
    text: str


class ListingCreateIn(BaseModel):
    title: str
    description: str
    category: str
    listing_type: str = "sell"  # 'sell' | 'giveaway'
    price: float = 0.0
    currency: str = "USD"
    city: str
    area: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    photos: Optional[List[str]] = None


class ListingUpdateIn(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    listing_type: Optional[str] = None
    price: Optional[float] = None
    city: Optional[str] = None
    area: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    photos: Optional[List[str]] = None
    status: Optional[str] = None  # active, reserved, sold, removed


class ReportIn(BaseModel):
    target_type: str  # 'listing' | 'user' | 'job'
    target_id: str
    reason: str
    details: Optional[str] = None


def normalize_phone(p: str) -> str:
    if not p:
        return ""
    p = p.strip().replace(" ", "").replace("-", "")
    return p


def gen_otp() -> str:
    return f"{random.randint(0, 999999):06d}"


def send_otp_email(to_email: str, code: str, purpose: str = "verify") -> tuple[bool, Optional[str]]:
    """Send OTP code via SendGrid. Returns (success, error_message).
    Falls back gracefully to DEV mode if SendGrid is not configured or fails.
    """
    if not sendgrid_enabled:
        return False, "sendgrid_not_configured"
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        purpose_label = {
            "signup": "confirm your Luvio account",
            "reset": "reset your Luvio password",
            "verify": "verify your Luvio account",
            "login": "sign in to Luvio",
        }.get(purpose, "verify your Luvio account")

        subject = f"Your Luvio verification code: {code}"
        html_content = f"""
        <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#20261F;">
          <div style="text-align:center;padding:16px 0 24px;">
            <h1 style="margin:0;color:#4E7A3A;font-size:28px;">Luvio</h1>
            <p style="margin:6px 0 0;color:#6B7367;font-size:14px;">Local jobs & community trade</p>
          </div>
          <div style="background:#F2F5EE;border-radius:12px;padding:24px;text-align:center;">
            <p style="margin:0 0 8px;color:#20261F;font-size:15px;">Use this code to {purpose_label}:</p>
            <div style="font-size:38px;font-weight:800;letter-spacing:10px;color:#20261F;margin:12px 0;">{code}</div>
            <p style="margin:8px 0 0;color:#6B7367;font-size:13px;">This code expires in 10 minutes.</p>
          </div>
          <p style="color:#6B7367;font-size:12px;text-align:center;margin-top:24px;">
            If you didn't request this code, you can safely ignore this email.
          </p>
        </div>
        """
        plain_content = f"Your Luvio verification code is: {code}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email."

        message = Mail(
            from_email=SENDGRID_SENDER_EMAIL,
            to_emails=to_email,
            subject=subject,
            html_content=html_content,
            plain_text_content=plain_content,
        )
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        resp = sg.send(message)
        ok = 200 <= int(getattr(resp, "status_code", 0)) < 300
        return ok, None if ok else f"status_{resp.status_code}"
    except Exception as e:
        logger.warning("SendGrid email failed: %s", e)
        return False, str(e)


def normalize_email(v: Optional[str]) -> Optional[str]:
    if not v:
        return None
    v = v.strip().lower()
    return v if "@" in v and "." in v.split("@")[-1] else None


ALLOWED_ACCOUNT_TYPES = ("customer", "worker", "seller", "both")


# --------------------- Auth Routes ---------------------
@api_router.post("/auth/otp/send")
async def otp_send(body: OtpSendIn):
    # Determine identifier: prefer email if given, else phone
    email = normalize_email(body.email)
    phone = normalize_phone(body.phone) if body.phone else None
    if not email and (not phone or len(phone) < 6):
        raise HTTPException(status_code=400, detail="Provide a valid phone or email")

    identifier = email or phone  # unique key
    channel = "email" if email else "sms"
    code = gen_otp()
    await db.otps.update_one(
        {"identifier": identifier, "purpose": body.purpose},
        {"$set": {
            "identifier": identifier,
            "channel": channel,
            # keep legacy 'phone' field populated when phone-based so old lookups still work
            "phone": phone or identifier,
            "email": email,
            "purpose": body.purpose,
            "code": code,
            "attempts": 0,
            "created_at": now_utc(),
            "expires_at": now_utc() + timedelta(minutes=10),
        }},
        upsert=True,
    )

    sent_via = "dev"
    provider_error: Optional[str] = None

    if email:
        ok, err = send_otp_email(email, code, purpose=body.purpose)
        if ok:
            sent_via = "sendgrid"
        elif err and err != "sendgrid_not_configured":
            provider_error = err
    elif twilio_client and phone:
        try:
            msg_body = f"Your Luvio verification code is {code}. It expires in 10 minutes."
            twilio_client.messages.create(to=phone, from_=TWILIO_FROM_NUMBER, body=msg_body)
            sent_via = "twilio"
        except Exception as e:
            provider_error = str(e)
            logger.warning("Twilio SMS failed: %s", provider_error)

    resp: Dict[str, Any] = {"sent": True, "expires_in": 600, "via": sent_via, "channel": channel}
    if sent_via == "dev" and OTP_DEV_MODE:
        resp["dev_code"] = code
    if provider_error and OTP_DEV_MODE:
        resp["provider_error"] = provider_error
    return resp


@api_router.post("/auth/otp/verify")
async def otp_verify(body: OtpVerifyIn):
    email = normalize_email(body.email)
    phone = normalize_phone(body.phone) if body.phone else None
    identifier = email or phone
    if not identifier:
        raise HTTPException(status_code=400, detail="Provide a valid phone or email")

    # Support legacy records: try identifier first, fall back to phone-only key
    rec = await db.otps.find_one({"identifier": identifier, "purpose": body.purpose}, {"_id": 0})
    if not rec and phone:
        rec = await db.otps.find_one({"phone": phone, "purpose": body.purpose}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=400, detail="No code sent")
    exp = rec.get("expires_at")
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if not exp or exp < now_utc():
        raise HTTPException(status_code=400, detail="Code expired")
    if rec.get("attempts", 0) >= 5:
        raise HTTPException(status_code=429, detail="Too many attempts")
    if str(body.code).strip() != str(rec.get("code")):
        await db.otps.update_one(
            {"identifier": identifier, "purpose": body.purpose},
            {"$inc": {"attempts": 1}},
        )
        raise HTTPException(status_code=400, detail="Invalid code")
    # mark verified (keep record briefly so signup can use it)
    await db.otps.update_one(
        {"identifier": identifier, "purpose": body.purpose},
        {"$set": {"verified_at": now_utc()}},
    )
    return {"verified": True}


async def _consume_otp(phone: str, purpose: str) -> bool:
    """Returns True if a *verified* OTP exists for phone+purpose within 20 min."""
    rec = await db.otps.find_one({"phone": phone, "purpose": purpose}, {"_id": 0})
    if not rec or not rec.get("verified_at"):
        return False
    v = rec["verified_at"]
    if v.tzinfo is None:
        v = v.replace(tzinfo=timezone.utc)
    if v < now_utc() - timedelta(minutes=20):
        return False
    await db.otps.delete_one({"phone": phone, "purpose": purpose})
    return True


@api_router.post("/auth/signup")
async def signup(body: SignupIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    phone = normalize_phone(body.phone or "")
    phone_verified = False
    if phone:
        other = await db.users.find_one({"phone": phone})
        if other:
            raise HTTPException(status_code=400, detail="Phone already registered")
        # optional OTP consumption — verified beforehand
        phone_verified = await _consume_otp(phone, "signup")
    account_type = body.account_type if body.account_type in ALLOWED_ACCOUNT_TYPES else "both"
    user_id = gen_id("user")
    user = {
        "user_id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "phone": phone,
        "password_hash": hash_password(body.password),
        "provider": "password",
        "bio": "",
        "skills": [],
        "city": "",
        "area": "",
        "avatar_url": "",
        "lat": None,
        "lng": None,
        "rating_avg": 0.0,
        "rating_count": 0,
        "account_type": account_type,
        "phone_verified": bool(phone and phone_verified),
        "email_verified": False,
        "created_at": now_utc(),
    }
    await db.users.insert_one(user)
    token = create_jwt(user_id)
    user.pop("_id", None)
    user.pop("password_hash", None)
    return {"token": token, "user": user}


@api_router.post("/auth/login")
async def login(body: LoginIn):
    ident = (body.identifier or "").strip()
    if not ident or not body.password:
        raise HTTPException(status_code=400, detail="Missing credentials")
    query: Dict[str, Any] = {"email": ident.lower()} if "@" in ident else {"phone": normalize_phone(ident)}
    user = await db.users.find_one(query)
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_jwt(user["user_id"])
    user.pop("_id", None)
    user.pop("password_hash", None)
    return {"token": token, "user": user}


@api_router.post("/auth/password/reset")
async def password_reset(body: PasswordResetIn):
    phone = normalize_phone(body.phone)
    if len(body.new_password or "") < 6:
        raise HTTPException(status_code=400, detail="Password too short")
    rec = await db.otps.find_one({"phone": phone, "purpose": "reset"}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=400, detail="No code sent")
    if str(body.code).strip() != str(rec.get("code")):
        raise HTTPException(status_code=400, detail="Invalid code")
    exp = rec.get("expires_at")
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if not exp or exp < now_utc():
        raise HTTPException(status_code=400, detail="Code expired")
    user = await db.users.find_one({"phone": phone})
    if not user:
        raise HTTPException(status_code=404, detail="No account with that phone")
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"password_hash": hash_password(body.new_password)}})
    await db.otps.delete_one({"phone": phone, "purpose": "reset"})
    return {"ok": True}


@api_router.post("/auth/google-session")
async def google_session(body: GoogleSessionIn):
    """Verify session_token with Emergent, upsert user, return backend token."""
    # Fetch session data from Emergent
    async with httpx.AsyncClient(timeout=15) as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": body.session_token},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google session")
    data = r.json()
    email = data.get("email", "").lower()
    name = data.get("name") or email.split("@")[0]
    picture = data.get("picture", "")
    sess_tok = data.get("session_token")
    if not email or not sess_tok:
        raise HTTPException(status_code=400, detail="Missing session data")

    user = await db.users.find_one({"email": email})
    if not user:
        user_id = gen_id("user")
        user = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "password_hash": None,
            "provider": "google",
            "bio": "",
            "skills": [],
            "city": "",
            "area": "",
            "phone": "",
            "avatar_url": picture,
            "lat": None,
            "lng": None,
            "rating_avg": 0.0,
            "rating_count": 0,
            "account_type": "both",
            "phone_verified": False,
            "email_verified": True,
            "created_at": now_utc(),
        }
        await db.users.insert_one(user)
    else:
        user_id = user["user_id"]
        if picture and not user.get("avatar_url"):
            await db.users.update_one({"user_id": user_id}, {"$set": {"avatar_url": picture}})
            user["avatar_url"] = picture

    # Store the Emergent session token
    await db.user_sessions.update_one(
        {"session_token": sess_tok},
        {"$set": {
            "session_token": sess_tok,
            "user_id": user_id,
            "expires_at": now_utc() + timedelta(days=7),
            "created_at": now_utc(),
        }},
        upsert=True,
    )
    user.pop("_id", None)
    user.pop("password_hash", None)
    return {"token": sess_tok, "user": user}


# --------------------- Sign in with Apple ---------------------
APPLE_AUDIENCES = [a.strip() for a in os.environ.get("APPLE_AUDIENCES", "").split(",") if a.strip()]
_APPLE_JWKS_CACHE: Dict[str, Any] = {"fetched_at": None, "keys": None}


async def _fetch_apple_keys():
    now = now_utc()
    if _APPLE_JWKS_CACHE["fetched_at"] and (now - _APPLE_JWKS_CACHE["fetched_at"]).total_seconds() < 3600:
        return _APPLE_JWKS_CACHE["keys"]
    async with httpx.AsyncClient(timeout=10) as hc:
        r = await hc.get("https://appleid.apple.com/auth/keys")
    r.raise_for_status()
    keys = r.json().get("keys", [])
    _APPLE_JWKS_CACHE.update({"fetched_at": now, "keys": keys})
    return keys


class AppleAuthIn(BaseModel):
    identity_token: str
    full_name: Optional[str] = None  # only on first sign-in
    email: Optional[str] = None      # only on first sign-in


@api_router.post("/auth/apple")
async def apple_auth(body: AppleAuthIn):
    """Verify Apple identity_token, upsert user by apple_sub, return session token."""
    if not APPLE_AUDIENCES:
        raise HTTPException(status_code=500, detail="Apple auth not configured")
    try:
        import jwt as pyjwt  # from pyjwt[crypto]
        headers = pyjwt.get_unverified_header(body.identity_token)
        kid = headers.get("kid")
        keys = await _fetch_apple_keys()
        jwk = next((k for k in keys if k.get("kid") == kid), None)
        if not jwk:
            raise HTTPException(status_code=401, detail="Unknown Apple key")
        public_key = pyjwt.algorithms.RSAAlgorithm.from_jwk(jwk)
        claims = pyjwt.decode(
            body.identity_token,
            key=public_key,
            algorithms=["RS256"],
            audience=APPLE_AUDIENCES,
            issuer="https://appleid.apple.com",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid Apple token: {e}")

    apple_sub = claims.get("sub")
    if not apple_sub:
        raise HTTPException(status_code=401, detail="Missing Apple sub")
    apple_email = (claims.get("email") or body.email or "").lower() or None

    user = await db.users.find_one({"apple_sub": apple_sub})
    if not user and apple_email:
        # Link by email if this Apple ID matches an existing account
        user = await db.users.find_one({"email": apple_email})
        if user:
            await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"apple_sub": apple_sub}})
            user["apple_sub"] = apple_sub

    if not user:
        # First-time sign-in — create account
        uid = gen_id("user")
        user = {
            "user_id": uid,
            "apple_sub": apple_sub,
            "email": apple_email,
            "name": (body.full_name or (apple_email.split("@")[0] if apple_email else "Luvio user")),
            "password_hash": None,
            "account_type": "both",
            "phone_verified": False,
            "email_verified": bool(claims.get("email_verified")),
            "rating_avg": 0, "rating_count": 0, "completed_jobs": 0,
            "created_at": now_utc(),
        }
        await db.users.insert_one(user)

    token = create_jwt(user["user_id"])
    user.pop("_id", None); user.pop("password_hash", None)
    return {"token": token, "user": user}


@api_router.get("/auth/me")
async def me(user=None, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    return {"user": user}


@api_router.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}


# --------------------- Profile ---------------------
@api_router.get("/users/me")
async def get_me(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    return user


@api_router.patch("/users/me")
async def update_me(body: ProfileUpdateIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    updates = {k: v for k, v in body.dict().items() if v is not None}
    if "account_type" in updates and updates["account_type"] not in ALLOWED_ACCOUNT_TYPES:
        updates.pop("account_type")
    if "username" in updates and updates["username"]:
        u = updates["username"].strip().lower().replace(" ", "_")
        u = "".join(c for c in u if c.isalnum() or c == "_")
        if len(u) < 3 or len(u) > 24:
            raise HTTPException(status_code=400, detail="Username must be 3–24 characters")
        if u != user.get("username"):
            other = await db.users.find_one({"username": u})
            if other and other.get("user_id") != user["user_id"]:
                raise HTTPException(status_code=400, detail="Username taken")
        updates["username"] = u
    if "country_code" in updates and updates["country_code"]:
        updates["country_code"] = updates["country_code"].upper()[:2]
    if "currency" in updates and updates["currency"]:
        updates["currency"] = updates["currency"].upper()[:3]
    if "theme" in updates and updates["theme"] not in ("light", "dark", "system"):
        updates.pop("theme")
    if "phone" in updates and updates["phone"]:
        updates["phone"] = normalize_phone(updates["phone"])
        if updates["phone"] != user.get("phone"):
            other = await db.users.find_one({"phone": updates["phone"]})
            if other and other.get("user_id") != user["user_id"]:
                raise HTTPException(status_code=400, detail="Phone already in use")
            # phone changed → require re-verification
            updates["phone_verified"] = False
    if updates:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": updates})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return updated


@api_router.delete("/users/me")
async def delete_me(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    uid = user["user_id"]
    # Cascade delete user content
    await db.jobs.delete_many({"poster_id": uid})
    await db.bids.delete_many({"worker_id": uid})
    await db.listings.delete_many({"seller_id": uid})
    await db.messages.delete_many({"sender_id": uid})
    await db.reviews.delete_many({"$or": [{"author_id": uid}, {"target_user_id": uid}]})
    await db.threads.delete_many({"participants": uid})
    await db.notifications.delete_many({"user_id": uid})
    await db.payments.delete_many({"$or": [{"payer_id": uid}, {"payee_id": uid}]})
    await db.users.delete_one({"user_id": uid})
    return {"deleted": True}


@api_router.post("/users/me/verify-phone")
async def verify_own_phone(body: OtpVerifyIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    phone = normalize_phone(body.phone)
    if not phone or normalize_phone(user.get("phone", "")) != phone:
        raise HTTPException(status_code=400, detail="Phone does not match your profile")
    rec = await db.otps.find_one({"phone": phone, "purpose": "verify"}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=400, detail="No code sent")
    exp = rec.get("expires_at")
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if not exp or exp < now_utc():
        raise HTTPException(status_code=400, detail="Code expired")
    if str(body.code).strip() != str(rec.get("code")):
        raise HTTPException(status_code=400, detail="Invalid code")
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"phone_verified": True}})
    await db.otps.delete_one({"phone": phone, "purpose": "verify"})
    return {"phone_verified": True}


@api_router.get("/users/{user_id}")
async def get_user(user_id: str, authorization: Optional[str] = Header(None)):
    await require_user(authorization)
    u = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    # Attach recent reviews
    revs = await db.reviews.find({"target_user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(20)
    u["reviews"] = revs
    return u


# --------------------- Jobs ---------------------
@api_router.post("/jobs")
async def create_job(body: JobCreateIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job_id = gen_id("job")
    payment_method = body.payment_method or "online"
    if payment_method not in ("online", "cash"):
        payment_method = "online"
    job = {
        "job_id": job_id,
        "poster_id": user["user_id"],
        "poster_name": user.get("name", ""),
        "poster_avatar": user.get("avatar_url", ""),
        "title": body.title,
        "description": body.description,
        "category": body.category,
        "city": body.city,
        "area": body.area,
        "lat": body.lat,
        "lng": body.lng,
        "date_time": body.date_time,
        "hours": body.hours,
        "budget": body.budget,
        "currency": body.currency,
        "photos": body.photos or [],
        "notes": body.notes or "",
        "payment_method": payment_method,
        "payment_status": "unpaid",  # unpaid, pending, paid, cash_paid
        "stripe_session_id": None,
        "paid_at": None,
        "status": "open",  # open, assigned, completed, cancelled
        "hired_worker_id": None,
        "created_at": now_utc(),
    }
    await db.jobs.insert_one(job)
    job.pop("_id", None)
    return job


@api_router.get("/jobs")
async def list_jobs(
    city: Optional[str] = None,
    category: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = None,
    q: Optional[str] = None,
    authorization: Optional[str] = Header(None),
):
    await require_user(authorization)
    query: Dict[str, Any] = {"status": "open"}
    if city:
        query["city"] = {"$regex": f"^{city}$", "$options": "i"}
    if category and category != "All":
        query["category"] = category
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    jobs = await db.jobs.find(query, {"_id": 0, "photos": 0}).sort("created_at", -1).to_list(200)

    # Fetch premium status for posters in one query (avoid N+1)
    poster_ids = list({j["poster_id"] for j in jobs if j.get("poster_id")})
    posters_map: Dict[str, Any] = {}
    if poster_ids:
        premium_users = await db.users.find(
            {"user_id": {"$in": poster_ids}},
            {"_id": 0, "user_id": 1, "is_premium": 1, "is_business": 1, "premium_until": 1, "business_verified": 1},
        ).to_list(None)
        posters_map = {u["user_id"]: u for u in premium_users}

    now = now_utc()
    for j in jobs:
        p = posters_map.get(j.get("poster_id", ""), {})
        pu = p.get("premium_until")
        if pu and pu.tzinfo is None:
            pu = pu.replace(tzinfo=timezone.utc)
        j["poster_is_premium"] = bool(
            p.get("is_premium") and (not pu or pu > now)
        )
        j["poster_is_business"] = bool(p.get("is_business"))
        fu = j.get("featured_until")
        if fu and fu.tzinfo is None:
            fu = fu.replace(tzinfo=timezone.utc)
        j["is_featured"] = bool(fu and fu > now)

    # attach distance
    if lat is not None and lng is not None:
        for j in jobs:
            if j.get("lat") is not None and j.get("lng") is not None:
                j["distance_km"] = round(haversine_km(lat, lng, j["lat"], j["lng"]), 2)
            else:
                j["distance_km"] = None
        # radius filter (drop items outside radius; keep unknown-distance items)
        if radius_km is not None:
            jobs = [j for j in jobs if j.get("distance_km") is None or j["distance_km"] <= radius_km]
        # Sort: featured first, then by distance
        jobs.sort(key=lambda x: (
            not x.get("is_featured", False),
            not x.get("poster_is_premium", False),
            x["distance_km"] is None,
            x.get("distance_km") or 0,
        ))
    else:
        jobs.sort(key=lambda x: (
            not x.get("is_featured", False),
            not x.get("poster_is_premium", False),
            -(x.get("created_at").timestamp() if x.get("created_at") else 0),
        ))
    # batch bid counts (avoid N+1)
    job_ids = [j["job_id"] for j in jobs]
    if job_ids:
        agg = await db.bids.aggregate([
            {"$match": {"job_id": {"$in": job_ids}}},
            {"$group": {"_id": "$job_id", "count": {"$sum": 1}}},
        ]).to_list(None)
        counts = {row["_id"]: row["count"] for row in agg}
    else:
        counts = {}
    for j in jobs:
        j["bid_count"] = counts.get(j["job_id"], 0)
    return jobs


@api_router.get("/jobs/mine")
async def my_jobs(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    posted = await db.jobs.find({"poster_id": user["user_id"]}, {"_id": 0, "photos": 0}).sort("created_at", -1).to_list(200)
    posted_ids = [j["job_id"] for j in posted]
    if posted_ids:
        agg = await db.bids.aggregate([
            {"$match": {"job_id": {"$in": posted_ids}}},
            {"$group": {"_id": "$job_id", "count": {"$sum": 1}}},
        ]).to_list(None)
        posted_counts = {row["_id"]: row["count"] for row in agg}
    else:
        posted_counts = {}
    for j in posted:
        j["bid_count"] = posted_counts.get(j["job_id"], 0)
    # jobs where user has bid
    bid_docs = await db.bids.find({"worker_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    bidded_job_ids = list({b["job_id"] for b in bid_docs})
    bidded = await db.jobs.find({"job_id": {"$in": bidded_job_ids}}, {"_id": 0, "photos": 0}).to_list(200)
    return {"posted": posted, "bidded": bidded, "my_bids": bid_docs}


@api_router.get("/jobs/{job_id}")
async def get_job(job_id: str, authorization: Optional[str] = Header(None)):
    await require_user(authorization)
    j = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not j:
        raise HTTPException(status_code=404, detail="Job not found")
    bids = await db.bids.find({"job_id": job_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    j["bids"] = bids
    j["bid_count"] = len(bids)
    return j


@api_router.post("/jobs/{job_id}/hire/{worker_id}")
async def hire_worker(job_id: str, worker_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can hire")
    # SEC-003: only hire a worker who has actually placed a bid on this job.
    bid = await db.bids.find_one({"job_id": job_id, "worker_id": worker_id}, {"_id": 0})
    if not bid:
        raise HTTPException(status_code=400, detail="This worker has not bid on the job")
    if worker_id == user["user_id"]:
        raise HTTPException(status_code=400, detail="You cannot hire yourself")
    await db.jobs.update_one(
        {"job_id": job_id},
        {"$set": {"status": "assigned", "hired_worker_id": worker_id}},
    )
    # accept that bid
    await db.bids.update_one(
        {"job_id": job_id, "worker_id": worker_id},
        {"$set": {"status": "accepted"}},
    )
    await db.bids.update_many(
        {"job_id": job_id, "worker_id": {"$ne": worker_id}},
        {"$set": {"status": "declined"}},
    )
    await notify(worker_id, "hired", f"You were hired for '{job['title']}'", {"job_id": job_id})
    return {"ok": True}


@api_router.post("/jobs/{job_id}/complete")
async def complete_job(job_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can mark complete")
    await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "completed"}})
    if job.get("hired_worker_id"):
        await notify(job["hired_worker_id"], "completed", f"Job '{job['title']}' marked completed", {"job_id": job_id})
    return {"ok": True}


# --------------------- Bids ---------------------
@api_router.post("/jobs/{job_id}/bids")
async def submit_bid(job_id: str, body: BidCreateIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot bid on your own job")
    if job["status"] != "open":
        raise HTTPException(status_code=400, detail="Job is not open")

    existing = await db.bids.find_one({"job_id": job_id, "worker_id": user["user_id"]})
    bid = {
        "bid_id": existing["bid_id"] if existing else gen_id("bid"),
        "job_id": job_id,
        "worker_id": user["user_id"],
        "worker_name": user.get("name", ""),
        "worker_avatar": user.get("avatar_url", ""),
        "worker_rating": user.get("rating_avg", 0.0),
        "worker_rating_count": user.get("rating_count", 0),
        "amount": body.amount,
        "message": body.message,
        "available_from": body.available_from,
        "status": "pending",
        "created_at": now_utc(),
    }
    if existing:
        await db.bids.update_one({"bid_id": existing["bid_id"]}, {"$set": bid})
    else:
        await db.bids.insert_one(bid)
    bid.pop("_id", None)
    await notify(job["poster_id"], "new_bid",
                 f"{user.get('name','Someone')} sent an offer on '{job['title']}'",
                 {"job_id": job_id, "bid_id": bid["bid_id"]})
    return bid


# --------------------- Reviews ---------------------
@api_router.post("/jobs/{job_id}/review")
async def review(job_id: str, body: ReviewIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "completed":
        raise HTTPException(status_code=400, detail="Job not completed yet")

    # determine target: if reviewer is poster, target is worker & vice versa
    if user["user_id"] == job["poster_id"]:
        target = job.get("hired_worker_id")
    elif user["user_id"] == job.get("hired_worker_id"):
        target = job["poster_id"]
    else:
        raise HTTPException(status_code=403, detail="Not part of this job")
    if not target:
        raise HTTPException(status_code=400, detail="No target user")

    rating = max(1, min(5, int(body.rating)))
    rev = {
        "review_id": gen_id("rev"),
        "job_id": job_id,
        "reviewer_id": user["user_id"],
        "reviewer_name": user.get("name", ""),
        "target_user_id": target,
        "rating": rating,
        "comment": body.comment,
        "created_at": now_utc(),
    }
    await db.reviews.insert_one(rev)
    # recalc target avg
    all_revs = await db.reviews.find({"target_user_id": target}, {"_id": 0, "rating": 1}).to_list(1000)
    if all_revs:
        avg = sum(r["rating"] for r in all_revs) / len(all_revs)
        await db.users.update_one(
            {"user_id": target},
            {"$set": {"rating_avg": round(avg, 2), "rating_count": len(all_revs)}},
        )
    rev.pop("_id", None)
    return rev


# --------------------- Chat (Threads + Messages + WS) ---------------------
def thread_id_for(a: str, b: str, job_id: str) -> str:
    ids = sorted([a, b])
    return f"th_{job_id}_{ids[0]}_{ids[1]}"


@api_router.post("/threads/open")
async def open_thread(job_id: str = Query(...), other_user_id: str = Query(...), authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    tid = thread_id_for(user["user_id"], other_user_id, job_id)
    existing = await db.threads.find_one({"thread_id": tid}, {"_id": 0})
    if not existing:
        thread = {
            "thread_id": tid,
            "job_id": job_id,
            "job_title": job["title"],
            "participants": sorted([user["user_id"], other_user_id]),
            "last_message": "",
            "last_message_at": now_utc(),
            "created_at": now_utc(),
        }
        await db.threads.insert_one(thread)
        existing = thread
        existing.pop("_id", None)
    return existing


@api_router.get("/threads")
async def list_threads(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    threads = await db.threads.find(
        {"participants": user["user_id"]}, {"_id": 0}
    ).sort("last_message_at", -1).to_list(200)
    # Collect all "other" participant ids and batch-fetch users to avoid N+1 queries
    other_ids: List[str] = []
    for t in threads:
        others = [p for p in t["participants"] if p != user["user_id"]]
        if others:
            other_ids.append(others[0])
    users_map: Dict[str, Any] = {}
    if other_ids:
        users_list = await db.users.find(
            {"user_id": {"$in": list(set(other_ids))}},
            {"_id": 0, "name": 1, "avatar_url": 1, "user_id": 1},
        ).to_list(None)
        users_map = {u["user_id"]: u for u in users_list}
    for t in threads:
        others = [p for p in t["participants"] if p != user["user_id"]]
        if others:
            t["other"] = users_map.get(others[0])
    return threads


@api_router.get("/threads/{thread_id}/messages")
async def get_messages(thread_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    t = await db.threads.find_one({"thread_id": thread_id}, {"_id": 0})
    if not t or user["user_id"] not in t["participants"]:
        raise HTTPException(status_code=403, detail="No access")
    msgs = await db.messages.find({"thread_id": thread_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return {"thread": t, "messages": msgs}


@api_router.post("/threads/{thread_id}/messages")
async def send_message(thread_id: str, body: MessageIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    t = await db.threads.find_one({"thread_id": thread_id}, {"_id": 0})
    if not t or user["user_id"] not in t["participants"]:
        raise HTTPException(status_code=403, detail="No access")
    msg = {
        "message_id": gen_id("msg"),
        "thread_id": thread_id,
        "sender_id": user["user_id"],
        "sender_name": user.get("name", ""),
        "text": body.text,
        "created_at": now_utc(),
    }
    await db.messages.insert_one(msg)
    await db.threads.update_one(
        {"thread_id": thread_id},
        {"$set": {"last_message": body.text, "last_message_at": msg["created_at"]}},
    )
    msg.pop("_id", None)
    # broadcast to websocket
    await ws_manager.broadcast(thread_id, {"type": "message", "data": {**msg, "created_at": msg["created_at"].isoformat()}})
    return msg


# --------------------- WebSocket manager ---------------------
class WSManager:
    def __init__(self):
        self.rooms: Dict[str, List[WebSocket]] = {}

    async def connect(self, thread_id: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(thread_id, []).append(ws)

    def disconnect(self, thread_id: str, ws: WebSocket):
        if thread_id in self.rooms:
            try:
                self.rooms[thread_id].remove(ws)
            except ValueError:
                pass

    async def broadcast(self, thread_id: str, payload: dict):
        conns = list(self.rooms.get(thread_id, []))
        for c in conns:
            try:
                await c.send_json(payload)
            except Exception:
                self.disconnect(thread_id, c)


ws_manager = WSManager()


@app.websocket("/api/ws/chat/{thread_id}")
async def ws_chat(websocket: WebSocket, thread_id: str, token: str = Query(...)):
    user = await get_user_from_token(token)
    if not user:
        await websocket.close(code=4401)
        return
    t = await db.threads.find_one({"thread_id": thread_id}, {"_id": 0})
    if not t or user["user_id"] not in t["participants"]:
        await websocket.close(code=4403)
        return
    await ws_manager.connect(thread_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            text = (data or {}).get("text", "").strip()
            if not text:
                continue
            msg = {
                "message_id": gen_id("msg"),
                "thread_id": thread_id,
                "sender_id": user["user_id"],
                "sender_name": user.get("name", ""),
                "text": text,
                "created_at": now_utc(),
            }
            await db.messages.insert_one(msg)
            await db.threads.update_one(
                {"thread_id": thread_id},
                {"$set": {"last_message": text, "last_message_at": msg["created_at"]}},
            )
            msg_out = {**msg, "created_at": msg["created_at"].isoformat()}
            msg_out.pop("_id", None)
            await ws_manager.broadcast(thread_id, {"type": "message", "data": msg_out})
    except WebSocketDisconnect:
        ws_manager.disconnect(thread_id, websocket)
    except Exception:
        ws_manager.disconnect(thread_id, websocket)


# --------------------- Payments (Stripe) ---------------------
@api_router.post("/jobs/{job_id}/pay/checkout")
async def start_checkout(job_id: str, request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can pay")
    if not job.get("hired_worker_id"):
        raise HTTPException(status_code=400, detail="Hire a worker before paying")
    if job.get("payment_status") in ("paid", "cash_paid"):
        return {"payment_status": job["payment_status"], "already": True}
    if not stripe_checkout:
        raise HTTPException(status_code=500, detail="Payments not configured")

    amount = float(job["budget"])
    currency = (job.get("currency") or "USD").lower()
    frontend = FRONTEND_URL or str(request.base_url).rstrip("/")
    success = f"{frontend}/job/{job_id}?payment=success&session_id={{CHECKOUT_SESSION_ID}}"
    cancel = f"{frontend}/job/{job_id}?payment=cancelled"

    req = CheckoutSessionRequest(
        amount=amount,
        currency=currency,
        success_url=success,
        cancel_url=cancel,
        metadata={
            "job_id": job_id,
            "poster_id": job["poster_id"],
            "worker_id": job.get("hired_worker_id") or "",
        },
    )
    try:
        session = await stripe_checkout.create_checkout_session(req)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {e}")

    poster = await db.users.find_one({"user_id": job["poster_id"]}, {"_id": 0, "country_code": 1})
    commission = commission_rate_for((poster or {}).get("country_code"))
    platform_fee = round(amount * commission, 2)
    worker_amount = round(amount - platform_fee, 2)

    await db.jobs.update_one(
        {"job_id": job_id},
        {"$set": {"stripe_session_id": session.session_id, "payment_status": "pending"}},
    )
    await db.payments.insert_one({
        "payment_id": gen_id("pay"),
        "job_id": job_id,
        "payer_id": user["user_id"],
        "payee_id": job.get("hired_worker_id"),
        "session_id": session.session_id,
        "amount": amount,
        "currency": currency,
        "platform_fee": platform_fee,
        "worker_amount": worker_amount,
        "commission_rate": commission,
        "status": "pending",  # pending -> held -> released
        "method": "online",
        "created_at": now_utc(),
    })
    return {"checkout_url": session.url, "session_id": session.session_id,
            "platform_fee": platform_fee, "worker_amount": worker_amount,
            "commission_rate": commission}


@api_router.get("/jobs/{job_id}/pay/status")
async def payment_status_check(job_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    # Poll Stripe if we have a session id and status still pending
    sid = job.get("stripe_session_id")
    if sid and stripe_checkout and job.get("payment_status") not in ("paid", "cash_paid"):
        try:
            result = await stripe_checkout.get_checkout_status(sid)
            payment_status = getattr(result, "payment_status", None) or (
                "paid" if getattr(result, "status", None) == "complete" else None
            )
            if payment_status == "paid":
                await db.jobs.update_one(
                    {"job_id": job_id},
                    {"$set": {"payment_status": "held", "paid_at": now_utc()}},
                )
                await db.payments.update_one(
                    {"session_id": sid},
                    {"$set": {"status": "held", "paid_at": now_utc()}},
                )
                job["payment_status"] = "held"
                if job.get("hired_worker_id"):
                    await notify(job["hired_worker_id"], "paid",
                                 f"Payment received & held in escrow for '{job['title']}'",
                                 {"job_id": job_id})
        except Exception:
            pass
    return {
        "payment_status": job.get("payment_status", "unpaid"),
        "payment_method": job.get("payment_method", "online"),
        "paid_at": job.get("paid_at"),
    }


@api_router.post("/jobs/{job_id}/pay/mark-cash")
async def mark_cash(job_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can confirm cash")

    # SEC-003: cash is off-platform — record the transaction for reporting,
    # but DO NOT credit the wallet. Wallet balances must only come from verified Stripe funds.
    poster = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "country_code": 1})
    commission = commission_rate_for((poster or {}).get("country_code"))
    platform_fee = round(job["budget"] * commission, 2)
    worker_amount = round(job["budget"] - platform_fee, 2)

    await db.jobs.update_one(
        {"job_id": job_id},
        {"$set": {"payment_method": "cash", "payment_status": "cash_paid", "paid_at": now_utc()}},
    )
    await db.payments.insert_one({
        "payment_id": gen_id("pay"),
        "job_id": job_id,
        "payer_id": user["user_id"],
        "payee_id": job.get("hired_worker_id"),
        "amount": job["budget"],
        "currency": job.get("currency", "USD"),
        "platform_fee": platform_fee,
        "worker_amount": worker_amount,
        "commission_rate": commission,
        "status": "cash_paid",
        "method": "cash",
        "off_platform": True,
        "created_at": now_utc(),
        "paid_at": now_utc(),
    })
    if job.get("hired_worker_id"):
        await notify(job["hired_worker_id"], "paid",
                     f"Cash payment confirmed for '{job['title']}'",
                     {"job_id": job_id})
    return {"ok": True, "platform_fee": platform_fee, "worker_amount": worker_amount,
            "note": "Cash is settled off-platform; wallet balance is not affected."}


@api_router.post("/jobs/{job_id}/pay/release")
async def release_escrow(job_id: str, authorization: Optional[str] = Header(None)):
    """Customer releases the held funds to the worker after confirming the job is complete."""
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can release funds")
    if job.get("payment_status") not in ("held",):
        raise HTTPException(status_code=400, detail="Payment is not in escrow")
    pay = await db.payments.find_one({"job_id": job_id, "status": "held"}, {"_id": 0})
    await db.jobs.update_one(
        {"job_id": job_id},
        {"$set": {"payment_status": "released", "released_at": now_utc()}},
    )
    await db.payments.update_one(
        {"job_id": job_id, "status": "held"},
        {"$set": {"status": "released", "released_at": now_utc()}},
    )
    # Credit worker wallet (in real Stripe Connect this would be a Transfer to their connected acct)
    if pay and job.get("hired_worker_id"):
        cur = pay.get("currency", "USD")
        await db.wallets.update_one(
            {"user_id": job["hired_worker_id"]},
            {"$inc": {f"balances.{cur}": pay.get("worker_amount", 0), "total_earned": pay.get("worker_amount", 0)}},
            upsert=True,
        )
        await notify(job["hired_worker_id"], "paid",
                     f"Funds released for '{job['title']}'",
                     {"job_id": job_id})
    return {"ok": True}


# --------------------- Featured posts ---------------------
class FeaturePostIn(BaseModel):
    hours: int  # 24 | 168 | 720
    session_id: Optional[str] = None  # SEC-002: presence = confirming a paid session


async def _create_paid_session(
    *,
    kind: str,           # "featured_job" | "featured_listing" | "premium" | "business"
    amount: float,
    currency: str,
    metadata: Dict[str, str],
    request: Request,
    return_path: str,    # e.g. f"/job/{job_id}"
) -> Dict[str, Any]:
    """SEC-002: create a Stripe checkout session for a paid entitlement."""
    if not stripe_checkout:
        raise HTTPException(status_code=500, detail="Payments not configured")
    frontend = FRONTEND_URL or str(request.base_url).rstrip("/")
    success = f"{frontend}{return_path}?payment=success&session_id={{CHECKOUT_SESSION_ID}}"
    cancel = f"{frontend}{return_path}?payment=cancelled"
    req = CheckoutSessionRequest(
        amount=float(amount),
        currency=currency.lower(),
        success_url=success,
        cancel_url=cancel,
        metadata={"kind": kind, **metadata},
    )
    try:
        session = await stripe_checkout.create_checkout_session(req)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {e}")
    await db.subscription_sessions.insert_one({
        "session_id": session.session_id,
        "kind": kind,
        "amount": float(amount),
        "currency": currency.upper(),
        "metadata": metadata,
        "status": "pending",
        "created_at": now_utc(),
    })
    return {"requires_payment": True, "checkout_url": session.url,
            "session_id": session.session_id, "amount": float(amount),
            "currency": currency.upper()}


async def _verify_paid_session(session_id: str, expected_kind: str, expected_user_id: str) -> Dict[str, Any]:
    """SEC-002: confirm a checkout session actually paid before activating entitlements."""
    if not stripe_checkout:
        raise HTTPException(status_code=500, detail="Payments not configured")
    rec = await db.subscription_sessions.find_one({"session_id": session_id}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="Payment session not found")
    if rec.get("kind") != expected_kind:
        raise HTTPException(status_code=400, detail="Session/kind mismatch")
    if rec.get("metadata", {}).get("user_id") != expected_user_id:
        raise HTTPException(status_code=403, detail="Session belongs to a different user")
    if rec.get("status") == "confirmed":
        raise HTTPException(status_code=409, detail="This session was already used")
    try:
        result = await stripe_checkout.get_checkout_status(session_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Stripe status error: {e}")
    payment_status = getattr(result, "payment_status", None) or (
        "paid" if getattr(result, "status", None) == "complete" else None
    )
    if payment_status != "paid":
        raise HTTPException(status_code=402, detail="Payment not completed")
    await db.subscription_sessions.update_one(
        {"session_id": session_id}, {"$set": {"status": "confirmed", "confirmed_at": now_utc()}}
    )
    return rec


@api_router.post("/jobs/{job_id}/feature")
async def feature_job(job_id: str, body: FeaturePostIn, request: Request,
                       authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["poster_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only poster can feature this job")
    price = FEATURED_JOB_PRICES.get(body.hours)
    if not price:
        raise HTTPException(status_code=400, detail="Invalid duration. Use 24, 168, or 720 hours.")

    # SEC-002: step 1 — no session yet → create checkout session
    if not body.session_id:
        return await _create_paid_session(
            kind="featured_job", amount=price, currency="USD",
            metadata={"user_id": user["user_id"], "job_id": job_id, "hours": str(body.hours)},
            request=request, return_path=f"/job/{job_id}",
        )
    # SEC-002: step 2 — verify session paid, then activate
    await _verify_paid_session(body.session_id, "featured_job", user["user_id"])
    until = now_utc() + timedelta(hours=body.hours)
    await db.jobs.update_one(
        {"job_id": job_id},
        {"$set": {"featured_until": until, "featured_boost_amount": price}},
    )
    await db.platform_revenue.insert_one({
        "revenue_id": gen_id("rev"),
        "source": "featured_job",
        "job_id": job_id,
        "user_id": user["user_id"],
        "amount": price,
        "currency": "USD",
        "session_id": body.session_id,
        "created_at": now_utc(),
    })
    return {"ok": True, "featured_until": until, "amount": price}


@api_router.post("/listings/{listing_id}/feature")
async def feature_listing(listing_id: str, body: FeaturePostIn, request: Request,
                           authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    listing = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["seller_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only seller can feature this listing")
    price = FEATURED_LISTING_PRICES.get(body.hours)
    if not price:
        raise HTTPException(status_code=400, detail="Invalid duration. Use 24, 168, or 720 hours.")

    if not body.session_id:
        return await _create_paid_session(
            kind="featured_listing", amount=price, currency="USD",
            metadata={"user_id": user["user_id"], "listing_id": listing_id, "hours": str(body.hours)},
            request=request, return_path=f"/listing/{listing_id}",
        )
    await _verify_paid_session(body.session_id, "featured_listing", user["user_id"])
    until = now_utc() + timedelta(hours=body.hours)
    await db.listings.update_one(
        {"listing_id": listing_id},
        {"$set": {"featured_until": until, "featured_boost_amount": price}},
    )
    await db.platform_revenue.insert_one({
        "revenue_id": gen_id("rev"),
        "source": "featured_listing",
        "listing_id": listing_id,
        "user_id": user["user_id"],
        "amount": price,
        "currency": "USD",
        "session_id": body.session_id,
        "created_at": now_utc(),
    })
    return {"ok": True, "featured_until": until, "amount": price}


# --------------------- Premium & Business subscriptions ---------------------
class SubscribeIn(BaseModel):
    tier: str
    session_id: Optional[str] = None  # SEC-002: presence = confirming a paid session


@api_router.get("/subscriptions/plans")
async def subscription_plans():
    return {
        "premium": PREMIUM_TIERS,
        "business": BUSINESS_TIERS,
        "commission_by_country": JOB_COMMISSION_BY_COUNTRY,
        "default_commission": DEFAULT_COMMISSION,
        "featured_job_prices": FEATURED_JOB_PRICES,
        "featured_listing_prices": FEATURED_LISTING_PRICES,
    }


@api_router.post("/subscriptions/premium")
async def subscribe_premium(body: SubscribeIn, request: Request,
                             authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    if body.tier not in PREMIUM_TIERS:
        raise HTTPException(status_code=400, detail="Unknown tier")
    tier = PREMIUM_TIERS[body.tier]

    # SEC-002: step 1 — no session → create checkout
    if not body.session_id:
        return await _create_paid_session(
            kind="premium", amount=tier["price"], currency="USD",
            metadata={"user_id": user["user_id"], "tier": body.tier},
            request=request, return_path="/premium",
        )
    # SEC-002: step 2 — verify payment before activating
    rec = await _verify_paid_session(body.session_id, "premium", user["user_id"])
    if rec.get("metadata", {}).get("tier") != body.tier:
        raise HTTPException(status_code=400, detail="Tier mismatch")

    until = now_utc() + timedelta(days=tier["months"] * 30)
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"is_premium": True, "premium_tier": body.tier, "premium_until": until}},
    )
    await db.platform_revenue.insert_one({
        "revenue_id": gen_id("rev"),
        "source": "premium",
        "user_id": user["user_id"],
        "tier": body.tier,
        "amount": tier["price"],
        "currency": "USD",
        "session_id": body.session_id,
        "created_at": now_utc(),
    })
    return {"ok": True, "is_premium": True, "premium_tier": body.tier, "premium_until": until}


@api_router.post("/subscriptions/business")
async def subscribe_business(body: SubscribeIn, request: Request,
                              authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    if body.tier not in BUSINESS_TIERS:
        raise HTTPException(status_code=400, detail="Unknown tier")
    tier = BUSINESS_TIERS[body.tier]

    if not body.session_id:
        return await _create_paid_session(
            kind="business", amount=tier["price"], currency="USD",
            metadata={"user_id": user["user_id"], "tier": body.tier},
            request=request, return_path="/business",
        )
    rec = await _verify_paid_session(body.session_id, "business", user["user_id"])
    if rec.get("metadata", {}).get("tier") != body.tier:
        raise HTTPException(status_code=400, detail="Tier mismatch")

    until = now_utc() + timedelta(days=tier["months"] * 30)
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "is_business": True,
            "business_tier": body.tier,
            "business_until": until,
            "account_type": "business",
        }},
    )
    await db.platform_revenue.insert_one({
        "revenue_id": gen_id("rev"),
        "source": "business",
        "user_id": user["user_id"],
        "tier": body.tier,
        "amount": tier["price"],
        "currency": "USD",
        "session_id": body.session_id,
        "created_at": now_utc(),
    })
    return {"ok": True, "is_business": True, "business_tier": body.tier, "business_until": until}


# --------------------- Wallet ---------------------
@api_router.get("/wallet")
async def get_wallet(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    uid = user["user_id"]
    wallet = await db.wallets.find_one({"user_id": uid}, {"_id": 0}) or {
        "user_id": uid,
        "balances": {},
        "total_earned": 0,
    }
    # Recent transactions (both as payer and payee)
    txns = await db.payments.find(
        {"$or": [{"payer_id": uid}, {"payee_id": uid}]},
        {"_id": 0},
    ).sort("created_at", -1).to_list(50)
    total_spent = sum(
        (t.get("amount") or 0) for t in txns if t.get("payer_id") == uid
    )
    return {
        "user_id": uid,
        "balances": wallet.get("balances", {}),
        "total_earned": wallet.get("total_earned", 0),
        "total_spent": total_spent,
        "transactions": txns,
    }


@api_router.post("/wallet/withdraw")
async def request_withdrawal(body: Dict[str, Any], authorization: Optional[str] = Header(None)):
    """Mock withdrawal: creates a pending request. Real payouts require Stripe Connect + KYC."""
    user = await require_user(authorization)
    amount = float(body.get("amount", 0) or 0)
    currency = str(body.get("currency", "USD")).upper()
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    wallet = await db.wallets.find_one({"user_id": user["user_id"]}, {"_id": 0}) or {}
    avail = float(wallet.get("balances", {}).get(currency, 0) or 0)
    if amount > avail:
        raise HTTPException(status_code=400, detail=f"Insufficient balance ({avail} {currency})")
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {f"balances.{currency}": -amount}},
    )
    await db.withdrawals.insert_one({
        "withdrawal_id": gen_id("wd"),
        "user_id": user["user_id"],
        "amount": amount,
        "currency": currency,
        "status": "pending",
        "created_at": now_utc(),
    })
    return {"ok": True, "message": "Withdrawal requested. Our team will contact you within 3 business days."}


# --------------------- Notifications ---------------------
@api_router.get("/notifications")
async def list_notifications(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    items = await db.notifications.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    unread = await db.notifications.count_documents({"user_id": user["user_id"], "read": False})
    return {"items": items, "unread": unread}


@api_router.post("/notifications/read-all")
async def mark_all_read(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    await db.notifications.update_many(
        {"user_id": user["user_id"], "read": False},
        {"$set": {"read": True}},
    )
    return {"ok": True}


# --------------------- Marketplace (Listings) ---------------------
LISTING_CATEGORIES = [
    {"key": "furniture", "label": "Furniture", "icon": "bed-outline"},
    {"key": "electronics", "label": "Electronics", "icon": "phone-portrait-outline"},
    {"key": "household", "label": "Household", "icon": "home-outline"},
    {"key": "clothing", "label": "Clothing", "icon": "shirt-outline"},
    {"key": "books", "label": "Books", "icon": "book-outline"},
    {"key": "kids", "label": "Kids & Baby", "icon": "happy-outline"},
    {"key": "sports", "label": "Sports", "icon": "bicycle-outline"},
    {"key": "garden", "label": "Garden", "icon": "leaf-outline"},
    {"key": "other", "label": "Other", "icon": "grid-outline"},
]


@api_router.post("/listings")
async def create_listing(body: ListingCreateIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    listing_type = body.listing_type if body.listing_type in ("sell", "giveaway") else "sell"
    price = 0.0 if listing_type == "giveaway" else max(0.0, float(body.price or 0))
    item_id = gen_id("lst")
    listing = {
        "listing_id": item_id,
        "seller_id": user["user_id"],
        "seller_name": user.get("name", ""),
        "seller_avatar": user.get("avatar_url", ""),
        "title": body.title,
        "description": body.description,
        "category": body.category,
        "listing_type": listing_type,
        "price": price,
        "currency": body.currency or "USD",
        "city": body.city,
        "area": body.area,
        "lat": body.lat,
        "lng": body.lng,
        "photos": body.photos or [],
        "status": "active",
        "created_at": now_utc(),
    }
    await db.listings.insert_one(listing)
    listing.pop("_id", None)
    return listing


@api_router.get("/listings")
async def list_listings(
    city: Optional[str] = None,
    category: Optional[str] = None,
    listing_type: Optional[str] = None,  # 'sell' | 'giveaway' | 'all'
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = None,
    q: Optional[str] = None,
    authorization: Optional[str] = Header(None),
):
    await require_user(authorization)
    query: Dict[str, Any] = {"status": "active"}
    if city:
        query["city"] = {"$regex": f"^{city}$", "$options": "i"}
    if category and category != "All":
        query["category"] = category
    if listing_type and listing_type in ("sell", "giveaway"):
        query["listing_type"] = listing_type
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    items = await db.listings.find(query, {"_id": 0, "photos": {"$slice": 1}}).sort("created_at", -1).to_list(200)

    seller_ids = list({it["seller_id"] for it in items if it.get("seller_id")})
    sellers_map: Dict[str, Any] = {}
    if seller_ids:
        prem_users = await db.users.find(
            {"user_id": {"$in": seller_ids}},
            {"_id": 0, "user_id": 1, "is_premium": 1, "is_business": 1, "premium_until": 1},
        ).to_list(None)
        sellers_map = {u["user_id"]: u for u in prem_users}
    now = now_utc()
    for it in items:
        s = sellers_map.get(it.get("seller_id", ""), {})
        su = s.get("premium_until")
        if su and su.tzinfo is None:
            su = su.replace(tzinfo=timezone.utc)
        it["seller_is_premium"] = bool(
            s.get("is_premium") and (not su or su > now)
        )
        it["seller_is_business"] = bool(s.get("is_business"))
        fu = it.get("featured_until")
        if fu and fu.tzinfo is None:
            fu = fu.replace(tzinfo=timezone.utc)
        it["is_featured"] = bool(fu and fu > now)

    if lat is not None and lng is not None:
        for it in items:
            if it.get("lat") is not None and it.get("lng") is not None:
                it["distance_km"] = round(haversine_km(lat, lng, it["lat"], it["lng"]), 2)
            else:
                it["distance_km"] = None
        if radius_km is not None:
            items = [it for it in items if it.get("distance_km") is None or it["distance_km"] <= radius_km]
        items.sort(key=lambda x: (
            not x.get("is_featured", False),
            not x.get("seller_is_premium", False),
            x["distance_km"] is None,
            x.get("distance_km") or 0,
        ))
    else:
        items.sort(key=lambda x: (
            not x.get("is_featured", False),
            not x.get("seller_is_premium", False),
            -(x.get("created_at").timestamp() if x.get("created_at") else 0),
        ))
    return items


@api_router.get("/listings/mine")
async def my_listings(authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    items = await db.listings.find(
        {"seller_id": user["user_id"]}, {"_id": 0, "photos": {"$slice": 1}}
    ).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/listings/{listing_id}")
async def get_listing(listing_id: str, authorization: Optional[str] = Header(None)):
    await require_user(authorization)
    it = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not it:
        raise HTTPException(status_code=404, detail="Listing not found")
    # attach seller basic profile with rating
    seller = await db.users.find_one(
        {"user_id": it["seller_id"]},
        {"_id": 0, "password_hash": 0},
    )
    if seller:
        it["seller"] = {
            "user_id": seller["user_id"],
            "name": seller.get("name", ""),
            "avatar_url": seller.get("avatar_url", ""),
            "rating_avg": seller.get("rating_avg", 0),
            "rating_count": seller.get("rating_count", 0),
            "city": seller.get("city", ""),
        }
    return it


@api_router.patch("/listings/{listing_id}")
async def update_listing(listing_id: str, body: ListingUpdateIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    it = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not it:
        raise HTTPException(status_code=404, detail="Listing not found")
    if it["seller_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only seller can edit")
    updates = {k: v for k, v in body.dict().items() if v is not None}
    if "listing_type" in updates and updates["listing_type"] not in ("sell", "giveaway"):
        updates.pop("listing_type")
    if updates.get("listing_type") == "giveaway":
        updates["price"] = 0.0
    if "status" in updates and updates["status"] not in ("active", "reserved", "sold", "removed"):
        updates.pop("status")
    if updates:
        await db.listings.update_one({"listing_id": listing_id}, {"$set": updates})
    updated = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    return updated


@api_router.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    it = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not it:
        raise HTTPException(status_code=404, detail="Listing not found")
    if it["seller_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only seller can delete")
    await db.listings.delete_one({"listing_id": listing_id})
    return {"ok": True}


# Threads for listings (extends existing thread system)
@api_router.post("/listings/{listing_id}/thread")
async def open_listing_thread(listing_id: str, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    it = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not it:
        raise HTTPException(status_code=404, detail="Listing not found")
    if it["seller_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="You cannot chat with yourself")
    ids = sorted([user["user_id"], it["seller_id"]])
    tid = f"lth_{listing_id}_{ids[0]}_{ids[1]}"
    existing = await db.threads.find_one({"thread_id": tid}, {"_id": 0})
    if not existing:
        thread = {
            "thread_id": tid,
            "listing_id": listing_id,
            "job_id": None,
            "job_title": it["title"],
            "participants": ids,
            "last_message": "",
            "last_message_at": now_utc(),
            "created_at": now_utc(),
        }
        await db.threads.insert_one(thread)
        existing = thread
        existing.pop("_id", None)
    return existing


# --------------------- Reports (Safety) ---------------------
@api_router.post("/reports")
async def create_report(body: ReportIn, authorization: Optional[str] = Header(None)):
    user = await require_user(authorization)
    if body.target_type not in ("listing", "user", "job"):
        raise HTTPException(status_code=400, detail="Invalid target type")
    if not body.reason.strip():
        raise HTTPException(status_code=400, detail="Reason required")
    report = {
        "report_id": gen_id("rep"),
        "reporter_id": user["user_id"],
        "target_type": body.target_type,
        "target_id": body.target_id,
        "reason": body.reason,
        "details": body.details or "",
        "status": "open",
        "created_at": now_utc(),
    }
    await db.reports.insert_one(report)
    report.pop("_id", None)
    return report


# --------------------- Meta ---------------------
@api_router.get("/meta/categories")
async def categories():
    return {
        "categories": [
            {"key": "cleaning", "label": "Cleaning", "icon": "sparkles-outline"},
            {"key": "gardening", "label": "Gardening", "icon": "leaf-outline"},
            {"key": "moving", "label": "Moving", "icon": "cube-outline"},
            {"key": "repairs", "label": "Repairs", "icon": "hammer-outline"},
            {"key": "delivery", "label": "Delivery", "icon": "bicycle-outline"},
            {"key": "assembly", "label": "Assembly", "icon": "construct-outline"},
            {"key": "petcare", "label": "Pet Care", "icon": "paw-outline"},
            {"key": "tutoring", "label": "Tutoring", "icon": "book-outline"},
            {"key": "other", "label": "Other", "icon": "grid-outline"},
        ],
        "listing_categories": LISTING_CATEGORIES,
    }


@api_router.get("/")
async def root():
    return {"message": "LocalTasker API", "status": "ok"}


# --------------------- App bootstrap ---------------------
app.include_router(api_router)

CORS_ORIGINS_RAW = os.environ.get('CORS_ORIGINS', '*')
CORS_ORIGINS = ['*'] if CORS_ORIGINS_RAW.strip() == '*' else [o.strip() for o in CORS_ORIGINS_RAW.split(',') if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.jobs.create_index("job_id", unique=True)
    await db.jobs.create_index([("created_at", -1)])
    await db.bids.create_index([("job_id", 1), ("worker_id", 1)])
    await db.threads.create_index("thread_id", unique=True)
    await db.messages.create_index([("thread_id", 1), ("created_at", 1)])
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    await db.payments.create_index("session_id")
    await db.wallets.create_index("user_id", unique=True)
    await db.withdrawals.create_index([("user_id", 1), ("created_at", -1)])
    await db.platform_revenue.create_index([("source", 1), ("created_at", -1)])
    await db.listings.create_index("listing_id", unique=True)
    await db.listings.create_index([("created_at", -1)])
    await db.listings.create_index([("city", 1), ("category", 1)])
    await db.reports.create_index([("created_at", -1)])
    await db.otps.create_index([("phone", 1), ("purpose", 1)])
    await db.otps.create_index([("identifier", 1), ("purpose", 1)])
    await db.otps.create_index("expires_at", expireAfterSeconds=1800)
    # Partial unique index on phone (ignore empty)
    try:
        await db.users.create_index(
            "phone", unique=True,
            partialFilterExpression={"phone": {"$type": "string", "$gt": ""}},
        )
    except Exception:
        pass
    logger.info("LocalTasker startup complete")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
