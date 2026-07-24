def test_customer_crud(client, customer_payload):
    created = client.post("/customers", json=customer_payload)
    assert created.status_code == 201
    customer_id = created.json()["id"]

    listed = client.get("/customers?search=Northstar")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    fetched = client.get(f"/customer/{customer_id}")
    assert fetched.json()["email"] == "avery@example.com"

    updated = client.put(
        f"/customer/{customer_id}", json={"status": "proposal", "phone": "+1 555 0100"}
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "proposal"

    deleted = client.delete(f"/customer/{customer_id}")
    assert deleted.status_code == 204
    assert client.get(f"/customer/{customer_id}").status_code == 404


def test_duplicate_email_returns_conflict(client, customer_payload):
    assert client.post("/customers", json=customer_payload).status_code == 201
    response = client.post("/customers", json=customer_payload)
    assert response.status_code == 409
