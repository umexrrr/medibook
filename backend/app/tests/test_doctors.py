from datetime import date, timedelta
from app.tests.conftest import get_auth_headers


def test_doctor_registration_requires_admin_approval(client):
    specs = client.get("/api/specializations").json()
    spec_id = specs[0]["id"]

    reg_resp = client.post(
        "/api/auth/register/doctor",
        json={
            "email": "dr.newtest@medibook.demo",
            "password": "DoctorPassword123",
            "full_name": "Dr. New Test",
            "specialization_id": spec_id,
            "qualifications": "MBBS, MD",
            "experience_years": 7,
            "consultation_fee": 850,
            "city": "Indore",
        },
    )
    assert reg_resp.status_code == 201
    doc_token = reg_resp.json()["access_token"]
    doc_headers = {"Authorization": f"Bearer {doc_token}"}

    # Doctor profile is pending
    me_doc = client.get("/api/doctors/me/profile", headers=doc_headers)
    assert me_doc.status_code == 200
    doc_id = me_doc.json()["id"]
    assert me_doc.json()["approval_status"] == "pending"

    # Public listing should NOT include pending doctor
    public_docs = client.get("/api/doctors?search=Dr.%20New%20Test").json()
    assert all(d["id"] != doc_id for d in public_docs)

    # Admin approves the doctor
    admin_headers = get_auth_headers(client, "admin@medibook.demo", "Admin@123")
    approve_resp = client.post(f"/api/admin/doctors/{doc_id}/approve", headers=admin_headers)
    assert approve_resp.status_code == 200
    assert approve_resp.json()["approval_status"] == "approved"

    # Now public listing includes the doctor
    public_docs_after = client.get("/api/doctors?search=Dr.%20New%20Test").json()
    assert any(d["id"] == doc_id for d in public_docs_after)


def test_doctor_availability_and_blocked_date_update(client):
    doc_headers = get_auth_headers(client, "aarav.sharma@medibook.demo", "Doctor@123")

    # Update Monday schedule
    avail_resp = client.put(
        "/api/availability/me",
        headers=doc_headers,
        json={
            "rules": [
                {
                    "day_of_week": 0,
                    "start_time": "09:00:00",
                    "end_time": "17:00:00",
                    "slot_duration_minutes": 30,
                    "break_start_time": "13:00:00",
                    "break_end_time": "14:00:00",
                    "is_active": True,
                }
            ]
        },
    )
    assert avail_resp.status_code == 200

    # Add a blocked date
    block_day = (date.today() + timedelta(days=20)).isoformat()
    block_resp = client.post(
        "/api/availability/me/blocked-dates",
        headers=doc_headers,
        json={"blocked_date": block_day, "reason": "Leave"},
    )
    assert block_resp.status_code == 201
    blocked_id = block_resp.json()["id"]

    # Clean up blocked date
    del_resp = client.delete(f"/api/availability/me/blocked-dates/{blocked_id}", headers=doc_headers)
    assert del_resp.status_code == 200
