import spacy
import re
from typing import Dict, List, Any

# Indian PII regexes + general
default_patterns = {
    "Email": r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
    "Phone Number": r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}",
    "Aadhaar Number": r"\b\d{4}\s\d{4}\s\d{4}\b",
    "PAN Number": r"\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b",
    "IFSC Code": r"\b[A-Z]{4}0[A-Z0-9]{6}\b",
    "Credit Card": r"\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|6(?:011|5[0-9][0-9])[0-9]{12}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|(?:2131|1800|35\d{3})\d{11})\b"
}

class RedactorEngine:
    def __init__(self):
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except:
            import spacy.cli
            spacy.cli.download("en_core_web_sm")
            self.nlp = spacy.load("en_core_web_sm")
        
        self.patterns = default_patterns.copy()
        print("Model loaded.")

    def add_custom_pattern(self, name: str, pattern: str):
        self.patterns[name] = pattern

    def redact_text(self, text: str, style: str = "[REDACTED]") -> Dict[str, Any]:
        """
        Runs both regex and spacy NER. Redacts all identified PII.
        Returns multiple fields needed by frontend.
        """
        redacted_text = text
        pii_found = []
        
        # 1. Spacy NER
        doc = self.nlp(text)
        entities = []
        target_labels = {"PERSON", "ORG", "GPE"}
        for ent in doc.ents:
            if ent.label_ in target_labels:
                # To easily replace from end to beginning to avoid index shift
                entities.append({
                    "start": ent.start_char,
                    "end": ent.end_char,
                    "text": ent.text,
                    "type": ent.label_,
                    "confidence": 0.95 # Spacy models dont emit proba natively easily in v3 fast pipeline
                })
        
        # 2. Regexes
        for p_name, p_regex in self.patterns.items():
            for match in re.finditer(p_regex, text):
                entities.append({
                    "start": match.start(),
                    "end": match.end(),
                    "text": match.group(),
                    "type": p_name,
                    "confidence": 1.0
                })
        
        # Sort entities by start index descending, so we can replace safely
        entities = sorted(entities, key=lambda x: x["start"], reverse=True)
        
        # Handle overlapping entities (skip if overlapping to avoid messing up indices)
        filtered_ents = []
        last_start = len(text) + 1
        for ent in entities:
            if ent["end"] <= last_start:
                filtered_ents.append(ent)
                last_start = ent["start"]
        
        # Apply redactions
        for ent in filtered_ents:
            start, end = ent["start"], ent["end"]
            replacement = ""
            if style == "MASKED":
                # E.g. replace all except last 4 if long enough, else just asterisks
                if len(ent["text"]) > 4 and ent["type"] in ["Credit Card", "Aadhaar Number", "Phone Number"]:
                    replacement = "X" * (len(ent["text"]) - 4) + ent["text"][-4:]
                else:
                    replacement = "X" * len(ent["text"])
            else:
                replacement = "[REDACTED]"
            
            redacted_text = redacted_text[:start] + replacement + redacted_text[end:]
            
            # Store found for stats, but return the original text so frontend can highlight
            pii_found.append({
                "type": ent["type"],
                "text": ent["text"],
                "confidence": ent["confidence"],
                "start": ent["start"],
                "end": ent["end"]
            })

        # Summary stats
        type_counts = {}
        for p in pii_found:
            type_counts[p["type"]] = type_counts.get(p["type"], 0) + 1
            
        # Risk Score Calculation
        risk_weights = {
            "Credit Card": 10,
            "Aadhaar Number": 10,
            "PAN Number": 10,
            "Phone Number": 7,
            "Email": 5,
            "IFSC Code": 5,
            "PERSON": 3,
            "ORG": 2,
            "GPE": 1
        }
        
        total_risk = sum(risk_weights.get(p["type"], 5) for p in pii_found)
        risk_score = min(total_risk * 2, 100) # Scale it up slightly so small docs still show some risk
        
        if risk_score > 75:
            risk_level = "Critical"
        elif risk_score > 50:
            risk_level = "High"
        elif risk_score > 20:
            risk_level = "Medium"
        elif risk_score > 0:
            risk_level = "Low"
        else:
            risk_level = "Minimal"
            
        return {
            "original_text": text,
            "redacted_text": redacted_text,
            "pii_found": pii_found,
            "total_detected": len(pii_found),
            "stats": type_counts,
            "risk_score": risk_score,
            "risk_level": risk_level
        }
