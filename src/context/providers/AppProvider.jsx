import React, { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Context } from "../createContext.jsx";
import toast from "react-hot-toast";
import apiClient from "../../utils/api.js";
import getSocket from "../../socket/socket.js";
import { indexedStorage, storageReady } from "../../utils/indexedStorage.js";

const EMPTY_REQUESTS_STATE = {
  incoming: [],
  outgoing: [],
  inComingCount: 0,
  outGoingCount: 0,
};

const getStoredAuthToken = () => {
  try {
    if (typeof window === "undefined") return null;
    const token = indexedStorage.getItem("token");
    return token || null;
  } catch {
    return null;
  }
};

const getApiErrorMessage = (error, fallback) => {
  const responseData = error?.response?.data;
  const message = responseData?.message || responseData?.error?.message;
  if (message) return message;
  if (error?.code === "ERR_NETWORK") {
    return "Unable to connect to the server. Check your connection and try again.";
  }
  if (error?.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }
  return fallback;
};

// Auth Header Helper
const setAuthHeader = (token) => {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
};

const initialToken = getStoredAuthToken();
if (initialToken) {
  setAuthHeader(initialToken);
}

export const AppProvider = ({ children }) => {
  const [isStorageReady, setIsStorageReady] = useState(false);
  const [authToken, setAuthToken] = useState(() => getStoredAuthToken());

  useEffect(() => {
    storageReady.finally(() => {
      const token = getStoredAuthToken();
      setAuthToken(token);
      setIsStorageReady(true);
    });
  }, []);

  useEffect(() => {
    if (authToken) {
      setAuthHeader(authToken);
    } else {
      setAuthHeader(null);
    }
  }, [authToken]);

  // Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [suggestionsSearchTerm, setSuggestionsSearchTerm] = useState("");
  const [debouncedSuggestionsSearchTerm, setDebouncedSuggestionsSearchTerm] =
    useState("");
  const [blockedSearchTerm, setBlockedSearchTerm] = useState("");
  const [debouncedBlockedSearchTerm, setDebouncedBlockedSearchTerm] =
    useState("");

  const [chatId, setChatId] = useState(null);
  const [selectedReceiverId, setSelectedReceiverId] = useState(null);
  const [messages, setMessages] = useState([]);

  const queryClient = useQueryClient();

  const normalizeRequestsData = useCallback((data) => {
    const incoming = Array.isArray(data?.incoming) ? data.incoming : [];
    const outgoing = Array.isArray(data?.outgoing) ? data.outgoing : [];
    return {
      ...EMPTY_REQUESTS_STATE,
      ...(data || {}),
      incoming,
      outgoing,
      inComingCount:
        typeof data?.inComingCount === "number"
          ? data.inComingCount
          : incoming.length,
      outGoingCount:
        typeof data?.outGoingCount === "number"
          ? data.outGoingCount
          : outgoing.length,
    };
  }, []);

  const updateRequestsCache = useCallback(
    (updater) => {
      queryClient.setQueryData(["requests"], (prev) => {
        const normalizedPrev = normalizeRequestsData(prev);
        const next = updater(normalizedPrev);
        return normalizeRequestsData(next);
      });
    },
    [queryClient, normalizeRequestsData],
  );

  // ============================================
  // AUTH MUTATIONS
  // ============================================
  const {
    mutate: register,
    error: registerError,
    isPending: isRegistering,
    isSuccess: isRegistered,
  } = useMutation({
    mutationKey: ["registerUser"],
    mutationFn: async ({ username, email, password }) => {
      const response = await apiClient.post("/auth/register", {
        username,
        email,
        password,
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.token) {
        indexedStorage.setItem("token", data.token);
        indexedStorage.setItem("user", JSON.stringify(data.user));
        setAuthToken(data.token);
        toast.success("Registration successful!");
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Registration failed"));
    },
  });

  const { mutate: emailVerification, isPending: isEmailVerification } =
    useMutation({
      mutationKey: ["verification"],
      mutationFn: async ({ email, otp }) => {
        const response = await apiClient.post(`/auth/verify-otp`, {
          email: email,
          otp: otp,
        });
        return response.data;
      },
      onSuccess: (data) => {
        toast.success("Email verified successfully! Account created.");
        
        if (data?.user) {
          indexedStorage.setItem("user", JSON.stringify(data.user));
          indexedStorage.removeItem("pendingUser");

          if (data?.token) {
            indexedStorage.setItem("token", data.token);
            setAuthToken(data.token);
          }
        }
        
        queryClient.invalidateQueries({ queryKey: ["user"] });
      },
      onError: (error) => {
        const errorMessage = getApiErrorMessage(error, "Verification failed");

        if (error?.response?.data?.expired) {
          toast.error("OTP has expired. Please request a new one.");
        } else if (error?.response?.data?.attemptsRemaining !== undefined) {
          toast.error(
            `Invalid OTP. ${error.response.data.attemptsRemaining} attempts remaining.`
          );
        } else {
          toast.error(errorMessage);
        }

      },
    });

  const {
    mutate: login,
    isPending: isLoggingIn,
    error: loginError,
    isSuccess: isLoggedIn,
  } = useMutation({
    mutationKey: ["loginUser"],
    mutationFn: async ({ email, password }) => {
      const response = await apiClient.post("/auth/login", {
        email,
        password,
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data?.token && data?.user?.isEmailVerified) {
        indexedStorage.setItem("token", data.token);
        indexedStorage.setItem("user", JSON.stringify(data.user));
        setAuthToken(data.token);
        toast.success("Login successful!");
      } else if (data?.success && !data?.user?.isEmailVerified) {
        toast.error("Please verify your email first!");
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Login failed"));
    },
  });

  const {
    mutate: resendOTP,
    isPending: isResendingOTP,
  } = useMutation({
    mutationKey: ["resendOTP"],
    mutationFn: async ({ email, username }) => {
      const response = await apiClient.post("/auth/resend-otp", {
        email,
        username,
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data?.message || "Verification code resent successfully!");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to resend verification code."));
    },
  });

  const { mutate: deleteAccount, isPending: isDeletingAccount } = useMutation({
    mutationKey: ["deleteAccount"],
    mutationFn: async () => {
      const response = await apiClient.delete("/users/me");
      return response.data;
    },
    onSuccess: () => {
      indexedStorage.removeItem("token");
      indexedStorage.removeItem("user");
      indexedStorage.removeItem("pendingUser");
      localStorage.removeItem("pendingEmail");
      localStorage.removeItem("pendingEmailTimestamp");
      if (currentUser?._id) {
        localStorage.removeItem(`varta_notifications_${currentUser._id}`);
      }
      localStorage.removeItem("varta_notifications");
      setAuthToken(null);
      setAuthHeader(null);
      setChatId(null);
      setMessages([]);
      queryClient.clear();
      toast.success("Account deleted successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete account");
    },
  });

  const { mutate: forgotPassword, isPending: isRequestingPasswordReset } = useMutation({
    mutationKey: ["forgotPassword"],
    mutationFn: async (email) => (await apiClient.post("/auth/forgot-password", { email })).data,
  });

  const { mutate: resetPassword, isPending: isResettingPassword } = useMutation({
    mutationKey: ["resetPassword"],
    mutationFn: async ({ token, password }) =>
      (await apiClient.post(`/auth/reset-password/${token}`, { password })).data,
  });

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout", {});
      indexedStorage.removeItem("token");
      indexedStorage.removeItem("user");
      indexedStorage.removeItem("pendingUser");
      localStorage.removeItem("pendingEmail");
      localStorage.removeItem("pendingEmailTimestamp");
      setAuthToken(null);
      setAuthHeader(null);
      setChatId(null);
      setMessages([]);
      queryClient.clear();
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  const {
    data: currentUser,
    refetch: refetchUser,
    isLoading: isUserLoading,
  } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const token = getStoredAuthToken();
      if (!token) return null;
      try {
        const response = await apiClient.get("/users/me");
        return response.data.user || null;
      } catch (error) {
        if (error.response?.status === 401) {
          indexedStorage.removeItem("token");
          indexedStorage.removeItem("user");
          setAuthToken(null);
          setAuthHeader(null);
        }
        return null;
      }
    },
    enabled: isStorageReady && !!authToken,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const { data: blockedContacts = [], refetch: refetchBlockedContacts } = useQuery({
    queryKey: ["blockedContacts"],
    queryFn: async () => (await apiClient.get("/users/blocked")).data.contacts || [],
    enabled: isStorageReady && !!authToken,
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: contacts = [],
    refetch: refetchContacts,
    isLoading: isContactsLoading,
  } = useQuery({
    queryKey: ["contacts"],
    queryFn: async () => {
      const token = getStoredAuthToken();
      if (!token) return [];
      const response = await apiClient.get("/users/contacts");
      return response.data.contacts || [];
    },
    enabled: isStorageReady && !!authToken,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });

  // search debounces
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSuggestionsSearchTerm(suggestionsSearchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [suggestionsSearchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBlockedSearchTerm(blockedSearchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [blockedSearchTerm]);

  const { data: contactSearchResults = [], isLoading: isContactSearchLoading } =
    useQuery({
      queryKey: ["contactSearch", debouncedSearchTerm],
      queryFn: async ({ queryKey }) => {
        const [, searchKey] = queryKey;
        if (!searchKey || searchKey.trim().length === 0) return [];
        const response = await apiClient.get(
          `/users/search/contacts?q=${encodeURIComponent(searchKey)}`
        );
        return response.data.users || [];
      },
      enabled: debouncedSearchTerm.trim().length > 0,
      staleTime: 30 * 1000,
    });

  const { data: blockedSearchResults = [], isLoading: isBlockedSearchLoading } =
    useQuery({
      queryKey: ["blockedSearch", debouncedBlockedSearchTerm],
      queryFn: async ({ queryKey }) => {
        const [, searchKey] = queryKey;
        if (!searchKey || searchKey.trim().length === 0) return [];
        const response = await apiClient.get(
          `/users/search/blocked?q=${encodeURIComponent(searchKey)}`
        );
        return response.data.users || [];
      },
      enabled: debouncedBlockedSearchTerm.trim().length > 0,
      staleTime: 30 * 1000,
    });

  const { data: suggestionsResults = [], isLoading: isSuggestionsLoading } =
    useQuery({
      queryKey: ["suggestions", debouncedSuggestionsSearchTerm],
      queryFn: async ({ queryKey }) => {
        const [, searchKey] = queryKey;
        if (!searchKey || searchKey.trim().length === 0) return [];
        const response = await apiClient.get(
          `/users/search/suggestions?q=${encodeURIComponent(searchKey)}`
        );
        return response.data.users || [];
      },
      enabled: debouncedSuggestionsSearchTerm.trim().length > 0,
      staleTime: 30 * 1000,
    });

  // ============================================
  // REQUESTS QUERY
  // ============================================
  const {
    data: requestsData = EMPTY_REQUESTS_STATE,
    isLoading: isRequestsLoading,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: ["requests"],
    queryFn: async () => {
      const response = await apiClient.get("/users/requests");
      return normalizeRequestsData(response.data);
    },
    enabled: isStorageReady && !!authToken,
    staleTime: 30 * 1000,
  });

  const pendingRequests = requestsData.incoming || [];
  const sentRequests = requestsData.outgoing || [];

  // ============================================
  // SOCKET CONNECTION - REAL-TIME UPDATES
  // ============================================
  useEffect(() => {
    if (!currentUser?._id) return;

    const socket = getSocket();

    const handleConnect = () => {
      if (currentUser?._id) {
        socket.emit("join", {
          userId: currentUser._id,
          username: currentUser.username,
        });
      }
    };

    // ============ REQUEST EVENT HANDLERS ============
    const handleReceiveRequest = (data) => {
      const request = data?.request;
      if (request?._id) {
        updateRequestsCache((prev) => ({
          ...prev,
          incoming: [
            request,
            ...prev.incoming.filter((item) => item?._id !== request._id),
          ],
          inComingCount: prev.incoming.some((item) => item?._id === request._id)
            ? prev.inComingCount
            : prev.inComingCount + 1,
        }));
      }
      refetchRequests();
      refetchContacts();
      const username = data.sender?.username || data.request?.user?.username || 'Someone';
    };

    const handleSendRequest = (data) => {
      const request = data?.request;
      if (request?._id) {
        updateRequestsCache((prev) => ({
          ...prev,
          outgoing: [
            request,
            ...prev.outgoing.filter((item) => item?._id !== request._id),
          ],
          outGoingCount: prev.outgoing.some((item) => item?._id === request._id)
            ? prev.outGoingCount
            : prev.outGoingCount + 1,
        }));
      }
      refetchRequests();
    };

    const handleRequestAccepted = (data) => {
      const requestId = data?.request?._id;
      if (requestId) {
        updateRequestsCache((prev) => ({
          ...prev,
          incoming: prev.incoming.filter((item) => item?._id !== requestId),
          outgoing: prev.outgoing.filter((item) => item?._id !== requestId),
          inComingCount: Math.max(
            0,
            prev.incoming.some((item) => item?._id === requestId)
              ? prev.inComingCount - 1
              : prev.inComingCount,
          ),
          outGoingCount: Math.max(
            0,
            prev.outgoing.some((item) => item?._id === requestId)
              ? prev.outGoingCount - 1
              : prev.outGoingCount,
          ),
        }));
      }
      refetchRequests();
      refetchContacts();
      const acceptedBy = data.acceptedBy?.username || 'Someone';
    };

    const handleRequestRejected = (data) => {
      const requestId = data?.request?._id;
      if (requestId) {
        updateRequestsCache((prev) => ({
          ...prev,
          incoming: prev.incoming.filter((item) => item?._id !== requestId),
          outgoing: prev.outgoing.filter((item) => item?._id !== requestId),
          inComingCount: Math.max(
            0,
            prev.incoming.some((item) => item?._id === requestId)
              ? prev.inComingCount - 1
              : prev.inComingCount,
          ),
          outGoingCount: Math.max(
            0,
            prev.outgoing.some((item) => item?._id === requestId)
              ? prev.outGoingCount - 1
              : prev.outGoingCount,
          ),
        }));
      }
      refetchRequests();
      const rejectedBy = data.rejectedBy?.username || 'Someone';
    };

    const handleRequestCancelled = (data) => {
      const requestId = data?.request?._id;
      if (requestId) {
        updateRequestsCache((prev) => ({
          ...prev,
          incoming: prev.incoming.filter((item) => item?._id !== requestId),
          outgoing: prev.outgoing.filter((item) => item?._id !== requestId),
          inComingCount: Math.max(
            0,
            prev.incoming.some((item) => item?._id === requestId)
              ? prev.inComingCount - 1
              : prev.inComingCount,
          ),
          outGoingCount: Math.max(
            0,
            prev.outgoing.some((item) => item?._id === requestId)
              ? prev.outGoingCount - 1
              : prev.outGoingCount,
          ),
        }));
      }
      refetchRequests();
      const cancelledBy = data.cancelledBy?.username || 'Someone';
    };

    const handleRequestsUpdated = (data) => {
      updateRequestsCache(() => normalizeRequestsData(data));
      refetchRequests();
    };

    // ============ MESSAGE EVENT HANDLERS ============
    const handleReceiveMessage = (data) => {
      // Invalidate messages query to update UI
      queryClient.invalidateQueries({ queryKey: ["getMessageByChat", chatId] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    };

    const handleMessageSent = (data) => {
      queryClient.invalidateQueries({ queryKey: ["getMessageByChat", chatId] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    };

    const handleProfileUpdated = (data) => {
      if (!data?.user?._id) return;
      queryClient.setQueryData(["user"], (user) =>
        user?._id?.toString() === data.user._id.toString()
          ? { ...user, ...data.user }
          : user,
      );
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
      queryClient.invalidateQueries({ queryKey: ["suggestions"] });
    };

    // ============ REGISTER SOCKET EVENTS ============
    if (socket.connected) {
      handleConnect();
    }

    socket.on("connect", handleConnect);
    
    // Request events
    socket.on("receive-request", handleReceiveRequest);
    socket.on("send-request", handleSendRequest);
    socket.on("request-accepted", handleRequestAccepted);
    socket.on("request-rejected", handleRequestRejected);
    socket.on("request-cancelled", handleRequestCancelled);
    socket.on("requests-updated", handleRequestsUpdated);
    
    // Message events
    socket.on("receive-message", handleReceiveMessage);
    socket.on("message-sent", handleMessageSent);
    socket.on("profile-updated", handleProfileUpdated);

    // ============ CLEANUP ============
    return () => {
      socket.off("connect", handleConnect);
      socket.off("receive-request", handleReceiveRequest);
      socket.off("send-request", handleSendRequest);
      socket.off("request-accepted", handleRequestAccepted);
      socket.off("request-rejected", handleRequestRejected);
      socket.off("request-cancelled", handleRequestCancelled);
      socket.off("requests-updated", handleRequestsUpdated);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("message-sent", handleMessageSent);
      socket.off("profile-updated", handleProfileUpdated);
    };
  }, [
    currentUser,
    refetchRequests,
    refetchContacts,
    queryClient,
    chatId,
    updateRequestsCache,
    normalizeRequestsData,
  ]);

  const { data: searchResults = [], isLoading: isSearchLoading } = useQuery({
    queryKey: ["search", debouncedSearchTerm],
    queryFn: async ({ queryKey }) => {
      const [, searchKey] = queryKey;
      if (!searchKey || searchKey.trim().length === 0) return [];
      const response = await apiClient.get(
        `/users/search?q=${encodeURIComponent(searchKey)}`
      );
      return response.data.users || [];
    },
    enabled: false,
    staleTime: 30 * 1000,
  });

  const { mutate: createChat, isPending: isCreatingChat } = useMutation({
    mutationKey: ["createChat"],
    mutationFn: async (receiverId) => {
      const response = await apiClient.get(`/chat/create/${receiverId}`);
      return response.data;
    },
    onSuccess: (data) => {
      if (data?.chat?._id) {
        setChatId(data.chat._id);
      }
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    },
    onError: (error) => {
    },
  });

  const {
    data: getAllChat,
    isLoading: isGetAllChatLoading,
    refetch: refetchAllChats,
  } = useQuery({
    queryKey: ["getAllChat"],
    queryFn: async () => {
      const response = await apiClient.get("/chat/all-chats");
      return response.data.chats || [];
    },
    enabled: isStorageReady && !!authToken,
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: chat,
    isLoading: isChatLoading,
    refetch: refetchChat,
  } = useQuery({
    queryKey: ["getChatById", chatId],
    queryFn: async ({ queryKey }) => {
      const [, id] = queryKey;
      if (!id) return null;
      const response = await apiClient.get(`/chat/${id}`);
      return response.data;
    },
    enabled: !!chatId,
    staleTime: 1 * 60 * 1000,
  });

  const { mutate: deleteChat, isPending: isDeletingChat } = useMutation({
    mutationKey: ["deleteChat"],
    mutationFn: async (chatId) => {
      const response = await apiClient.delete(`/chat/${chatId}`);
      return response.data;
    },
    onSuccess: () => {
      setChatId(null);
      setMessages([]);
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
      queryClient.invalidateQueries({ queryKey: ["getChatById"] });
      toast.success("Chat deleted successfully");
    },
    onError: (error) => {
    },
  });

  const { mutate: clearChat, isPending: isClearingChat } = useMutation({
    mutationKey: ["clearChat"],
    mutationFn: async (targetChatId) => {
      const response = await apiClient.delete(`/chat/${targetChatId}/messages`);
      return response.data;
    },
    onSuccess: () => {
      setMessages([]);
      queryClient.invalidateQueries({ queryKey: ["getMessageByChat", chatId] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    },
  });

  // ============================================
  // CONTACT REQUEST MUTATIONS
  // ============================================
  const { mutate: sendRequest, isPending: isSentRequest } = useMutation({
    mutationKey: ["sendRequest"],
    mutationFn: async (targetUserId) => {
      const response = await apiClient.post(`/users/send-request/${targetUserId}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to send request";
    },
  });

  const { mutate: cancelRequest, isPending: isCancelRequest } = useMutation({
    mutationKey: ["cancelRequest"],
    mutationFn: async (requestId) => {
      const response = await apiClient.patch(`/users/cancel-request/${requestId}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to cancel request";
    },
  });

  const { mutate: rejectRequest, isPending: isRejectRequest } = useMutation({
    mutationKey: ["rejectRequest"],
    mutationFn: async (rejectRequestId) => {
      const response = await apiClient.patch(`/users/reject-request/${rejectRequestId}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to reject request";
    },
  });

  const { mutate: addToContact, isPending: isAddingContact } = useMutation({
    mutationKey: ["addContact"],
    mutationFn: async (requestId) => {
      const response = await apiClient.patch(`/users/add/${requestId}`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to add contact";
    },
  });

  const { mutate: removeContact, isPending: isRemovingContact } = useMutation({
    mutationKey: ["removeContact"],
    mutationFn: async (contactId) => {
      const response = await apiClient.delete(
        `/users/contacts/remove/${contactId}`
      );
      return response.data;
    },
    onSuccess: (data, variables) => {
      const details = data?.contact || variables;
      queryClient.setQueryData(["contacts"], (previous = []) =>
        previous.map((contact) =>
          contact._id?.toString() === variables.contactId?.toString()
            ? { ...contact, ...details, _id: contact._id }
            : contact,
        ),
      );
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    },
    onError: (error) => {
    },
  });

  const { mutate: blockContact, isPending: isBlockingContact } = useMutation({
    mutationKey: ["blockContact"],
    mutationFn: async (contactId) => {
      const response = await apiClient.put(
        `/users/contacts/block/${contactId}`,
        {}
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
      queryClient.invalidateQueries({ queryKey: ["blockedSearch"] });
      queryClient.invalidateQueries({ queryKey: ["blockedContacts"] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    },
    onError: (error) => {
    },
  });

  const { mutate: unblockContact, isPending: isUnblockingContact } =
    useMutation({
      mutationKey: ["unblockContact"],
      mutationFn: async (contactId) => {
        const response = await apiClient.put(
          `/users/contacts/unblock/${contactId}`,
          {}
        );
        return response.data;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["contacts"] });
        queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
        queryClient.invalidateQueries({ queryKey: ["blockedSearch"] });
        queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
      },
    onError: (error) => {
      },
    });

  const { mutate: updateProfile, isPending: isUpdatingProfile } = useMutation({
    mutationKey: ["updateProfile"],
    mutationFn: async ({ username, profileImage, bio }) => {
      const response = await apiClient.put("/users/profile", {
        username,
        profileImage,
        bio,
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Profile updated successfully");
      if (data?.user) {
        indexedStorage.setItem("user", JSON.stringify(data.user));
      }
      queryClient.invalidateQueries({ queryKey: ["user"] });
      queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
      queryClient.invalidateQueries({ queryKey: ["blockedSearch"] });
      queryClient.invalidateQueries({ queryKey: ["blockedContacts"] });
      queryClient.invalidateQueries({ queryKey: ["suggestions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update profile");
    },
  });

  const { mutate: updateContactDetails, isPending: isUpdatingContactDetails } = useMutation({
    mutationKey: ["updateContactDetails"],
    mutationFn: async ({ contactId, ...details }) =>
      (await apiClient.patch(`/users/contacts/${contactId}`, details)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contactSearch"] });
      queryClient.invalidateQueries({ queryKey: ["blockedContacts"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update contact");
    },
  });

  // ============================================
  // MESSAGE MUTATIONS
  // ============================================

  // Send text message
  const { mutate: sendMessage, mutateAsync: sendMessageAsync, isPending: isSendingMessage } = useMutation({
    mutationKey: ["sendMessage"],
    mutationFn: async ({ chatId, content, type = "text", replyTo, forwardedFrom }) => {
      const response = await apiClient.post(`/message/${chatId}`, {
        content,
        type,
        replyTo,
        forwardedFrom,
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data?.data) {
        setMessages((prev) => {
          const exists = prev.some(
            (m) => m._id === data.data._id || m.tempId === data.data.tempId
          );
          if (exists) return prev;
          return [...prev, data.data];
        });
      }
      queryClient.invalidateQueries({ queryKey: ["getMessageByChat", chatId] });
      queryClient.invalidateQueries({ queryKey: ["getAllChat"] });
    },
    onError: (error) => {
    },
  });

  // Send file message
  const { mutate: sendFileMessage, isPending: isSendingFileMessage } =
    useMutation({
      mutationKey: ["sendFileMessage"],
      mutationFn: async ({ chatId, files, caption = "", replyTo }) => {
        const formData = new FormData();

        files.forEach((file) => {
          formData.append("files", file);
        });

        if (caption) {
          formData.append("caption", caption);
        }

        if (replyTo) {
          formData.append("replyTo", replyTo);
        }

        const firstFile = files[0];
        let type = "file";

        if (firstFile.type.startsWith("image/")) {
          type = "image";
        } else if (firstFile.type.startsWith("video/")) {
          type = "video";
        } else if (firstFile.type.startsWith("audio/")) {
          type = "audio";
        } else {
          type = "document";
        }

        formData.append("type", type);

        const response = await apiClient.post(
          `/message/file/${chatId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
        return response.data;
      },
      onSuccess: (data) => {
        if (data?.data) {
          setMessages((prev) => {
            const newMessages = Array.isArray(data.data)
              ? data.data
              : [data.data];
            const existingIds = new Set(prev.map((m) => m._id || m.tempId));
            const filteredNew = newMessages.filter(
              (m) => !existingIds.has(m._id || m.tempId)
            );
            return [...prev, ...filteredNew];
          });
        }

        queryClient.invalidateQueries({
          queryKey: ["getMessageByChat", chatId],
        });

        queryClient.invalidateQueries({
          queryKey: ["getAllChat"],
        });

      },
      onError: (error) => {
      },
    });

  // Get messages by chat
  const {
    data: messagesData,
    isLoading: isMessagesLoading,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ["getMessageByChat", chatId],
    queryFn: async ({ queryKey }) => {
      const [, id] = queryKey;
      if (!id) return { messages: [] };
      const response = await apiClient.get(`/message/${id}`);
      return response.data || { messages: [] };
    },
    enabled: !!chatId,
    staleTime: 30 * 1000,
  });

  // Update messages when data changes
  useEffect(() => {
    if (messagesData?.messages) {
      setMessages(messagesData.messages);
    } else if (!chatId) {
      setMessages([]);
    }
  }, [messagesData, chatId]);

  const { mutate: deleteMessage, isPending: isDeletingMessage } = useMutation({
    mutationKey: ["deleteMessage"],
    mutationFn: async (payload) => {
      const messageId = typeof payload === "string" ? payload : payload?.messageId;
      const scope = typeof payload === "string" ? "everyone" : (payload?.scope || "everyone");
      const response = await apiClient.delete(`/message/${messageId}?scope=${encodeURIComponent(scope)}`);
      return response.data;
    },
    onSuccess: (data, variables) => {
      const deletedMessageId =
        typeof variables === "string" ? variables : variables?.messageId;
      setMessages((prev) => {
        const filtered = prev.filter((msg) => {
          const msgId = msg._id || msg.tempId;
          return msgId !== deletedMessageId;
        });
        return filtered;
      });

      queryClient.invalidateQueries({
        queryKey: ["getMessageByChat", chatId],
      });
      queryClient.invalidateQueries({
        queryKey: ["getAllChat"],
      });
    },
    onError: (error, variables) => {
      if (chatId) {
        refetchMessages();
      }
    },
  });

  const updateLocalMessage = useCallback((updatedMessage) => {
    if (!updatedMessage?._id) return;
    setMessages((prev) => prev.map((message) =>
      message._id === updatedMessage._id ? { ...message, ...updatedMessage } : message,
    ));
  }, []);

  const { mutate: editMessage, isPending: isEditingMessage } = useMutation({
    mutationKey: ["editMessage"],
    mutationFn: async ({ messageId, content }) =>
      (await apiClient.patch(`/message/${messageId}`, { content })).data,
    onSuccess: (data) => {
      updateLocalMessage(data?.data);
      queryClient.invalidateQueries({ queryKey: ["getMessageByChat", chatId] });
    },
  });

  const { mutate: toggleReaction, isPending: isTogglingReaction } = useMutation({
    mutationKey: ["toggleReaction"],
    mutationFn: async ({ messageId, emoji }) =>
      (await apiClient.post(`/message/${messageId}/reaction`, { emoji })).data,
    onSuccess: (data) => updateLocalMessage(data?.data),
  });

  const { mutate: reportMessage, isPending: isReportingMessage } = useMutation({
    mutationKey: ["reportMessage"],
    mutationFn: async ({ messageId, reason }) =>
      (await apiClient.post(`/message/${messageId}/report`, { reason })).data,
  });

  // Mark single message as read
  const { mutate: markMessageAsRead, isPending: isMarkingMessageRead } =
    useMutation({
      mutationKey: ["markMessageRead"],
      mutationFn: async (messageId) => {
        const response = await apiClient.patch(
          `/message/read/${messageId}`,
          {}
        );
        return response.data;
      },
      onSuccess: (data) => {
        const updatedMessage = data.data || data.message;
        if (updatedMessage) {
          setMessages((prev) =>
            prev.map((msg) => {
              const msgId = msg._id || msg.tempId;
              const updId = updatedMessage._id || updatedMessage.tempId;
              if (msgId === updId) {
                return { ...msg, ...updatedMessage, status: "read" };
              }
              return msg;
            })
          );
        }
        queryClient.invalidateQueries({ queryKey: ["unreadCount"] });
        queryClient.invalidateQueries({
          queryKey: ["getMessageByChat", chatId],
        });
      },
      onError: (error) => {
        const errorMessage =
          error?.response?.data?.message || error?.message || "";
        if (!errorMessage.includes("already")) {
        }
      },
    });

  // Mark all messages as read
  const { mutate: markAllMessagesRead, isPending: isMarkingAllRead } =
    useMutation({
      mutationKey: ["markAllMessageRead"],
      mutationFn: async (chatId) => {
        const response = await apiClient.patch(
          `/message/read-all/${chatId}`,
          {}
        );
        return response.data;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["unreadCount"] });
        queryClient.invalidateQueries({
          queryKey: ["getMessageByChat", chatId],
        });
      },
      onError: (error) => {
      },
    });

  // Get unread count
  const { data: unreadCountData, refetch: refetchUnreadCount } = useQuery({
    queryKey: ["unreadCount"],
    queryFn: async () => {
      const response = await apiClient.get("/message/unread/count");
      return response.data || { unreadCount: 0 };
    },
    enabled: isStorageReady && !!authToken,
    staleTime: 30 * 1000,
  });

  // ============================================
  // CONTEXT VALUE
  // ============================================
  const value = {
    // Auth
    register,
    login,
    logout,
    deleteAccount,
    isDeletingAccount,
    isRegistering,
    isLoggingIn,
    registerError,
    loginError,
    isRegistered,
    isLoggedIn,
    isAuthenticated: isStorageReady && !!authToken,
    isStorageReady,

    // Email Verification
    emailVerification,
    resendOTP,
    isEmailVerification,
    isResendingOTP,
    forgotPassword,
    isRequestingPasswordReset,
    resetPassword,
    isResettingPassword,

    // User
    currentUser,
    refetch: refetchUser,
    isUserLoading,

    // Contacts
    contacts,
    blockedContacts,
    refetchBlockedContacts,
    refetchContacts,
    isContactsLoading,

    // Search in Contacts
    contactSearchResults,
    isContactSearchLoading,
    searchTerm,
    setSearchTerm,
    debouncedSearchTerm,

    // Search in Blocked
    blockedSearchResults,
    isBlockedSearchLoading,
    blockedSearchTerm,
    setBlockedSearchTerm,
    debouncedBlockedSearchTerm,

    // Suggestions Search
    suggestionsResults,
    isSuggestionsLoading,
    suggestionsSearchTerm,
    setSuggestionsSearchTerm,
    debouncedSuggestionsSearchTerm,

    // Legacy search
    searchResults,
    isSearchLoading,

    // Chat
    createChat,
    isCreatingChat,
    chatId,
    setChatId,
    selectedReceiverId,
    setSelectedReceiverId,
    getAllChat,
    isGetAllChatLoading,
    refetchAllChats,
    chat,
    isChatLoading,
    refetchChat,
    deleteChat,
    isDeletingChat,
    clearChat,
    isClearingChat,

    // Messages
    messages,
    setMessages,
    sendMessage,
    sendMessageAsync,
    isSendingMessage,
    sendFileMessage,
    isSendingFileMessage,
    messagesData,
    isMessagesLoading,
    refetchMessages,
    deleteMessage,
    isDeletingMessage,
    editMessage,
    isEditingMessage,
    toggleReaction,
    isTogglingReaction,
    reportMessage,
    isReportingMessage,
    markMessageAsRead,
    isMarkingMessageRead,
    markAllMessagesRead,
    isMarkingAllRead,

    // Contact Management
    sendRequest,
    isSentRequest,
    cancelRequest,
    isCancelRequest,
    rejectRequest,
    isRejectRequest,
    addToContact,
    isAddingContact,
    removeContact,
    isRemovingContact,
    blockContact,
    isBlockingContact,
    unblockContact,
    isUnblockingContact,
    
    // Requests
    pendingRequests,
    sentRequests,
    refetchRequests,
    isRequestsLoading,
    requestsData,

    // Profile
    updateProfile,
    isUpdatingProfile,
    updateContactDetails,
    isUpdatingContactDetails,

    // Unread Count
    unreadCountData,
    refetchUnreadCount,
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
};
