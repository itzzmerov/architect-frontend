import * as SecureStore from "expo-secure-store";

class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = null;
    this.isConnected = false;
  }

  async connect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }

    try {
      const token = await SecureStore.getItemAsync("access_token");

      if (!token) {
        return;
      }

      // 🔧 UPDATED: Use wss:// (secure WebSocket) and your Render backend URL
      const wsUrl = `wss://architect-db.onrender.com/ws/chat/?token=${token}`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "new_message") {
            this.emit("new_message", data.message);
          } else if (data.type === "message_sent") {
            this.emit("message_sent", data.message);
          } else if (data.type === "project_status_updated") {
            this.emit("project_status_updated", data.project);
          }
        } catch (error) {
          // Silently fail on parse error in production
        }
      };

      this.ws.onerror = () => {
        this.isConnected = false;
      };

      this.ws.onclose = (event) => {
        this.isConnected = false;

        if (event.code !== 1000) {
          this.attemptReconnect();
        }
      };
    } catch (error) {
      this.attemptReconnect();
    }
  }

  attemptReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);

      this.reconnectTimeout = setTimeout(() => {
        this.connect();
      }, delay);
    }
  }

  sendMessage(receiverId, content) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: "send_message",
          receiver_id: receiverId,
          content: content,
        })
      );
      return true;
    }
    return false;
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(
        (cb) => cb !== callback
      );
    }
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          // Silently fail on listener error
        }
      });
    }
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      this.ws.close(1000, "Manual disconnect");
      this.ws = null;
    }

    this.isConnected = false;
    this.reconnectAttempts = 0;
  }
}

export default new WebSocketService();