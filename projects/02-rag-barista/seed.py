"""Optional: seed Firestore with menu items + embeddings for Vector Search.

    gcloud firestore databases create --database=coffee-menu --location=$REGION
    python3 seed.py
"""
import json
import os

from google import genai
from google.cloud import firestore
from google.cloud.firestore_v1.vector import Vector

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-004")

db = firestore.Client(database=os.getenv("FIRESTORE_DATABASE", "coffee-menu"))
client = genai.Client(vertexai=True, project=os.environ["PROJECT_ID"], location=os.getenv("REGION", "us-central1"))

with open("menu.json", encoding="utf-8") as f:
    menu_items = json.load(f)

for item in menu_items:
    doc_id = item["name"].lower().replace(" ", "-")
    emb = client.models.embed_content(model=EMBEDDING_MODEL, contents=f"{item['name']}: {item['description']}")
    item["embedding"] = Vector(emb.embeddings[0].values)
    db.collection("menu").document(doc_id).set(item)

print(f"Seeded {len(menu_items)} menu items with embeddings.")
