import asyncio
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import async_session_factory
from app.models.user import User, RoleEnum
from app.utils.auth import hash_password
from sqlalchemy import select

async def main():
    users_to_create = [
        {"email": "udaya.as@wisewit.com", "full_name": "Udaya", "password": "Password123!"},
        {"email": "akshay.kumar@wisewit.ai", "full_name": "Akshay", "password": "Password123!"}
    ]

    async with async_session_factory() as session:
        for user_data in users_to_create:
            # Check if user exists
            result = await session.execute(select(User).where(User.email == user_data["email"]))
            existing_user = result.scalar_one_or_none()
            
            if existing_user:
                print(f"User {user_data['email']} already exists. Updating to verified and setting new password.")
                existing_user.is_verified = True
                existing_user.is_active = True
                existing_user.hashed_password = hash_password(user_data["password"])
            else:
                print(f"Creating user {user_data['email']}.")
                new_user = User(
                    email=user_data["email"],
                    full_name=user_data["full_name"],
                    hashed_password=hash_password(user_data["password"]),
                    role=RoleEnum.ADMIN,
                    is_active=True,
                    is_verified=True
                )
                session.add(new_user)
        
        await session.commit()
        print("Done! Both accounts are created and verified.")

if __name__ == "__main__":
    asyncio.run(main())
