const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const conversation = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  input.value = '';

  const thinkingMessage = appendMessage('bot', '');
  const loader = document.createElement('div');
  loader.classList.add('loader');
  thinkingMessage.appendChild(loader);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversation,
      }),
    });

    if (!res.ok) {
      throw new Error('Failed to get response from server.');
    }

    const { result } = await res.json();
    thinkingMessage.removeChild(loader);
    if (result) {
      thinkingMessage.innerHTML = formatResponse(result);
      conversation.push({ role: 'model', text: result });
    } else {
      thinkingMessage.textContent = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Error:', error);
    thinkingMessage.removeChild(loader);
    thinkingMessage.textContent = error.message || 'Failed to get response from server.';
  }
});

/**
 * Appends a message to the chat box.
 * @param {string} sender - The sender of the message ('user' or 'bot').
 * @param {string} text - The text content of the message.
 * @returns {HTMLDivElement} The created message element.
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  if (sender === 'user') {
    msg.textContent = text;
  } else {
    msg.innerHTML = text;
  }
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

/**
 * Formats response to support basic markdown to HTML.
 * @param {string} text - The raw text from the model.
 * @returns {string} The formatted HTML.
 */
function formatResponse(text) {
  let html = text;

  // Process lists
  html = html.replace(/^(?:\* .+\r?\n?)+/gm, (match) => {
    const listItems = match.trim().split(/\r?\n/).map(item => `<li>${item.substring(2)}</li>`).join('');
    return `<ul>${listItems}</ul>`;
  });

  // Headers
  html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
  html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');

  // Bold and Italic
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Paragraphs
  html = html.split(/\r?\n/).map(p => {
    if (p.trim() === '') return '';
    if (p.match(/^<(ul|h1|h2)/)) return p; // Don't wrap elements we just created
    return `<p>${p}</p>`;
  }).join('');
  
  return html;
}
