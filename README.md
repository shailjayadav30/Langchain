# Chat with a PDF (LangChain + Gemini)

A small command-line RAG (retrieval-augmented generation) app. It reads a PDF, finds the parts relevant to your question, and has Google Gemini answer from them, along with the page numbers it used.

## Setup

You need Node.js 22.3 or later (or 20.16+ on the 20.x line) and a [Gemini API key](https://aistudio.google.com/apikey).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   GOOGLE_API_KEY=your_api_key_here
   ```

   `.env` is listed in `.gitignore`, so your key stays out of git.

## Usage

Run it from the project root:

```bash
node index.js
```

Ask questions at the prompt, and type `exit` to quit:

```text
Ask any question: What topics does this PDF cover?
result <answer>  source:  1, 3

Ask any question: exit
```

To use a different PDF, replace `test.pdf` or change the path passed to `PDFLoader` in `index.js`.

## How it works

On startup:

1. **Load:** `PDFLoader` reads `test.pdf`, one document per page.
2. **Split:** `RecursiveCharacterTextSplitter` cuts the pages into chunks.
3. **Embed and store:** each chunk is embedded with Gemini and kept in an in-memory vector store.

For each question:

1. **Retrieve:** a similarity search finds the closest chunks.
2. **Answer:** Gemini receives those chunks, the recent chat history and your question.
3. **Cite:** the answer is printed with the page numbers of the retrieved chunks.

## Configuration

These values are set directly in `index.js`:

| Setting | Value |
| --- | --- |
| PDF file | `test.pdf` |
| Chat model | `gemini-3.5-flash-lite` |
| Embedding model | `gemini-embedding-001` |
| Chunk size / overlap | 1000 / 200 characters |
| Chunks retrieved per question | 4 |
| Chat history kept | Last 3 question-and-answer pairs |

## Limitations

- The vector store is in memory, so the PDF is embedded again on every run.
- Follow-up questions are searched exactly as typed. Gemini sees the chat history when answering, but a vague follow-up such as "tell me more about that" may retrieve the wrong chunks.
- The listed pages are those of the retrieved chunks, not necessarily the ones the answer relied on.
- PDF text and your questions are sent to the Gemini API, so avoid confidential documents unless that is acceptable.
