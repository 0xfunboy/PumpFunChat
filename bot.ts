import { PumpChatClient } from 'pump-chat-client';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

// Configuration
const BANNED_WORDS = ['@fightsrugs', 'rug'];
const BANNED_PHRASES = ['obvious rug'];
const SPAM_THRESHOLD = 5;
const SPAM_TIME_WINDOW = 60000; // 1 minute

// Environment variables
const SESSION_COOKIE = process.env.SESSION_COOKIE;
const ROOM_ID = process.env.ROOM_ID;
const USERNAME = 'PumpFunBotV1';

// Validate required environment variables
if (!SESSION_COOKIE || !ROOM_ID) {
  console.error('❌ Missing required environment variables: SESSION_COOKIE and ROOM_ID');
  process.exit(1);
}

// Message interface from the documentation
interface IMessage {
  id: string;
  roomId: string;
  username: string;
  userAddress: string;
  message: string;
  profile_image: string;
  timestamp: string;
  messageType: string;
  expiresAt: number;
}



// User activity tracking
const userActivity: Map<string, number[]> = new Map();

// Initialize client
const client = new PumpChatClient({
  roomId: ROOM_ID,
  username: USERNAME,
  messageHistoryLimit: 100,
});

// Event handlers
client.on('connected', () => {
  console.log('🟢 Connected to pump.fun chat!');
  console.log(`🤖 Bot active in room: ${ROOM_ID}`)

});

client.on('disconnected', () => {
  console.log('🔴 Disconnected from pump.fun chat');
});

client.on('error', (error: Error) => {
  console.error('❌ Connection error:', error.message);
});

client.on('serverError', (error: any) => {
  console.error('🚨 Server error:', error);
});

client.on('message', (message: IMessage) => {
  console.log(`💬 ${message.username}: ${message.message}`);
  handleMessage(message);
});

client.on('messageHistory', (messages: IMessage[]) => {
  console.log(`📜 Received ${messages.length} historical messages`);
  console.log(messages);
  scanHistory(messages);
});

client.on('userLeft', (data: any) => {
  console.log(`👋 User left: ${data.username || 'Unknown'}`);
});

client.on('maxReconnectAttemptsReached', () => {
  console.error('❌ Max reconnection attempts reached. Bot shutting down.');
  process.exit(1);
});

// Connect to chat
console.log('🚀 Starting PumpFun moderation bot...');
client.connect();

// Main message handler
function handleMessage(message: IMessage): void {
  // Ignore bot's own messages
  if (message.username === USERNAME) return;

  const { username, message: messageText } = message;

  // Check for banned content
  const bannedContent = containsBannedContent(messageText);
  if (bannedContent) {
    console.log(`🚨 Detected banned content from ${username}: "${bannedContent}"`);
    banUser(username, `Used banned content: ${bannedContent}`);
    return;
  }

  // Check for spam
  if (isSpamming(username)) {
    console.log(`🚨 Detected spam from ${username}`);
    banUser(username, 'Spamming (too many messages in short time)');
    return;
  }
}

// Check if message contains banned content
function containsBannedContent(message: string): string | null {
  const lowerMessage = message.toLowerCase();

  // Check banned words
  for (const word of BANNED_WORDS) {
    if (lowerMessage.includes(word.toLowerCase())) {
      return word;
    }
  }

  // Check banned phrases
  for (const phrase of BANNED_PHRASES) {
    if (lowerMessage.includes(phrase.toLowerCase())) {
      return phrase;
    }
  }

  return null;
}

// Check if user is spamming
function isSpamming(username: string): boolean {
  const now = Date.now();
  const userHistory = userActivity.get(username) || [];

  // Filter messages within the time window
  const recentMessages = userHistory.filter(
    (timestamp) => now - timestamp < SPAM_TIME_WINDOW
  );

  // Add current message timestamp
  recentMessages.push(now);

  // Update user activity
  userActivity.set(username, recentMessages);

  // Check if exceeds threshold
  return recentMessages.length > SPAM_THRESHOLD;
}

// Ban user function
async function banUser(userAddress: string, reason: string) {
  try {
    const response = await axios.post(
      `https://livechat.pump.fun/chat/moderation/rooms/${ROOM_ID}/bans`,
      { userAddress, reason },
      {
        headers: {
          Cookie: SESSION_COOKIE,
          'Content-Type': 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0',
          'Origin': 'https://pump.fun',
          'Referer': `https://pump.fun/room/${ROOM_ID}`
        },
        timeout: 5000
      }
    );

    console.log(`🚫 Successfully banned user: ${userAddress} - Reason: ${reason}`);
    console.log(`📊 Response status: ${response.status}`);
  } catch (error: any) {
    console.error(`❌ Failed to ban user ${userAddress}:`, error.response?.status, error.response?.data || error.message);
  }
}



// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down bot...');
  client.disconnect();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Terminating bot...');
  client.disconnect();
  process.exit(0);
});

// Log bot statistics periodically
setInterval(() => {
  const activeUsers = userActivity.size;
  const isConnected = client.isActive();
  console.log(`📊 Bot Status: ${isConnected ? 'Connected' : 'Disconnected'} | Tracking ${activeUsers} users`);
}, 300000); // Every 5 minutes


async function scanHistory(history: ChatMessage[]) {
  for (const msg of history) {
    if (msg.username === USERNAME) continue;
    const banned = containsBannedContent(msg.message);
    if (banned) {
      console.log(`Banning ${msg.username} for: ${banned}`);
      await banUser(msg.username, `Used banned content: ${banned}`);
      // Optional delay to prevent rate limiting
      await new Promise(r => setTimeout(r, 200));
    }
  }
}

