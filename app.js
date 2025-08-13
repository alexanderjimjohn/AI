/*
  Jim John — Futuristic AI
  Handles chat functionality, settings, and UI interactions
*/

// DOM Elements
const userInputElement = document.getElementById('userInput');
const chatFormElement = document.getElementById('chatForm');
const chatWindowElement = document.getElementById('chatWindow');
const settingsBtnElement = document.getElementById('settingsBtn');
const settingsDialogElement = document.getElementById('settingsDialog');
const saveSettingsBtnElement = document.getElementById('saveSettings');
const apiProviderSelectElement = document.getElementById('apiProvider');
const apiKeyInputElement = document.getElementById('apiKey');
const modelInputElement = document.getElementById('model');
const layoutElement = document.querySelector('.layout');
const heroElement = document.querySelector('.hero');
const chatElement = document.querySelector('.chat');
const inputContainer = document.querySelector('.input-container');

// State
let personaName = 'Jim John';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  hydrateSettingsUI();
  
  // Event Listeners
  chatFormElement.addEventListener('submit', handleUserSubmit);
  settingsBtnElement.addEventListener('click', () => settingsDialogElement.showModal());
  saveSettingsBtnElement.addEventListener('click', saveSettings);
  
  // Close dialog on backdrop click
  settingsDialogElement.addEventListener('click', (e) => {
    if (e.target === settingsDialogElement) {
      settingsDialogElement.close();
    }
  });
  
  // Enter chat mode when user starts typing or focuses input
  userInputElement.addEventListener('focus', enterChatMode);
  userInputElement.addEventListener('input', enterChatMode);
  
  // Enter chat mode when clicking "Start Conversing"
  document.querySelector('.btn.primary').addEventListener('click', (e) => {
    e.preventDefault();
    enterChatMode();
    document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
  });
  
  // Set current year in footer
  document.getElementById('year').textContent = new Date().getFullYear();
});

// Chat functionality
async function handleUserSubmit(e) {
  e.preventDefault();
  
  const message = userInputElement.value.trim();
  if (!message) return;
  
  // Add user message
  addMessage(message, 'user');
  
  // Clear input
  userInputElement.value = '';
  
  // Show thinking indicator
  const thinkingId = addThinkingIndicator();
  
  try {
    // Load settings
    const settings = loadSettings();
    
    // Try LLM if API key is available
    if (settings.apiKey) {
      try {
        console.log('Attempting LLM call with settings:', {
          provider: settings.provider,
          model: settings.model,
          hasApiKey: !!settings.apiKey
        });
        
        const response = await generateWithLLM(message, settings);
        removeThinkingIndicator(thinkingId);
        addMessage(response, 'bot');
        return;
      } catch (error) {
        console.log('LLM call failed, falling back to local synthesis:', error);
        
        // Show error briefly before falling back
        removeThinkingIndicator(thinkingId);
        const errorMessage = `API Error: ${error.message}`;
        addMessage(errorMessage, 'bot');
        
        // Remove error message after 2 seconds and show fallback
        setTimeout(() => {
          const errorElement = chatWindowElement.lastElementChild;
          if (errorElement && errorElement.classList.contains('bot')) {
            errorElement.remove();
          }
          const fallbackResponse = synthesizeReply(message);
          addMessage(fallbackResponse, 'bot');
        }, 2000);
        
        return;
      }
    }
    
    // Fallback to local synthesis
    removeThinkingIndicator(thinkingId);
    const response = synthesizeReply(message);
    addMessage(response, 'bot');
    
  } catch (error) {
    console.error('Error in handleUserSubmit:', error);
    removeThinkingIndicator(thinkingId);
    addMessage('Sorry, I encountered an error. Please try again.', 'bot');
  }
}

