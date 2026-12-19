"""Run against a local live Uvicorn worker. Use only the synthetic prompts below."""
import os
import threading
import time
import httpx
import psutil
from dotenv import load_dotenv

load_dotenv()
samples = dict(eng_Latn="My car stopped.", hin_Deva="मेरी कार रुक गई।", mar_Deva="माझी गाडी थांबली.",
               kan_Knda="ನನ್ನ ಕಾರು ನಿಂತಿದೆ.", tam_Taml="என் கார் நின்றுவிட்டது.")
base = "http://127.0.0.1:8000"
health = httpx.get(base + "/health").raise_for_status().json()
process = psutil.Process(int(os.environ["BENCHMARK_WORKER_PID"]))
peak = [0]


def sample():
    while True:
        peak[0] = max(peak[0], process.memory_info().rss)
        time.sleep(0.05)


threading.Thread(target=sample, daemon=True).start()
with httpx.Client(base_url=base, headers={"x-api-key": os.environ["TRANSLATION_SERVICE_API_KEY"]},
                  timeout=120) as client:
    for src, text in samples.items():
        for dst in samples:
            if src == dst:
                continue
            start = time.monotonic()
            item = client.post("/translate", json=dict(text=text, source_language=src,
                                                       target_language=dst)).raise_for_status().json()
            assert item["translated_text"].strip() and item["translated_text"] != text
            print(src, dst, round(time.monotonic()-start, 2), item["translated_text"])
print("Peak sampled worker RSS MiB", round(peak[0]/1048576))
