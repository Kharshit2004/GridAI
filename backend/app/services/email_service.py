"""
Email dispatch utilities using Python standard library smtplib.
Sends verification codes and password reset emails asynchronously or in background.
"""
import smtplib
from html import escape
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings


def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    text_content: str = "",
    *,
    console_fallback: bool = True,
) -> bool:
    """
    Send an email via SMTP. Falls back gracefully with console logging if SMTP fails or is unconfigured.
    """
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        if console_fallback:
            print(f"\n[EMAIL CONSOLE SIMULATION] To: {to_email} | Subject: {subject}\n{text_content or html_content}\n")
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{settings.APP_NAME} <{settings.SMTP_USER}>"
        msg["To"] = to_email

        if text_content:
            msg.attach(MIMEText(text_content, "plain"))
        if html_content:
            msg.attach(MIMEText(html_content, "html"))

        # Connect to SMTP server
        server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10)
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.SMTP_USER, to_email, msg.as_string())
        server.quit()
        print(f"✓ Real email successfully dispatched to {to_email} via {settings.SMTP_HOST}")
        return True
    except Exception as e:
        print(f"⚠ Failed to send email via SMTP ({e}).")
        if console_fallback:
            print(f"[FALLBACK LOG] To: {to_email} | Subject: {subject}\n{text_content or html_content}\n")
        return False


def send_verification_email(to_email: str, full_name: str, code: str):
    subject = f"{settings.APP_NAME} — Verify Your Email"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #2563eb; margin-top: 0;">GridAI Verification Code</h2>
        <p>Hello <strong>{full_name}</strong>,</p>
        <p>Thank you for signing up for GridAI Smart Grid Management. Use the verification code below to confirm your account:</p>
        <div style="text-align: center; margin: 30px 0;">
            <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1e293b; background: #f1f5f9; padding: 12px 24px; border-radius: 6px; border: 1px dashed #cbd5e1;">{code}</span>
        </div>
        <p style="color: #64748b; font-size: 13px;">This code will expire shortly. If you did not create an account, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 11px;">GridAI — Intelligent Energy Optimization System</p>
    </div>
    """
    text = f"Your GridAI verification code is: {code}"
    return send_email(to_email, subject, html, text)


def send_password_reset_email(to_email: str, full_name: str, reset_url: str):
    subject = f"{settings.APP_NAME} — Password Reset Request"
    safe_reset_url = escape(reset_url, quote=True)
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #2563eb; margin-top: 0;">Reset Your Password</h2>
        <p>Hello <strong>{full_name}</strong>,</p>
        <p>We received a request to reset your GridAI password. Use the secure link below. It expires in 30 minutes.</p>
        <div style="text-align: center; margin: 30px 0;">
            <a href="{safe_reset_url}" style="display: inline-block; font-size: 16px; font-weight: bold; color: #ffffff; background: #2563eb; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Reset Password</a>
        </div>
        <p style="color: #64748b; font-size: 12px;">If the button does not work, copy this address into your browser:<br /><a href="{safe_reset_url}">{safe_reset_url}</a></p>
        <p style="color: #64748b; font-size: 13px;">If you did not request a password reset, please secure your account immediately.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 11px;">GridAI — Intelligent Energy Optimization System</p>
    </div>
    """
    text = f"Reset your GridAI password using this link (expires in 30 minutes): {reset_url}"
    return send_email(to_email, subject, html, text, console_fallback=False)
