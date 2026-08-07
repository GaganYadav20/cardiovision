import jwt
from fastapi import Request, HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import os
from uuid import UUID

# This should match the backend secret exactly
JWT_SECRET = os.getenv("JWT_SECRET", "defaultSecretKeyWhichShouldBeVeryLongAndSecureForHS512AlgorithmYesItNeedsToBeLonger")
JWT_ALGORITHM = "HS512"

security = HTTPBearer()

async def verify_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> UUID:
    """
    Verify the JWT token and return the user_id.
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        return UUID(user_id)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
