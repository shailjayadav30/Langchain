import "dotenv/config";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import readline from "node:readline/promises";

const loader = new PDFLoader("test.pdf");

const docs = await loader.load();
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

const chunks = await splitter.splitDocuments(docs);
const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
});

const vectoreStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
// const result = await vectoreStore.similaritySearch(
//   "Tell me what are the projects that  i have to build",
// );

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
});

const readLine = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
// const question = "Tell me what are the projects that  i have to build";
const history = [];
while (true) {
  const question = (await readLine.question("\nAsk any question: ")).trim();
  if (!question) continue;
  if (question.toLowerCase() === "exit") break;
  let searchQues = question;
  try {
    if (history.length > 0) {
      const rewritten = await llm.invoke([
        ...history,
        [
          "human",
          `Rewrite this follow-up as a standalone question using the chat above. Return only the question.\nFollow-up: ${question}`,
        ],
      ]);
      searchQues = rewritten.content;
    }
    const docsFound = await vectoreStore.similaritySearch(searchQues, 4);

    const context = docsFound.map((d) => d.pageContent).join("\n\n");

    const answer = await llm.invoke([
      [
        "system",
        `Answer using the PDF context below. Connect related pieces and give a complete answer. Say "I don't know" only if nothing related is there.\n\nContext:\n${context}`,
      ],
      ...history,
      ["human", question],
    ]);
    //   console.log("Context sent:\n", context);
    const pages = [...new Set(docsFound.map((d) => d.metadata.loc.pageNumber))];

    console.log("result", answer.content, " source: ", pages.join(", "));
    history.push(["human", question], ["ai", answer.content]);
    if (history.length > 6) history.splice(0, 2);
  } catch (error) {
    console.log("Error", error);
  }
}

readLine.close();
// console.log("pdf pages", docs.length);
// console.log("Docs", docs[0].pageContent.slice(0, 300));
// console.log("chunks:", chunks.length);
// console.log("chunk 0", chunks[0].metadata.pdf.info);
// console.log("chunk 1", chunks[1]);

// console.log("result", result);
