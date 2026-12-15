from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, get_password_hash, verify_password
from app.database import get_db
from app.models.progress import LearnerProfile
from app.models.user import User, UserRole
from app.schemas.user import Token, UserCreate, UserProfileUpdate, UserResponse

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_or_create_profile(db: Session, user: User) -> LearnerProfile:
    profile = db.query(LearnerProfile).filter(LearnerProfile.user_id == user.id).first()
    if profile is None:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        default_name = user.email.split("@")[0].replace(".", " ").title()
        profile = LearnerProfile(
            user_id=user.id,
            display_name=default_name,
            streak_days=1,
            last_login_date=today,
            xp=0,
            level=1,
            module_progress={},
            completed_challenges=[],
            quiz_scores={},
            activity_log={today: {"active": True, "modulesCompleted": 0}},
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _to_user_response(user: User, profile: LearnerProfile | None) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        role=user.role,
        display_name=profile.display_name if profile else user.email.split("@")[0],
        research_focus=profile.research_focus if profile else None,
    )


def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise credentials_exception
    return user


@router.post("/register", response_model=UserResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    role_enum = UserRole.instructor if user_in.role == "instructor" else UserRole.student
    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        role=role_enum,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    display_name = (user_in.display_name or "").strip() or user_in.email.split("@")[0].replace(".", " ").title()
    profile = LearnerProfile(
        user_id=new_user.id,
        display_name=display_name,
        research_focus=user_in.research_focus,
        streak_days=1,
        last_login_date=today,
        xp=0,
        level=1,
        module_progress={},
        completed_challenges=[],
        quiz_scores={},
        activity_log={today: {"active": True, "modulesCompleted": 0}},
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)

    return _to_user_response(new_user, profile)


@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")

    access_token = create_access_token(subject=user.email)
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def read_users_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)
    return _to_user_response(current_user, profile)


@router.patch("/me", response_model=UserResponse)
def update_users_me(
    updates: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)
    if updates.display_name is not None:
        cleaned = updates.display_name.strip()
        if cleaned:
            profile.display_name = cleaned
    if updates.research_focus is not None:
        profile.research_focus = updates.research_focus.strip() or None
    db.commit()
    db.refresh(profile)
    return _to_user_response(current_user, profile)
