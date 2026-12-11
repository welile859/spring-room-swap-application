
import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    FiUser,
    FiSend,
    FiArrowLeft,
    FiMessageSquare
} from "react-icons/fi";

import websocketService from "../services/webSocketServices";
import api from "../services/api";
import "./Chat.css";

function Chat() {
    const { recipientId } = useParams();
    const navigate = useNavigate();

    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [recipientName, setRecipientName] = useState("RoomSwap User");
    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);

    const numericRecipientId = Number(recipientId);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    useEffect(() => {
        let active = true;
        let messageSubscription = null;

        setError("");
        setMessages([]);
        setCurrentUser(null);
        setRecipientName("RoomSwap User");

        if (
            !Number.isInteger(numericRecipientId) ||
            numericRecipientId <= 0
        ) {
            setError("Invalid recipient ID.");
            return;
        }

        const loadChat = async () => {
            try {
                const userResponse = await api.get("/auth/me");

                if (!active) return;

                const user = userResponse.data;

                setCurrentUser(user);

                const currentUserId = Number(user.userId);

                if (currentUserId === numericRecipientId) {
                    setError(
                        "You cannot start a conversation with yourself."
                    );
                    return;
                }

                try {
                    const conversationsResponse = await api.get(
                        "/chat/conversations"
                    );

                    const conversations = conversationsResponse.data;

                    const conversation = conversations.find(
                        item =>
                            Number(item.otherUserId) ===
                            numericRecipientId
                    );

                    if (conversation && active) {
                        setRecipientName(conversation.otherUserName);
                    }
                } catch (nameError) {
                    console.error(
                        "Could not retrieve recipient name:",
                        nameError
                    );
                }

                websocketService.connect(() => {
                    if (!active) return;

                    console.log("Connected to WebSocket!");

                    messageSubscription = websocketService.subscribe(
                        "/user/queue/messages",
                        receivedMessage => {
                            console.log(
                                "MESSAGE RECEIVED:",
                                receivedMessage
                            );

                            const senderId = Number(
                                receivedMessage.senderId
                            );

                            const recipientId = Number(
                                receivedMessage.recipientId
                            );

                            const isCurrentConversation =
                                (
                                    senderId === numericRecipientId &&
                                    recipientId === currentUserId
                                ) ||
                                (
                                    senderId === currentUserId &&
                                    recipientId === numericRecipientId
                                );

                            if (!isCurrentConversation) {
                                return;
                            }

                            setMessages(previousMessages => {
                                const alreadyExists =
                                    previousMessages.some(
                                        msg =>
                                            msg.messageId ===
                                            receivedMessage.messageId
                                    );

                                if (alreadyExists) {
                                    return previousMessages;
                                }

                                return [
                                    ...previousMessages,
                                    receivedMessage
                                ];
                            });
                        }
                    );

                    api.get(`/chat/messages/${numericRecipientId}`)
                        .then(response => {
                            if (!active) return;

                            const previousMessages = response.data;

                            setMessages(currentMessages => {
                                const combinedMessages = [
                                    ...previousMessages,
                                    ...currentMessages
                                ];

                                const uniqueMessages = Array.from(
                                    new Map(
                                        combinedMessages.map(msg => [
                                            msg.messageId,
                                            msg
                                        ])
                                    ).values()
                                );

                                return uniqueMessages;
                            });
                        })
                        .catch(historyError => {
                            if (active) {
                                console.error(
                                    "Error loading messages:",
                                    historyError
                                );

                                setError(
                                    "Could not load chat history."
                                );
                            }
                        });
                });

            } catch (fetchError) {
                if (active) {
                    console.error(
                        "Error retrieving user:",
                        fetchError
                    );

                    setError(
                        "Could not retrieve user details."
                    );
                }
            }
        };

        loadChat();

        return () => {
            active = false;

            if (messageSubscription) {
                messageSubscription.unsubscribe();
            }

            websocketService.disconnect();
        };

    }, [numericRecipientId]);

    const sendMessage = event => {
        event.preventDefault();

        const trimmedMessage = message.trim();

        if (!trimmedMessage) return;

        if (
            !currentUser ||
            Number(currentUser.userId) === numericRecipientId
        ) {
            return;
        }

        websocketService.sendMessage(
            "/app/private-message",
            {
                message: trimmedMessage,
                recipientId: numericRecipientId
            }
        );

        setMessage("");
    };

    const formatMessageTime = sentAt => {
        if (!sentAt) return "";

        return new Date(sentAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className="chat-page">

            <header className="chat-header">

                <button
                    className="chat-back-button"
                    onClick={() => navigate("/messages")}
                    aria-label="Back to messages"
                >
                    <FiArrowLeft />
                </button>

                <div className="chat-avatar">
                    <FiUser />
                </div>

                <div className="chat-contact-details">
                    <h2>{recipientName}</h2>

                    <div className="chat-presence">
                        <span className="status-dot"></span>
                        <span>Chat</span>
                    </div>
                </div>

            </header>

            <main className="chat-messages">

                {error && (
                    <div className="chat-error">
                        {error}
                    </div>
                )}

                {!error && messages.length === 0 && (
                    <div className="chat-empty">
                        <FiMessageSquare size={35} />

                        <p>
                            No messages yet. Start the conversation!
                        </p>
                    </div>
                )}

                {messages.map(msg => {
                    const isSender =
                        currentUser &&
                        Number(msg.senderId) ===
                        Number(currentUser.userId);

                    return (
                        <div
                            key={msg.messageId}
                            className={`message-row ${
                                isSender ? "outgoing" : "incoming"
                            }`}
                        >
                            <div className="message-content">

                                <div className="message-bubble">
                                    <p>{msg.message}</p>
                                </div>

                                <small className="message-time">
                                    {formatMessageTime(msg.sentAt)}
                                </small>

                            </div>
                        </div>
                    );
                })}

                <div ref={messagesEndRef}></div>

            </main>

            <form
                className="chat-input-container"
                onSubmit={sendMessage}
            >
                <input
                    type="text"
                    value={message}
                    onChange={event =>
                        setMessage(event.target.value)
                    }
                    placeholder="Type a message..."
                    autoComplete="off"
                />

                <button
                    type="submit"
                    className="chat-send-button"
                    disabled={!message.trim()}
                    aria-label="Send message"
                >
                    <FiSend />
                </button>
            </form>

        </div>
    );
}

export default Chat;
