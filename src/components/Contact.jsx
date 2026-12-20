import "../css/contact.css";
import "../App.css";
import toast from "react-hot-toast";
import apiClient from "../utils/api.js";
import ProfileOverlay from "./ProfileOverlay.jsx";
import { RiUserAddFill } from "react-icons/ri";
import { LuLogOut } from "react-icons/lu";
import {
  FaSearch,
  FaEllipsisV,
  FaPaperPlane,
  FaTimes,
  FaSmile,
  FaPaperclip,
  FaInfoCircle,
  FaCheck,
  FaCheckDouble,
  FaTrash,
  FaComment,
  FaBan,
  FaUserPlus,
  FaEye,
  FaUsers,
  FaUserLock,
  FaPhone,
  FaVideo,
  FaUser,
  FaBell,
  FaFile,
  FaImage,
  FaUserSlash,
  FaHeadphones,
  FaMicrophone,
  FaReply,
  FaForward,
  FaCopy,
  FaDownload,
  FaStar,
  FaFlag,
  FaEdit,
  FaArchive,
  FaVolumeMute,
  FaVolumeUp,
} from "react-icons/fa";
import { AiFillAudio } from "react-icons/ai";
import { IoIosArrowBack, IoIosMore } from "react-icons/io";
import { MdVerified } from "react-icons/md";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import getSocket from "../socket/socket.js";
import { useAuth } from "../hooks/useAuth.jsx";
import { useNavigate } from "react-router-dom";
import ProfileSuggestionsOverlay from "./ProfileSuggestionsOverlay.jsx";
import AudioRecorder from "./AudioRecorder.jsx";
import { compressImage } from "../utils/compressImage.js";

