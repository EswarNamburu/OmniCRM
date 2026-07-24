def test_notes_and_timeline(client, customer_payload):
    customer_id = client.post("/customers", json=customer_payload).json()["id"]
    note = client.post(
        "/notes",
        json={"customer_id": customer_id, "content": "Needs rollout before Q4.", "author": "Sam"},
    )
    assert note.status_code == 201

    notes = client.get(f"/notes/{customer_id}")
    assert notes.status_code == 200
    assert notes.json()[0]["content"] == "Needs rollout before Q4."

    timeline = client.get(f"/timeline/{customer_id}")
    assert len(timeline.json()) == 2
    assert timeline.json()[0]["kind"] == "note_added"


def test_ai_fallback_uses_customer_context(client, customer_payload, monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    customer_id = client.post("/customers", json=customer_payload).json()["id"]
    response = client.post(f"/ai/next-best-action/{customer_id}", json={})
    assert response.status_code == 200
    assert response.json()["provider"] == "demo-fallback"
    assert "Avery" in response.json()["result"]


def test_unknown_ai_feature(client, customer_payload):
    customer_id = client.post("/customers", json=customer_payload).json()["id"]
    assert client.post(f"/ai/unknown/{customer_id}", json={}).status_code == 404
