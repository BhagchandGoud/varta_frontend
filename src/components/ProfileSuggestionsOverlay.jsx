import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaTimes,
  FaUserPlus,
  FaCheck,
  FaUser,
  FaEnvelope,
  FaInfoCircle,
  FaUserCheck,
  FaSearch,
  FaLocationArrow,
  FaSpinner,
  FaWifi,
  FaExclamationTriangle,
  FaMapMarkerAlt,
  FaUserFriends,
  FaClock,
  FaLock,
  FaExpand,
  FaCompress,
} from "react-icons/fa";
import toast from "react-hot-toast";
import getSocket from "../socket/socket.js";
import { useAuth } from '../hooks/useAuth.jsx';
import { indexedStorage } from "../utils/indexedStorage.js";

// Constants
const LOCATION_CONFIG = {
  MAX_DISTANCE: 25, // km
  HIGH_ACCURACY: true,
  TIMEOUT: 15000,
  MAX_AGE: 30000,
};

// Utility functions
const getAvatarUrl = (user) => {
  const name = user?.username || user?.name || user?.fullName || "U";
  return user?.profileImage || user?.profilePic ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=00a884&color=fff&size=80`;
};

const formatDistance = (distance) => {
  if (distance === undefined || distance === null) return null;
  if (distance < 1) return `${(distance * 1000).toFixed(0)}m`;
  return `${distance.toFixed(1)} km`;
};

const ProfileSuggestionsOverlay = ({
  users = [],
  onClose,
  onAddContact,
  title = "Add People",
  subtitle = "Discover people around you",
}) => {
  
  // ============ USE AUTH HOOK ============
  const {
    // Suggestions search (Trie-based - searches ALL users excluding contacts)
    suggestionsResults = [],
    isSuggestionsLoading,
    suggestionsSearchTerm,
    setSuggestionsSearchTerm,
    debouncedSuggestionsSearchTerm,
    // Contacts
    contacts,
    currentUser,
    refetchContacts,
    refetchUnreadCount,
    // Request Mutations (Real API calls)
    sendRequest,
    cancelRequest,
    rejectRequest,
    addToContact,
    // Pending requests from context
    pendingRequests,
    sentRequests,
    refetchRequests,
  } = useAuth();

  const [localSearchTerm, setLocalSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [nearbyUsers, setNearbyUsers] = useState([]);
  const [locationShared, setLocationShared] = useState(false);
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [isSocketReady, setIsSocketReady] = useState(false);
  const [lastLocationUpdate, setLastLocationUpdate] = useState(null);
  const [processingUserId, setProcessingUserId] = useState(null);
  const [processingAction, setProcessingAction] = useState(null);
  const [mapMode, setMapMode] = useState(true);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [selectedMapUser, setSelectedMapUser] = useState(null);
  const [myLocation, setMyLocation] = useState(null);

  const resolvedUser = useMemo(() => {
    if (currentUser?._id) return currentUser;
    try {
      const rawUser = indexedStorage.getItem("user");
      if (!rawUser) return null;
      const parsed = JSON.parse(rawUser);
      return parsed?._id ? parsed : null;
    } catch {
      return null;
    }
  }, [currentUser]);
  
  // Refs for cleanup
  const socketRef = useRef(null);
  const timeoutRef = useRef(null);
  const listenersRef = useRef([]);
  const isMountedRef = useRef(true);

  // ============ SYNC LOCAL SEARCH WITH GLOBAL SUGGESTIONS SEARCH ============
  const handleSearchChange = useCallback((value) => {
    setLocalSearchTerm(value);
    setSuggestionsSearchTerm(value);
  }, [setSuggestionsSearchTerm]);

  useEffect(() => {
    if (suggestionsSearchTerm !== localSearchTerm) {
      setLocalSearchTerm(suggestionsSearchTerm);
    }
  }, [suggestionsSearchTerm]);

  const clearSearch = useCallback(() => {
    setLocalSearchTerm("");
    setSuggestionsSearchTerm("");
  }, [setSuggestionsSearchTerm]);

  // ============ CHECK REQUEST STATUS ============
  const sameUserId = (firstId, secondId) =>
    firstId != null && secondId != null && firstId.toString() === secondId.toString();

  const getRequestStatus = useCallback((userId) => {
    if (!userId) return null;
    
    // Check if there's a pending request FROM this user (incoming)
    const incomingRequest = pendingRequests?.find(
      (req) => sameUserId(req.user?._id || req.user, userId) || sameUserId(req.sender?._id || req.sender, userId)
    );
    if (incomingRequest) return 'received';
    
    // Check if there's a pending request TO this user (outgoing)
    const outgoingRequest = sentRequests?.find(
      (req) => sameUserId(req.contact?._id || req.contact, userId) || sameUserId(req.receiver?._id || req.receiver, userId)
    );
    if (outgoingRequest) return 'sent';
    
    return null;
  }, [pendingRequests, sentRequests]);

  const getRequestId = useCallback((userId) => {
    if (!userId) return null;
    
    const incoming = pendingRequests?.find(
      (req) => sameUserId(req.user?._id || req.user, userId) || sameUserId(req.sender?._id || req.sender, userId)
    );
    if (incoming) return incoming._id;
    
    const outgoing = sentRequests?.find(
      (req) => sameUserId(req.contact?._id || req.contact, userId) || sameUserId(req.receiver?._id || req.receiver, userId)
    );
    if (outgoing) return outgoing._id;
    
    return null;
  }, [pendingRequests, sentRequests]);

  // ============ CHECK IF USER IS ALREADY A CONTACT ============
  const isAlreadyContact = useCallback((userId) => {
    if (!userId) return false;
    return contacts?.some(
      (contact) => sameUserId(contact._id, userId) || sameUserId(contact.contact?._id || contact.contact, userId),
    );
  }, [contacts]);

  // ============ SOCKET CONNECTION ============
  const cleanupListeners = useCallback(() => {
    if (listenersRef.current.length > 0) {
      listenersRef.current.forEach(({ event, handler }) => {
        if (socketRef.current) {
          socketRef.current.off(event, handler);
        }
      });
      listenersRef.current = [];
    }
  }, []);

  const initializeSocket = useCallback(() => {
    if (!resolvedUser?._id) {
      setIsSocketReady(false);
      return null;
    }

    const socket = getSocket();
    socketRef.current = socket;

    cleanupListeners();

    const connectHandler = () => {
      if (!isMountedRef.current) return;
      setIsSocketReady(true);
      
      socket.emit("join", {
        userId: resolvedUser._id,
        username: resolvedUser.username,
      });
    };

    const disconnectHandler = () => {
      if (!isMountedRef.current) return;
      setIsSocketReady(false);
    };

    const refreshRequestState = () => {
      refetchRequests?.();
      refetchContacts?.();
    };

    const handleRealtimeRequestUpdate = (data) => {
      refreshRequestState();

      const relatedUserId =
        data?.sender?.id ||
        data?.sender?._id ||
        data?.request?.user?._id ||
        data?.request?.contact?._id ||
        data?.acceptedBy?.id ||
        data?.rejectedBy?.id ||
        data?.cancelledBy?.id;

      if (relatedUserId) {
        setNearbyUsers((prev) =>
          prev.filter((user) => user._id?.toString() !== relatedUserId.toString())
        );
      }
    };

    const events = [
      ["connect", connectHandler],
      ["disconnect", disconnectHandler],
      ["receive-request", handleRealtimeRequestUpdate],
      ["send-request", handleRealtimeRequestUpdate],
      ["request-accepted", handleRealtimeRequestUpdate],
      ["request-rejected", handleRealtimeRequestUpdate],
      ["request-cancelled", handleRealtimeRequestUpdate],
      ["requests-updated", refreshRequestState],
    ];

    events.forEach(([event, handler]) => {
      socket.on(event, handler);
      listenersRef.current.push({ event, handler });
    });

    if (socket.connected) {
      connectHandler();
    }

    return socket;
  }, [resolvedUser, cleanupListeners, refetchRequests, refetchContacts]);

  useEffect(() => {
    isMountedRef.current = true;
    
    const socket = initializeSocket();

    return () => {
      isMountedRef.current = false;
      cleanupListeners();
      
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      socketRef.current = null;
    };
  }, [initializeSocket, cleanupListeners]);

  // ============ SHARE LOCATION ============
  const shareLocation = useCallback(async () => {
    setLocationError(null);
    setLocationShared(false);
    setNearbyUsers([]);

    if (!resolvedUser?._id) {
      setLocationError("Session is loading. Please wait a moment and try again.");
      return;
    }
    
    if (!isSocketReady || !socketRef.current) {
      setLocationError("Connection not ready. Please try again.");
      toast.error("Connection not ready");
      return;
    }

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      toast.error("Geolocation is not supported");
      return;
    }

    setIsSharingLocation(true);
    setIsLoading(true);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setIsSharingLocation(false);
        setIsLoading(false);
        setLocationError("Location request timed out. Please try again.");
        toast.error("Location request timed out");
      }
    }, LOCATION_CONFIG.TIMEOUT + 5000);

    const locationSuccess = ({ coords }) => {
      if (!isMountedRef.current) return;
      
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      const { latitude, longitude } = coords;
      setMyLocation({ latitude, longitude });
      const socket = socketRef.current;
      
      const nearbyHandler = ({ users: nearbyUsersData }) => {
        if (!isMountedRef.current) return;
        
        const transformed = nearbyUsersData.map((user) => ({
          _id: user.userId,
          username: user.name || user.username || "Unknown",
          fullName: user.name || user.username || "Unknown",
          name: user.name || user.username || "Unknown",
          profileImage: user.profileImage,
          bio: user.bio,
          email: user.email,
          isOnline: true,
          distance: user.distance,
          latitude: user.latitude,
          longitude: user.longitude,
          isNearby: true,
        }));

        setNearbyUsers(transformed);
        setSelectedMapUser((selected) => selected && transformed.find((user) => user._id === selected._id) || null);
        setLocationShared(true);
        setIsLoading(false);
        setIsSharingLocation(false);
        setLastLocationUpdate(new Date());

        if (transformed.length > 0) {
          toast.success(`Found ${transformed.length} nearby ${transformed.length === 1 ? 'user' : 'users'}`);
        } else {
          toast("No nearby users found within 25km");
        }
      };

      const errorHandler = ({ message }) => {
        if (!isMountedRef.current) return;
        setIsLoading(false);
        setIsSharingLocation(false);
        setLocationError(message || "Failed to find nearby users");
        toast.error(message || "Failed to find nearby users");
      };

      socket.once("nearby-users", nearbyHandler);
      socket.once("location-error", errorHandler);
      
      listenersRef.current.push(
        { event: "nearby-users", handler: nearbyHandler },
        { event: "location-error", handler: errorHandler }
      );

      socket.emit("share-my-location", {
        latitude,
        longitude,
      });
    };

    const locationErrorHandler = (error) => {
      if (!isMountedRef.current) return;
      
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      setIsSharingLocation(false);
      setIsLoading(false);

      let message = "Unable to fetch location";
      switch (error.code) {
        case error.PERMISSION_DENIED:
          message = "Location permission denied. Please enable location access.";
          break;
        case error.POSITION_UNAVAILABLE:
          message = "Location unavailable. Please check your GPS.";
          break;
        case error.TIMEOUT:
          message = "Location request timed out. Please try again.";
          break;
        default:
          message = "Unable to fetch location. Please try again.";
      }

      setLocationError(message);
      toast.error(message);
    };

    try {
      navigator.geolocation.getCurrentPosition(
        locationSuccess,
        locationErrorHandler,
        {
          enableHighAccuracy: LOCATION_CONFIG.HIGH_ACCURACY,
          timeout: LOCATION_CONFIG.TIMEOUT,
          maximumAge: LOCATION_CONFIG.MAX_AGE,
        }
      );
    } catch (error) {
      locationErrorHandler({ code: error?.code || 2 });
    }
  }, [isSocketReady, resolvedUser]);

  useEffect(() => {
    if (resolvedUser?._id && locationError?.includes("not authenticated")) {
      setLocationError(null);
    }
  }, [resolvedUser, locationError]);

  const refreshLocation = useCallback(() => {
    if (isSharingLocation) return;
    shareLocation();
  }, [isSharingLocation, shareLocation]);

  // ============ HANDLE ADD CONTACT (SEND REQUEST) - FIXED ============
  const handleAddContact = useCallback((user) => {
    if (!user?._id) return;
    
    // Check if already a contact
    if (isAlreadyContact(user._id)) {
      toast.info(`${user.username || 'User'} is already in your contacts`);
      return;
    }

    // Check if request already sent
    const requestStatus = getRequestStatus(user._id);
    if (requestStatus === 'sent') {
      toast.info(`Request already sent to ${user.username || 'user'}`);
      return;
    }
    if (requestStatus === 'received') {
      toast.info(`You have a pending request from ${user.username || 'user'}. Please accept it.`);
      return;
    }

    setProcessingUserId(user._id);
    setProcessingAction("send");

    // Send the request - Pass just the userId
    sendRequest(user._id, {
      onSuccess: (data) => {
        setProcessingUserId(null);
        setProcessingAction(null);
        const username = data?.receiver?.username || user.username || 'user';
        toast.success(`Request sent to ${username}!`);
        // Refresh requests list
        refetchRequests?.();
        refetchContacts?.();
        // Call parent callback
        if (onAddContact) onAddContact(user);
        // Remove from nearby users list
        setNearbyUsers((prev) => prev.filter((u) => u._id !== user._id));
        setSelectedMapUser((selected) => selected?._id === user._id ? null : selected);
      },
      onError: (error) => {
        setProcessingUserId(null);
        setProcessingAction(null);
        const message = error?.response?.data?.message || "Failed to send request";
        toast.error(message);
      },
    });
  }, [sendRequest, isAlreadyContact, getRequestStatus, refetchRequests, refetchContacts, onAddContact]);

  // ============ HANDLE CANCEL REQUEST - FIXED ============
  const handleCancelRequest = useCallback((userId) => {
    const requestId = getRequestId(userId);
    if (!requestId) {
      toast.error("No request found to cancel");
      return;
    }

    setProcessingUserId(userId);
    setProcessingAction("cancel");
    cancelRequest(requestId, {
      onSuccess: () => {
        setProcessingUserId(null);
        setProcessingAction(null);
        toast.success("Request cancelled");
        refetchRequests?.();
        refetchContacts?.();
      },
      onError: (error) => {
        setProcessingUserId(null);
        setProcessingAction(null);
        const message = error?.response?.data?.message || "Failed to cancel request";
        toast.error(message);
      },
    });
  }, [cancelRequest, getRequestId, refetchRequests, refetchContacts]);

  // ============ HANDLE REJECT REQUEST - FIXED ============
  const handleRejectRequest = useCallback((userId) => {
    const requestId = getRequestId(userId);
    if (!requestId) {
      toast.error("No request found to reject");
      return;
    }

    setProcessingUserId(userId);
    setProcessingAction("reject");
    rejectRequest(requestId, {
      onSuccess: () => {
        setProcessingUserId(null);
        setProcessingAction(null);
        toast.success("Request rejected");
        refetchRequests?.();
        refetchContacts?.();
      },
      onError: (error) => {
        setProcessingUserId(null);
        setProcessingAction(null);
        const message = error?.response?.data?.message || "Failed to reject request";
        toast.error(message);
      },
    });
  }, [rejectRequest, getRequestId, refetchRequests, refetchContacts]);

  // ============ HANDLE ACCEPT REQUEST - FIXED ============
  const handleAcceptRequest = useCallback((userId) => {
    const requestId = getRequestId(userId);
    if (!requestId) {
      toast.error("No request found to accept");
      return;
    }

    setProcessingUserId(userId);
    setProcessingAction("accept");
    addToContact(requestId, {
      onSuccess: () => {
        setProcessingUserId(null);
        setProcessingAction(null);
        toast.success("Contact added successfully!");
        refetchRequests?.();
        refetchContacts?.();
        // Remove from nearby users
        setNearbyUsers((prev) => prev.filter((u) => u._id !== userId));
      },
      onError: (error) => {
        setProcessingUserId(null);
        setProcessingAction(null);
        const message = error?.response?.data?.message || "Failed to accept request";
        toast.error(message);
      },
    });
  }, [addToContact, getRequestId, refetchRequests, refetchContacts]);

  // ============ FILTER USERS ============
  const displayUsers = useMemo(() => {
    if (locationShared) {
      return nearbyUsers.filter(user => 
        user.distance !== undefined && user.distance <= LOCATION_CONFIG.MAX_DISTANCE
      );
    }
    
    if (debouncedSuggestionsSearchTerm && debouncedSuggestionsSearchTerm.trim().length > 0) {
      const contactIds = new Set(
        contacts.map(c => c._id?.toString() || c.contact?._id?.toString())
      );
      return suggestionsResults.filter(
        (user) => !contactIds.has(user._id?.toString())
      );
    }
    
    return users;
  }, [locationShared, nearbyUsers, debouncedSuggestionsSearchTerm, suggestionsResults, users, contacts]);

  const filteredUsers = useMemo(() => {
    if (!localSearchTerm.trim()) return displayUsers;
    
    const term = localSearchTerm.toLowerCase().trim();
    return displayUsers.filter(
      (user) =>
        user.username?.toLowerCase().includes(term) ||
        user.fullName?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term) ||
        user.name?.toLowerCase().includes(term)
    );
  }, [displayUsers, localSearchTerm]);

  const showSearchLoading = !locationShared && isSuggestionsLoading && debouncedSuggestionsSearchTerm.trim().length > 0;

  const getMapPosition = useCallback((user, index) => {
    const latitudeDelta = (user.latitude ?? myLocation?.latitude) - (myLocation?.latitude ?? 0);
    const longitudeDelta = (user.longitude ?? myLocation?.longitude) - (myLocation?.longitude ?? 0);
    const hasCoordinates = myLocation && Number.isFinite(latitudeDelta) && Number.isFinite(longitudeDelta);
    const angle = (index * 137.5 * Math.PI) / 180;
    const radius = Math.min(38, 12 + (user.distance || 1) * 4);
    const left = hasCoordinates ? 50 + Math.max(-42, Math.min(42, longitudeDelta * 850)) : 50 + Math.cos(angle) * radius;
    const top = hasCoordinates ? 50 - Math.max(-34, Math.min(34, latitudeDelta * 1100)) : 50 + Math.sin(angle) * radius;
    return { left: `${left}%`, top: `${top}%` };
  }, [myLocation]);

  const renderMapAction = (user) => {
    const requestStatus = getRequestStatus(user._id);
    const isContact = isAlreadyContact(user._id);
    if (isContact) return <button className="map-profile-action added" disabled><FaCheck /> Contact</button>;
    if (requestStatus === "sent") return <button className="map-profile-action" onClick={() => handleCancelRequest(user._id)} disabled={processingUserId === user._id}><FaClock /> {processingUserId === user._id && processingAction === "cancel" ? "Cancelling..." : "Cancel request"}</button>;
    if (requestStatus === "received") return <div className="map-profile-actions"><button className="map-profile-action" onClick={() => handleAcceptRequest(user._id)} disabled={processingUserId === user._id}><FaCheck /> {processingUserId === user._id && processingAction === "accept" ? "Accepting..." : "Accept"}</button><button className="map-profile-action reject" onClick={() => handleRejectRequest(user._id)} disabled={processingUserId === user._id}><FaTimes /> {processingUserId === user._id && processingAction === "reject" ? "Rejecting..." : "Reject"}</button></div>;
    return <button className="map-profile-action" onClick={() => handleAddContact(user)} disabled={processingUserId === user._id}><FaUserPlus /> {processingUserId === user._id && processingAction === "send" ? "Sending..." : "Send request"}</button>;
  };

  useEffect(() => {
    if (!isMapExpanded) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMapExpanded(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMapExpanded]);

  // ============ RENDER FUNCTIONS ============
  const renderEmptyState = () => {
    if (!locationShared && !debouncedSuggestionsSearchTerm.trim() && users.length === 0) {
      return (
        <div className="empty-state">
          <FaLocationArrow className="empty-icon" />
          <h4>Enable Location to Find People</h4>
          <p>Share your location to find people nearby within {LOCATION_CONFIG.MAX_DISTANCE}km.</p>
          <p className="empty-subtext">You can also search by username to find specific users.</p>
        </div>
      );
    }

    if (locationShared && nearbyUsers.length === 0 && !localSearchTerm) {
      return (
        <div className="empty-state">
          <FaUserFriends className="empty-icon" />
          <h4>No Nearby Users Found</h4>
          <p>No users found within {LOCATION_CONFIG.MAX_DISTANCE}km of your location.</p>
          <button className="refresh-btn" onClick={refreshLocation}>
            <FaLocationArrow /> Refresh Location
          </button>
        </div>
      );
    }

    if (isLoading) {
      return (
        <div className="loading-state">
          <div className="loading-spinner-large"></div>
          <p>Finding nearby users...</p>
        </div>
      );
    }

    if (showSearchLoading) {
      return (
        <div className="loading-state">
          <div className="loading-spinner-large"></div>
          <p>Searching for users...</p>
        </div>
      );
    }

    if (filteredUsers.length === 0) {
      return (
        <div className="empty-state">
          {localSearchTerm ? (
            <>
              <FaSearch className="empty-icon" />
              <h4>No results found</h4>
              <p>No users match "{localSearchTerm}"</p>
              <button className="clear-search-btn" onClick={clearSearch}>
                Clear Search
              </button>
            </>
          ) : locationShared ? (
            <>
              <FaUserFriends className="empty-icon" />
              <h4>No nearby users found</h4>
              <p>No users found within {LOCATION_CONFIG.MAX_DISTANCE}km of your location</p>
              <button className="refresh-btn" onClick={refreshLocation}>
                <FaLocationArrow /> Refresh Location
              </button>
            </>
          ) : (
            <>
              <FaSearch className="empty-icon" />
              <h4>Start Searching</h4>
              <p>Type a username or name to find users</p>
            </>
          )}
        </div>
      );
    }

    return null;
  };

  const renderLocationStatus = () => {
    if (!locationShared) return null;

    return (
      <div className="location-status">
        <FaWifi className="status-icon" />
        <span>Location shared • {nearbyUsers.filter(u => u.distance <= LOCATION_CONFIG.MAX_DISTANCE).length} nearby users found within {LOCATION_CONFIG.MAX_DISTANCE}km</span>
        {lastLocationUpdate && (
          <span className="location-time">
            <FaClock /> {new Date(lastLocationUpdate).toLocaleTimeString()}
          </span>
        )}
      </div>
    );
  };

  // ============ MAIN RENDER ============
  return (
    <AnimatePresence>
      <div className="profile-overlay-backdrop" onClick={onClose}>
        <motion.div
          className="profile-overlay-card suggestions-overlay"
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 30 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="profile-overlay-header">
            <div>
              <h3>{title}</h3>
              {subtitle && (
                <p className="overlay-subtitle">{subtitle}</p>
              )}
            </div>
            <button className="profile-overlay-close" onClick={onClose}>
              <FaTimes />
            </button>
          </div>

          {/* Location Share Section */}
          <div className="location-share-section">
            <div className="location-share-content">
              <div className="location-share-info">
                <FaLocationArrow className="location-icon" />
                <div>
                  <div className="location-share-title">
                    {locationShared ? "Location Shared" : "Share your location"}
                  </div>
                  <div className="location-share-subtitle">
                    {locationShared 
                      ? `Finding users within ${LOCATION_CONFIG.MAX_DISTANCE}km` 
                      : `Enable location to find people nearby`}
                  </div>
                </div>
              </div>
              
              {!locationShared ? (
                <button
                  onClick={shareLocation}
                  disabled={isSharingLocation || !isSocketReady}
                  className="share-location-btn"
                >
                  {isSharingLocation ? (
                    <>
                      <FaSpinner className="spinning" />
                      Sharing...
                    </>
                  ) : (
                    <>
                      <FaLocationArrow /> Share Location
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={refreshLocation}
                  className="refresh-location-btn"
                >
                  <FaLocationArrow /> Refresh
                </button>
              )}
            </div>
            
            {locationError && (
              <div className="location-error">
                <FaExclamationTriangle />
                <span>{locationError}</span>
              </div>
            )}
          </div>

          {/* Location Status */}
          {renderLocationStatus()}

          {locationShared && (
            <div className="discovery-mode-tabs" role="tablist" aria-label="Discovery view">
              <button className={mapMode ? "active" : ""} onClick={() => setMapMode(true)}><FaMapMarkerAlt /> Radar map</button>
              <button className={!mapMode ? "active" : ""} onClick={() => setMapMode(false)}><FaUserFriends /> List</button>
            </div>
          )}

          {/* Search Bar */}
          <div className="search-section">
            <div className="search-input-wrapper">
              <FaSearch className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder={locationShared ? "Search nearby users..." : "Enable location to search..."}
                value={localSearchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                disabled={!locationShared}
              />
              {localSearchTerm && (
                <button className="search-clear-btn" onClick={clearSearch}>
                  <FaTimes />
                </button>
              )}
              {locationShared && isSuggestionsLoading && debouncedSuggestionsSearchTerm && (
                <FaSpinner className="spinning search-spinner" />
              )}
            </div>
          </div>

          {/* Content */}
          <div className="profile-overlay-content suggestions-content">
            {renderEmptyState() || (mapMode && locationShared ? (
              <div className={`nearby-map-shell ${isMapExpanded ? "expanded" : ""}`}>
                <div className="nearby-map-header">
                  <span><FaMapMarkerAlt /> Nearby radar</span>
                  <div className="nearby-map-header-actions">
                    <small>Tap a signal to view profile</small>
                    <button
                      type="button"
                      className="map-expand-button"
                      onClick={() => setIsMapExpanded((expanded) => !expanded)}
                      aria-label={isMapExpanded ? "Close full-screen map" : "Open map full screen"}
                      title={isMapExpanded ? "Close full-screen map" : "Open map full screen"}
                    >
                      {isMapExpanded ? <FaCompress /> : <FaExpand />}
                      <span>{isMapExpanded ? "Close map" : "Open map"}</span>
                    </button>
                  </div>
                </div>
                <div className="nearby-map-board">
                  <div className="map-grid-lines" />
                  <div className="map-range range-one" /><div className="map-range range-two" /><div className="map-range range-three" />
                  <div className="map-you-marker"><FaLocationArrow /><span>You</span></div>
                  {filteredUsers.map((user, index) => (
                    <button key={user._id || user.userId} className={`map-user-marker ${selectedMapUser?._id === user._id ? "selected" : ""}`} style={getMapPosition(user, index)} onClick={() => setSelectedMapUser(user)} title={`${user.username || user.name} ${formatDistance(user.distance) || ""}`}>
                      <span className="map-marker-ping" /><img src={getAvatarUrl(user)} alt={user.username || user.name || "Nearby user"} /><b>{user.username || user.name || "User"}</b>
                    </button>
                  ))}
                  {selectedMapUser && (
                    <div className="map-profile-panel">
                      <button className="map-profile-close" onClick={() => setSelectedMapUser(null)}><FaTimes /></button>
                      <img src={getAvatarUrl(selectedMapUser)} alt={selectedMapUser.username || "User"} />
                      <div><h4>{selectedMapUser.fullName || selectedMapUser.username || selectedMapUser.name}</h4><p>@{selectedMapUser.username || selectedMapUser.name || "user"}</p><span><FaMapMarkerAlt /> {formatDistance(selectedMapUser.distance)} away</span></div>
                      {selectedMapUser.bio && <p className="map-profile-bio">{selectedMapUser.bio}</p>}
                      {renderMapAction(selectedMapUser)}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="suggestions-grid">
                  {filteredUsers.map((user) => {
                    const requestStatus = getRequestStatus(user._id);
                    const isPending = requestStatus === 'sent' || requestStatus === 'received';
                    
                    return (
                      <ProfileSuggestionCard
                        key={user._id || user.userId}
                        user={user}
                        isAlreadyContact={isAlreadyContact(user._id)}
                        requestStatus={requestStatus}
                        isPending={isPending}
                        isProcessing={processingUserId === user._id}
                        processingAction={processingUserId === user._id ? processingAction : null}
                        onAdd={() => handleAddContact(user)}
                        onCancel={() => handleCancelRequest(user._id)}
                        onReject={() => handleRejectRequest(user._id)}
                        onAccept={() => handleAcceptRequest(user._id)}
                        showDistance={locationShared}
                      />
                    );
                  })}
                </div>

                {/* Footer Stats */}
                {filteredUsers.length > 0 && (
                  <div className="suggestions-footer">
                    <span>
                      Showing {filteredUsers.length} {filteredUsers.length === 1 ? "user" : "users"}
                      {locationShared && ` nearby (within ${LOCATION_CONFIG.MAX_DISTANCE}km)`}
                    </span>
                  </div>
                )}
              </>
            ))}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// ============ PROFILE SUGGESTION CARD ============
const ProfileSuggestionCard = ({ 
  user, 
  isAlreadyContact, 
  requestStatus,
  isPending,
  isProcessing,
  processingAction,
  onAdd, 
  onCancel,
  onReject,
  onAccept,
  showDistance 
}) => {
  const [showProfile, setShowProfile] = useState(false);

  const toggleProfile = useCallback(() => {
    setShowProfile(prev => !prev);
  }, []);

  const handleAddClick = useCallback((e) => {
    e.stopPropagation();
    onAdd();
  }, [onAdd]);

  const handleCancelClick = useCallback((e) => {
    e.stopPropagation();
    onCancel();
  }, [onCancel]);

  const handleRejectClick = useCallback((e) => {
    e.stopPropagation();
    onReject();
  }, [onReject]);

  const handleAcceptClick = useCallback((e) => {
    e.stopPropagation();
    onAccept();
  }, [onAccept]);

  const displayName = user.fullName || user.username || user.name || "Unknown User";
  const displayUsername = user.username || user.name || "unknown";
  const avatarUrl = getAvatarUrl(user);
  const distanceText = showDistance && user.distance !== undefined 
    ? formatDistance(user.distance) 
    : null;
  const isAccepting = isProcessing && processingAction === "accept";
  const isRejecting = isProcessing && processingAction === "reject";
  const isCancelling = isProcessing && processingAction === "cancel";
  const isSending = isProcessing && processingAction === "send";

  // Determine button state
  const getButtonState = () => {
    if (isAlreadyContact) {
      return { label: '✓ Contact', className: 'added', disabled: true };
    }
    if (isProcessing) {
      return { label: 'Processing...', className: 'processing', disabled: true };
    }
    if (requestStatus === 'sent') {
      return { label: 'Pending (Sent)', className: 'pending-sent', disabled: true };
    }
    if (requestStatus === 'received') {
      return { label: 'Pending (Received)', className: 'pending-received', disabled: true };
    }
    return { label: '+ Add', className: '', disabled: false };
  };

  const buttonState = getButtonState();

  // Render action buttons based on request status
  const renderActions = () => {
    if (isAlreadyContact) {
      return (
        <button className="suggestion-action-btn added" disabled>
          <FaCheck /> Contact
        </button>
      );
    }

    if (requestStatus === 'received') {
      return (
        <div className="suggestion-actions-row">
          <button 
            className="suggestion-action-btn accept"
            onClick={handleAcceptClick}
            disabled={isProcessing}
          >
            <FaCheck /> {isAccepting ? "Accepting..." : "Accept"}
          </button>
          <button 
            className="suggestion-action-btn reject"
            onClick={handleRejectClick}
            disabled={isProcessing}
          >
            <FaTimes /> {isRejecting ? "Rejecting..." : "Reject"}
          </button>
        </div>
      );
    }

    if (requestStatus === 'sent') {
      return (
        <div className="suggestion-actions-row">
          <button className="suggestion-action-btn pending-sent" disabled>
            <FaClock /> Pending
          </button>
          <button 
            className="suggestion-action-btn cancel"
            onClick={handleCancelClick}
            disabled={isProcessing}
          >
            <FaTimes /> {isCancelling ? "Cancelling..." : "Cancel"}
          </button>
        </div>
      );
    }

    return (
      <button
        className="suggestion-action-btn"
        onClick={handleAddClick}
        disabled={isProcessing}
      >
        {isSending ? (
          <>
            <FaSpinner className="spinning-small" />
            Sending...
          </>
        ) : (
          <>
            <FaUserPlus /> Add
          </>
        )}
      </button>
    );
  };

  return (
    <motion.div
      className={`suggestion-card ${showProfile ? "profile-open" : ""}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      whileHover={{ scale: 1.02 }}
    >
      {/* Avatar */}
      <div className="suggestion-avatar-wrapper" onClick={toggleProfile}>
        <img
          src={avatarUrl}
          alt={displayName}
          className="suggestion-avatar"
          loading="lazy"
        />
        {user.isOnline && <span className="online-dot" />}
      </div>

      {/* User Info */}
      <div className="suggestion-info" onClick={toggleProfile}>
        <div className="suggestion-name">
          {displayName}
          {user.isOnline && <span className="online-badge">●</span>}
        </div>
        <div className="suggestion-username">@{displayUsername}</div>
        {user.bio && <div className="suggestion-bio">{user.bio}</div>}
        {distanceText && (
          <div className="suggestion-distance">
            <FaMapMarkerAlt />
            <span>{distanceText} away</span>
          </div>
        )}
        {requestStatus === 'received' && (
          <div className="request-badge received">📩 Request received</div>
        )}
        {requestStatus === 'sent' && (
          <div className="request-badge sent">⏳ Request sent</div>
        )}
      </div>

      {/* Actions */}
      <div className="suggestion-actions">
        {renderActions()}
      </div>

      {/* Quick Profile Preview */}
      <AnimatePresence>
        {showProfile && (
          <motion.div
            className="suggestion-quick-preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="quick-preview-header">
              <img
                src={avatarUrl}
                alt={displayName}
                className="quick-preview-avatar"
              />
              <div className="quick-preview-user">
                <h4>{displayName}</h4>
                <p>@{displayUsername}</p>
              </div>
              <button className="quick-preview-close" onClick={toggleProfile}>
                <FaTimes />
              </button>
            </div>
            <div className="quick-preview-body">
              {user.email && (
                <div className="quick-preview-item">
                  <FaEnvelope /> <span>{user.email}</span>
                </div>
              )}
              {user.bio && (
                <div className="quick-preview-item">
                  <FaInfoCircle /> <span>{user.bio}</span>
                </div>
              )}
              <div className="quick-preview-item">
                <FaUserCheck />
                <span className={user.isOnline ? "online-status" : "offline-status"}>
                  {user.isOnline ? "Online" : "Offline"}
                </span>
              </div>
              {distanceText && (
                <div className="quick-preview-item">
                  <FaLocationArrow />
                  <span>{distanceText} away</span>
                </div>
              )}
              <div className="quick-preview-actions">
                {renderActions()}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ProfileSuggestionsOverlay;