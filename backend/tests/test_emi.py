from datetime import date

import pytest

from app.services.emi import DebtTerms, Prepayment, standard_emi, summarize_debt

HOME = DebtTerms(
    principal=1000000,
    annual_rate=8.5,
    tenure_months=240,
    disbursed_on=date(2024, 1, 5),
    emi_start_date=date(2024, 2, 5),
)


def test_standard_emi_matches_bank_formula():
    assert standard_emi(1000000, 8.5, 240) == pytest.approx(8678.23, abs=0.01)


def test_emis_paid_by_date_and_balance_reduces():
    summary, rows = summarize_debt(HOME, [], date(2026, 1, 10))
    assert summary.emis_paid == 24
    assert summary.emis_total == 240
    assert 940000 < summary.outstanding < 970000
    assert summary.next_emi_date == date(2026, 2, 5)
    assert rows[-1].closing_balance == 0


def test_prepayment_shortens_tenure():
    summary, _ = summarize_debt(HOME, [Prepayment(paid_on=date(2025, 6, 1), amount=200000)], date(2026, 1, 10))
    assert summary.emis_total < 200
    assert summary.outstanding < 780000


def test_education_moratorium_capitalises_interest():
    edu = DebtTerms(
        principal=500000,
        annual_rate=10,
        tenure_months=84,
        disbursed_on=date(2024, 7, 1),
        emi_start_date=date(2027, 7, 1),
    )
    summary, _ = summarize_debt(edu, [], date(2026, 1, 1))
    assert summary.in_moratorium
    assert summary.capitalised_interest == pytest.approx(500000 * 0.10 * 1065 / 365, abs=1)
    assert summary.outstanding == 500000
    assert summary.next_emi_date == date(2027, 7, 1)
