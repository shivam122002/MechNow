"""CPU preprocessing following AI4Bharat/IndicTrans2 inference/engine.py."""
import re
from indicnlp.normalize.indic_normalize import IndicNormalizerFactory
from indicnlp.tokenize import indic_tokenize, indic_detokenize
from indicnlp.transliterate.unicode_transliterate import UnicodeIndicTransliterator as Script
from sacremoses import MosesTokenizer, MosesDetokenizer, MosesPunctNormalizer

ISO = {"hin_Deva": "hi", "mar_Deva": "mr", "kan_Knda": "kn", "tam_Taml": "ta", "eng_Latn": "en"}


# Conservative chat shorthand. Leave names, identifiers and unknown words intact.
HINDI = {
    "aa": "आ", "a": "आ", "rha": "रहा", "raha": "रहा", "rhi": "रही",
    "rahi": "रही", "hu": "हूँ", "hun": "हूँ", "hoon": "हूँ",
    "raste": "रास्ते", "raaste": "रास्ते", "me": "में", "mein": "में",
    "main": "मैं", "mai": "मैं", "hi": "ही", "abhi": "अभी", "jaldi": "जल्दी",
    "pahuch": "पहुँच", "pahunch": "पहुँच", "gaya": "गया", "gya": "गया",
    "hai": "है", "nahi": "नहीं", "nhi": "नहीं", "par": "पर", "se": "से",
    "thodi": "थोड़ी", "der": "देर", "aao": "आओ", "ji": "जी",
}


def normalize_hindi(text):
    if not re.search(r"\b(?:rha|raha|rhi|rahi|raste|raaste|pahunch|pahuch|jaldi)\b", text, re.I):
        return text
    return re.sub(r"\b[a-z]+\b", lambda m: HINDI.get(m[0].lower(), m[0]), text, flags=re.I)


class Processor:
    def __init__(self):
        self.tokenizer = MosesTokenizer(lang="en")
        self.normalizer = MosesPunctNormalizer()
        self.decoder = MosesDetokenizer(lang="en")

    def preprocess_batch(self, texts, src_lang, tgt_lang):
        iso = ISO[src_lang]
        def clean(text):
            if iso == "en":
                return " ".join(self.tokenizer.tokenize(self.normalizer.normalize(text), escape=False))
            if iso == "hi":
                text = normalize_hindi(text)
            norm = IndicNormalizerFactory().get_normalizer(iso).normalize(text)
            tokens = " ".join(indic_tokenize.trivial_tokenize(norm, iso))
            return Script.transliterate(tokens, iso, "hi").replace(" ् ", "्")
        return [f"{src_lang} {tgt_lang} {clean(t)}" for t in texts]

    def postprocess_batch(self, texts, lang):
        iso = ISO[lang]
        if iso == "en":
            return [self.decoder.detokenize(t.split()) for t in texts]
        return [indic_detokenize.trivial_detokenize(Script.transliterate(t, "hi", iso), iso)
                for t in texts]
