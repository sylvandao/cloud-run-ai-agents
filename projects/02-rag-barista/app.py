"""Streamlit chat UI for the ADK barista agent."""

import asyncio
import os
import uuid

import streamlit as st

import retrieval

st.set_page_config(page_title="Coffee Shop - Barista Bot", page_icon="☕", layout="wide")

# Static, trusted HTML only. Model output is always rendered with st.markdown's
# default escaping (unsafe_allow_html=False) to avoid XSS via LLM output.
st.markdown(
    """
<div style="text-align:center;padding:20px;background:linear-gradient(135deg,#8B5E3C,#6F4E37);
            color:white;border-radius:12px;">
  <h1 style="margin:0;color:white;">☕ Coffee Shop</h1>
  <p style="margin:6px 0 0;opacity:.9;color:white;">Your AI barista, grounded on the real menu.</p>
</div>
""",
    unsafe_allow_html=True,
)


@st.cache_data(ttl=60)
def load_menu_items() -> list[dict]:
    if os.getenv("MENU_BACKEND", "json") == "firestore":
        from google.cloud import firestore

        db = firestore.Client(database=os.getenv("FIRESTORE_DATABASE", "coffee-menu"))
        items = [doc.to_dict() for doc in db.collection("menu").stream()]
        for item in items:
            item.pop("embedding", None)
        return items
    return retrieval.load_menu()


try:
    menu_items = load_menu_items()
except Exception as exc:
    st.error(f"Could not load the menu ({type(exc).__name__}).")
    menu_items = []

with st.sidebar:
    st.markdown("## ☕ Menu")
    for item in menu_items:
        with st.container(border=True):
            st.markdown(f"**{item['name']}** • **${item['price']:.2f}**")
            st.caption(item["description"])
            if item.get("tags"):
                st.markdown(" ".join(f"`{t}`" for t in item["tags"]))
            if item.get("allergens"):
                st.markdown(f"⚠️ *Allergens: {', '.join(item['allergens'])}*")

if "session_id" not in st.session_state:
    st.session_state.session_id = str(uuid.uuid4())
if "runner" not in st.session_state:
    from google.adk.runners import InMemoryRunner

    from agent import app as adk_app

    st.session_state.runner = InMemoryRunner(app=adk_app)
if "messages" not in st.session_state:
    st.session_state.messages = [{"role": "assistant", "content": "Welcome! What can I get started for you today?"}]

for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])

MAX_PROMPT_CHARS = 1000

if prompt := st.chat_input("Ask for a recommendation (e.g. 'What dairy-free pastries do you have?')"):
    prompt = prompt[:MAX_PROMPT_CHARS]
    with st.chat_message("user"):
        st.markdown(prompt)
    st.session_state.messages.append({"role": "user", "content": prompt})

    with st.chat_message("assistant"):
        try:
            events = asyncio.run(
                st.session_state.runner.run_debug(prompt, session_id=st.session_state.session_id, quiet=True)
            )
            reply = "".join(
                part.text
                for event in events
                if event.content and event.content.parts
                for part in event.content.parts
                if part.text
            ) or "Sorry, I couldn't come up with a recommendation. Could you rephrase?"
            st.markdown(reply)
            st.session_state.messages.append({"role": "assistant", "content": reply})
        except Exception as exc:
            st.error(f"Sorry, something went wrong ({type(exc).__name__}). Please try again.")
