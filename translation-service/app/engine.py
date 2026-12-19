import json
import os
import re
from pathlib import Path

LANGUAGES = json.loads((Path(__file__).parent.parent / "languages.json").read_text())
EN = "eng_Latn"
MODELS = {
    "en-indic": "2cfd0a20057756d756bf3e53528f492afc52f91a",
    "indic-en": "d66a2122ad6d28184f3dc3797b652bd80ae3f65f",
}
# Split sensitive spans out of the inference input. Reassemble verbatim even on pivot.
KEEP = re.compile(
    r"((?:https?://|www\.)\S+|[\w.+-]+@[\w.-]+|"
    r"\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b|"
    r"\b(?:pay|order|txn|ref|booking)[_:#-][\w-]+|"
    r"\b(?=[\w-]*\d)[a-z0-9_-]*[a-z][a-z0-9_-]*\b|"
    r"[+−-]?\d(?:[\d.,:/ -]*\d)?(?:\s?(?:km/h|km|mph|kg|psi|rpm|cm|mm|ml|am|pm)\b)?|"
    r"\b(?:ABS|ECU|OBD|VIN|GPS|OTP|CNG|UPI)\b|\r?\n)", re.I)


class Engine:
    def __init__(self):
        import torch
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
        from .processing import Processor

        self.torch = torch
        torch.set_num_threads(int(os.getenv("CPU_THREADS", "4")))
        self.processor = Processor()
        self.models = {}
        self.errors = {}
        for direction, revision in MODELS.items():
            repo = os.getenv(direction.upper().replace("-", "_") + "_MODEL",
                             f"ai4bharat/indictrans2-{direction}-dist-200M")
            options = dict(trust_remote_code=True, revision=os.getenv(
                direction.upper().replace("-", "_") + "_REVISION", revision))
            try:
                tokenizer = AutoTokenizer.from_pretrained(repo, **options)
                model = AutoModelForSeq2SeqLM.from_pretrained(
                    repo, use_safetensors=True, **options).eval()
                self.models[direction] = tokenizer, model
            except Exception as exc:
                while exc.__cause__ is not None:
                    exc = exc.__cause__
                status = getattr(getattr(exc, "response", None), "status_code", None)
                self.errors[direction] = f"HTTP_{status}" if status else type(exc).__name__
                print("Model unavailable:", direction, self.errors[direction], flush=True)

    def available(self, src, dst):
        return ((src == EN or "indic-en" in self.models) and
                (dst == EN or "en-indic" in self.models))

    def direct(self, texts, src, dst):
        tok, model = self.models["en-indic" if src == EN else "indic-en"]
        results = []
        for start in range(0, len(texts), 8):
            batch = self.processor.preprocess_batch(texts[start:start+8], src_lang=src, tgt_lang=dst)
            inputs = tok(batch, padding=True, truncation=False, return_tensors="pt")
            if inputs.input_ids.shape[1] > 256:
                raise ValueError("Input too complex")
            with self.torch.inference_mode():
                output = model.generate(**inputs, num_beams=2, max_length=256)
            if output.shape[1] >= 256:
                raise ValueError("Output truncated")
            decoded = tok.batch_decode(output, skip_special_tokens=True)
            results.extend(self.processor.postprocess_batch(decoded, lang=dst))
        return results

    def translate(self, texts, src, dst):
        if src not in LANGUAGES or dst not in LANGUAGES:
            raise ValueError("Unsupported pair")
        if src == dst:
            return texts
        rows = [KEEP.split(text) for text in texts]
        pieces = dict.fromkeys(s.strip() for row in rows for s in row[::2]
                               if any(c.isalpha() for c in s))
        if len(pieces) > 64:
            raise ValueError("Too many fragments")
        if pieces:
            batch = list(pieces)
            if EN not in (src, dst):
                batch = self.direct(batch, src, EN)
                src = EN
            for key, result in zip(pieces, self.direct(batch, src, dst), strict=True):
                if not result.strip() or re.search(r"\d", result):
                    raise ValueError("Unsafe output")
                pieces[key] = result.strip()
        for row in rows:
            for i in range(0, len(row), 2):
                key = row[i].strip()
                if key in pieces:
                    row[i] = row[i].replace(key, pieces[key])
        return ["".join(row) for row in rows]
