import { FormControl } from "@chakra-ui/form-control";
import { Input } from "@chakra-ui/input";
import { Box, Text } from "@chakra-ui/layout";
import "./styles.css";
import { IconButton, Spinner, useToast } from "@chakra-ui/react";
import { getSender, getSenderFull } from "../config/ChatLogics";
import { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { ArrowBackIcon } from "@chakra-ui/icons";
import ProfileModal from "./miscellaneous/ProfileModal";
import ScrollableChat from "./ScrollableChat";
import Lottie from "react-lottie";
import animationData from "../animations/typing.json";
import io from "socket.io-client";
import UpdateGroupChatModal from "./miscellaneous/UpdateGroupChatModal";
import { ChatState } from "../Context/ChatProvider";

const ENDPOINT = "http://localhost:5000";
let socket;
let selectedChatCompare;

const SingleChat = ({ fetchAgain, setFetchAgain }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [istyping, setIsTyping] = useState(false);

  const toast = useToast();
  const messagesRef = useRef([]);

  const defaultOptions = {
    loop: true,
    autoplay: true,
    animationData: animationData,
    rendererSettings: {
      preserveAspectRatio: "xMidYMid slice",
    },
  };

  const {
    selectedChat,
    setSelectedChat,
    user,
    notification,
    setNotification,
  } = ChatState();

  // =========================
  // HELPERS
  // =========================
  const getLocalDateTimeMin = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const addMessageSafely = (msg) => {
    setMessages((prev) => {
      if (prev.find((m) => m._id === msg._id)) return prev;
      const updated = [...prev, msg];
      messagesRef.current = updated;
      return updated;
    });
  };

  // =========================
  // FETCH MESSAGES
  // =========================
  const fetchMessages = useCallback(async () => {
    if (!selectedChat || !user?.token) return;

    try {
      const config = {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      };

      setLoading(true);

      const { data } = await axios.get(
        `${ENDPOINT}/api/message/${selectedChat._id}`,
        config
      );

      setMessages(data);
      messagesRef.current = data;
      setLoading(false);

      socket.emit("join chat", selectedChat._id);
    } catch (error) {
      console.error("Fetch messages error:", error?.response || error);
      toast({
        title: "Error Occured",
        description: "Failed to Load the Messages",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom",
      });
    }
  }, [selectedChat, user?.token, toast]);

  // =========================
  // SEND OR SCHEDULE MESSAGE
  // =========================
  const sendMessage = async (event) => {
    if (
      !newMessage ||
      !selectedChat ||
      (event && event.key && event.key !== "Enter")
    )
      return;

    socket.emit("stop typing", selectedChat._id);

    try {
      if (!user?.token) {
        toast({
          title: "Not authorized",
          description: "Please log in again",
          status: "warning",
          duration: 3000,
          isClosable: true,
          position: "bottom",
        });
        return;
      }

      const config = {
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      let utcTime = null;
      if (scheduledTime) {
        const localDate = new Date(scheduledTime);
        utcTime = localDate.toISOString();
      }

      const messageContent = newMessage;
      setNewMessage("");
      setScheduledTime("");

      await axios.post(
        `${ENDPOINT}/api/message`,
        {
          content: messageContent,
          chatId: selectedChat._id,
          scheduledFor: utcTime,
        },
        config
      );
    } catch (error) {
      console.error("Send message error:", error?.response || error);
      toast({
        title: "Error Occured",
        description: "Failed to send the Message",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  // =========================
  // SOCKET SETUP
  // =========================
  useEffect(() => {
    socket = io(ENDPOINT);
    socket.emit("setup", user);

    socket.on("connected", () => setSocketConnected(true));
    socket.on("typing", () => setIsTyping(true));
    socket.on("stop typing", () => setIsTyping(false));

    return () => {
      socket.disconnect();
    };
  }, [user]);

  // =========================
  // CHAT CHANGE
  // =========================
  useEffect(() => {
    fetchMessages();
    selectedChatCompare = selectedChat;
  }, [selectedChat, fetchMessages]);

  // =========================
  // RECEIVE DELIVERED MESSAGES ONLY
  // =========================
  useEffect(() => {
    const handler = (newMessage) => {
      const chatId =
        typeof newMessage.chat === "string"
          ? newMessage.chat
          : newMessage.chat?._id;

      if (!selectedChatCompare || selectedChatCompare._id !== chatId) {
        setNotification((prev) => {
          if (prev.find((n) => n._id === newMessage._id)) return prev;
          return [newMessage, ...prev];
        });
        setFetchAgain((prev) => !prev);
      } else {
        addMessageSafely(newMessage);
      }
    };

    socket.on("message received", handler);
    socket.on("messageDelivered", handler);

    return () => {
      socket.off("message received", handler);
      socket.off("messageDelivered", handler);
    };
  }, [notification, setNotification, setFetchAgain]);

  // =========================
  // TYPING HANDLER
  // =========================
  const typingHandler = (e) => {
    setNewMessage(e.target.value);

    if (!socketConnected || !selectedChat) return;

    if (!typing) {
      setTyping(true);
      socket.emit("typing", selectedChat._id);
    }

    const lastTypingTime = new Date().getTime();
    const timerLength = 3000;

    setTimeout(() => {
      const timeNow = new Date().getTime();
      const timeDiff = timeNow - lastTypingTime;

      if (timeDiff >= timerLength && typing) {
        socket.emit("stop typing", selectedChat._id);
        setTyping(false);
      }
    }, timerLength);
  };

  // =========================
  // UI
  // =========================
  return (
    <>
      {selectedChat ? (
        <>
          <Text
            fontSize={{ base: "28px", md: "30px" }}
            pb={3}
            px={2}
            w="100%"
            fontFamily="Work sans"
            d="flex"
            justifyContent={{ base: "space-between" }}
            alignItems="center"
          >
            <IconButton
              d={{ base: "flex", md: "none" }}
              icon={<ArrowBackIcon />}
              onClick={() => setSelectedChat("")}
            />

            {messages &&
              (!selectedChat.isGroupChat ? (
                <>
                  {getSender(user, selectedChat.users)}
                  <ProfileModal
                    user={getSenderFull(user, selectedChat.users)}
                  />
                </>
              ) : (
                <>
                  {selectedChat.chatName.toUpperCase()}
                  <UpdateGroupChatModal
                    fetchMessages={fetchMessages}
                    fetchAgain={fetchAgain}
                    setFetchAgain={setFetchAgain}
                  />
                </>
              ))}
          </Text>

          <Box
            d="flex"
            flexDir="column"
            justifyContent="flex-end"
            p={3}
            bg="#E8E8E8"
            w="100%"
            h="100%"
            borderRadius="lg"
            overflowY="hidden"
          >
            {loading ? (
              <Spinner
                size="xl"
                w={20}
                h={20}
                alignSelf="center"
                margin="auto"
              />
            ) : (
              <div className="messages">
                <ScrollableChat messages={messages} />
              </div>
            )}

            <FormControl
              onKeyDown={sendMessage}
              id="message-input"
              isRequired
              mt={3}
            >
              {istyping && (
                <Lottie
                  options={defaultOptions}
                  width={70}
                  style={{ marginBottom: 15, marginLeft: 0 }}
                />
              )}

              <Box display="flex" gap="2">
                <Input
                  flex="1"
                  variant="filled"
                  bg="#E0E0E0"
                  placeholder="Enter a message"
                  value={newMessage}
                  onChange={typingHandler}
                />

                <Input
                  type="datetime-local"
                  size="sm"
                  width="190px"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  min={getLocalDateTimeMin()}
                />
              </Box>
            </FormControl>
          </Box>
        </>
      ) : (
        <Box d="flex" alignItems="center" justifyContent="center" h="100%">
          <Text fontSize="3xl" pb={3} fontFamily="Work sans">
            Click on a user to start chatting
          </Text>
        </Box>
      )}
    </>
  );
};

export default SingleChat;
