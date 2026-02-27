from fastapi import FastAPI, File, UploadFile, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import io
import PyPDF2
from pii_engine import RedactorEngine

app = FastAPI(title="SecureAI – Intelligent PII Redactor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = RedactorEngine()

class TextRequest(BaseModel):
    text: str
    redact_style: str = "[REDACTED]"

class CustomPattern(BaseModel):
    name: str
    pattern: str

@app.post("/api/redact/text")
async def redact_text(req: TextRequest):
    result = engine.redact_text(req.text, req.redact_style)
    return result

@app.post("/api/redact/file")
async def redact_file(file: UploadFile = File(...), redact_style: str = Form("[REDACTED]")):
    contents = await file.read()
    if file.filename.endswith(".txt"):
        text = contents.decode("utf-8", errors="replace")
        result = engine.redact_text(text, redact_style)
        return {"filename": file.filename, "result": result}
    
    elif file.filename.endswith(".pdf"):
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(contents))
        text = ""
        for page in pdf_reader.pages:
            t = page.extract_text()
            if t: text += t + "\n"
        result = engine.redact_text(text, redact_style)
        return {"filename": file.filename, "result": result}
    
    return JSONResponse(status_code=400, content={"message": "Unsupported file format. Please upload .txt or .pdf"})

@app.post("/api/patterns/add")
async def add_pattern(pattern: CustomPattern):
    engine.add_custom_pattern(pattern.name, pattern.pattern)
    return {"message": f"Pattern {pattern.name} added successfully."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
