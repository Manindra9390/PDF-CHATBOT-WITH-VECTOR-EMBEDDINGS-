from flask import Flask, render_template, request, jsonify
import requests
import os
from datetime import datetime
from dotenv import load_dotenv
import chromadb
from sentence_transformers import SentenceTransformer
import json
from pydoc import doc
# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

# Google Gemini API configuration
GEMINI_API_KEY = os.getenv('GOOGLE_API_KEY')
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

# Vector database configuration
VECTOR_DB_PATH = "vector_db"
EMBEDDING_MODEL = SentenceTransformer('all-MiniLM-L6-v2')

class VectorChatbot:
    def __init__(self):
        """Initialize the vector-enabled chatbot"""
        self.chroma_client = chromadb.PersistentClient(path=VECTOR_DB_PATH)
        self.collection = self.chroma_client.get_or_create_collection(
            name="pdf_documents",
            metadata={"hnsw:space": "cosine"}
        )
        self.embedding_model = EMBEDDING_MODEL
        
        # Check if vector database has data
        self.has_data = self._check_vector_db()
    
    def _check_vector_db(self):
        """Check if vector database has any data"""
        try:
            count = self.collection.count()
            return count > 0
        except:
            return False
    
    def search_relevant_context(self, query: str, top_k: int = 3) -> str:
        """
        Search for relevant context from the vector database
        
        Args:
            query: User's question
            top_k: Number of top relevant chunks to retrieve
            
        Returns:
            Relevant context as a string
        """
        if not self.has_data:
            return ""
        
        try:
            # Generate query embedding
            query_embedding = self.embedding_model.encode([query])
            
            # Search for similar documents
            results = self.collection.query(
                query_embeddings=query_embedding.tolist(),
                n_results=top_k
            )
            
            if results['documents'] and results['documents'][0]:
                # Combine relevant chunks
                context_parts = []
                for i, doc in enumerate(results['documents'][0]):
                    metadata = results['metadatas'][0][i]
                    context_parts.append(f"From {metadata['source_file']}:\n{doc}")
                
                return "\n\n".join(context_parts)
            else:
                return ""
                
        except Exception as e:
            print(f"Error searching vector database: {e}")
            return ""
    
    def generate_response(self, user_message: str, context: str = "") -> str:
        """
        Generate response using Gemini API with context
        
        Args:
            user_message: User's question
            context: Relevant context from vector database
            
        Returns:
            Generated response
        """
        if not GEMINI_API_KEY:
            return "Error: Google API key not configured"
        
        # Prepare the prompt with context
        if context:
            prompt = f"""Based on the following information from uploaded documents, please answer the user's question accurately and helpfully.

RELEVANT DOCUMENT INFORMATION:
{context}

USER QUESTION: {user_message}

Please provide a comprehensive answer based on the document information above. If the information doesn't fully address the question, acknowledge what you can answer and what might need additional information."""
        else:
            prompt = f"""Please answer the following question: {user_message}"""
        
        # Prepare the request payload for Gemini API
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": prompt
                        }
                    ]
                }
            ]
        }
        
        # Make request to Gemini API
        headers = {
            'Content-Type': 'application/json',
            'X-goog-api-key': GEMINI_API_KEY
        }
        
        try:
            response = requests.post(GEMINI_API_URL, headers=headers, json=payload)
            
            if response.status_code == 200:
                response_data = response.json()
                # Extract the text from the response
                ai_response = response_data['candidates'][0]['content']['parts'][0]['text']
                return ai_response
            else:
                return f"Error: API request failed with status {response.status_code}"
                
        except Exception as e:
            return f"Error generating response: {str(e)}"

# Initialize chatbot
chatbot = VectorChatbot()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        user_message = data.get('message', '')
        
        if not user_message.strip():
            return jsonify({'error': 'Message cannot be empty'}), 400
        
        # Search for relevant context
        context = chatbot.search_relevant_context(user_message)
        
        # Generate response with context
        ai_response = chatbot.generate_response(user_message, context)
        
        # Create timestamp
        timestamp = datetime.now().strftime("%H:%M")
        
        return jsonify({
            'response': ai_response,
            'timestamp': timestamp,
            'has_context': bool(context)
        })
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/status', methods=['GET'])
def status():
    """Get chatbot status and vector database info"""
    try:
        if os.path.exists("processing_info.json"):
            with open("processing_info.json", "r") as f:
                processing_info = json.load(f)
        else:
            processing_info = None
        
        return jsonify({
            'vector_db_ready': chatbot.has_data,
            'processing_info': processing_info
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8080) 
