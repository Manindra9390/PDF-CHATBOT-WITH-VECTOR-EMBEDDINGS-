import os
import PyPDF2
import chromadb
from sentence_transformers import SentenceTransformer
import numpy as np
from typing import List, Dict
import json

class PDFVectorProcessor:
    def __init__(self, documents_dir: str = "documents", db_path: str = "vector_db"):
        """
        Initialize the PDF vector processor
        
        Args:
            documents_dir: Directory containing PDF files
            db_path: Path to store the vector database
        """
        self.documents_dir = documents_dir
        self.db_path = db_path
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        self.chroma_client = chromadb.PersistentClient(path=db_path)
        
        # Create or get collection
        self.collection = self.chroma_client.get_or_create_collection(
            name="pdf_documents",
            metadata={"hnsw:space": "cosine"}
        )
    
    def extract_text_from_pdf(self, pdf_path: str) -> str:
        """
        Extract text content from a PDF file
        
        Args:
            pdf_path: Path to the PDF file
            
        Returns:
            Extracted text content
        """
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = ""
                for page_num in range(len(pdf_reader.pages)):
                    page = pdf_reader.pages[page_num]
                    text += page.extract_text() + "\n"
                return text.strip()
        except Exception as e:
            print(f"Error extracting text from {pdf_path}: {e}")
            return ""
    
    def chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """
        Split text into overlapping chunks for better context
        
        Args:
            text: Text to chunk
            chunk_size: Size of each chunk
            overlap: Overlap between chunks
            
        Returns:
            List of text chunks
        """
        chunks = []
        start = 0
        
        while start < len(text):
            end = start + chunk_size
            chunk = text[start:end]
            chunks.append(chunk)
            start = end - overlap
            
            if start >= len(text):
                break
                
        return chunks
    
    def process_pdfs(self):
        """
        Process all PDF files in the documents directory
        """
        if not os.path.exists(self.documents_dir):
            print(f"Documents directory '{self.documents_dir}' not found!")
            return
        
        pdf_files = [f for f in os.listdir(self.documents_dir) if f.lower().endswith('.pdf')]
        
        if not pdf_files:
            print(f"No PDF files found in '{self.documents_dir}' directory!")
            return
        
        print(f"Found {len(pdf_files)} PDF files to process...")
        
        all_chunks = []
        all_metadata = []
        
        for pdf_file in pdf_files:
            pdf_path = os.path.join(self.documents_dir, pdf_file)
            print(f"Processing: {pdf_file}")
            
            # Extract text
            text = self.extract_text_from_pdf(pdf_path)
            if not text:
                print(f"Could not extract text from {pdf_file}")
                continue
            
            # Chunk the text
            chunks = self.chunk_text(text)
            
            # Create metadata for each chunk
            for i, chunk in enumerate(chunks):
                metadata = {
                    "source_file": pdf_file,
                    "chunk_index": i,
                    "total_chunks": len(chunks),
                    "file_path": pdf_path
                }
                
                all_chunks.append(chunk)
                all_metadata.append(metadata)
        
        if not all_chunks:
            print("No text chunks extracted from PDFs!")
            return
        
        print(f"Created {len(all_chunks)} text chunks from {len(pdf_files)} PDF files")
        
        # Generate embeddings
        print("Generating embeddings...")
        embeddings = self.embedding_model.encode(all_chunks)
        
        # Store in ChromaDB
        print("Storing embeddings in vector database...")
        
        # Clear existing data
        try:
            # Try to delete all existing data
            existing_count = self.collection.count()
            if existing_count > 0:
                # Get all existing IDs and delete them
                results = self.collection.get(limit=existing_count)
                if results['ids']:
                    self.collection.delete(ids=results['ids'])
        except Exception as e:
            print(f"Warning: Could not clear existing data: {e}")
            print("Continuing with new data...")
        
        # Add new embeddings
        ids = [f"chunk_{i}" for i in range(len(all_chunks))]
        
        self.collection.add(
            embeddings=embeddings.tolist(),
            documents=all_chunks,
            metadatas=all_metadata,
            ids=ids
        )
        
        print(f"Successfully stored {len(all_chunks)} embeddings in vector database!")
        
        # Save processing info
        processing_info = {
            "total_files": len(pdf_files),
            "total_chunks": len(all_chunks),
            "files_processed": pdf_files,
            "embedding_model": "all-MiniLM-L6-v2"
        }
        
        with open("processing_info.json", "w") as f:
            json.dump(processing_info, f, indent=2)
        
        print("Processing complete! Vector database is ready for use.")

def main():
    """
    Main function to run the PDF vector processing
    """
    print("Starting PDF vector processing...")
    
    processor = PDFVectorProcessor()
    processor.process_pdfs()
    
    print("\nVector setup complete! You can now run the chatbot.")

if __name__ == "__main__":
    main() 