import asyncio
import sys
import os

# Add the app directory to the sys.path so we can import from app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.utils.email import send_password_reset_email

async def main():
    email = "akshay.kumar@wisewit.ai"
    print(f"Sending test password reset email to {email}...")
    result = await send_password_reset_email(email, "TEST-TOKEN-XYZ-123")
    if result:
        print("Test email sent successfully!")
    else:
        print("Failed to send test email. Check the logs for details.")

if __name__ == "__main__":
    asyncio.run(main())
