from fastapi import APIRouter, status

from app.models import Payment
from app.routers.deps import SessionDep, get_or_404

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_payment(payment_id: int, session: SessionDep):
    session.delete(get_or_404(session, Payment, payment_id))
    session.commit()