const Contact = () => {
  const {
    currentUser,
    logout,
    isUserLoading,
    contacts = [],
    blockedContacts = [],
    refetchBlockedContacts,
    refetchContacts,
    isContactsLoading,
    contactSearchResults = [],
    isContactSearchLoading,
    searchTerm,
    setSearchTerm,
    debouncedSearchTerm,
    blockedSearchResults = [],
    isBlockedSearchLoading,
    blockedSearchTerm,
    setBlockedSearchTerm,
    debouncedBlockedSearchTerm,
    suggestionsResults = [],
    isSuggestionsLoading,
    suggestionsSearchTerm,
    setSuggestionsSearchTerm,
    debouncedSuggestionsSearchTerm,
    createChat,
    isCreatingChat,
    chatId,
    setChatId,
    setSelectedReceiverId,
    chat,
    refetchChat,
    isChatLoading,
    deleteChat,
    isDeletingChat,
    clearChat,
    isClearingChat,
    sendMessage,
    sendMessageAsync,
    isSendingMessage,
    sendFileMessage,
    isSendingFileMessage,
    messagesData,
    isMessagesLoading,
    refetchMessages,
    markAllMessagesRead,
    unreadCountData,
    refetchUnreadCount,
    refetchAllChats,
    removeContact,
    isRemovingContact,
    blockContact,
    isBlockingContact,
    unblockContact,
    isUnblockingContact,
    updateProfile,
    isUpdatingProfile,
    updateContactDetails,
    isUpdatingContactDetails,
    deleteMessage,
    isDeletingMessage,
    editMessage,
    toggleReaction,
    reportMessage,
    markMessageAsRead,
    isMarkingMessageRead,
    pendingRequests,
    sentRequests,
    refetchRequests,
    isRequestsLoading,
    addToContact,
    rejectRequest,
    isRejectRequest,
    cancelRequest,
    isCancelRequest,
    requestsData,
    deleteAccount,
    isDeletingAccount,
  } = useAuth();

  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [requestsSubTab, setRequestsSubTab] = useState('incoming');
  const [processingRequestId, setProcessingRequestId] = useState(null);
  const [processingRequestAction, setProcessingRequestAction] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isSelfTyping, setIsSelfTyping] = useState(false);
  const [me, setMe] = useState("");
  const [messages, setMessages] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [pendingMessages, setPendingMessages] = useState(new Map());
  const [markedAsRead, setMarkedAsRead] = useState(new Set());
  const [notifications, setNotifications] = useState([]);

  const notificationStorageKey = currentUser?._id
    ? `varta_notifications_${currentUser._id}`
    : "varta_notifications";

  useEffect(() => {
    try {
      const saved = localStorage.getItem(notificationStorageKey);
      setNotifications(saved ? JSON.parse(saved) : []);
    } catch {
      setNotifications([]);
    }
  }, [notificationStorageKey]);

  useEffect(() => {
    try {
      if (!currentUser?._id) {
        localStorage.removeItem("varta_notifications");
        setNotifications((current) => current.length === 0 ? current : []);
        return;
      }

      localStorage.setItem(notificationStorageKey, JSON.stringify(notifications));
    } catch (e) {
      console.error("Failed to persist notifications", e);
    }
  }, [notifications, notificationStorageKey, currentUser?._id]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [reportingMessage, setReportingMessage] = useState(null);
  const [reportReason, setReportReason] = useState("spam");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [contactDetailsDraft, setContactDetailsDraft] = useState({ customName: "", notes: "" });
  const [previewMedia, setPreviewMedia] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiList = ["😀", "😂", "😍", "😊", "😎", "😢", "😡", "😮", "😴", "🤔", "👍", "👎", "👏", "🙏", "❤️", "🔥", "🎉", "💯", "✨", "✅", "❌", "💬", "🚀", "🙌", "🤝", "🥳", "😅", "😉", "😘", "🤣", "😇", "🤗", "😱", "🤩", "😋", "🤦", "🤷", "💔", "⭐", "🎁", "🌟", "☕", "🍕", "🌈", "⚡", "💡", "🎵"];

  useEffect(() => {
    if (!showEmojiPicker) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setShowEmojiPicker(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [showEmojiPicker]);

  const [profile, setProfile] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const [settingsPanelTab, setSettingsPanelTab] = useState("profile");

  const [showAudioRecorder, setShowAudioRecorder] = useState(false);

  const addNotification = useCallback((title, detail, unread = true) => {
    setNotifications((prev) => [
      {
        id: Date.now() + Math.random(),
        title,
        detail,
        time: "Just now",
        unread,
      },
      ...prev,
    ].slice(0, 8));
  }, []);

  // user joined ref
  const hasJoined = useRef(false);

  //typing refs
  const typingTimeOut = useRef(null);
  const messagesEndRef = useRef(null);

  // file refs
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const isMarkingInProgress = useRef(false);
  const processedMessageIds = useRef(new Set());
  const processingMessageRef = useRef(new Set());

  const navigate = useNavigate();
  const selectedContactRef = useRef(selectedContact);

  // Context menu state
  const [contextMenu, setContextMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
    message: null,
  });

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        setContextMenu({ ...contextMenu, visible: false });
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [contextMenu]);

  const handleContextMenu = (e, message) => {
    e.preventDefault();
    e.stopPropagation();

    // Get viewport dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calculate position
    let x = e.clientX;
    let y = e.clientY;

    // Context menu dimensions (approx 220px wide, 280px tall)
    const menuWidth = 240;
    const menuHeight = 300;

    // Adjust if near right edge
    if (x + menuWidth > viewportWidth) {
      x = viewportWidth - menuWidth - 10;
    }

    // Adjust if near bottom edge
    if (y + menuHeight > viewportHeight) {
      y = viewportHeight - menuHeight - 10;
    }

    setContextMenu({
      visible: true,
      x: Math.max(10, x),
      y: Math.max(10, y),
      message,
    });
  };

  const closeContextMenu = () => {
    setContextMenu({ ...contextMenu, visible: false });
  };

  useEffect(() => {
    selectedContactRef.current = selectedContact;
  }, [selectedContact]);


  const handlerProfile = () => {
    setActiveTab("profile-tab");
    setProfile(currentUser);
  };

  const fetchUnreadCounts = async () => {
    if (!currentUser?._id) return;

    try {
      const response = await apiClient.get("/chat/all-chats");
      const chats = response.data.chats || [];

      const counts = {};
      chats.forEach((chat) => {
        const otherParticipant = chat.participants?.find(
          (p) => p._id !== currentUser._id,
        );
        if (otherParticipant && chat.unreadCount > 0) {
          counts[otherParticipant._id] = chat.unreadCount;
        }
      });

      setUnreadCounts(counts);
    } catch (error) {
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (files.length > 10) {
      toast.error("You can send up to 10 files at a time");
      e.target.value = "";
      return;
    }

    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) {
        toast.error(`File "${file.name}" size must be less than 50MB`);
        e.target.value = "";
        return;
      }
    }

    sendFileMessage({
      chatId: chatId,
      files: Array.from(files),
      caption: `${files.length} file(s) attached`,
      replyTo: replyingTo?._id,
    });
    setReplyingTo(null);

    e.target.value = "";
  };

  const handleImageSelect = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (files.length > 10) {
      toast.error("You can send up to 10 images at a time");
      e.target.value = "";
      return;
    }

    const compressedImages = []; //store compressed images

    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        toast.error(`Image "${file.name}" size must be less than 20MB`);
        e.target.value = "";
        return;
      }

      if (!file.type.startsWith("image/")) {
        toast.error(`"${file.name}" is not an image file`);
        e.target.value = "";
        return;
      }
      const compressed = await compressImage(file);

      compressedImages.push(compressed);
    }

    sendFileMessage({
      chatId: chatId,
      files: compressedImages, // sending compressed images
      caption: `${files.length} image(s) attached`,
      replyTo: replyingTo?._id,
    });
    setReplyingTo(null);

    e.target.value = "";
  };

  // ============ SOCKET CONNECTION ============
  useEffect(() => {
    if (!currentUser) return;

    const socket = getSocket();

    const handleConnect = () => {
      if (!hasJoined.current) {
        socket.emit("join", {
          userId: currentUser._id,
          username: currentUser.username,
        });
        hasJoined.current = true;
      }
    };

    const handleDisconnect = () => {
      hasJoined.current = false;
      setIsTyping(false);
    };

    const handleMe = (id) => {
      setMe(id);
    };

    const handleOnlineUsers = (onlineUserArray) => {
      setOnlineUsers(onlineUserArray);
    };

    const handleTyping = (data) => {
      if (
        data?.senderId?.toString() ===
        selectedContactRef.current?._id?.toString()
      ) {
        setIsTyping(true);
      }
    };

    const handleStopTyping = (data) => {
      if (
        data?.senderId?.toString() ===
        selectedContactRef.current?._id?.toString()
      ) {
        setIsTyping(false);
      }
    };

    const handleReceiveMessage = (message) => {
      const senderName = message.sender?.username || message.senderName || "Someone";
      addNotification("New message", `You received a message from ${senderName}.`, true);

      const isForSelectedContact =
        message.senderId === selectedContactRef.current?._id ||
        message.receiver?._id === currentUser._id ||
        message.receiver === currentUser._id ||
        message.sender?._id === selectedContactRef.current?._id;

      if (isForSelectedContact) {
        setPendingMessages((prev) => {
          const newMap = new Map(prev);
          for (const [tempId, msg] of newMap) {
            if (
              msg.content === message.content &&
              msg.senderId === currentUser._id &&
              !message._id
            ) {
              if (message._id) {
                setMessages((prevMessages) =>
                  prevMessages.map((m) =>
                    m.tempId === tempId ? { ...message, tempId } : m,
                  ),
                );
              }
              newMap.delete(tempId);
              break;
            }
          }
          return newMap;
        });

        setMessages((prev) => {
          // Prevent duplicates
          const exists = prev.some(
            (m) => m._id === message._id || m.tempId === message.tempId,
          );
          if (exists) return prev;
          return [...prev, message];
        });

        if (
          message.senderId !== currentUser._id &&
          message.sender?._id !== currentUser._id &&
          message.sender !== currentUser._id
        ) {
          const senderId = message.senderId || message.sender?._id;
          if (senderId !== selectedContactRef.current?._id) {
            setUnreadCounts((prev) => ({
              ...prev,
              [senderId]: (prev[senderId] || 0) + 1,
            }));
          }
        }

        refetchMessages?.();
      }
    };

    const handleUnreadCount = (payload) => {
      const count = typeof payload === "number" ? payload : payload?.count;
      const contactId =
        typeof payload === "number"
          ? selectedContactRef.current?._id
          : payload?.contactId;

      if (contactId && typeof count === "number") {
        setUnreadCounts((prev) => ({
          ...prev,
          [contactId.toString()]: count,
        }));
      }
    };

    const handleMessageSent = (data) => {
      if (data?.message?._id) {
        setPendingMessages((prev) => {
          const newMap = new Map(prev);
          for (const [tempId, msg] of newMap) {
            if (msg.content === data.message.content) {
              setMessages((prevMessages) =>
                prevMessages.map((m) =>
                  m.tempId === tempId ? { ...data.message, tempId } : m,
                ),
              );
              newMap.delete(tempId);
              break;
            }
          }
          return newMap;
        });
      }
    };

    const handleProfileUpdated = (data) => {
      const updatedUser = data?.user;
      if (!updatedUser?._id) return;
      const updatedUserId = updatedUser._id.toString();

      setSelectedContact((contact) =>
        contact?._id?.toString() === updatedUserId
          ? { ...contact, ...updatedUser }
          : contact,
      );
      setMessages((prev) =>
        prev.map((message) => ({
          ...message,
          sender:
            message.sender?._id?.toString() === updatedUserId
              ? { ...message.sender, ...updatedUser }
              : message.sender,
          receiver:
            message.receiver?._id?.toString() === updatedUserId
              ? { ...message.receiver, ...updatedUser }
              : message.receiver,
        })),
      );
    };

    const handleChatUpdated = (chatData) => {
      if (chatData?.participants) {
        const otherParticipant = chatData.participants.find(
          (p) => p._id !== currentUser._id,
        );
        if (otherParticipant && chatData.unreadCount !== undefined) {
          setUnreadCounts((prev) => ({
            ...prev,
            [otherParticipant._id]: chatData.unreadCount || 0,
          }));
        }
      }
    };

    const handleMarkMessageRead = (data) => {
      const messageId = data.messageId || data.message?._id || data.message;

      if (!messageId) {
        return;
      }

      const readMessageId = messageId.toString();
      const updatedMessageId = data.message?._id?.toString();

      setMessages((prevMessages) =>
        prevMessages.map((msg) => {
          const msgId = msg._id || msg.tempId;
          if (
            msgId?.toString() === readMessageId ||
            msgId?.toString() === updatedMessageId
          ) {
            return {
              ...msg,
              status: data.status || "read",
              readBy: data.message?.readBy?.length
                ? data.message.readBy
                : msg.readBy || [],
              ...(data.message && {
                ...data.message,
                tempId: msg.tempId || data.message.tempId,
              }),
            };
          }
          return msg;
        }),
      );

      const senderId =
        data.senderId || data.message?.sender?._id || data.message?.senderId;
      const receiverId =
        data.receiverId ||
        data.message?.receiver?._id ||
        data.message?.receiverId;

      if (receiverId?.toString() === currentUser?._id?.toString() && senderId) {
        if (selectedContactRef.current?._id?.toString() === senderId.toString()) {
          setUnreadCounts((prev) => ({ ...prev, [senderId]: 0 }));
        } else {
          setUnreadCounts((prev) => ({
            ...prev,
            [senderId]: Math.max(0, (prev[senderId] || 0) - 1),
          }));
        }
        refetchUnreadCount();
      }

      if (senderId?.toString() === currentUser?._id?.toString() && receiverId) {
        setUnreadCounts((prev) => ({
          ...prev,
          [receiverId]: Math.max(0, (prev[receiverId] || 0) - 1),
        }));
        refetchUnreadCount();
      }
    };

    // ============ HANDLE MESSAGE DELETION ============
    const handleMessageDeleted = (data) => {

      const { messageId, chatId: deletedChatId } = data;

      if (chatId === deletedChatId) {
        if (data.scope === "me") {
          // Delete for me: remove only for current user.
          setMessages((prevMessages) =>
            prevMessages.filter((msg) => {
              const msgId = msg._id || msg.tempId;
              return msgId !== messageId && msgId !== data.messageId;
            }),
          );
        } else {
          // Delete for everyone: keep bubble and show deleted placeholder.
          setMessages((prevMessages) =>
            prevMessages.map((msg) => {
              const msgId = msg._id || msg.tempId;
              if (msgId !== messageId && msgId !== data.messageId) return msg;
              return {
                ...msg,
                content: "This message was deleted",
                type: "text",
                isDeletedForEveryone: true,
                fileDetails: null,
                metadata: null,
              };
            }),
          );
        }
      }

      // Also remove from pending messages if needed
      setPendingMessages((prev) => {
        const newMap = new Map(prev);
        for (const [tempId, msg] of newMap) {
          if (msg._id === messageId || msg.tempId === messageId) {
            newMap.delete(tempId);
            break;
          }
        }
        return newMap;
      });

      // Remove from processed message IDs
      processedMessageIds.current.delete(messageId);
      processingMessageRef.current.delete(messageId);

      // Remove from marked as read set
      setMarkedAsRead((prev) => {
        const next = new Set(prev);
        next.delete(messageId);
        return next;
      });
    };

    const handleMessageUpdated = (updatedMessage) => {
      setMessages((prev) => prev.map((message) => message._id === updatedMessage._id ? { ...message, ...updatedMessage } : message));
    };

    const handleMessageReaction = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((message) => message._id === messageId ? { ...message, reactions } : message));
    };

    const handleChatCleared = ({ chatId: clearedChatId }) => {
      if (clearedChatId === chatId) setMessages([]);
    };

    // ============ REQUEST EVENT HANDLERS ============
    const handleReceiveRequest = (data) => {
      refetchRequests();
      const username = data.request?.user?.username || data.sender?.username || 'Someone';
      addNotification("New connection request", `${username} sent you a friend request.`, true);
      toast.success(`📩 ${username} sent you a friend request!`);
    };

    const handleSendRequest = (data) => {
      refetchRequests();
      const username = data.request?.contact?.username || 'User';
      addNotification("Request sent", `Your request to ${username} is pending.`, false);
    };

    const handleRequestAccepted = (data) => {
      refetchRequests();
      refetchContacts();
      const acceptedBy = data.acceptedBy?.username || 'Someone';
      addNotification("Request accepted", `${acceptedBy} accepted your request.`, false);
    };

    const handleRequestRejected = (data) => {
      refetchRequests();
      const rejectedBy = data.rejectedBy?.username || 'Someone';
      addNotification("Request rejected", `${rejectedBy} rejected your request.`, false);
    };

    const handleRequestCancelled = (data) => {
      refetchRequests();
      const cancelledBy = data.cancelledBy?.username || 'Someone';
      addNotification("Request cancelled", `${cancelledBy} cancelled their request.`, false);
    };

    if (socket.connected && !hasJoined.current) {
      handleConnect();
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("me", handleMe);
    socket.on("online-users", handleOnlineUsers);
    socket.on("typing", handleTyping);
    socket.on("stop-typing", handleStopTyping);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("unread-count", handleUnreadCount);
    socket.on("message-sent", handleMessageSent);
    socket.on("profile-updated", handleProfileUpdated);
    socket.on("chat-updated", handleChatUpdated);
    socket.on("markMessage-read", handleMarkMessageRead);
    socket.on("message-read", handleMarkMessageRead);
    socket.on("message-deleted", handleMessageDeleted);
    socket.on("message-edited", handleMessageUpdated);
    socket.on("reaction-updated", handleMessageReaction);
    socket.on("chat-cleared", handleChatCleared);
    // Request socket events
    socket.on("receive-request", handleReceiveRequest);
    socket.on("send-request", handleSendRequest);
    socket.on("request-accepted", handleRequestAccepted);
    socket.on("request-rejected", handleRequestRejected);
    socket.on("request-cancelled", handleRequestCancelled);

    fetchUnreadCounts();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("me", handleMe);
      socket.off("online-users", handleOnlineUsers);
      socket.off("typing", handleTyping);
      socket.off("stop-typing", handleStopTyping);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("unread-count", handleUnreadCount);
      socket.off("message-sent", handleMessageSent);
      socket.off("profile-updated", handleProfileUpdated);
      socket.off("chat-updated", handleChatUpdated);
      socket.off("markMessage-read", handleMarkMessageRead);
      socket.off("message-read", handleMarkMessageRead);
      socket.off("message-deleted", handleMessageDeleted);
      socket.off("message-edited", handleMessageUpdated);
      socket.off("reaction-updated", handleMessageReaction);
      socket.off("chat-cleared", handleChatCleared);
      // Request socket events cleanup
      socket.off("receive-request", handleReceiveRequest);
      socket.off("send-request", handleSendRequest);
      socket.off("request-accepted", handleRequestAccepted);
      socket.off("request-rejected", handleRequestRejected);
      socket.off("request-cancelled", handleRequestCancelled);
    };
  }, [currentUser, contacts, refetchMessages, refetchUnreadCount, chatId, refetchRequests, refetchContacts, addNotification]);

  // ============ AUTO-MARK MESSAGES AS READ ============
  useEffect(() => {
    if (!messages.length || !currentUser?._id || !chatId) return;

    if (isMarkingInProgress.current) return;

    const unreadMessages = messages.filter((msg) => {
      const receiverId =
        msg.receiver?._id || msg.receiverId || msg.receiver;
      const isReceiver =
        receiverId?.toString() === currentUser._id.toString();

      const isUnread = msg.status !== "read";

      return (
        isReceiver &&
        isUnread &&
        msg._id &&
        !processedMessageIds.current.has(msg._id.toString())
      );
    });

    if (unreadMessages.length === 0) return;

    isMarkingInProgress.current = true;

    unreadMessages.forEach((msg) => {
      const msgId = msg._id.toString();

      processedMessageIds.current.add(msgId);

      markMessageAsRead(msg._id, {
        onSuccess: () => {
          setMessages((prev) =>
            prev.map((m) => (m._id === msg._id ? { ...m, status: "read" } : m)),
          );
        },
        onError: (error) => {
          if (!error?.message?.includes("already")) {
          }
          processedMessageIds.current.delete(msgId);
        },
      });
    });

    const timer = setTimeout(() => {
      isMarkingInProgress.current = false;
    }, 1000);

    return () => clearTimeout(timer);
  }, [messages, currentUser, chatId, markMessageAsRead]);

  useEffect(() => {
    processedMessageIds.current = new Set();
    isMarkingInProgress.current = false;
  }, [chatId]);

  useEffect(() => {
    if (chat?.chat?._id && chat.chat._id === chatId && chat?.chat?.messages) {
      setMessages(chat.chat.messages);
    }
  }, [chat, chatId]);

  useEffect(() => {
    if (chatId && messagesData?.messages) {
      setMessages((currentMessages) => {
        const currentMessageMap = new Map();

        for (const current of currentMessages) {
          const key = (current?._id || current?.tempId)?.toString();
          if (key) currentMessageMap.set(key, current);
        }

        return messagesData.messages.map((message) => {
          const key = (message?._id || message?.tempId)?.toString();
          const currentMessage = key ? currentMessageMap.get(key) : undefined;

          return currentMessage?.status === "read" && message.status !== "read"
            ? { ...message, status: "read", readBy: currentMessage.readBy }
            : message;
        });
      });
    }
  }, [messagesData, chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (selectedContact?._id && unreadCounts[selectedContact._id] > 0) {
      setUnreadCounts((prev) => ({
        ...prev,
        [selectedContact._id]: 0,
      }));

      if (chatId) {
        markAllMessagesRead(chatId, {
          onSuccess: () => {
            refetchUnreadCount();
            refetchAllChats();
          },
        });
      }
    }
  }, [
    selectedContact,
    chatId,
    markAllMessagesRead,
    refetchUnreadCount,
    refetchAllChats,
  ]);

  useEffect(() => {
    if (selectedContact?._id && chatId) {
      const unreadInChat = messages.filter((msg) => {
        const isReceiver =
          msg.receiver === currentUser?._id ||
          msg.receiver?._id === currentUser?._id ||
          msg.receiverId === currentUser?._id;
        const isUnread = msg.status !== "read";
        return isReceiver && isUnread;
      });

      if (unreadInChat.length === 0 && unreadCounts[selectedContact._id] > 0) {
        setUnreadCounts((prev) => ({
          ...prev,
          [selectedContact._id]: 0,
        }));
      }
    }
  }, [messages, selectedContact, currentUser, chatId, unreadCounts]);

  const handleTypingEvent = (e) => {
    const value = e.target.value;
    setMessageInput(value);

    const socket = getSocket();
    if (!selectedContact) return;

    const isCurrentlyTyping = value.trim().length > 0;
    setIsSelfTyping(isCurrentlyTyping);

    if (isCurrentlyTyping) {
      socket.emit("typing", {
        senderId: currentUser?._id,
        receiverId: selectedContact?._id,
      });
    } else {
      socket.emit("stop-typing", {
        senderId: currentUser?._id,
        receiverId: selectedContact?._id,
      });
    }
    clearTimeout(typingTimeOut.current);

    typingTimeOut.current = setTimeout(() => {
      setIsSelfTyping(false);
      socket.emit("stop-typing", {
        senderId: currentUser?._id,
        receiverId: selectedContact?._id,
      });
    }, 1000);
  };

  const addEmoji = (emoji) => {
    setMessageInput((value) => `${value}${emoji}`);
  };

  const handleSendMessages = async (e) => {
    e.preventDefault();

    if (!messageInput.trim() || !selectedContact || !chatId) {
      toast.error("No chat selected");
      return;
    }

    const currentInputText = messageInput.trim();

    if (editingMessage) {
      editMessage(
        { messageId: editingMessage._id, content: currentInputText },
        {
          onSuccess: () => {
            setEditingMessage(null);
            setMessageInput("");
            toast.success("Message edited");
          },
          onError: (error) => {
            toast.error(error.response?.data?.message || "Could not edit message");
          },
        },
      );
      return;
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const messageData = {
      tempId,
      chat: chatId,
      sender: currentUser?._id,
      receiver: selectedContact?._id,
      content: currentInputText,
      type: "text",
      status: "sent",
      replyTo: replyingTo ? { _id: replyingTo._id, content: replyingTo.content, sender: replyingTo.sender } : null,
      createdAt: new Date().toISOString(),
      sender: {
        _id: currentUser?._id,
        username: currentUser?.username,
        email: currentUser?.email,
        profileImage: currentUser?.profileImage,
      },
      receiver: {
        _id: selectedContact?._id,
        username: selectedContact?.username,
        email: selectedContact?.email,
        profileImage: selectedContact?.profileImage,
      },
    };

    setMessages((prev) => [...prev, messageData]);
    setPendingMessages((prev) => new Map(prev).set(tempId, messageData));

    setMessageInput("");
    setReplyingTo(null);
    setIsTyping(false);
    setIsSelfTyping(false);
    clearTimeout(typingTimeOut.current);

    const socket = getSocket();
    socket.emit("stop-typing", {
      senderId: currentUser?._id,
      receiverId: selectedContact?._id,
    });

    try {
      const result = await sendMessageAsync({
        chatId: chatId,
        content: currentInputText,
        type: "text",
        replyTo: replyingTo?._id,
      });

      if (result?.data) {
        setMessages((prev) =>
          prev.map((m) =>
            m.tempId === tempId ? { ...result.data, tempId } : m,
          ),
        );
        setPendingMessages((prev) => {
          const newMap = new Map(prev);
          newMap.delete(tempId);
          return newMap;
        });
        refetchMessages?.();
      }
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) => (m.tempId === tempId ? { ...m, status: "failed" } : m)),
      );
      setPendingMessages((prev) => {
        const newMap = new Map(prev);
        newMap.delete(tempId);
        return newMap;
      });
      toast.error(error?.response?.data?.message || "Failed to send message");
    }
  };

  const handleTab = (tab) => {
    if (tab !== "favorites") {
      setShowFavoritesOnly(false);
    }
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  const handleFavoritesTab = () => {
    setShowFavoritesOnly((isShowingFavorites) => {
      const nextValue = !isShowingFavorites;
      setActiveTab(nextValue ? "favorites" : null);
      return nextValue;
    });
  };

  const closeTab = () => {
    setActiveTab(null);
  };

  useEffect(() => {
    if (!activeTab) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeTab();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [activeTab]);

  const handleContactClick = (contact) => {
    // Clear the previous conversation before starting the asynchronous switch.
    // Otherwise the new contact header can briefly sit above the old messages.
    setChatId(null);
    setMessages([]);
    setSelectedContact(contact);
    setIsTyping(false);
    setIsSelfTyping(false);
    setContactDetailsDraft({ customName: contact.customName || "", notes: contact.notes || "" });
    setSelectedReceiverId(contact?._id);
    processedMessageIds.current = new Set();
    isMarkingInProgress.current = false;

    createChat(contact?._id, {
      onSuccess: (data) => {
        if (data?.chat?._id) {
          setChatId(data.chat._id);
          setMessages(data.chat.messages || []);
          refetchAllChats();

          setUnreadCounts((prev) => ({
            ...prev,
            [contact._id]: 0,
          }));
        }
      },
      onError: () => {
        setSelectedContact(null);
        setSelectedReceiverId(null);
        setChatId(null);
        setMessages([]);
      },
    });
  };

  const handleBackContactClick = () => {
    setSelectedContact(null);
    setChatId(null);
    setMessages([]);
    setPendingMessages(new Map());
    processedMessageIds.current = new Set();
    isMarkingInProgress.current = false;
  };

  const handleDeleteChat = () => {
    if (window.confirm("Clear all messages in this chat permanently? Uploaded media will also be deleted.")) {
      clearChat(chatId, {
        onSuccess: () => {
          setSelectedContact(null);
          setChatId(null);
          setMessages([]);
          setPendingMessages(new Map());
          processedMessageIds.current = new Set();
          isMarkingInProgress.current = false;
          refetchAllChats();
          fetchUnreadCounts();
          toast.success("Chat cleared successfully");
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to clear chat",
          );
        },
      });
    }
  };

  const handleMarkAllAsRead = () => {
    if (chatId) {
      markAllMessagesRead(chatId, {
        onSuccess: () => {
          refetchUnreadCount();
          if (selectedContact?._id) {
            setUnreadCounts((prev) => ({
              ...prev,
              [selectedContact._id]: 0,
            }));
          }
          setMessages((prev) =>
            prev.map((msg) => {
              const isReceiver =
                msg.receiver === currentUser._id ||
                msg.receiver?._id === currentUser._id ||
                msg.receiverId === currentUser._id;
              if (isReceiver) {
                return { ...msg, status: "read" };
              }
              return msg;
            }),
          );
          refetchAllChats();
        },
      });
    }
  };

  const handleBlockContact = (contact) => {
    if (!contact?._id) return;
    blockContact(contact._id, {
      onSuccess: () => {
        toast.success(`${contact.username} blocked successfully`);
        refetchBlockedContacts?.();
        setSelectedContact(null);
        setChatId(null);
        setMessages([]);
        setPendingMessages(new Map());
        processedMessageIds.current = new Set();
        isMarkingInProgress.current = false;
        refetchContacts();
        setActiveTab("blocked-users");
        fetchUnreadCounts();
      },
      onError: (error) => {
        toast.error(
          error?.response?.data?.message || "Failed to block contact",
        );
      },
    });
  };

  const handleUnblockContact = (contact) => {
    if (!contact?._id) return;
    unblockContact(contact._id, {
      onSuccess: () => {
        toast.success(`${contact.username} unblocked successfully`);
        refetchBlockedContacts?.();
        refetchContacts();
        fetchUnreadCounts();
      },
      onError: (error) => {
        toast.error(
          error?.response?.data?.message || "Failed to unblock contact",
        );
      },
    });
  };

  const handleRemoveContact = (contact) => {
    if (!contact?._id) return;
    if (!window.confirm(`Remove ${contact.username} from contacts?`)) return;
    removeContact(contact._id, {
      onSuccess: () => {
        toast.success(`${contact.username} removed from contacts`);
        if (selectedContact?._id === contact._id) {
          setSelectedContact(null);
          setChatId(null);
          setMessages([]);
          setPendingMessages(new Map());
          processedMessageIds.current = new Set();
          isMarkingInProgress.current = false;
        }
        refetchContacts();
        fetchUnreadCounts();
      },
    });
  };

  const handleDeleteAccount = () => {
    if (
      window.confirm(
        "Are you sure you want to permanently delete your account? This action cannot be undone and will delete all your chats, messages, and contact data."
      )
    ) {
      deleteAccount(undefined, {
        onSuccess: () => {
          navigate("/login");
        },
        onError: (err) => {
          toast.error(err?.response?.data?.message || "Failed to delete account");
        },
      });
    }
  };

  const handleSaveProfile = (profileData) => {
    updateProfile(profileData, {
      onSuccess: (data) => {
        setProfile(data?.user || { ...currentUser, ...profileData });
        setActiveTab(null);
      },
    });
  };

  const handleOpenSettingsPanel = (tab) => {
    setSettingsPanelTab(tab);
    setActiveTab("settings-panel");
    if (tab === "notifications") {
      setNotifications((prev) =>
        prev.some((item) => item.unread)
          ? prev.map((item) => ({ ...item, unread: false }))
          : prev,
      );
    }
  };

  const markNotificationAsSeen = (notificationId) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notificationId ? { ...item, unread: false } : item,
      ),
    );
  };

  const getUnreadCount = (contactId) => {
    return unreadCounts[contactId] || 0;
  };

  const handleMessageClick = (message, e) => {
    e.stopPropagation();
    setSelectedMessage(message);

    if (!message._id) return;

    const messageKey = message._id.toString();
    if (processingMessageRef.current.has(messageKey)) {
      return;
    }

    const isReceiver =
      message.receiver === currentUser._id ||
      message.receiver?._id === currentUser._id ||
      message.receiverId === currentUser._id;

    if (
      isReceiver &&
      message.status !== "read" &&
      !markedAsRead.has(message._id)
    ) {
      processingMessageRef.current.add(messageKey);

      setMarkedAsRead((prev) => {
        if (prev.has(message?._id)) {
          processingMessageRef.current.delete(messageKey);
          return prev;
        }
        const next = new Set(prev);
        next.add(message?._id);
        return next;
      });

      markMessageAsRead(message?._id, {
        onSuccess: () => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg._id === message?._id || msg.tempId === message?._id
                ? { ...msg, status: "read" }
                : msg,
            ),
          );
          setUnreadCounts((prev) => ({
            ...prev,
            [selectedContact?._id || message.senderId]: 0,
          }));
          processingMessageRef.current.delete(messageKey);
        },
        onError: (error) => {
          setMarkedAsRead((prev) => {
            if (!prev.has(message?._id)) return prev;
            const next = new Set(prev);
            next.delete(message._id);
            return next;
          });
          processingMessageRef.current.delete(messageKey);
        },
      });
    }
  };

  // ============ FIXED DELETE MESSAGE HANDLER ============
  const handleDeleteMessage = (messageToDelete) => {
    if (!messageToDelete) {
      toast.error("Message not found");
      closeContextMenu();
      return;
    }

    const messageId = messageToDelete._id;
    if (!messageId) {
      toast.error("This message is still sending. Try again once it has been sent.");
      closeContextMenu();
      return;
    }

    // Check if user owns the message
    const isMine =
      messageToDelete.senderId === currentUser?._id ||
      messageToDelete.sender?._id === currentUser?._id ||
      messageToDelete.sender === currentUser?._id;

    const scopePrompt = isMine
      ? window.prompt(
          "Type 1 to Delete for me, Type 2 to Delete for everyone.\nLeave blank to cancel.",
          "2",
        )
      : window.confirm("Delete this message for you?")
        ? "1"
        : "";

    if (!scopePrompt || !["1", "2"].includes(scopePrompt.trim())) {
      closeContextMenu();
      return;
    }

    const scope = scopePrompt.trim() === "2" && isMine ? "everyone" : "me";

    if (scope === "me") {
      const messageIdToRemove = messageToDelete._id || messageToDelete.tempId;
      setMessages((prev) =>
        prev.filter((m) => {
          const mId = m._id || m.tempId;
          return mId !== messageIdToRemove;
        }),
      );
    } else {
      setMessages((prev) =>
        prev.map((m) => {
          const mId = m._id || m.tempId;
          if (mId !== messageId) return m;
          return {
            ...m,
            content: "This message was deleted",
            type: "text",
            isDeletedForEveryone: true,
            fileDetails: null,
            metadata: null,
          };
        }),
      );
    }

    // Remove from pending messages
    setPendingMessages((prev) => {
      const newMap = new Map(prev);
      for (const [tempId, msg] of newMap) {
        if (msg._id === messageId || msg.tempId === messageId) {
          newMap.delete(tempId);
          break;
        }
      }
      return newMap;
    });

    closeContextMenu();
    setSelectedMessage(null);

    deleteMessage(
      { messageId, scope },
      {
        onSuccess: (response) => {
          toast.success(response?.message || "Message deleted");
          refetchMessages?.();
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message ||
              error?.response?.data?.error?.message ||
              "Could not delete message. Check your connection and try again.",
          );
          if (chatId) {
            refetchMessages?.();
          }
        },
      },
    );
  };

  const handleEditMessage = (message) => {
    const senderId = message?.sender?._id || message?.senderId || message?.sender;
    if (!message?._id || senderId?.toString() !== currentUser?._id?.toString()) {
      return toast.error("You can only edit your own messages");
    }
    setEditingMessage(message);
    setReplyingTo(null);
    setMessageInput(message.content || "");
    closeContextMenu();
    setSelectedMessage(null);
  };

  const handleCopyMessage = async (message) => {
    closeContextMenu();
    setSelectedMessage(null);

    const mediaUrl = message?.fileDetails?.originalUrl || message?.fileDetails?.url;
    if (mediaUrl) {
      try {
        if (
          message.type === "image" &&
          navigator.clipboard?.write &&
          typeof ClipboardItem !== "undefined"
        ) {
          const response = await fetch(mediaUrl);
          const blob = await response.blob();
          await navigator.clipboard.write([
            new ClipboardItem({ [blob.type || "image/png"]: blob }),
          ]);
          toast.success("Image copied!");
        } else {
          await navigator.clipboard.writeText(mediaUrl);
          toast.success("Media link copied!");
        }
      } catch (error) {
        toast.error("Could not copy media");
      }
      return;
    }

    if (message?.content) {
      try {
        await navigator.clipboard.writeText(message.content);
        toast.success("Message copied!");
      } catch (error) {
        toast.error("Failed to copy message");
      }
    }
  };

  const handleDownloadMessage = async (message) => {
    closeContextMenu();
    setSelectedMessage(null);

    const mediaUrl = message?.fileDetails?.originalUrl || message?.fileDetails?.url;
    if (mediaUrl) {
      try {
        const response = await fetch(mediaUrl);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = message.fileDetails.fileName || `media-${Date.now()}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success("Media downloaded!");
      } catch (error) {
        const link = document.createElement("a");
        link.href = mediaUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Media opened for download");
      }
      return;
    }

    if (message?.content) {
      try {
        const blob = new Blob([message.content], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `message-${Date.now()}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success("Message downloaded!");
      } catch (error) {
        toast.error("Failed to download message");
      }
    }
  };

  const handleReplyMessage = (message) => {
    if (!message?._id) {
      toast.error("This message is still sending");
      closeContextMenu();
      return;
    }
    setReplyingTo(message);
    setEditingMessage(null);
    closeContextMenu();
    // Implement reply functionality
  };

  const handleForwardMessage = (message) => {
    if (!message?._id) {
      toast.error("This message is still sending");
      closeContextMenu();
      return;
    }
    setForwardingMessage(message);
    closeContextMenu();
    // Implement forward functionality
  };

  const openMediaPreview = (message) => {
    const mediaUrl = message?.fileDetails?.originalUrl || message?.fileDetails?.url;
    if (mediaUrl) setPreviewMedia(message);
  };

  const handleStarMessage = async (message) => {
    closeContextMenu();
    try {
      const response = await apiClient.post(`/users/star/${message._id}`);
      const starredMessages = response.data?.starredMessages || [];
      setSelectedContact((contact) => contact ? { ...contact, starredMessages } : contact);
      refetchContacts?.();
      toast.success(response.data?.starred ? "Message pinned" : "Message unpinned");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update star");
    }
  };

  const togglePinMessage = async (message) => {
    if (!chatId || !message?._id) return;
    const pinned = currentChat?.pinnedMessages?.some((id) => id.toString() === message._id.toString());
    try {
      await apiClient[pinned ? "delete" : "post"](`/chat/${chatId}/pin/${message._id}`);
      await refetchChat?.();
      toast.success(pinned ? "Message unpinned" : "Message pinned");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update pin");
    }
  };

  const isMessagePinned = (message) =>
    message?._id && (currentChat?.pinnedMessages || []).some(
      (id) => id.toString() === message._id.toString(),
    );

  const handleReaction = async (message, emoji) => {
    closeContextMenu();
    toggleReaction(
      { messageId: message._id, emoji },
      { onError: (error) => toast.error(error.response?.data?.message || "Could not update reaction") },
    );
  };

  const handleReportMessage = async (message) => {
    closeContextMenu();
    if (message?._id) setReportingMessage(message);
  };

  const submitMessageReport = () => {
    if (!reportingMessage?._id) return;
    reportMessage(
      { messageId: reportingMessage._id, reason: reportReason },
      {
        onSuccess: () => {
          toast.success("Report submitted");
          setReportingMessage(null);
        },
        onError: (error) => toast.error(error.response?.data?.message || "Could not submit report"),
      },
    );
  };

  const retryFailedMessage = (message) => {
    if (!message?.content?.trim() || !chatId) return;
    sendMessage(
      { chatId, content: message.content, type: message.type || "text", replyTo: message.replyTo?._id, forwardedFrom: message.forwardedFrom?._id || message.forwardedFrom },
      {
        onSuccess: () => {
          setMessages((prev) => prev.filter((item) => item.tempId !== message.tempId));
        },
        onError: () => toast.error("Retry failed"),
      },
    );
  };

  const saveContactDetails = () => {
    if (!selectedContact?._id) return;
    const contactId = selectedContact._id;
    updateContactDetails(
      { contactId, ...contactDetailsDraft },
      {
        onSuccess: (data) => {
          const updated = data?.contact;
          setSelectedContact((contact) => {
            if (!contact?._id || contact._id.toString() !== contactId.toString()) return contact;
            return { ...contact, ...(updated || contactDetailsDraft), _id: contact._id };
          });
          toast.success("Contact details updated");
        },
      },
    );
  };

  const toggleContactPreference = (field, value, muteUntil) => {
    if (!selectedContact?._id) return;
    const contactId = selectedContact._id;
    updateContactDetails({ contactId, [field]: value, ...(muteUntil ? { muteUntil } : {}) }, {
      onSuccess: (data) => setSelectedContact((contact) => {
        if (!contact?._id || contact._id.toString() !== contactId.toString()) return contact;
        return { ...contact, ...data?.contact, [field]: value, _id: contact._id };
      }),
    });
  };

  const forwardToContact = async (contact) => {
    if (!forwardingMessage?._id || !contact?._id) return;

    try {
      const response = await apiClient.get(`/chat/create/${contact._id}`);
      const targetChatId = response.data.chat?._id;
      if (!targetChatId) throw new Error("Chat could not be created");
      await apiClient.post(`/message/${targetChatId}`, {
        content: forwardingMessage.content || "",
        type: forwardingMessage.type || "text",
        forwardedFrom: forwardingMessage._id,
      });
      toast.success(`Forwarded to ${contact.username}`);
      setForwardingMessage(null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not forward message");
    }
  };

  const closeMessageOverlay = () => {
    setActiveTab(null);
    setSelectedMessage(null);
  };

  // CONTACT DISPLAY LOGIC

  const showBlockedView = activeTab === "blocked-users";
  const currentChat = chat?.chat || chat;
  const selectedContactName = selectedContact?.customName || selectedContact?.username;

  const visibleContacts = contacts.filter(
    (contact) => contact.status !== "blocked" && (!showFavoritesOnly || contact.isFavorite),
  );

  const availableForwardContacts = contacts.filter(
    (contact) => contact.status !== "blocked",
  );

  const displayContacts = useMemo(() => {
    if (showBlockedView) {
      if (debouncedBlockedSearchTerm.trim()) {
        return blockedSearchResults;
      }
      return blockedContacts;
    }

    const baseContacts = debouncedSearchTerm.trim()
      ? contactSearchResults
      : visibleContacts;

    return baseContacts.filter(
      (contact) => contact.status !== "blocked" && (!showFavoritesOnly || contact.isFavorite),
    );
  }, [
    showBlockedView,
    debouncedSearchTerm,
    debouncedBlockedSearchTerm,
    contactSearchResults,
    visibleContacts,
    blockedSearchResults,
    blockedContacts,
    showFavoritesOnly,
  ]);

  const filteredSuggestionsResults = useMemo(() => {
    if (!debouncedSuggestionsSearchTerm.trim()) return [];
    return suggestionsResults.filter(
      (result) => result._id !== currentUser?._id,
    );
  }, [suggestionsResults, currentUser, debouncedSuggestionsSearchTerm]);

  const listTitle = showBlockedView
    ? "Blocked Contacts"
    : debouncedSearchTerm
      ? "Search results"
      : "Contacts";

  const listCount = displayContacts.length;

  const emptyMessage = showBlockedView
    ? "No blocked yet"
    : debouncedSearchTerm
      ? "No contacts found"
      : "No contacts yet";

  const isContactOnline = (contactId) => {
    if (!Array.isArray(onlineUsers)) return false;
    return onlineUsers.some((user) => user?.userId === contactId);
  };

  const showTypingIndicator = isTyping && selectedContact;
  const showSelfTypingIndicator = isSelfTyping && selectedContact;

  const notificationList = notifications;
  const unreadNotificationCount = notifications.filter((item) => item.unread).length;
  const pinnedMessages = useMemo(() => {
    const pinnedIds = new Set((currentChat?.pinnedMessages || []).map((id) => id.toString()));
    return messages.filter((message) => message._id && pinnedIds.has(message._id.toString()));
  }, [messages, currentChat]);
  const messagesWithDaySeparators = useMemo(() => {
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    let previousDayKey = null;
    const orderedMessages = [...messages].sort((first, second) => {
      const firstTime = Date.parse(first.createdAt || "") || 0;
      const secondTime = Date.parse(second.createdAt || "") || 0;
      return firstTime - secondTime;
    });

    return orderedMessages.flatMap((message, index) => {
      const parsedTime = Date.parse(message.createdAt || "");
      const messageDate = Number.isNaN(parsedTime) ? new Date(0) : new Date(parsedTime);
      const dayStart = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());
      const dayKey = `${dayStart.getFullYear()}-${String(dayStart.getMonth() + 1).padStart(2, "0")}-${String(dayStart.getDate()).padStart(2, "0")}`;
      const previousMessage = orderedMessages[index - 1];
      if (dayKey === previousDayKey) return [{ type: "message", message, index, previousMessage }];

      previousDayKey = dayKey;
      const label = dayStart.getTime() === startOfToday.getTime()
        ? "Today"
        : dayStart.getTime() === startOfYesterday.getTime()
          ? "Yesterday"
          : dayStart.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" });

      return [{ type: "day", key: dayKey, label }, { type: "message", message, index, previousMessage }];
    });
  }, [messages]);
  const sharedMedia = useMemo(
    () => messages.filter((message) => message.fileDetails?.url),
    [messages],
  );

  const isLoading = showBlockedView
    ? isBlockedSearchLoading && debouncedBlockedSearchTerm.trim().length > 0
    : isContactSearchLoading && debouncedSearchTerm.trim().length > 0;

  // Handle audio send
  const handleAudioSend = (audioBlob, duration) => {
    if (!selectedContact || !chatId) {
      toast.error("Select a contact first");
      return;
    }

    const audioType = audioBlob.type || "audio/webm";
    const audioExtension = audioType.includes("mp4") ? "mp4" : "webm";
    const audioFile = new File([audioBlob], `voice-${Date.now()}.${audioExtension}`, {
      type: audioType,
    });

    sendFileMessage({
      chatId: chatId,
      files: [audioFile],
      caption: `Voice message (${duration}s)`,
      replyTo: replyingTo?._id,
    });
    setReplyingTo(null);

    setShowAudioRecorder(false);
    toast.success(`Voice message sent (${duration}s)`);
  };

  // Format file size helper
  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatAudioDuration = (seconds) => {
    if (!seconds) return "";
    const totalSeconds = Math.round(seconds);
    return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
  };

  if (isUserLoading) {
    return (
      <div className="contact-container">
        <div className="flex items-center justify-center w-full h-full">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="contact-container">
      {/* CONTACT LIST (Left Sidebar) */}
      <div className="contact-list">
        {/* Contact List Header */}
        <div className="contact-list-header">
          <div className="header-left">
            <h2>Contacts</h2>
          </div>
          <div className="header-right">
            <button
              className={`icon-btn ${activeTab === "contacts" ? "active" : ""}`}
              title="All Contacts"
              onClick={() => {
                handleTab("contacts");
                if (activeTab === "blocked-users") {
                  setSearchTerm("");
                }
              }}
            >
              <FaUsers />
            </button>
            <button
              className={`icon-btn ${activeTab === "blocked-users" ? "active" : ""}`}
              title="Blocked Users"
              onClick={() => {
                handleTab("blocked-users");
                refetchContacts();
                if (activeTab === "contacts") {
                  setBlockedSearchTerm("");
                }
              }}
            >
              <FaUserLock />
            </button>
            <button
              className={`icon-btn ${activeTab === "suggestions" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("suggestions");
                setShowFavoritesOnly(false);
                setSuggestionsSearchTerm("");
              }}
              title="Add to contact"
            >
              <RiUserAddFill />
            </button>
            <button
              className={`icon-btn ${showFavoritesOnly ? "active" : ""}`}
              title="Favorite Contacts"
              onClick={handleFavoritesTab}
            >
              <FaStar />
            </button>
            <button
              className={`icon-btn ${activeTab === "chat-menu-dropdown" ? "active" : ""}`}
              title="Settings"
              onClick={() => handleTab("chat-menu-dropdown")}
            >
              <FaEllipsisV />
            </button>
            {activeTab === "chat-menu-dropdown" && (
              <>
                <div className="popover-backdrop" onClick={closeTab} />
                <div className="chat-menu-dropdown global-menu">
                <div className="chat-menu-header">
                  <h4>Settings</h4>
                  <button onClick={closeTab}>✕</button>
                </div>
                <div className="chat-menu-items">
                  <button
                    className="menu-item"
                    onClick={() => handlerProfile()}
                  >
                    <FaUser /> Profile
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => setActiveTab("requests")}
                  >
                    <FaUserPlus /> Requests
                    {(requestsData?.inComingCount > 0 || requestsData?.outGoingCount > 0) && (
                      <span className="notification-badge-menu">
                        {(requestsData?.inComingCount || 0) + (requestsData?.outGoingCount || 0)}
                      </span>
                    )}
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => handleOpenSettingsPanel("notifications")}
                  >
                    <FaBell /> Notifications
                    {unreadNotificationCount > 0 && (
                      <span className="notification-badge-menu">{unreadNotificationCount}</span>
                    )}
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => handleOpenSettingsPanel("general")}
                  >
                    <FaEye /> Settings
                  </button>
                  <div className="menu-divider"></div>
                  <button
                    className="menu-item"
                    onClick={() => handleOpenSettingsPanel("help")}
                  >
                    <FaInfoCircle /> Help & Support
                  </button>
                  <button
                    className="menu-item danger logout"
                    onClick={async () => {
                      await logout();
                      navigate("/login");
                    }}
                  >
                    <LuLogOut /> Logout
                  </button>
                </div>
              </div>
              </>
            )}
          </div>
        </div>

        {/* Search Container */}
        <div className="search-container">
          <FaSearch className="search-icon" />
          {showBlockedView ? (
            <input
              type="text"
              value={blockedSearchTerm}
              onChange={(e) => setBlockedSearchTerm(e.target.value)}
              placeholder="Search blocked contacts..."
              className="search-input"
            />
          ) : (
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search contacts..."
              className="search-input"
            />
          )}
          {(showBlockedView ? blockedSearchTerm : searchTerm) && (
            <button
              className="search-clear-btn"
              onClick={() => {
                if (showBlockedView) {
                  setBlockedSearchTerm("");
                } else {
                  setSearchTerm("");
                }
              }}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* List Title */}
        <div className="list-title">
          <h3>{listTitle}</h3>
          <span className="list-count">{listCount}</span>
        </div>

        {/* Contacts Scroll Area */}
        <div className="contacts">
          {(isContactsLoading || isLoading) && (
            <div className="loading-container">
              <div className="loading-spinner"></div>
            </div>
          )}

          {!isContactsLoading && !isLoading && displayContacts.length > 0
            ? displayContacts.map((contact) => {
                const unreadCount = getUnreadCount(contact._id);
                return (
                  <div
                    className={`contact-item ${selectedContact?._id === contact?._id ? "active" : ""} ${showBlockedView ? "blocked" : ""}`}
                    key={contact?._id}
                    onClick={
                      !showBlockedView
                        ? () => handleContactClick(contact)
                        : undefined
                    }
                    style={
                      !showBlockedView
                        ? { cursor: "pointer" }
                        : { cursor: "default" }
                    }
                  >
                    <div className="contact-avatar-wrapper">
                      <img
                        src={
                          contact?.profileImage ||
                          "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"
                        }
                        alt={contact.username}
                        className="contact-avatar"
                      />
                      {isContactOnline(contact?._id) && (
                        <span className="online-dot"></span>
                      )}
                      {showBlockedView && (
                        <span className="blocked-badge">🚫</span>
                      )}
                    </div>
                    <div className="contact-info">
                      <div className="contact-name-row">
                        <div className="name-wrapper">
                          <h4 className="contact-name flex gap-1">
                            {contact.customName || contact.username}
                            {contact.isEmailVerified && <MdVerified className="verified-badge-small" title="Verified account" />}
                          </h4>
                        </div>
                      </div>
                      <div className="contact-last-message">
                        <p className="last-message">
                          {showBlockedView
                            ? "Blocked"
                            : isContactOnline(contact?._id)
                              ? "Online"
                              : "Offline"}
                        </p>
                        {!showBlockedView && unreadCount > 0 && (
                          <span className="unread-badge">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="contact-hover-actions">
                      {showBlockedView ? (
                        <button
                          className="icon-btn"
                          title={`Unblock ${contact.username}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnblockContact(contact);
                          }}
                          disabled={isUnblockingContact}
                        >
                          <FaUserSlash className="action-icon" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            : null}

          {!isContactsLoading && !isLoading && displayContacts.length === 0 && (
            <div className="no-contacts">
              <p>{emptyMessage}</p>
            </div>
          )}
        </div>
      </div>

      {/* CHAT WINDOW (Right Side) */}
      <div className={`chat-window ${selectedContact ? "show" : ""}`}>
        {selectedContact ? (
          <>
            {/* Chat Header */}
            <div className="chat-header">
              <div className="chat-header-left">
                <IoIosArrowBack
                  className="mobile-back-icon"
                  onClick={handleBackContactClick}
                />
                <img
                  src={
                    selectedContact?.profileImage ||
                    "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"
                  }
                  alt={selectedContact?.username}
                  className="chat-avatar"
                />
                <div
                  className="chat-contact-info"
                  onClick={() => handleTab("contact-info-side-bar")}
                >
                  <div className="chat-contact-name-row">
                    <h3>{selectedContactName}</h3>
                    {selectedContact?.isEmailVerified && <MdVerified className="verified-badge-small" title="Verified account" />}
                  </div>
                  <p className="chat-contact-status">
                    {showTypingIndicator ? (
                      <span className="typing-indicator">{selectedContactName} is typing...</span>
                    ) : showSelfTypingIndicator ? (
                      <span className="typing-indicator">You are typing...</span>
                    ) : (
                      <span
                        className={
                          isContactOnline(selectedContact?._id)
                            ? "online-status"
                            : "offline-status"
                        }
                      >
                        {isContactOnline(selectedContact?._id)
                          ? "Online"
                          : "Offline"}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="chat-header-right">
                <button
                  className={`icon-btn ${activeTab === "menu-button" ? "active" : ""}`}
                  onClick={() => handleTab("menu-button")}
                >
                  <IoIosMore />
                </button>

                {activeTab === "menu-button" && (
                  <>
                    <div className="popover-backdrop" onClick={closeTab} />
                    <div className="chat-menu-dropdown">
                    <div className="chat-menu-header">
                      <h4>Chat Options</h4>
                      <button onClick={() => setActiveTab(null)}>✕</button>
                    </div>
                    <div className="chat-menu-items">
                      <button
                        className="menu-item"
                        onClick={() => handleTab("contact-info-side-bar")}
                      >
                        <FaInfoCircle /> Contact Info
                      </button>
                      <button
                        className="menu-item danger flex items-center"
                        onClick={() => handleBlockContact(selectedContact)}
                        disabled={isBlockingContact}
                      >
                        <FaBan className="blocked-icon" /> Block User
                      </button>
                      <button
                        className="menu-item"
                        onClick={handleMarkAllAsRead}
                      >
                        <FaCheckDouble /> Mark as Read
                      </button>
                      <button
                        className="menu-item"
                        onClick={() => {
                          const archived = currentChat?.archivedBy?.some((id) => id.toString() === currentUser?._id?.toString());
                          apiClient.patch(`/chat/${chatId}/${archived ? "unarchive" : "archive"}`)
                            .then(() => {
                              refetchAllChats();
                              setActiveTab(null);
                              toast.success(archived ? "Chat unarchived" : "Chat archived");
                            })
                            .catch((error) => toast.error(error.response?.data?.message || "Could not update archive"));
                        }}
                      >
                        <FaArchive /> {currentChat?.archivedBy?.some((id) => id.toString() === currentUser?._id?.toString()) ? "Unarchive Chat" : "Archive Chat"}
                      </button>
                      <button
                        className="menu-item"
                        onClick={() => toggleContactPreference("isMuted", !selectedContact?.isMuted, !selectedContact?.isMuted ? new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString() : null)}
                      >
                        {selectedContact?.isMuted ? <FaVolumeUp /> : <FaVolumeMute />} {selectedContact?.isMuted ? "Unmute Chat" : "Mute Chat"}
                      </button>
                      <button
                        className="menu-item"
                        onClick={handleDeleteChat}
                        disabled={isDeletingChat || isClearingChat}
                      >
                        <FaTrash /> Delete Chat
                      </button>
                      <button
                        className="menu-item"
                        onClick={() => handleRemoveContact(selectedContact)}
                        disabled={isRemovingContact}
                      >
                        <FaUserSlash /> Remove Contact
                      </button>
                    </div>
                  </div>
                  </>
                )}
              </div>
            </div>

            {pinnedMessages.length > 0 && (
              <div className="pinned-messages-bar" aria-label="Pinned messages">
                <FaStar className="pinned-messages-icon" />
                <div className="pinned-messages-list">
                  {pinnedMessages.map((message) => (
                    <div className="pinned-message-item" key={message._id}>
                      <button
                        type="button"
                        className="pinned-message-open"
                        onClick={() => document.getElementById(`message-${message._id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
                      >
                        <span className="pinned-message-label">Pinned</span>
                        <span className="pinned-message-preview">
                          {message.type === "text" ? message.content : message.fileDetails?.fileName || `${message.type} message`}
                        </span>
                      </button>
                      <button type="button" className="pinned-message-unpin" aria-label="Unpin message" onClick={() => togglePinMessage(message)}>
                        <FaTimes />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Messages Container */}
            <div className="messages-container">
              {isMessagesLoading || isChatLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="loading-spinner"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="no-messages">
                  <FaComment className="no-messages-icon" />
                  <p>No messages yet. Start a conversation!</p>
                </div>
              ) : (
                messagesWithDaySeparators.map((item) => {
                  if (item.type === "day") {
                    return (
                      <div className="message-day-separator" key={item.key}>
                        <span>{item.label}</span>
                      </div>
                    );
                  }

                  const { message, previousMessage } = item;
                  const isMine =
                    message.senderId === currentUser?._id ||
                    message.sender?._id === currentUser?._id ||
                    message.sender === currentUser?._id;

                  const isConsecutive =
                    previousMessage &&
                    (previousMessage.senderId === message.senderId ||
                      previousMessage.sender?._id === message.sender?._id ||
                      previousMessage.sender === message.sender);

                  const isPending =
                    message.status === "sent" && !message._id && message.tempId;
                  const isFailed = message.status === "failed";

                  const isRead =
                    message.status === "read" ||
                    (message.readBy &&
                      message.readBy.some(
                        (r) =>
                          r.user === currentUser?._id ||
                          r.user?.toString() === currentUser?._id?.toString(),
                      ));

                  return (
                    <div
                      key={message._id || message.tempId || index}
                      id={message._id ? `message-${message._id}` : undefined}
                      onClick={(e) => handleMessageClick(message, e)}
                      onContextMenu={(e) => handleContextMenu(e, message)}
                      className={`message ${isMine ? "sent" : "received"} ${isConsecutive ? "consecutive" : ""} ${isPending ? "pending" : ""} ${isFailed ? "failed" : ""}`}
                    >
                      {!isMine && (
                        <img
                          src={
                            message.sender?.profileImage ||
                            (typeof message.sender === "object"
                              ? message.sender?.profileImage
                              : null) ||
                            "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"
                          }
                          alt={message.sender?.username || "User"}
                          className="message-avatar"
                        />
                      )}
                      <div
                        className={`message-content-wrapper ${isMine ? "no-avatar" : ""}`}
                      >
                        <div className="message-content">
                          {message.replyTo && (
                            <div className={`message-reply-preview ${message.replyTo.type || "text"}`} onClick={() => {
                              const original = messages.find((item) => item._id === (message.replyTo?._id || message.replyTo));
                              original && document.getElementById(`message-${original._id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                            }} role="button" tabIndex={0}>
                              <div className="reply-quote-bar" />
                              <div className="reply-quote-content">
                                <span className="reply-username">{message.replyTo.sender?.username || (message.replyTo.sender === currentUser?._id ? "You" : selectedContact?.username) || "User"}</span>
                                <span className="reply-text">{message.replyTo.type && message.replyTo.type !== "text" ? `📎 ${message.replyTo.fileDetails?.fileName || message.replyTo.type}` : (message.replyTo.content || "Message")}</span>
                              </div>
                            </div>
                          )}

                          {/* IMAGE MESSAGE */}
                          {message.type === "image" ? (
                            <button type="button" className="message-image" onClick={() => openMediaPreview(message)} aria-label="Preview image">
                              <img
                                src={
                                  message.fileDetails?.previewUrl || message.fileDetails?.url || "https://as.jpg"
                                }
                                alt="Content visual"
                                loading="lazy"
                              />
                            </button>
                          ) : /* AUDIO MESSAGE */
                          message.type === "audio" ? (
                            <div className="message-audio-wrapper">
                              <div className="audio-player-container">
                                <div className="audio-icon-section">
                                  <div className="audio-icon-circle">
                                    <FaMicrophone className="audio-mic-icon" />
                                  </div>
                                </div>
                                <div className="audio-controls-section">
                                  <audio
                                    key={message.fileDetails?.originalUrl || message.fileDetails?.url || message._id}
                                    src={message.fileDetails?.originalUrl || message.fileDetails?.url}
                                    controls
                                    controlsList="nodownload"
                                    preload="metadata"
                                    aria-label="Voice message"
                                  >
                                    Your browser does not support the audio
                                    element.
                                  </audio>
                                  <div className="audio-details">
                                    <span className="audio-filename">
                                      {message.fileDetails?.fileName ||
                                        "Voice message"}
                                    </span>
                                    <span className="audio-filesize">
                                      {formatFileSize(
                                        message.fileDetails?.fileSize,
                                      )}
                                    </span>
                                    {message.metadata?.duration && (
                                      <span className="audio-duration">
                                        {formatAudioDuration(message.metadata.duration)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : /* VIDEO MESSAGE */
                          message.type === "video" ? (
                            <div className="message-video">
                              <video controls preload="metadata">
                                <source src={message.fileDetails?.previewUrl || message.fileDetails?.url} />
                              </video>
                            </div>
                          ) : /* FILE/DOCUMENT MESSAGE */
                          message.type === "file" ||
                            message.type === "document" ? (
                            <button
                              type="button"
                              className="message-file"
                              onClick={() => openMediaPreview(message)}
                              aria-label={`Preview ${message.fileDetails?.fileName || "file"}`}
                            >
                              <FaFile className="file-icon" />
                              <div className="file-info">
                                <span className="file-name">
                                  {message.fileDetails?.fileName || "File"}
                                </span>
                                <span className="file-size">
                                  {formatFileSize(
                                    message.fileDetails?.fileSize,
                                  )}
                                </span>
                              </div>
                            </button>
                          ) : (
                            /* TEXT MESSAGE */
                            <p>{message.content}</p>
                          )}
                          {message.forwardedFrom && <span className="message-forwarded-label">Forwarded</span>}
                          {message.isEdited && <span className="message-edited-label">Edited</span>}
                          {message.reactions?.length > 0 && (
                            <div className="message-reactions">
                              {message.reactions.map((reaction) => (
                                <span
                                  key={reaction._id || `${reaction.user}-${reaction.emoji}`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleReaction(message, reaction.emoji);
                                  }}
                                  style={{ cursor: "pointer" }}
                                  title={`Toggle ${reaction.emoji}`}
                                >
                                  {reaction.emoji}
                                </span>
                              ))}
                            </div>
                          )}

                          {isFailed && (
                            <button type="button" className="message-error retry-message" onClick={(event) => { event.stopPropagation(); retryFailedMessage(message); }}>
                              Failed to send - Retry
                            </button>
                          )}
                        </div>
                        <div className="message-footer">
                          <span className="message-time">
                            {new Date(
                              message.createdAt || Date.now(),
                            ).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {isMine && !isPending && !isFailed && (
                            <>
                              {message.status === "sent" && (
                                <FaCheck className="message-status sent" />
                              )}
                              {message.status === "delivered" && (
                                <FaCheckDouble className="message-status delivered" />
                              )}
                              {isRead && (
                                <FaCheckDouble
                                  className="message-status read"
                                  style={{ color: "#34B7F1" }}
                                />
                              )}
                              {!message.status && (
                                <FaCheck className="message-status sent" />
                              )}
                            </>
                          )}
                          {isPending && (
                            <span className="message-pending">Sending...</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form
              className="message-input-container"
              onSubmit={handleSendMessages}
            >
              {(replyingTo || editingMessage) && (
                <div className="message-reply-preview input-preview">
                  <div>
                    <strong>{editingMessage ? "Editing message" : `Replying to ${replyingTo?.sender?.username || "message"}`}</strong>
                    <span>{(editingMessage || replyingTo)?.content}</span>
                  </div>
                  <button type="button" onClick={() => { setReplyingTo(null); setEditingMessage(null); setMessageInput(""); }} aria-label="Cancel">×</button>
                </div>
              )}
              <div className="input-actions">
                <button
                  type="button"
                  className="attach-btn"
                  title="Send images"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={isCreatingChat || isDeletingChat}
                >
                  <FaImage />
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  loading="lazy"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={handleImageSelect}
                />

                <button
                  type="button"
                  className="attach-btn"
                  title="Attach files"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCreatingChat || isDeletingChat}
                >
                  <FaPaperclip />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  style={{ display: "none" }}
                  onChange={handleFileSelect}
                />

                <button
                  type="button"
                  className="attach-btn audio-record-btn"
                  title="Record Audio"
                  onClick={() => {
                    if (!selectedContact || !chatId) {
                      toast.error("Select a contact first");
                      return;
                    }
                    setShowAudioRecorder(true);
                  }}
                  disabled={isCreatingChat || isDeletingChat}
                >
                  <AiFillAudio />
                </button>
              </div>

              <div
                className={`input-wrapper ${isSendingFileMessage ? "uploading" : ""}`}
              >
                <input
                  type="text"
                  placeholder={
                    isCreatingChat ? "Creating chat..." : "Type a message..."
                  }
                  value={messageInput}
                  onChange={handleTypingEvent}
                  className="message-input"
                  disabled={isCreatingChat || isDeletingChat}
                />
                {isSendingFileMessage && (
                  <span className="upload-indicator">Uploading...</span>
                )}
              </div>

              <div className="input-actions-right">
                <button type="button" className={`emoji-btn ${showEmojiPicker ? "active" : ""}`} title="Emoji" aria-label="Open emoji picker" onClick={() => setShowEmojiPicker((open) => !open)}>
                  <FaSmile />
                </button>
                <button
                  type="submit"
                  className={`send-btn ${messageInput.trim() ? "active" : ""}`}
                  disabled={
                    !messageInput.trim() ||
                    isCreatingChat ||
                    isSendingMessage
                  }
                >
                  <FaPaperPlane />
                </button>
              </div>
              {showEmojiPicker && (
                <div className="emoji-picker" role="dialog" aria-label="Emoji picker">
                  <div className="emoji-picker-header"><span>Choose an emoji</span><button type="button" onClick={() => setShowEmojiPicker(false)} aria-label="Close emoji picker">×</button></div>
                  <div className="emoji-grid">{emojiList.map((emoji) => <button type="button" className="emoji-option" key={emoji} onClick={() => addEmoji(emoji)}>{emoji}</button>)}</div>
                </div>
              )}
            </form>

            {/* Contact Info Sidebar */}
            {activeTab === "contact-info-side-bar" && (
              <>
              <div className="side-panel-backdrop" onClick={closeTab} />
              <div className="contact-info-sidebar">
                <div className="info-header">
                  <h3>Contact Info</h3>
                  <button onClick={closeTab}>&times;</button>
                </div>
                <div className="info-content">
                  <img
                    src={
                      selectedContact?.profileImage ||
                      "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"
                    }
                    alt={selectedContactName}
                    className="info-avatar"
                  />
                  <h2>{selectedContactName}</h2>
                  <p className="info-username">@{selectedContact?.username}</p>

                  <div className="info-section">
                    <h4>About</h4>
                    <p>
                      {selectedContact?.bio || "Hey there! I'm using this app."}
                    </p>
                  </div>

                  <div className="info-section shared-media-section">
                    <div className="shared-media-heading">
                      <h4>Media, links and docs</h4>
                      <span>{sharedMedia.length}</span>
                    </div>
                    {sharedMedia.length === 0 ? (
                      <p className="shared-media-empty">No media shared yet</p>
                    ) : (
                      <div className="shared-media-grid">
                        {sharedMedia.map((message) => (
                          <button
                            type="button"
                            key={message._id}
                            className={`shared-media-item ${message.type}`}
                            onClick={() => openMediaPreview(message)}
                            title={message.fileDetails.fileName || message.type}
                          >
                            {message.type === "image" ? (
                              <img src={message.fileDetails.url} alt={message.fileDetails.fileName || "Shared image"} loading="lazy" />
                            ) : message.type === "video" ? (
                              <video src={message.fileDetails.url} muted preload="metadata" />
                            ) : (
                              <>
                                {message.type === "audio" ? <FaHeadphones /> : <FaFile />}
                                <span>{message.fileDetails.fileName || message.type}</span>
                              </>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="info-section contact-details-editor">
                    <h4>Contact details</h4>
                    <label>
                      Custom name
                      <input
                        value={contactDetailsDraft.customName}
                        maxLength={50}
                        onChange={(event) => setContactDetailsDraft((draft) => ({ ...draft, customName: event.target.value }))}
                        placeholder={selectedContact?.username}
                      />
                    </label>
                    <label>
                      Private note
                      <textarea
                        value={contactDetailsDraft.notes}
                        maxLength={200}
                        onChange={(event) => setContactDetailsDraft((draft) => ({ ...draft, notes: event.target.value }))}
                        placeholder="Add a private note"
                      />
                    </label>
                    <button type="button" className="info-action" onClick={saveContactDetails} disabled={isUpdatingContactDetails}>
                      Save details
                    </button>
                    <button type="button" className="info-action" onClick={() => toggleContactPreference("isFavorite", !selectedContact?.isFavorite)}>
                      <FaStar /> {selectedContact?.isFavorite ? "Remove from favorites" : "Add to favorites"}
                    </button>
                    <button type="button" className="info-action" onClick={() => toggleContactPreference("isMuted", !selectedContact?.isMuted)}>
                      {selectedContact?.isMuted ? <FaVolumeUp /> : <FaVolumeMute />} {selectedContact?.isMuted ? "Unmute contact" : "Mute contact"}
                    </button>
                  </div>

                  <div className="info-actions">
                    <button
                      className="info-action danger"
                      onClick={handleDeleteChat}
                      disabled={isDeletingChat || isClearingChat}
                    >
                      <FaTrash /> Clear Messages
                    </button>
                    <button
                      className="info-action danger"
                      onClick={() => handleBlockContact(selectedContact)}
                      disabled={isBlockingContact}
                    >
                      <FaBan /> Block User
                    </button>
                  </div>
                </div>
              </div>
              </>
            )}
          </>
        ) : (
          <div className="no-chat-selected">
            <FaComment className="no-chat-icon" />
            <h3>No Chat Selected</h3>
            <p>Choose any contact from contacts and start chat</p>
          </div>
        )}
      </div>

      {/* Audio Recorder Overlay */}
      {showAudioRecorder && (
        <div className="audio-recorder-overlay">
          <div className="audio-recorder-wrapper">
            <button
              className="close-recorder-btn"
              onClick={() => setShowAudioRecorder(false)}
            >
              ✕
            </button>
            <AudioRecorder
              onSend={handleAudioSend}
              onCancel={() => setShowAudioRecorder(false)}
              maxDuration={120}
            />
          </div>
        </div>
      )}

      {activeTab === "profile-tab" && profile && (
        <ProfileOverlay
          user={profile}
          onSave={handleSaveProfile}
          isSaving={isUpdatingProfile}
          onClose={() => {
            setActiveTab(null);
            setProfile(null);
          }}
        />
      )}

      {activeTab === "suggestions" && (
        <ProfileSuggestionsOverlay
          users={filteredSuggestionsResults}
          onClose={() => {
            setActiveTab(null);
            setSuggestionsSearchTerm("");
          }}
          onAddContact={(user) => {
            refetchContacts();
            refetchUnreadCount();
          }}
          title="Add People"
          subtitle={`${filteredSuggestionsResults.length} suggestions available`}
        />
      )}

      {/* CONTEXT MENU - Right Click Menu */}
      {contextMenu.visible && (
        <div
          className="context-menu"
          style={{
            position: "fixed",
            top: contextMenu.y,
            left: contextMenu.x,
            zIndex: 1000,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="context-menu-header">
            <span className="context-menu-title">Message Actions</span>
            <button className="context-menu-close" onClick={closeContextMenu}>
              ✕
            </button>
          </div>
          <div className="context-menu-reactions">
            {["❤️", "😂", "👍", "😮", "😢", "🔥"].map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="context-menu-reaction-btn"
                onClick={() => handleReaction(contextMenu.message, emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="context-menu-items">
            <button
              className="context-menu-item"
              onClick={() => handleReplyMessage(contextMenu.message)}
            >
              <FaReply className="context-menu-icon" />
              <span>Reply</span>
            </button>
            <button
              className="context-menu-item"
              onClick={() => handleForwardMessage(contextMenu.message)}
            >
              <FaForward className="context-menu-icon" />
              <span>Forward</span>
            </button>
            {((contextMenu.message?.sender?._id || contextMenu.message?.senderId || contextMenu.message?.sender)?.toString() === currentUser?._id?.toString()) && contextMenu.message?.type === "text" && !contextMenu.message?.isDeletedForEveryone && (
              <button
                className="context-menu-item"
                onClick={() => handleEditMessage(contextMenu.message)}
              >
                <FaEdit className="context-menu-icon" />
                <span>Edit</span>
              </button>
            )}
            
            <button
              className="context-menu-item"
              onClick={() => handleCopyMessage(contextMenu.message)}
            >
              <FaCopy className="context-menu-icon" />
              <span>Copy</span>
            </button>
            <button
              className="context-menu-item"
              onClick={() => handleDownloadMessage(contextMenu.message)}
            >
              <FaDownload className="context-menu-icon" />
              <span>Download</span>
            </button>
            <div className="context-menu-divider"></div>
            <button
              className="context-menu-item"
              onClick={() => handleStarMessage(contextMenu.message)}
            >
              <FaStar className="context-menu-icon" />
              <span>Star</span>
            </button>
            <button
              className="context-menu-item"
              onClick={() => togglePinMessage(contextMenu.message)}
            >
              <FaStar className="context-menu-icon" />
              <span>{isMessagePinned(contextMenu.message) ? "Unpin" : "Pin"}</span>
            </button>
            <button
              className="context-menu-item danger"
              onClick={() => handleDeleteMessage(contextMenu.message)}
            >
              <FaTrash className="context-menu-icon" />
              <span>Delete</span>
            </button>
            <div className="context-menu-divider"></div>
            <button
              className="context-menu-item"
              onClick={() => handleReportMessage(contextMenu.message)}
            >
              <FaFlag className="context-menu-icon" />
              <span>Report</span>
            </button>
          </div>
        </div>
      )}

      {/* REQUESTS PANEL */}
      {activeTab === "requests" && (
        <div className="requests-overlay" onClick={() => setActiveTab(null)}>
          <div className="requests-panel" role="dialog" aria-modal="true" aria-labelledby="requests-title" onClick={(event) => event.stopPropagation()}>
            <div className="requests-header">
              <h3 id="requests-title">Requests</h3>
              <button type="button" aria-label="Close requests" onClick={() => setActiveTab(null)}>✕</button>
            </div>
          
          <div className="requests-tabs">
            <button 
              className={`requests-tab ${requestsSubTab === 'incoming' ? 'active' : ''}`}
              onClick={() => setRequestsSubTab('incoming')}
            >
              Received ({pendingRequests?.length || 0})
            </button>
            <button 
              className={`requests-tab ${requestsSubTab === 'outgoing' ? 'active' : ''}`}
              onClick={() => setRequestsSubTab('outgoing')}
            >
              Sent ({sentRequests?.length || 0})
            </button>
          </div>
          
            <div className="requests-list">
            {isRequestsLoading ? (
              <div className="loading-state">Loading requests...</div>
            ) : requestsSubTab === 'incoming' ? (
              pendingRequests?.length === 0 ? (
                <div className="no-requests">No incoming requests</div>
              ) : (
                pendingRequests.map((request) => (
                  <RequestItem 
                    key={request._id}
                    request={request}
                    type="incoming"
                    isProcessing={processingRequestId === request._id}
                    processingAction={processingRequestId === request._id ? processingRequestAction : null}
                    onAccept={() => {
                      setProcessingRequestId(request._id);
                      setProcessingRequestAction("accept");
                      addToContact(request._id, {
                        onSuccess: () => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          refetchRequests();
                          refetchContacts();
                          toast.success("Contact added successfully!");
                        },
                        onError: (error) => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          const msg = error?.response?.data?.message || "Failed to accept request";
                          toast.error(msg);
                        }
                      });
                    }}
                    onReject={() => {
                      setProcessingRequestId(request._id);
                      setProcessingRequestAction("reject");
                      rejectRequest(request._id, {
                        onSuccess: () => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          refetchRequests();
                          toast.success("Request rejected");
                        },
                        onError: (error) => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          const msg = error?.response?.data?.message || "Failed to reject request";
                          toast.error(msg);
                        }
                      });
                    }}
                  />
                ))
              )
            ) : (
              sentRequests?.length === 0 ? (
                <div className="no-requests">No sent requests</div>
              ) : (
                sentRequests.map((request) => (
                  <RequestItem 
                    key={request._id}
                    request={request}
                    type="outgoing"
                    isProcessing={processingRequestId === request._id}
                    processingAction={processingRequestId === request._id ? processingRequestAction : null}
                    onCancel={() => {
                      setProcessingRequestId(request._id);
                      setProcessingRequestAction("cancel");
                      cancelRequest(request._id, {
                        onSuccess: () => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          refetchRequests();
                          toast.success("Request cancelled");
                        },
                        onError: (error) => {
                          setProcessingRequestId(null);
                          setProcessingRequestAction(null);
                          const msg = error?.response?.data?.message || "Failed to cancel request";
                          toast.error(msg);
                        }
                      });
                    }}
                  />
                ))
              )
            )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "settings-panel" && (
        <div className="settings-panel-backdrop" onClick={closeTab}>
        <div className="settings-panel" onClick={(event) => event.stopPropagation()}>
          <div className="settings-header">
            <h3>Settings</h3>
            <button onClick={() => setActiveTab(null)}>✕</button>
          </div>

          <div className="settings-tabs">
            <button
              className={`settings-tab ${settingsPanelTab === "general" ? "active" : ""}`}
              onClick={() => setSettingsPanelTab("general")}
            >
              General
            </button>
            <button
              className={`settings-tab ${settingsPanelTab === "notifications" ? "active" : ""}`}
              onClick={() => setSettingsPanelTab("notifications")}
            >
              Alerts
            </button>
            <button
              className={`settings-tab ${settingsPanelTab === "help" ? "active" : ""}`}
              onClick={() => setSettingsPanelTab("help")}
            >
              Help
            </button>
          </div>

          <div className="settings-content">
            {settingsPanelTab === "general" && (
              <div className="settings-section">
                <div className="setting-row">
                  <span>Theme</span>
                  <strong>Dark mode</strong>
                </div>
                <div className="setting-row">
                  <span>Privacy</span>
                  <strong>Visible to contacts</strong>
                </div>
                <div className="setting-row">
                  <span>Language</span>
                  <strong>English</strong>
                </div>
                <div className="setting-row" style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
                  <button
                    type="button"
                    className="info-action danger"
                    style={{ width: "100%", justifyContent: "center" }}
                    onClick={handleDeleteAccount}
                    disabled={isDeletingAccount}
                  >
                    <FaTrash /> {isDeletingAccount ? "Deleting Account..." : "Delete Account"}
                  </button>
                </div>
              </div>
            )}

            {settingsPanelTab === "notifications" && (
              <div className="settings-section">
                {notificationList.length === 0 ? (
                  <div className="no-requests">No notifications yet</div>
                ) : (
                  notificationList.map((item) => (
                    <div
                      key={item.id}
                      className={`notification-item ${item.unread ? "unread" : ""}`}
                      onClick={() => markNotificationAsSeen(item.id)}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="notification-meta">
                        <h4>{item.title}</h4>
                        <span>{item.time}</span>
                      </div>
                      <p>{item.detail}</p>
                      {item.unread && <span className="notification-dot" />}
                    </div>
                  ))
                )}
              </div>
            )}

            {settingsPanelTab === "help" && (
              <div className="settings-section help-section">
                <div className="help-card">
                  <h4>Need help?</h4>
                  <p>Check your inbox for account updates and message alerts, or email <a className="help-contact" href="https://mail.google.com/mail/?view=cm&fs=1&to=varta.chat%40gmail.com" target="_blank" rel="noopener noreferrer">varta.chat@gmail.com</a>.</p>
                </div>
                <div className="help-card">
                  <h4>Quick help</h4>
                  <ul>
                    <li>Verify your email before logging in</li>
                    <li>Update your profile from the menu</li>
                    <li>Use requests to accept or reject contacts</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      )}

      {forwardingMessage && (
        <div className="forward-overlay" role="dialog" aria-modal="true" onClick={() => setForwardingMessage(null)}>
          <div className="forward-dialog" onClick={(event) => event.stopPropagation()}>
          <div className="requests-header"><h3>Forward message</h3><button type="button" onClick={() => setForwardingMessage(null)}>×</button></div>
          <p className="forward-preview">{forwardingMessage.content || "Attachment"}</p>
          <div className="requests-list">
            {availableForwardContacts.length ? availableForwardContacts.map((contact) => (
              <button type="button" key={contact._id} className="request-item forward-contact" onClick={() => forwardToContact(contact)}>
                <img src={contact.profileImage || "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"} alt="" className="request-avatar" />
                <span className="forward-contact-name">{contact.customName || contact.username}</span><span className="forward-arrow">›</span>
              </button>
            )) : <div className="no-requests">No contacts available to forward to.</div>}
          </div>
          </div>
        </div>
      )}

      {reportingMessage && (
        <div className="forward-overlay" role="dialog" aria-modal="true" onClick={() => setReportingMessage(null)}>
          <div className="forward-dialog report-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="requests-header"><h3>Report message</h3><button type="button" onClick={() => setReportingMessage(null)}>×</button></div>
            <p className="forward-preview">Choose the reason for reporting this message.</p>
            <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} aria-label="Report reason">
              <option value="spam">Spam</option>
              <option value="harassment">Harassment</option>
              <option value="hate">Hate</option>
              <option value="violence">Violence</option>
              <option value="scam">Scam</option>
              <option value="other">Other</option>
            </select>
            <button type="button" className="info-action danger" onClick={submitMessageReport}>Submit report</button>
          </div>
        </div>
      )}

      {previewMedia && (
        <div className="media-preview-overlay" role="dialog" aria-modal="true" onClick={() => setPreviewMedia(null)}>
          <div className="media-preview-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="media-preview-header">
              <span>{previewMedia.fileDetails?.fileName || "Media preview"}</span>
              <button type="button" onClick={() => setPreviewMedia(null)} aria-label="Close media preview">✕</button>
            </div>
            <div className="media-preview-content">
              {previewMedia.type === "image" ? (
                <img src={previewMedia.fileDetails?.originalUrl || previewMedia.fileDetails?.url} alt={previewMedia.fileDetails?.fileName || "Preview"} />
              ) : previewMedia.type === "video" ? (
                <video src={previewMedia.fileDetails?.originalUrl || previewMedia.fileDetails?.url} controls autoPlay />
              ) : previewMedia.type === "audio" ? (
                <audio src={previewMedia.fileDetails?.originalUrl || previewMedia.fileDetails?.url} controls autoPlay />
              ) : (
                <div className="media-document-preview"><FaFile /><span>{previewMedia.fileDetails?.fileName || "Document"}</span></div>
              )}
            </div>
            <div className="media-insights" aria-label="Media details">
              <h4>Media insights</h4>
              <div className="media-insights-grid">
                <span>Type</span>
                <strong>{previewMedia.type || "file"}</strong>
                <span>Size</span>
                <strong>{formatFileSize(previewMedia.fileDetails?.fileSize) || "Unknown"}</strong>
                {previewMedia.metadata?.width && previewMedia.metadata?.height && (
                  <>
                    <span>Dimensions</span>
                    <strong>{previewMedia.metadata.width} x {previewMedia.metadata.height}</strong>
                  </>
                )}
                {previewMedia.metadata?.duration && (
                  <>
                    <span>Duration</span>
                    <strong>{formatAudioDuration(previewMedia.metadata.duration)}</strong>
                  </>
                )}
                <span>Sent</span>
                <strong>{previewMedia.createdAt ? new Date(previewMedia.createdAt).toLocaleString() : "Unknown"}</strong>
                <span>Content</span>
                <strong className="media-insights-content">
                  {previewMedia.content || "No caption or message content"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============ REQUEST ITEM COMPONENT ============
const RequestItem = ({ request, type, isProcessing, processingAction, onAccept, onReject, onCancel }) => {
  // For incoming requests, the user is request.user (the sender)
  // For outgoing requests, the user is request.contact (the receiver)
  const user = type === 'incoming' ? request.user : request.contact;
  
  if (!user) {
    return null; // Safety check
  }
  
  return (
    <div className="request-item">
      <img 
        src={user?.profileImage || "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg"}
        alt={user?.username || "User"}
        className="request-avatar"
        onError={(e) => {
          e.target.src = "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg";
        }}
      />
      <div className="request-info">
        <h4>{user?.username || "Unknown User"}</h4>
        <span className="request-status">{type === 'incoming' ? 'Incoming' : 'Sent'}</span>
        <span className="request-time">
          {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : ''}
        </span>
      </div>
      <div className="request-actions">
        {type === 'incoming' ? (
          <>
            <button className="request-accept" onClick={onAccept} disabled={isProcessing}>
              <FaCheck /> {processingAction === "accept" ? "Accepting..." : "Accept"}
            </button>
            <button className="request-reject" onClick={onReject} disabled={isProcessing}>
              <FaTimes /> {processingAction === "reject" ? "Rejecting..." : "Reject"}
            </button>
          </>
        ) : (
          <button className="request-cancel" onClick={onCancel} disabled={isProcessing}>
            <FaTimes /> {processingAction === "cancel" ? "Cancelling..." : "Cancel"}
          </button>
        )}
      </div>
    </div>
  );
};

export default Contact;
