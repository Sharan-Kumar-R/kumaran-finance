from datetime import date
from typing import Annotated

from fastapi import Depends, HTTPException
from sqlmodel import Session

from app.db import get_session

SessionDep = Annotated[Session, Depends(get_session)]


def today() -> date:
    return date.today()


TodayDep = Annotated[date, Depends(today)]


def get_or_404(session: Session, model, item_id: int):
    item = session.get(model, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail=f"{model.__name__} not found")
    return item
