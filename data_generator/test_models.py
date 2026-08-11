import os
from dotenv import load_dotenv
load_dotenv("../.env")

from google import genai

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

models_to_try = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-1.5-pro",
    "gemini-pro"
]

for m in models_to_try:
    try:
        res = client.models.generate_content(model=m, contents="hi")
        print(f"SUCCESS with {m}")
    except Exception as e:
        print(f"FAILED {m}: {str(e)[:100]}")
