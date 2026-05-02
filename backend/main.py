from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from langchain.text_splitter import RecursiveCharacterTextSplitter
import google.generativeai as genai
import base64, io, os
from pypdf import PdfReader
from dotenv import load_dotenv

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
chat_model = genai.GenerativeModel("gemini-1.5-flash")


def embed_text(text: str) -> list[float]:
    result = genai.embed_content(
        model="models/text-embedding-004",
        content=text,
        task_type="retrieval_document",
    )
    return result["embedding"]


class UploadRequest(BaseModel):
    fileName: str
    base64PDF: str


class ChatRequest(BaseModel):
    question: str
    context: list[str]


@app.get("/")
def health():
    return {"status": "ok"}


@app.post("/upload")
async def upload_pdf(body: UploadRequest):
    pdf_bytes = base64.b64decode(body.base64PDF)
    reader = PdfReader(io.BytesIO(pdf_bytes))
    full_text = " ".join(p.extract_text() or "" for p in reader.pages)

    chunks = splitter.split_text(full_text)

    results = []
    for i, chunk in enumerate(chunks):
        embedding = embed_text(chunk)
        results.append({
            "content": chunk,
            "embedding": embedding,
            "index": i,
        })

    return {"chunks": results}


@app.post("/embed")
async def embed_query(body: dict):
    question = body["question"]
    result = genai.embed_content(
        model="models/text-embedding-004",
        content=question,
        task_type="retrieval_query",
    )
    return {"embedding": result["embedding"]}


@app.post("/chat")
async def chat(body: ChatRequest):
    context = "\n\n".join(body.context)

    prompt = f"""You are a helpful document assistant.
Answer ONLY from the context below.
If the answer is not in the context, say "I couldn't find that in the document."

Context:
{context}

Question: {body.question}"""

    def generate():
        response = chat_model.generate_content(prompt, stream=True)
        for chunk in response:
            if chunk.text:
                yield chunk.text

    return StreamingResponse(generate(), media_type="text/plain")