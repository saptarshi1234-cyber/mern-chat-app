const users = [
  {
    name: "John Doe",
    email: "john@example.com",
    password: "123456",
    pic: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    isAdmin: true,
    preferredLanguage: "en", // English
  },
  {
    name: "Piyush",
    email: "piyush@example.com",
    password: "123456",
    pic: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    isAdmin: false,
    preferredLanguage: "hi", // Hindi
  },
  {
    name: "Guest User",
    email: "guest@example.com",
    password: "123456",
    pic: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    isAdmin: false,
    preferredLanguage: "fr", // French
  },
  {
    name: "Anthony",
    email: "anthony@example.com",
    password: "123456",
    pic: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    isAdmin: false,
    preferredLanguage: "es", // Spanish
  },
  {
    name: "Jane Doe",
    email: "jane@example.com",
    password: "123456",
    pic: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    isAdmin: false,
    preferredLanguage: "de", // German
  },
];



const chats = [
  {
    isGroupChat: false,
    users: [{ name: "John Doe" }, { name: "Piyush" }],
    chatName: "John Doe",
  },
  {
    isGroupChat: false,
    users: [{ name: "Guest User" }, { name: "Piyush" }],
    chatName: "Guest User",
  },
  {
    isGroupChat: false,
    users: [{ name: "Anthony" }, { name: "Piyush" }],
    chatName: "Anthony",
  },
  {
    isGroupChat: true,
    users: [
      { name: "John Doe" },
      { name: "Piyush" },
      { name: "Guest User" },
    ],
    chatName: "Friends",
    groupAdmin: { name: "Guest User" },
  },
  {
    isGroupChat: false,
    users: [{ name: "Jane Doe" }, { name: "Piyush" }],
    chatName: "Jane Doe",
  },
  {
    isGroupChat: true,
    users: [
      { name: "John Doe" },
      { name: "Piyush" },
      { name: "Guest User" },
    ],
    chatName: "Chill Zone",
    groupAdmin: { name: "Guest User" },
  },
];

module.exports = { users, chats };
