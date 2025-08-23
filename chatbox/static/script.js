// Global variables
let chatHistory = [];

// DOM elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.querySelector('.send-btn');
const typingIndicator = document.getElementById('typingIndicator');

// Initialize the chat interface
document.addEventListener('DOMContentLoaded', function() {
    checkVectorStatus();
    loadChatHistory();
    
    // Focus on input when page loads
    messageInput.focus();
    
    // Add event listeners
    messageInput.addEventListener('input', handleInputChange);
    messageInput.addEventListener('keypress', handleKeyPress); // Changed from 'keydown' to 'keypress'
    
    // Scroll to bottom initially
    scrollToBottom();
});

// Handle input changes
function handleInputChange() {
    const message = messageInput.value.trim();
    sendButton.disabled = message.length === 0;
}

// Check vector database status
async function checkVectorStatus() {
    try {
        const response = await fetch('/status');
        const data = await response.json();
        
        const statusElement = document.getElementById('vectorStatus');
        const infoElement = document.getElementById('documentInfo');
        const docCountElement = document.getElementById('docCount');
        const chunkCountElement = document.getElementById('chunkCount');
        
        if (data.vector_db_ready) {
            statusElement.className = 'alert alert-success';
            statusElement.innerHTML = '<i class="fas fa-check-circle"></i> Documents loaded and ready';
            
            if (data.processing_info) {
                infoElement.style.display = 'block';
                docCountElement.textContent = `Files processed: ${data.processing_info.total_files}`;
                chunkCountElement.textContent = `Text chunks: ${data.processing_info.total_chunks}`;
            }
        } else {
            statusElement.className = 'alert alert-warning';
            statusElement.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No documents found. Please run vector_setup.py first.';
        }
    } catch (error) {
        console.error('Error checking status:', error);
        const statusElement = document.getElementById('vectorStatus');
        statusElement.className = 'alert alert-danger';
        statusElement.innerHTML = '<i class="fas fa-times-circle"></i> Error checking status';
    }
}

// Send message function
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addMessage(message, 'user');
    messageInput.value = '';
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        const data = await response.json();
        
        if (data.error) {
            addMessage('Error: ' + data.error, 'ai');
        } else {
            // Add AI response to chat
            addMessage(data.response, 'ai', data.has_context);
        }
        
    } catch (error) {
        console.error('Error:', error);
        addMessage('Sorry, there was an error processing your request.', 'ai');
    } finally {
        hideTypingIndicator();
    }
}

// Add message to chat
function addMessage(text, sender, hasContext = false) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const timestamp = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    let contextIndicator = '';
    if (sender === 'ai' && hasContext) {
        contextIndicator = '<small class="text-success"><i class="fas fa-file-pdf"></i> Based on documents</small><br>';
    }
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <div class="message-text">
                ${contextIndicator}${text}
            </div>
            <div class="message-time">${timestamp}</div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    // Add to chat history
    chatHistory.push({ text, sender, timestamp, hasContext });
    saveChatHistory();
}

// Add error message
function addErrorMessage(text) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = text;
    
    chatMessages.appendChild(errorDiv);
    scrollToBottom();
    
    // Remove error message after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}

// Show typing indicator
function showTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    typingIndicator.style.display = 'block';
}

// Hide typing indicator
function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    typingIndicator.style.display = 'none';
}

// Scroll to bottom of chat
function scrollToBottom() {
    setTimeout(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 100);
}

// Get current time
function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    });
}

// Clear chat function
function clearChat() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = `
        <div class="message ai-message">
            <div class="message-content">
                <div class="message-text">
                    Hello! I'm your PDF Document Assistant. I can answer questions based on the documents you've uploaded to the documents/ folder. Ask me anything about your PDFs!
                </div>
                <div class="message-time">Just now</div>
            </div>
        </div>
    `;
    
    chatHistory = [];
    saveChatHistory();
}

// Save chat history to localStorage
function saveChatHistory() {
    localStorage.setItem('chatHistory', JSON.stringify(chatHistory));
}

// Load chat history from localStorage
function loadChatHistory() {
    const savedHistory = localStorage.getItem('chatHistory');
    if (savedHistory) {
        chatHistory = JSON.parse(savedHistory);
        
        // Restore chat messages
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = '';
        
        chatHistory.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${msg.sender}-message`;
            
            let contextIndicator = '';
            if (msg.sender === 'ai' && msg.hasContext) {
                contextIndicator = '<small class="text-success"><i class="fas fa-file-pdf"></i> Based on documents</small><br>';
            }
            
            messageDiv.innerHTML = `
                <div class="message-content">
                    <div class="message-text">
                        ${contextIndicator}${msg.text}
                    </div>
                    <div class="message-time">${msg.timestamp}</div>
                </div>
            `;
            
            chatMessages.appendChild(messageDiv);
        });
        
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add smooth animations for new messages
function animateMessage(messageElement) {
    messageElement.style.opacity = '0';
    messageElement.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        messageElement.style.transition = 'all 0.3s ease-out';
        messageElement.style.opacity = '1';
        messageElement.style.transform = 'translateY(0)';
    }, 10);
}

// Enhanced message adding with animation
function addMessageWithAnimation(text, sender, timestamp = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const currentTime = timestamp || getCurrentTime();
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <div class="message-text">${escapeHtml(text)}</div>
            <div class="message-time">${currentTime}</div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    animateMessage(messageDiv);
    scrollToBottom();
}

// Add loading state to send button
function setSendButtonLoading(loading) {
    const sendIcon = sendButton.querySelector('i');
    
    if (loading) {
        sendButton.disabled = true;
        sendIcon.className = 'fas fa-spinner fa-spin';
    } else {
        sendButton.disabled = false;
        sendIcon.className = 'fas fa-paper-plane';
    }
}

// Handle network errors
function handleNetworkError() {
    hideTypingIndicator();
    addErrorMessage('Network error. Please check your connection and try again.');
}

// Add success message
function addSuccessMessage(text) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = text;
    
    chatMessages.appendChild(successDiv);
    scrollToBottom();
    
    // Remove success message after 3 seconds
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.parentNode.removeChild(successDiv);
        }
    }, 3000);
}

// Auto-resize textarea (if using textarea instead of input)
function autoResize(element) {
    element.style.height = 'auto';
    element.style.height = element.scrollHeight + 'px';
}

// Handle window resize
window.addEventListener('resize', () => {
    scrollToBottom();
});

// Add keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl/Cmd + Enter to send message
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        sendMessage();
    }
    
    // Escape to clear input
    if (event.key === 'Escape') {
        messageInput.value = '';
        sendButton.disabled = true;
        messageInput.focus();
    }
});

// Add message formatting (basic markdown-like support)
function formatMessage(text) {
    // Convert URLs to links
    text = text.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    
    // Convert **bold** text
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert *italic* text
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Convert `code` text
    text = text.replace(/`(.*?)`/g, '<code>$1</code>');
    
    return text;
}

// Enhanced message adding with formatting
function addFormattedMessage(text, sender, timestamp = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const currentTime = timestamp || getCurrentTime();
    const formattedText = formatMessage(escapeHtml(text));
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <div class="message-text">${formattedText}</div>
            <div class="message-time">${currentTime}</div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    animateMessage(messageDiv);
    scrollToBottom();
} 