// LLM Integration
async function generateWithLLM(message, settings) {
  const endpoint = settings.provider === 'openrouter' 
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${settings.apiKey}`
  };
  
  if (settings.provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'Jim John AI';
  }
  
  const body = {
    model: settings.model,
    messages: [
      { role: 'user', content: message }
    ],
    max_tokens: 1000,
    temperature: 0.7
  };
  
  console.log('Making LLM request to:', endpoint);
  console.log('Request body:', body);
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  
  console.log('Response status:', response.status);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.log('Error response data:', errorData);
    throw new Error(`HTTP ${response.status}: ${errorData.error?.message || response.statusText}`);
  }
  
  const data = await response.json();
  console.log('Success response data:', data);
  
  return data.choices[0].message.content;
}

// Local Fallback
function synthesizeReply(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    return `Hello! I'm ${personaName}, your AI assistant. How can I help you today?`;
  }
  
  if (lowerMessage.includes('how are you')) {
    return "I'm doing well, thank you for asking! I'm ready to help you with any questions or tasks you might have.";
  }
  
  if (lowerMessage.includes('name')) {
    return `My name is ${personaName}. I'm an AI assistant designed to help you with various tasks and conversations.`;
  }
  
  if (lowerMessage.includes('help')) {
    return "I'm here to help! You can ask me questions, request assistance with tasks, or just have a conversation. What would you like to know?";
  }
  
  if (lowerMessage.includes('thank')) {
    return "You're welcome! I'm happy to help. Is there anything else you'd like to know or discuss?";
  }
  
  if (lowerMessage.includes('bye') || lowerMessage.includes('goodbye')) {
    return "Goodbye! Feel free to start a new conversation anytime. Have a great day!";
  }
  
  // Default response
  return `I understand you said: "${message}". I'm ${personaName}, your AI assistant. How can I help you with this or anything else?`;
}

// UI Functions
function addMessage(content, role) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `msg ${role}`;
  
  const avatarDiv = document.createElement('div');
  avatarDiv.className = 'avatar';
  avatarDiv.textContent = role === 'user' ? 'You' : 'JJ';
  
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'bubble';
  bubbleDiv.textContent = content;
  
  messageDiv.appendChild(avatarDiv);
  messageDiv.appendChild(bubbleDiv);
  chatWindowElement.appendChild(messageDiv);
  
  // Scroll to bottom
  chatWindowElement.scrollTop = chatWindowElement.scrollHeight;
}

function addThinkingIndicator() {
  const thinkingDiv = document.createElement('div');
  thinkingDiv.className = 'msg bot';
  thinkingDiv.id = 'thinking';
  
  const avatarDiv = document.createElement('div');
  avatarDiv.className = 'avatar';
  avatarDiv.textContent = 'JJ';
  
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'bubble thinking';
  bubbleDiv.textContent = 'Thinking...';
  
  thinkingDiv.appendChild(avatarDiv);
  thinkingDiv.appendChild(bubbleDiv);
  chatWindowElement.appendChild(thinkingDiv);
  
  chatWindowElement.scrollTop = chatWindowElement.scrollHeight;
  return 'thinking';
}

function removeThinkingIndicator(id) {
  const thinking = document.getElementById(id);
  if (thinking) {
    thinking.remove();
  }
}

// Chat Mode Transitions
function enterChatMode() {
  layoutElement.classList.add('chat-mode');
  heroElement.classList.add('hidden');
  chatElement.classList.add('expanded');
  chatWindowElement.classList.add('expanded');
}

function exitChatMode() {
  layoutElement.classList.remove('chat-mode');
  heroElement.classList.remove('hidden');
  chatElement.classList.remove('expanded');
  chatWindowElement.classList.remove('expanded');
}

// Settings Management
function loadSettings() {
  return {
    provider: localStorage.getItem('jimJohnProvider') || 'openai',
    apiKey: localStorage.getItem('jimJohnApiKey') || '',
    model: localStorage.getItem('jimJohnModel') || 'gpt-3.5-turbo'
  };
}

function saveSettings() {
  const settings = {
    provider: apiProviderSelectElement.value,
    apiKey: apiKeyInputElement.value,
    model: modelInputElement.value
  };
  
  localStorage.setItem('jimJohnProvider', settings.provider);
  localStorage.setItem('jimJohnApiKey', settings.apiKey);
  localStorage.setItem('jimJohnModel', settings.model);
  
  console.log('Settings saved:', settings);
  hydrateSettingsUI();
  settingsDialogElement.close();
}

function hydrateSettingsUI() {
  const settings = loadSettings();
  
  apiProviderSelectElement.value = settings.provider;
  apiKeyInputElement.value = settings.apiKey;
  modelInputElement.value = settings.model;
  
  // Update settings button appearance
  if (settings.apiKey) {
    settingsBtnElement.innerHTML = '✅';
  } else {
    settingsBtnElement.innerHTML = '⚙️';
  }
}

