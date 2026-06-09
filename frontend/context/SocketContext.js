import { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

/**
 * SocketProvider - Manages Socket.IO connection lifecycle.
 * Features:
 * - Auto-reconnection with exponential backoff
 * - Duplicate event prevention via eventId tracking
 * - Connection status tracking (connected/disconnected/connecting)
 */
export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const processedEvents = useRef(new Set());
  const maxProcessedEvents = 500; // Prevent memory leak

  useEffect(() => {
    const socketInstance = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
      autoConnect: true,
    });

    socketInstance.on("connect", () => {
      console.log("🔌 Socket connected:", socketInstance.id);
      setIsConnected(true);
      setConnectionStatus("connected");
    });

    socketInstance.on("disconnect", (reason) => {
      console.log("🔌 Socket disconnected:", reason);
      setIsConnected(false);
      setConnectionStatus("disconnected");
    });

    socketInstance.on("reconnect_attempt", (attemptNumber) => {
      console.log("🔄 Reconnection attempt:", attemptNumber);
      setConnectionStatus("connecting");
    });

    socketInstance.on("reconnect", () => {
      console.log("✅ Socket reconnected");
      setConnectionStatus("connected");
      // Request feed refresh after reconnection to catch missed events
      socketInstance.emit("feed:request-refresh");
    });

    socketInstance.on("reconnect_error", (error) => {
      console.error("❌ Reconnection error:", error.message);
    });

    socketInstance.on("connect_error", (error) => {
      console.error("❌ Connection error:", error.message);
      setConnectionStatus("disconnected");
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.removeAllListeners();
      socketInstance.disconnect();
    };
  }, []);

  /**
   * Check if an event has already been processed (deduplication).
   * Returns true if the event is NEW (not a duplicate).
   */
  const isNewEvent = useCallback((eventId) => {
    if (!eventId) return true;
    if (processedEvents.current.has(eventId)) {
      console.log("⚠️ Duplicate event skipped:", eventId);
      return false;
    }
    processedEvents.current.add(eventId);
    // Prevent memory leak by clearing old events
    if (processedEvents.current.size > maxProcessedEvents) {
      const entries = Array.from(processedEvents.current);
      processedEvents.current = new Set(entries.slice(-250));
    }
    return true;
  }, []);

  const value = {
    socket,
    isConnected,
    connectionStatus,
    isNewEvent,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

/**
 * Hook to access the socket context.
 */
export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}

export default SocketContext;
