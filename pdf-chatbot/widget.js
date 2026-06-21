(function () {
  'use strict';

  var PDFBot = {
    config: {
      apiUrl: 'http://localhost:8000',
      botName: 'DocBot',
      greeting: 'Hi! I can answer questions based on our documents. What would you like to know?',
      iconUrl: 'robo.png',
      primaryColor: '#3F72AF',
      supportEmail: 'support@example.com',
      supportUrl: 'https://example.com/contact',
    },

    history: [],

    init: function (opts) {
      if (opts) {
        for (var k in opts) {
          if (opts.hasOwnProperty(k)) this.config[k] = opts[k];
        }
      }
      this._injectStyles();
      this._buildDOM();
    },

    _injectStyles: function () {
      if (document.getElementById('pdfbot-styles')) return;
      var css = document.createElement('style');
      css.id = 'pdfbot-styles';
      css.textContent = [
        '#pdfbot-widget * { box-sizing: border-box; margin: 0; padding: 0; }',
        '#pdfbot-widget { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }',

        '/* Floating Icon */',
        '#pdfbot-btn {',
        '  position: fixed; bottom: 24px; right: 24px; z-index: 999999;',
        '  border: none; background: transparent; padding: 0; margin: 0;',
        '  cursor: pointer; display: block; line-height: 0;',
        '  transition: transform 0.3s ease;',
        '  animation: pdfbot-bounce 2.5s ease-in-out infinite;',
        '  max-width: 64px;',
        '}',
        '#pdfbot-btn:hover { transform: scale(1.12); animation: none; }',
        '#pdfbot-btn img { width: 100%; height: auto; display: block; }',
        '@keyframes pdfbot-bounce {',
        '  0%, 100% { transform: translateY(0); }',
        '  50% { transform: translateY(-6px); }',
        '}',

        '/* Chat Panel */',
        '#pdfbot-chat {',
        '  position: fixed; bottom: 24px; right: 24px; z-index: 999997;',
        '  width: 380px; height: 560px; max-height: calc(100vh - 48px);',
        '  background: #F9F7F7; border-radius: 20px;',
        '  box-shadow: 0 12px 60px rgba(17,45,78,0.18);',
        '  display: flex; flex-direction: column; overflow: hidden;',
        '  opacity: 0; transform: translateY(20px) scale(0.95); pointer-events: none;',
        '  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);',
        '  border: 1px solid #3F72AF;',
        '}',
        '#pdfbot-chat.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: all; }',

        '/* Header */',
        '#pdfbot-chat .chat-header {',
        '  padding: 16px 18px; background: ' + this.config.primaryColor + ';',
        '  color: #F9F7F7; display: flex; align-items: center; gap: 12px;',
        '  cursor: pointer; user-select: none; flex-shrink: 0;',
        '}',
        '#pdfbot-chat .chat-header .h-icon {',
        '  width: 36px; height: 36px; border-radius: 50%; background: rgba(249,247,247,0.2);',
        '  display: flex; align-items: center; justify-content: center; overflow: hidden;',
        '  flex-shrink: 0;',
        '}',
        '#pdfbot-chat .chat-header .h-icon img { width: 100%; height: 100%; object-fit: cover; }',
        '#pdfbot-chat .chat-header .h-info { flex: 1; }',
        '#pdfbot-chat .chat-header .h-info h3 { font-size: 14px; font-weight: 700; }',
        '#pdfbot-chat .chat-header .h-info p { font-size: 11px; opacity: 0.8; margin-top: 1px; }',
        '#pdfbot-chat .chat-header .h-close {',
        '  background: rgba(249,247,247,0.2); border: none; color: #F9F7F7;',
        '  width: 28px; height: 28px; border-radius: 8px; cursor: pointer;',
        '  font-size: 18px; display: flex; align-items: center; justify-content: center;',
        '  transition: background 0.2s;',
        '}',
        '#pdfbot-chat .chat-header .h-close:hover { background: rgba(249,247,247,0.35); }',

        '/* Messages */',
        '#pdfbot-chat .chat-messages {',
        '  flex: 1; overflow-y: auto; padding: 16px 14px;',
        '  scroll-behavior: smooth; background: #F9F7F7;',
        '}',
        '#pdfbot-chat .chat-messages::-webkit-scrollbar { width: 4px; }',
        '#pdfbot-chat .chat-messages::-webkit-scrollbar-thumb { background: #3F72AF; border-radius: 4px; }',

        '.pdfbot-msg { margin-bottom: 10px; display: flex; gap: 8px; animation: pdfbot-fadeIn 0.3s ease; }',
        '@keyframes pdfbot-fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }',
        '.pdfbot-msg.bot { align-items: flex-end; }',
        '.pdfbot-msg.user { flex-direction: row-reverse; align-items: flex-end; }',

        '.pdfbot-msg .avatar {',
        '  width: 28px; height: 28px; border-radius: 50%; display: flex;',
        '  align-items: center; justify-content: center; font-size: 12px; font-weight: 700;',
        '  flex-shrink: 0; overflow: hidden; margin-bottom: 2px;',
        '}',
        '.pdfbot-msg.bot .avatar { background: rgba(63,114,175,0.12); }',
        '.pdfbot-msg.bot .avatar img { width: 100%; height: 100%; object-fit: cover; }',
        '.pdfbot-msg.user .avatar { background: ' + this.config.primaryColor + '; color: #F9F7F7; font-size: 11px; font-weight: 600; }',

        '.pdfbot-msg .bubble {',
        '  max-width: 82%; padding: 10px 14px; border-radius: 18px;',
        '  font-size: 13.5px; line-height: 1.55; word-wrap: break-word;',
        '}',
        '.pdfbot-msg.bot .bubble {',
        '  background: #F9F7F7; color: #112D4E;',
        '  border-bottom-left-radius: 4px;',
        '  box-shadow: 0 1px 3px rgba(17,45,78,0.06);',
        '}',
        '.pdfbot-msg.user .bubble {',
        '  background: ' + this.config.primaryColor + '; color: #F9F7F7;',
        '  border-bottom-right-radius: 4px;',
        '  box-shadow: 0 2px 6px rgba(63,114,175,0.2);',
        '}',

        '/* Typing */',
        '.pdfbot-typing { display: inline-flex; gap: 4px; padding: 4px 2px; align-items: center; }',
        '.pdfbot-typing span {',
        '  width: 7px; height: 7px; border-radius: 50%; background: #3F72AF;',
        '  animation: pdfbot-typing 1.4s infinite ease-in-out;',
        '}',
        '.pdfbot-typing span:nth-child(2) { animation-delay: 0.2s; }',
        '.pdfbot-typing span:nth-child(3) { animation-delay: 0.4s; }',
        '@keyframes pdfbot-typing {',
        '  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }',
        '  40% { transform: scale(1); opacity: 1; }',
        '}',

        '/* Input */',
        '#pdfbot-chat .chat-input {',
        '  padding: 10px 12px; border-top: 1px solid #3F72AF;',
        '  display: flex; gap: 8px; background: #F9F7F7; flex-shrink: 0;',
        '}',
        '#pdfbot-chat .chat-input input {',
        '  flex: 1; border: 1px solid #3F72AF; border-radius: 20px;',
        '  padding: 9px 16px; font-size: 13.5px; outline: none;',
        '  transition: border-color 0.2s; font-family: inherit; background: #F9F7F7;',
        '}',
        '#pdfbot-chat .chat-input input:focus { border-color: ' + this.config.primaryColor + '; background: #F9F7F7; }',
        '#pdfbot-chat .chat-input input::placeholder { color: #3F72AF; }',
        '#pdfbot-chat .chat-input button {',
        '  width: 38px; height: 38px; border-radius: 50%; border: none;',
        '  background: ' + this.config.primaryColor + '; color: #F9F7F7; cursor: pointer;',
        '  display: flex; align-items: center; justify-content: center;',
        '  transition: background 0.2s; flex-shrink: 0;',
        '  font-size: 18px; align-self: flex-end;',
        '}',
        '#pdfbot-chat .chat-input button:hover { background: #112D4E; }',

        '/* Responsive */',
        '@media (max-width: 480px) {',
        '  #pdfbot-chat {',
        '    width: calc(100vw - 16px); right: 8px; bottom: 8px;',
        '    height: calc(100vh - 16px); max-height: calc(100vh - 16px);',
        '    border-radius: 16px;',
        '  }',
        '  #pdfbot-btn { bottom: 16px; right: 16px; max-width: 56px; }',
        '}',
      ].join('\n');
      document.head.appendChild(css);
    },

    _buildDOM: function () {
      var self = this;

      var container = document.createElement('div');
      container.id = 'pdfbot-widget';

      // Floating button
      var btn = document.createElement('button');
      btn.id = 'pdfbot-btn';
      btn.setAttribute('aria-label', 'Open chat');
      btn.innerHTML = '<img src="' + self._escapeHtml(self.config.iconUrl) + '" alt="Chat" draggable="false">';
      container.appendChild(btn);

      // Chat panel
      var chat = document.createElement('div');
      chat.id = 'pdfbot-chat';
      chat.innerHTML = [
        '<div class="chat-header" id="pdfbot-chat-header">',
        '  <div class="h-icon"><img src="' + self._escapeHtml(self.config.iconUrl) + '" alt="Bot"></div>',
        '  <div class="h-info">',
        '    <h3>' + self._escapeHtml(self.config.botName) + '</h3>',
        '    <p id="pdfbot-status">Online</p>',
        '  </div>',
        '  <button class="h-close" id="pdfbot-chat-close">&times;</button>',
        '</div>',
        '<div class="chat-messages" id="pdfbot-chat-messages"></div>',
        '<div class="chat-input">',
        '  <input type="text" id="pdfbot-input" placeholder="Ask about our documents..." />',
        '  <button id="pdfbot-send">\u27A4</button>',
        '</div>',
      ].join('');
      container.appendChild(chat);

      document.body.appendChild(container);

      self.btn = btn;
      self.chat = chat;
      self.messagesEl = document.getElementById('pdfbot-chat-messages');
      self.inputEl = document.getElementById('pdfbot-input');
      self.sendBtn = document.getElementById('pdfbot-send');
      self.statusEl = document.getElementById('pdfbot-status');

      // Events
      btn.addEventListener('click', function () { self.openChat(); });

      document.getElementById('pdfbot-chat-header').addEventListener('click', function () { self.closeChat(); });
      document.getElementById('pdfbot-chat-close').addEventListener('click', function (e) { e.stopPropagation(); self.closeChat(); });

      self.sendBtn.addEventListener('click', function () { self.sendMessage(); });
      self.inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); self.sendMessage(); }
      });
    },

    openChat: function () {
      this.chat.classList.add('open');
      this.btn.style.display = 'none';
      if (this.messagesEl.children.length === 0) {
        this._addBotMessage(this.config.greeting);
      }
      setTimeout(function (self) { self.inputEl.focus(); }, 300, this);
    },

    closeChat: function () {
      this.chat.classList.remove('open');
      this.btn.style.display = 'block';
    },

    sendMessage: function () {
      var text = this.inputEl.value.trim();
      if (!text) return;
      this.inputEl.value = '';
      this._addUserMessage(text);
      this._askBackend(text);
    },

    _addUserMessage: function (text) {
      var div = document.createElement('div');
      div.className = 'pdfbot-msg user';
      div.innerHTML = '<div class="avatar">U</div><div class="bubble">' + this._escapeHtml(text) + '</div>';
      this.messagesEl.appendChild(div);
      this.history.push({ role: 'user', content: text });
      this._scrollBottom();
    },

    _addBotMessage: function (text) {
      var div = document.createElement('div');
      div.className = 'pdfbot-msg bot';
      div.innerHTML = '<div class="avatar"><img src="' + this._escapeHtml(this.config.iconUrl) + '" alt="Bot"></div><div class="bubble">' + this._escapeHtml(text).replace(/\n/g, '<br>') + '</div>';
      this.messagesEl.appendChild(div);
      this.history.push({ role: 'assistant', content: text });
      this._scrollBottom();
    },

    _addTyping: function () {
      var div = document.createElement('div');
      div.className = 'pdfbot-msg bot';
      div.id = 'pdfbot-typing';
      div.innerHTML = '<div class="avatar"><img src="' + this._escapeHtml(this.config.iconUrl) + '" alt="Bot"></div><div class="bubble"><div class="pdfbot-typing"><span></span><span></span><span></span></div></div>';
      this.messagesEl.appendChild(div);
      this._scrollBottom();
    },

    _removeTyping: function () {
      var el = document.getElementById('pdfbot-typing');
      if (el) el.remove();
    },

    _askBackend: function (question) {
      var self = this;
      self._addTyping();
      self.statusEl.textContent = 'Thinking...';

      fetch(self.config.apiUrl + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, history: self.history }),
      })
        .then(function (res) {
          if (!res.ok) throw new Error('Server error');
          return res.json();
        })
        .then(function (data) {
          self._removeTyping();
          self.statusEl.textContent = 'Online';
          self._addBotMessage(data.answer);
          self._scrollBottom();
        })
        .catch(function (err) {
          self._removeTyping();
          self.statusEl.textContent = 'Online';
          self._addBotMessage('Sorry, I could not reach the server. Please try again later.');
          console.error('[PDFBot] Error:', err);
        });
    },

    _scrollBottom: function () {
      var self = this;
      requestAnimationFrame(function () {
        self.messagesEl.scrollTop = self.messagesEl.scrollHeight;
      });
    },

    _escapeHtml: function (text) {
      var d = document.createElement('div');
      d.appendChild(document.createTextNode(text));
      return d.innerHTML;
    },
  };

  // Auto-init
  if (window.PDFBotConfig) {
    PDFBot.init(window.PDFBotConfig);
  } else {
    var script = document.currentScript;
    if (script) {
      var cfg = {};
      var api = script.getAttribute('data-api');
      if (api) cfg.apiUrl = api;
      var name = script.getAttribute('data-name');
      if (name) cfg.botName = name;
      var icon = script.getAttribute('data-icon');
      if (icon) cfg.iconUrl = icon;
      var color = script.getAttribute('data-color');
      if (color) cfg.primaryColor = color;
      PDFBot.init(Object.keys(cfg).length ? cfg : undefined);
    } else {
      PDFBot.init();
    }
  }

  window.PDFBot = PDFBot;
})();
