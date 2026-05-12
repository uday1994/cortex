import logging
import smtplib
from email.message import EmailMessage
from app.config import settings

logger = logging.getLogger(__name__)


def _send_email_sync(to: str, subject: str, body: str, html: bool = True) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_PORT:
        logger.warning("SMTP configuration missing. Email not sent.")
        return False
        
    msg = EmailMessage()
    msg['Subject'] = subject
    msg['From'] = settings.SENDER_EMAIL or "noreply@example.com"
    msg['To'] = to
    
    if html:
        msg.set_content(body, subtype='html')
    else:
        msg.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        logger.info(f"Email sent successfully to {to}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to}: {e}")
        return False


async def send_email(to: str, subject: str, body: str) -> bool:
    import asyncio
    return await asyncio.to_thread(_send_email_sync, to, subject, body, True)

async def send_notification_email(to: str, title: str, message: str) -> bool:
    subject = f"Cortex Notification: {title}"
    body = f"""
    <html>
    <body>
        <h2>{title}</h2>
        <p>{message}</p>
        <hr>
        <p style="color: #888; font-size: 12px;">
            This is an automated notification from Cortex.
        </p>
    </body>
    </html>
    """
    return await send_email(to=to, subject=subject, body=body)


async def send_password_reset_email(to: str, reset_token: str) -> bool:
    subject = "Cortex — Password Reset Request"
    body = f"""
    <html>
    <body>
        <h2>Password Reset</h2>
        <p>You requested a password reset. Use the token below:</p>
        <code>{reset_token}</code>
        <p>This token expires in 30 minutes.</p>
        <hr>
        <p style="color: #888; font-size: 12px;">
            If you did not request this, ignore this email.
        </p>
    </body>
    </html>
    """
    return await send_email(to=to, subject=subject, body=body)

async def send_verification_email(to: str, token: str) -> bool:
    from app.config import settings
    frontend_url = settings.CORS_ORIGINS[0] if settings.CORS_ORIGINS else "http://localhost:3000"
    verify_link = f"{frontend_url}/verify-email?token={token}"
    
    subject = "Verify your Cortex Account"
    body = f"""
    <html>
    <body>
        <h2>Welcome to Cortex!</h2>
        <p>Please click the link below to verify your email address and activate your account:</p>
        <p><a href="{verify_link}" style="display:inline-block;padding:10px 20px;background-color:#0f172a;color:#ffffff;text-decoration:none;border-radius:6px;">Verify Email</a></p>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <code>{verify_link}</code>
        <hr>
        <p style="color: #888; font-size: 12px;">
            If you did not sign up for Cortex, you can safely ignore this email.
        </p>
    </body>
    </html>
    """
    return await send_email(to=to, subject=subject, body=body)
