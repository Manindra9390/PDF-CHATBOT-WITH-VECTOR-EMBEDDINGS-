# PDF Chatbot with Vector Embeddings

A Flask-based chatbot that can answer questions based on uploaded PDF documents using vector embeddings and Google Gemini API.

## Features

✅ **PDF Document Processing**: Extract and process text from PDF files  
✅ **Vector Embeddings**: Convert document content into searchable vector embeddings  
✅ **Persistent Storage**: Store embeddings in ChromaDB for fast retrieval  
✅ **Context-Aware Responses**: Generate answers based on relevant document content  
✅ **Modern UI**: Clean, responsive web interface  
✅ **Real-time Search**: Fast vector similarity search during conversations  

## Setup Instructions

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Environment

Create a `.env` file in the project root:

```env
GOOGLE_API_KEY=your_google_gemini_api_key_here
```

Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey).

### 3. Add PDF Documents

Place your PDF files in the `documents/` folder:

```
documents/
├── document1.pdf
├── document2.pdf
└── document3.pdf
```

### 4. Process Documents (One-time Setup)

Run the vector setup script to process your PDFs:

```bash
python vector_setup.py
```

This will:
- Extract text from all PDFs in the `documents/` folder
- Split text into overlapping chunks
- Generate vector embeddings using sentence-transformers
- Store embeddings in ChromaDB for fast retrieval

### 5. Start the Chatbot

```bash
python app.py
```

The chatbot will be available at `http://localhost:8080`

## Usage

1. **Upload PDFs**: Place your PDF files in the `documents/` folder
2. **Process Documents**: Run `python vector_setup.py` (one-time setup)
3. **Start Chatbot**: Run `python app.py`
4. **Ask Questions**: Use the web interface to ask questions about your documents

## How It Works

### Document Processing (`vector_setup.py`)

- **Text Extraction**: Uses PyPDF2 to extract text from PDF files
- **Text Chunking**: Splits documents into overlapping chunks for better context
- **Embedding Generation**: Uses sentence-transformers to create vector embeddings
- **Vector Storage**: Stores embeddings in ChromaDB for persistent storage

### Chatbot (`app.py`)

- **Query Processing**: Converts user questions into vector embeddings
- **Similarity Search**: Finds most relevant document chunks using vector similarity
- **Context Retrieval**: Retrieves relevant context from the vector database
- **Response Generation**: Uses Google Gemini API to generate answers based on retrieved context

### Vector Database

- **Storage**: ChromaDB for persistent vector storage
- **Search**: Cosine similarity for finding relevant document chunks
- **Metadata**: Tracks source files and chunk information

## File Structure

```
chatbox/
├── app.py                 # Main Flask application
├── vector_setup.py        # PDF processing and vector setup
├── requirements.txt       # Python dependencies
├── .env                  # Environment variables (create this)
├── documents/            # Place PDF files here
├── vector_db/           # ChromaDB storage (auto-created)
├── processing_info.json  # Processing statistics (auto-created)
├── templates/
│   └── index.html       # Web interface
└── static/
    ├── style.css        # Styling
    └── script.js        # Frontend JavaScript
```

## API Endpoints

- `GET /` - Main chat interface
- `POST /chat` - Send message and get response
- `GET /status` - Check vector database status

## Configuration Options

### Vector Setup (`vector_setup.py`)

- **Chunk Size**: Default 1000 characters per chunk
- **Overlap**: Default 200 characters overlap between chunks
- **Embedding Model**: `all-MiniLM-L6-v2` (fast and effective)

### Chatbot (`app.py`)

- **Top-k Retrieval**: Default 3 most relevant chunks
- **Context Window**: Combines multiple chunks for comprehensive answers

## Troubleshooting

### Common Issues

1. **No documents found**: Ensure PDF files are in the `documents/` folder
2. **API key error**: Check your `.env` file has the correct Google API key
3. **Vector database not ready**: Run `python vector_setup.py` first
4. **Import errors**: Install all dependencies with `pip install -r requirements.txt`

### Performance Tips

- **Large PDFs**: Consider splitting very large documents
- **Many Documents**: Process documents in batches if you have hundreds
- **Memory Usage**: Vector embeddings are stored on disk, not in memory

## Advanced Usage

### Adding New Documents

1. Add new PDF files to `documents/` folder
2. Run `python vector_setup.py` again
3. The script will reprocess all documents and update the vector database

### Customizing Embeddings

Edit `vector_setup.py` to change:
- Embedding model (line 20)
- Chunk size and overlap (line 50)
- Vector database settings

### Customizing Responses

Edit `app.py` to modify:
- Prompt templates (lines 95-105)
- Number of retrieved chunks (line 60)
- Response generation logic

## Dependencies

- **Flask**: Web framework
- **ChromaDB**: Vector database
- **sentence-transformers**: Text embeddings
- **PyPDF2**: PDF text extraction
- **requests**: HTTP client for API calls
- **python-dotenv**: Environment variable management

## License

This project is open source and available under the MIT License. 