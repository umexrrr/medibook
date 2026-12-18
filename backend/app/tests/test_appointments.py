from datetime import date, timedelta
from app.tests.conftest import get_auth_headers


def _next_weekday(days_ahead: int = 4) -> date:
    d = date.today() + timedelta(days=days_ahead)
    while d.weekday() == 6:  # Sunday is off in seed
        d += timedelta(days=1)
    return d


def test_booking_double_booking_cancel_and_reschedule(client):
    patient_headers = get_auth_headers(client, "patient2@medibook.demo", "Patient@123")
    patient3_headers = get_auth_headers(client, "patient3@medibook.demo", "Patient@123")
    doc_headers = get_auth_headers(client, "aarav.sharma@medibook.demo", "Doctor@123")

    doctors = client.get("/api/doctors?search=Aarav%20Sharma").json()
    doctor_id = doctors[0]["id"]
    target_date = _next_weekday(5)

    # 1. Book valid slot 10:00
    book_resp = client.post(
        "/api/appointments",
        headers=patient_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date.isoformat(),
            "start_time": "10:00:00",
            "reason_for_visit": "Pytest cardiac checkup",
        },
    )
    assert book_resp.status_code == 201, book_resp.text
    appt_id = book_resp.json()["id"]
    assert book_resp.json()["status"] == "Pending"

    # 2. Double booking the exact same slot must fail with 409 Conflict
    dup_book = client.post(
        "/api/appointments",
        headers=patient3_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date.isoformat(),
            "start_time": "10:00:00",
            "reason_for_visit": "Concurrent booking attempt",
        },
    )
    assert dup_book.status_code == 409

    # 3. Booking outside working hours (e.g. 22:00) must fail with 400
    outside_resp = client.post(
        "/api/appointments",
        headers=patient_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date.isoformat(),
            "start_time": "22:00:00",
        },
    )
    assert outside_resp.status_code == 400

    # 4. Booking during break time (13:00) must fail with 400
    break_resp = client.post(
        "/api/appointments",
        headers=patient_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date.isoformat(),
            "start_time": "13:00:00",
        },
    )
    assert break_resp.status_code == 400

    # 5. Booking on a blocked date (today + 10 days for Dr. Aarav Sharma) must fail
    blocked_date = (date.today() + timedelta(days=10)).isoformat()
    blocked_resp = client.post(
        "/api/appointments",
        headers=patient_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": blocked_date,
            "start_time": "10:00:00",
        },
    )
    assert blocked_resp.status_code == 400

    # 6. Reschedule appointment to 11:30
    resched_resp = client.post(
        f"/api/appointments/{appt_id}/reschedule",
        headers=patient_headers,
        json={
            "appointment_date": target_date.isoformat(),
            "start_time": "11:30:00",
            "reason": "Prefer later morning",
        },
    )
    assert resched_resp.status_code == 200
    assert resched_resp.json()["start_time"].startswith("11:30")

    # 7. Doctor confirms appointment
    confirm_resp = client.post(f"/api/appointments/{appt_id}/confirm", headers=doc_headers)
    assert confirm_resp.status_code == 200
    assert confirm_resp.json()["status"] == "Confirmed"

    # 8. Demo payment success
    pay_resp = client.post(
        f"/api/payments/appointment/{appt_id}/demo-pay",
        headers=patient_headers,
        json={"outcome": "success", "payment_method": "demo_upi"},
    )
    assert pay_resp.status_code == 200
    assert pay_resp.json()["status"] == "Success"

    # 9. Cancel appointment -> frees the 11:30 slot so patient3 can book it
    cancel_resp = client.post(
        f"/api/appointments/{appt_id}/cancel",
        headers=patient_headers,
        json={"cancellation_reason": "Plan changed"},
    )
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "Cancelled"

    rebook_resp = client.post(
        "/api/appointments",
        headers=patient3_headers,
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date.isoformat(),
            "start_time": "11:30:00",
        },
    )
    assert rebook_resp.status_code == 201
