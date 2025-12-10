# 继父大逃亡 - 3D联机游戏完整复刻指南

## 项目概述
这是一个基于Web技术的3D多人在线逃亡游戏，玩家扮演火柴人角色，在3D环境中进行抓捕与逃脱的对战。本指南包含完整的代码实现，确保其他AI能够原封不动地复刻出这个游戏。

## 完整项目结构
```
JFU-game/
├── .gitignore
├── .vercel/
│   ├── project.json
│   └── README.txt
├── api/
│   ├── index.js                    # 主服务器文件 (完整3595行代码)
│   └── forum.js                    # 论坛API
├── public/
│   ├── css/
│   │   ├── style.css              # 主样式文件 (完整2191行样式)
│   │   └── mobile.css             # 移动端样式
│   ├── js/
│   │   ├── main.js                # 主游戏逻辑 (完整3595行代码)
│   │   ├── socket.js              # Socket客户端连接
│   │   ├── fence-system.js        # 电子围栏系统 (完整实现)
│   │   ├── game-settings.js       # 游戏设置管理
│   │   ├── controls.js            # 游戏控制器
│   │   ├── auth.js                # 用户认证模块
│   │   ├── ForumComponent.js      # 论坛组件
│   │   ├── critical-fix.js        # 关键修复脚本
│   │   ├── instant-fix.js         # 即时修复脚本
│   │   ├── emergency-fix.js       # 紧急修复脚本
│   │   ├── final-solution.js      # 最终解决方案
│   │   └── [其他修复脚本]
│   ├── index.html                 # 主页面 (完整HTML结构)
│   └── sydm.txt                   # 代码集合文件
├── package.json                   # 项目配置和依赖
├── vercel.json                    # Vercel配置文件
├── utils.js                       # 工具函数库
└── [测试文件]
```

## 技术架构详解

### 核心技术栈
- **后端**: Node.js + Express.js 4.18.2 + Socket.IO 4.7.2
- **前端**: HTML5 + CSS3 + JavaScript ES6+
- **3D渲染**: Three.js r128版本 (CDN: https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js)
- **实时通信**: Socket.IO 4.7.2 (CDN: https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js)
- **认证**: JWT + bcryptjs 2.4.3
- **文件上传**: multer 1.4.5-lts.1
- **UUID生成**: uuid 9.0.0
- **跨域处理**: cors 2.8.5
- **部署**: Vercel平台

### 完整依赖配置 (package.json)
```json
{
  "name": "stepfather-escape-game",
  "version": "1.0.0",
  "description": "继父大逃亡 - 3D联机游戏",
  "main": "api/index.js",
  "scripts": {
    "start": "node api/index.js",
    "dev": "node api/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2",
    "cors": "^2.8.5",
    "multer": "^1.4.5-lts.1",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "uuid": "^9.0.0"
  },
  "engines": {
    "node": "18.x"
  }
}
```

### Vercel部署配置 (vercel.json)
```json
{
  "version": 2,
  "builds": [
    {
      "src": "index.js",
      "use": "@vercel/node"
    },
    {
      "src": "public/**/*",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/index.js"
    },
    {
      "src": "/public/(.*)",
      "dest": "/public/$1"
    },
    {
      "src": "/(.*\\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot))",
      "dest": "/public/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/public/index.html"
    }
  ]
}
```##
 完整服务器端实现 (api/index.js)

### 完整服务器代码 - 第一部分
```javascript
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const multer = require('multer');
const os = require('os');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// 中间件配置
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// 文件上传配置
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// 数据存储（生产环境应使用数据库）
let users = [
  { id: '继父大逃亡官方', username: '继父大逃亡官方', password: bcrypt.hashSync('JFU-game-20250127', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '陆辰蹊', username: '陆辰蹊', password: bcrypt.hashSync('6422', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '黄彦钦', username: '黄彦钦', password: bcrypt.hashSync('6410', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '李毅成', username: '李毅成', password: bcrypt.hashSync('6447', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '杜孝乾', username: '杜孝乾', password: bcrypt.hashSync('6408', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '陈禹睿', username: '陈禹睿', password: bcrypt.hashSync('6446', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null },
  { id: '林瀚锜', username: '林瀚锜', password: bcrypt.hashSync('6417', 10), coins: Infinity, isAdmin: true, equipment: [], avatar: null }
];

let posts = [];
let rooms = {};
let equipment = [
  { id: 'speed_boost', name: '速度提升器', price: 50, effect: 'speed+20%' },
  { id: 'invisibility', name: '隐身斗篷', price: 100, effect: '隐身5秒' },
  { id: 'extra_life', name: '额外生命', price: 80, effect: '+1生命' },
  { id: 'shield', name: '防护盾', price: 120, effect: '免疫一次抓捕' }
];

const JWT_SECRET = 'stepfather_game_secret_key_2024';

// 获取本机IP地址
function getLocalIPAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const interface of interfaces[name]) {
      if (interface.family === 'IPv4' && !interface.internal) {
        return interface.address;
      }
    }
  }
  return 'localhost';
}

// 认证中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '需要登录' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: '无效token' });
    req.user = user;
    next();
  });
};
```### API路由实现
 - 用户认证
```javascript
// 用户注册
app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;

  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: '用户名已存在' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = {
    id: uuidv4(),
    username,
    password: hashedPassword,
    coins: 100,
    isAdmin: false,
    equipment: [],
    avatar: null
  };

  users.push(user);
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);

  res.json({ token, user: { id: user.id, username: user.username, coins: user.coins, isAdmin: user.isAdmin } });
});

// 用户登录
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);

  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(400).json({ error: '用户名或密码错误' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
  res.json({ token, user: { id: user.id, username: user.username, coins: user.coins, isAdmin: user.isAdmin } });
});

// 获取用户信息
app.get('/api/user', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: '用户不存在' });

  res.json({
    id: user.id,
    username: user.username,
    coins: user.coins,
    isAdmin: user.isAdmin,
    equipment: user.equipment || []
  });
});

// 更新用户信息
app.put('/api/user', authenticateToken, async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.id === req.user.id);

  if (!user) return res.status(404).json({ error: '用户不存在' });

  if (username && username !== user.username) {
    if (users.find(u => u.username === username && u.id !== user.id)) {
      return res.status(400).json({ error: '用户名已存在' });
    }
    user.username = username;
  }

  if (password) {
    user.password = await bcrypt.hash(password, 10);
  }

  res.json({ success: true });
});
```### AP
I路由实现 - 论坛和装备
```javascript
// 论坛相关API
app.get('/api/posts', (req, res) => {
  res.json(posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post('/api/posts', authenticateToken, upload.single('image'), (req, res) => {
  const { title, content } = req.body;
  const user = users.find(u => u.id === req.user.id);

  const post = {
    id: uuidv4(),
    title,
    content,
    author: user.username,
    authorId: user.id,
    isOfficial: user.isAdmin,
    createdAt: new Date().toISOString(),
    image: req.file ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}` : null
  };

  posts.push(post);
  res.json(post);
});

// 装备商店API
app.get('/api/equipment', (req, res) => {
  res.json(equipment);
});

app.post('/api/equipment', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user.isAdmin) return res.status(403).json({ error: '权限不足' });

  const { name, price, effect } = req.body;
  const newEquipment = {
    id: uuidv4(),
    name,
    price,
    effect
  };

  equipment.push(newEquipment);
  res.json(newEquipment);
});

app.post('/api/purchase', authenticateToken, (req, res) => {
  const { equipmentId } = req.body;
  const user = users.find(u => u.id === req.user.id);
  const item = equipment.find(e => e.id === equipmentId);

  if (!item) return res.status(404).json({ error: '装备不存在' });
  if (user.coins < item.price) return res.status(400).json({ error: '金币不足' });

  user.coins -= item.price;
  if (!user.equipment) user.equipment = [];
  user.equipment.push(item);

  res.json({ success: true, coins: user.coins });
});

// 获取房间列表
app.get('/api/rooms', (req, res) => {
  const roomList = Object.values(rooms).map(room => ({
    id: room.id,
    name: room.name,
    players: room.players.length,
    maxPlayers: room.maxPlayers,
    gameMode: room.gameMode,
    status: room.status
  }));
  res.json(roomList);
});
```###
 Socket.IO 连接处理 - 完整实现
```javascript
// Socket.IO 连接处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  // 创建房间
  socket.on('createRoom', (data, callback) => {
    try {
      console.log('收到创建房间请求:', data);
      
      // 从客户端数据中获取用户信息
      const userId = data.userId;
      const username = data.username || '玩家';
      const roomName = data.roomName || '未命名房间';
      const gameMode = data.gameMode || 'classic';
      const maxPlayers = Math.min(Math.max(data.maxPlayers || 4, 2), 8);

      if (!userId) {
        console.error('用户ID缺失:', data);
        if (typeof callback === 'function') {
          callback({
            success: false,
            error: '用户ID缺失，请重新登录'
          });
        }
        return;
      }

      console.log('创建房间 - 用户信息:', { userId, username });

      const roomId = uuidv4();

      rooms[roomId] = {
        id: roomId,
        name: roomName,
        gameMode,
        maxPlayers,
        host: userId, // 设置房主
        players: [{
          id: userId,
          username: username,
          socketId: socket.id,
          ready: false
        }],
        status: 'waiting',
        gameState: null
      };

      console.log('房间创建成功:', rooms[roomId]);

      socket.join(roomId);

      if (typeof callback === 'function') {
        callback({
          success: true,
          room: rooms[roomId],
          message: '房间创建成功'
        });
      }

      io.emit('roomsUpdated', Object.values(rooms));
    } catch (error) {
      console.error('创建房间错误:', error);
      if (typeof callback === 'function') {
        callback({
          success: false,
          error: error.message,
          requiredParams: {
            userId: 'string (必填)',
            roomName: 'string (可选，默认自动生成)',
            gameMode: "string (可选，默认'classic')",
            maxPlayers: "number (可选，默认4，范围2-8)"
          }
        });
      }
    }
  });

  // 加入房间
  socket.on('joinRoom', (data) => {
    const { roomId, userId, username } = data;
    const room = rooms[roomId];

    if (!room) {
      socket.emit('error', '房间不存在');
      return;
    }

    if (room.players.length >= room.maxPlayers) {
      socket.emit('error', '房间已满');
      return;
    }

    if (room.players.find(p => p.id === userId)) {
      socket.emit('error', '已在房间中');
      return;
    }

    // 添加玩家到房间
    room.players.push({ 
      id: userId, 
      username: username || '玩家', 
      socketId: socket.id, 
      ready: false 
    });
    socket.join(roomId);

    console.log(`玩家 ${username} 加入房间 ${room.name}`);
    io.to(roomId).emit('playerJoined', { room });
    io.emit('roomsUpdated', Object.values(rooms));
  });
```  // 开始游
戏（仅房主）- 完全无准备流程版本
  socket.on('forceStartGame', (data) => {
    const { roomId } = data;
    const room = rooms[roomId];

    if (!room) {
      socket.emit('error', '房间不存在');
      return;
    }

    // 检查是否是房主
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player || room.host !== player.id) {
      socket.emit('error', '只有房主可以开始游戏');
      return;
    }

    // 房主可以直接开始游戏，无任何限制
    console.log(`🚀 房主 ${player.username} 开始游戏，房间ID: ${roomId}，玩家数量: ${room.players.length}`);
    
    // 设置房间状态为游戏中，允许新玩家随时加入
    room.status = 'playing';
    room.allowJoinDuringGame = true;
    
    // 移除所有准备状态
    room.players.forEach(p => {
      delete p.ready;
    });
    
    // 通知所有玩家游戏开始
    io.to(roomId).emit('gameStartNotification', {
      message: `房主 ${player.username} 开始了游戏！`,
      canJoin: true
    });
    
    startGame(roomId);
  });

  // 围栏更新事件
  socket.on('fenceUpdate', (fenceData) => {
    console.log('收到围栏更新:', fenceData);
    
    // 保存围栏设置到服务器内存（生产环境应使用数据库）
    global.currentFenceSettings = {
      enabled: fenceData.enabled,
      boundaries: fenceData.boundaries,
      timestamp: Date.now(),
      setter: fenceData.sender
    };
    
    // 广播给所有客户端（包括发送者，确保同步）
    io.emit('fenceUpdate', fenceData);
    console.log('围栏设置已广播给所有客户端');
  });

  // 请求当前围栏设置
  socket.on('requestFenceSettings', () => {
    if (global.currentFenceSettings) {
      socket.emit('fenceUpdate', global.currentFenceSettings);
      console.log('发送当前围栏设置给新连接的客户端');
    }
  });

  // 离开房间
  socket.on('leaveRoom', (data) => {
    const { roomId, userId } = data;
    const room = rooms[roomId];

    if (!room) return;

    const playerIndex = room.players.findIndex(p => p.id === userId);
    if (playerIndex !== -1) {
      const leavingPlayer = room.players[playerIndex];
      room.players.splice(playerIndex, 1);

      console.log(`玩家 ${leavingPlayer.username} 离开房间 ${room.name}`);

      // 如果房间为空，删除房间
      if (room.players.length === 0) {
        console.log(`房间 ${room.name} 已解散`);
        delete rooms[roomId];
      } else {
        // 如果离开的是房主，转移房主权限给第一个玩家
        if (room.host === userId && room.players.length > 0) {
          room.host = room.players[0].id;
          console.log(`房主权限转移给 ${room.players[0].username}`);
        }
        io.to(roomId).emit('playerLeft', { room });
      }

      socket.leave(roomId);
      io.emit('roomsUpdated', Object.values(rooms));
    }
  });

  // 断开连接
  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);

    // 从所有房间中移除玩家
    Object.keys(rooms).forEach(roomId => {
      const room = rooms[roomId];
      const playerIndex = room.players.findIndex(p => p.socketId === socket.id);

      if (playerIndex !== -1) {
        const leavingPlayer = room.players[playerIndex];
        room.players.splice(playerIndex, 1);

        console.log(`玩家 ${leavingPlayer.username} 断开连接，离开房间 ${room.name}`);

        // 如果房间为空，删除房间
        if (room.players.length === 0) {
          console.log(`房间 ${room.name} 已解散`);
          delete rooms[roomId];
        } else {
          // 如果离开的是房主，转移房主权限给第一个玩家
          if (room.host === leavingPlayer.id && room.players.length > 0) {
            room.host = room.players[0].id;
            console.log(`房主权限转移给 ${room.players[0].username}`);
          }
          io.to(roomId).emit('playerLeft', { room });
        }

        io.emit('roomsUpdated', Object.values(rooms));
      }
    });
  });
});
```### 游戏逻
辑函数 - 完整实现
```javascript
// 游戏逻辑函数
function startGame(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  room.status = 'playing';

  // 根据游戏模式初始化游戏状态
  switch (room.gameMode) {
    case 'classic':
      initClassicGame(room);
      break;
    case 'infection':
      initInfectionGame(room);
      break;
    case 'bodyguard':
      initBodyguardGame(room);
      break;
  }

  io.to(roomId).emit('gameStarted', { gameState: room.gameState });

  // 10分钟游戏计时器
  setTimeout(() => {
    endGame(roomId);
  }, 10 * 60 * 1000);
}

function initClassicGame(room) {
  const catcherIndex = Math.floor(Math.random() * room.players.length);

  room.gameState = {
    mode: 'classic',
    timeLeft: 600, // 10分钟
    players: room.players.map((player, index) => ({
      ...player,
      role: index === catcherIndex ? 'catcher' : 'runner',
      lives: index === catcherIndex ? 0 : 3,
      safeZoneUses: 2,
      position: getRandomSpawnPosition(),
      caught: false
    }))
  };
}

function initInfectionGame(room) {
  const catcherIndex = Math.floor(Math.random() * room.players.length);
  const medicIndex = Math.floor(Math.random() * room.players.length);

  room.gameState = {
    mode: 'infection',
    timeLeft: 600,
    medicSerums: 3,
    players: room.players.map((player, index) => ({
      ...player,
      role: index === catcherIndex ? 'catcher' :
        index === medicIndex ? 'medic' : 'runner',
      lives: 3,
      safeZoneUses: 2,
      position: getRandomSpawnPosition(),
      caught: false,
      wasOriginalCatcher: index === catcherIndex
    }))
  };
}

function initBodyguardGame(room) {
  const catcherIndex = Math.floor(Math.random() * room.players.length);
  const vipIndex = Math.floor(Math.random() * room.players.length);

  room.gameState = {
    mode: 'bodyguard',
    timeLeft: 600,
    players: room.players.map((player, index) => ({
      ...player,
      role: index === catcherIndex ? 'catcher' :
        index === vipIndex ? 'vip' : 'bodyguard',
      lives: 3,
      safeZoneUses: 0, // 保镖局没有安全区
      position: getRandomSpawnPosition(),
      caught: false
    }))
  };
}

function getRandomSpawnPosition() {
  return {
    x: Math.random() * 100 - 50,
    y: 0,
    z: Math.random() * 100 - 50
  };
}

function endGame(roomId, result = 'time_up') {
  const room = rooms[roomId];
  if (!room) return;

  room.status = 'finished';

  // 计算奖励
  const winners = calculateWinners(room.gameState, result);
  winners.forEach(playerId => {
    const user = users.find(u => u.id === playerId);
    if (user && !user.isAdmin) {
      user.coins += 10;
    }
  });

  io.to(roomId).emit('gameEnded', { result, winners });

  // 5秒后重置房间
  setTimeout(() => {
    room.status = 'waiting';
    room.gameState = null;
    room.players.forEach(p => p.ready = false);
    io.to(roomId).emit('roomReset', { room });
  }, 5000);
}

function calculateWinners(gameState, result) {
  switch (gameState.mode) {
    case 'classic':
      if (result === 'time_up') {
        return gameState.players.filter(p => p.role === 'runner').map(p => p.id);
      }
      break;
    case 'infection':
      if (result === 'time_up') {
        return gameState.players.filter(p => p.role === 'runner' || p.role === 'medic').map(p => p.id);
      }
      break;
    case 'bodyguard':
      if (result === 'time_up') {
        return gameState.players.filter(p => p.role === 'vip' || p.role === 'bodyguard').map(p => p.id);
      } else if (result === 'catcher_wins') {
        return gameState.players.filter(p => p.role === 'catcher').map(p => p.id);
      }
      break;
  }
  return [];
}

function startServer(port) {
  server.listen(port, () => {
    const localIP = getLocalIPAddress();
    console.log(`服务器运行在端口 ${port}`);
    console.log(`本地访问: http://localhost:${port}`);
    console.log(`局域网访问: http://${localIP}:${port}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`端口 ${port} 被占用，尝试端口 ${port + 1}`);
      startServer(port + 1);
    } else {
      console.error('服务器启动失败:', err);
    }
  });
}

// 启动服务器
const initialPort = process.env.PORT || 3001;
startServer(initialPort);

module.exports = app;
```#
# 完整前端实现

### 主页面HTML结构 (public/index.html) - 完整版本
```html
<!DOCTYPE html>
<html lang="zh-CN">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>继父大逃亡 - 3D联机游戏</title>
    <link rel="stylesheet" href="css/style.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js"></script>
</head>

<body>
    <!-- 登录界面 -->
    <div id="loginScreen" class="screen active">
        <div class="login-container">
            <h1>继父大逃亡</h1>
            <div class="login-form">
                <div class="form-group">
                    <input type="text" id="loginUsername" placeholder="用户名" required>
                </div>
                <div class="form-group">
                    <input type="password" id="loginPassword" placeholder="密码" required>
                </div>
                <button onclick="login()" class="btn-primary">登录</button>
                <button onclick="showRegister()" class="btn-secondary">注册</button>
            </div>
        </div>
    </div>

    <!-- 注册界面 -->
    <div id="registerScreen" class="screen">
        <div class="login-container">
            <h1>注册账号</h1>
            <div class="login-form">
                <div class="form-group">
                    <input type="text" id="registerUsername" placeholder="用户名" required>
                </div>
                <div class="form-group">
                    <input type="password" id="registerPassword" placeholder="密码(至少6位)" required>
                </div>
                <div class="form-group">
                    <input type="password" id="confirmPassword" placeholder="确认密码" required>
                </div>
                <button onclick="register()" class="btn-primary">注册</button>
                <button onclick="showLogin()" class="btn-secondary">返回登录</button>
            </div>
        </div>
    </div>

    <!-- 游戏模式选择界面 -->
    <div id="gameModeSelectionScreen" class="screen">
        <div class="mode-selection-container">
            <h2>选择游戏方式</h2>

            <div class="mode-buttons">
                <button onclick="startSinglePlayerGame()" class="mode-btn btn-primary">
                    <div class="mode-icon">🎮</div>
                    <div class="mode-text">
                        <h3>单人游戏</h3>
                        <p>独自体验游戏乐趣</p>
                    </div>
                </button>

                <button onclick="showRooms()" class="mode-btn btn-primary">
                    <div class="mode-icon">👥</div>
                    <div class="mode-text">
                        <h3>组队游戏</h3>
                        <p>与朋友一起游玩</p>
                    </div>
                </button>
            </div>

            <div class="game-modes">
                <h3>可选游戏模式</h3>
                <div class="mode-options">
                    <button class="mode-option" data-mode="classic">
                        <h4>🏆 经典模式</h4>
                        <p>传统5v5竞技玩法</p>
                    </button>
                    <button class="mode-option" data-mode="infection">
                        <h4>🦠 感染模式</h4>
                        <p>病毒扩散的生存挑战</p>
                    </button>
                    <button class="mode-option" data-mode="bodyguard">
                        <h4>🛡️ 保镖模式</h4>
                        <p>护送重要目标的团队作战</p>
                    </button>
                </div>
            </div>

            <button class="btn-secondary back-btn" onclick="showMain()">
                <span>←</span> 返回大厅
            </button>
        </div>
    </div>

    <!-- 主界面 -->
    <div id="mainScreen" class="screen">
        <div class="main-container">
            <h1>继父大逃亡</h1>
            <div class="user-info">
                <div class="user-avatar-small">
                    <span id="userInitial">U</span>
                </div>
                <div class="user-details">
                    <span id="userWelcome">欢迎, </span>
                    <span id="userCoins">金币: 0</span>
                </div>
            </div>
            <div class="main-buttons">
                <button id="startGameBtn" onclick="showGameModeSelection()" class="btn-primary">开始游戏</button>
                <button onclick="showRules()" class="btn-secondary">游戏规则和游戏须知</button>
                <button onclick="showEquipment()" class="btn-secondary">装备中心</button>
            </div>
            <div class="function-area">
                <button onclick="showProfile()" class="btn-function">个人主页</button>
                <button onclick="checkConnection()" class="btn-function">网络连接</button>
                <button onclick="showForum()" class="btn-function">游戏论坛</button>
            </div>
        </div>
    </div>
``` 
   <!-- 房间列表界面 - 组队界面 -->
    <div id="roomsScreen" class="screen">
        <div class="rooms-container">
            <h2>组队房间</h2>
            <div class="room-controls">
                <button onclick="createRoom()" class="btn-primary">创建房间</button>
                <button onclick="refreshRooms()" class="btn-secondary">刷新房间</button>
                <button onclick="showMain()" class="btn-secondary">返回主页</button>
            </div>
            <div class="rooms-header">
                <h3>显示当前可以加入的房间</h3>
            </div>
            <div id="roomsList" class="rooms-list">
                <!-- 房间列表将动态加载 -->
            </div>
        </div>
    </div>

    <!-- 创建房间界面 -->
    <div id="createRoomScreen" class="screen">
        <div class="create-room-container">
            <h2>创建房间</h2>
            <div class="form-group">
                <label>房间名称:</label>
                <input type="text" id="roomName" placeholder="输入房间名称">
            </div>
            <div class="form-group">
                <label>游戏模式:</label>
                <select id="gameMode">
                    <option value="classic">怀旧局</option>
                    <option value="infection">感染赛</option>
                    <option value="bodyguard">保镖局</option>
                </select>
            </div>
            <div class="form-group">
                <label>最大人数:</label>
                <input type="number" id="maxPlayers" min="2" max="10" value="6">
            </div>
            <div class="room-controls">
                <button onclick="confirmCreateRoom()" class="btn-primary">创建房间</button>
                <button onclick="showRooms()" class="btn-secondary">取消</button>
            </div>
        </div>
    </div>

    <!-- 游戏房间界面 -->
    <div id="gameRoomScreen" class="screen">
        <div class="game-room-container">
            <h2 id="roomTitle">房间: </h2>
            <div class="room-info">
                <div class="room-section">
                    <h3>显示当前选择房间里的所有用户玩家</h3>
                    <div id="roomPlayers" class="players-list">
                        <!-- 玩家列表 -->
                    </div>
                </div>
                <div class="room-controls">
                    <button id="readyBtn" onclick="toggleReady()" class="btn-primary">准备</button>
                    <button id="startGameBtn" onclick="forceStartGame()" class="btn-warning"
                        style="display: none;">开始游戏</button>
                    <button onclick="leaveRoom()" class="btn-secondary">离开房间</button>
                </div>
            </div>
        </div>
    </div>

    <!-- 游戏界面 -->
    <div id="gameScreen" class="screen">
        <div id="gameContainer">
            <div id="gameUI">
                <div class="game-info">
                    <div id="gameTimer">游戏倒计时: 10:00</div>
                    <div id="safeZoneUses">休息区进入次数: 2次</div>
                    <div id="gameRole">游戏身份: </div>
                    <div id="playerLives">生命: 3</div>
                    <div id="safeZoneTimer" style="display: none;">进入休息区后的倒计时: 20秒</div>
                </div>

                <!-- 小地图 -->
                <div id="miniMap" class="mini-map">
                    <div class="mini-map-title">小地图</div>
                    <canvas id="miniMapCanvas" width="150" height="150"></canvas>
                </div>

                <!-- 拥有的技能、装备名称 -->
                <div id="equipmentPanel" class="equipment-panel">
                    <div class="panel-title">拥有的技能、装备名称</div>
                    <div id="equipmentList" class="equipment-items">
                        <!-- 装备列表 -->
                    </div>
                </div>

                <!-- 聊天框 -->
                <div id="chatBox" class="chat-box">
                    <div class="chat-title">聊天框</div>
                    <div id="chatMessages" class="chat-messages"></div>
                    <div class="chat-input">
                        <input type="text" id="chatInput" placeholder="输入聊天内容..." maxlength="100">
                        <button onclick="sendChatMessage()" class="btn-chat">发送</button>
                    </div>
                </div>

                <div class="game-controls">
                    <button onclick="toggleView()" class="btn-secondary">切换视角</button>
                    <button onclick="enterSafeZone()" id="safeZoneBtn" class="btn-warning">进入休息区</button>
                    <button onclick="useEquipment()" id="equipmentBtn" class="btn-success">使用装备</button>
                    <button onclick="exitGame()" class="btn-danger">退出游戏</button>
                </div>

                <!-- 游戏设置面板 -->
                <div id="gameSettingsPanel" class="game-settings-panel">
                    <button id="settingsToggleBtn" onclick="toggleGameSettings()"
                        class="settings-toggle-btn">⚙️</button>
                    <div id="settingsContent" class="settings-content" style="display: none;">
                        <h4>游戏设置</h4>
                        <div class="setting-item">
                            <label>视角距离:</label>
                            <input type="range" id="cameraDistanceSlider" min="2" max="10" value="4" step="0.5">
                            <span id="cameraDistanceValue">4</span>
                        </div>
                        <div class="setting-item">
                            <label>移动速度:</label>
                            <input type="range" id="moveSpeedSlider" min="0.1" max="1.0" value="0.3" step="0.1">
                            <span id="moveSpeedValue">0.3</span>
                        </div>
                        <div class="setting-item">
                            <label>视角高度:</label>
                            <input type="range" id="cameraHeightSlider" min="1" max="5" value="2.5" step="0.5">
                            <span id="cameraHeightValue">2.5</span>
                        </div>
                        <button onclick="resetGameSettings()" class="btn-secondary btn-small">重置默认</button>
                    </div>
                </div>

                <!-- 移动端虚拟摇杆 - 手机、平板游戏界面 -->
                <div id="mobileControls" class="mobile-controls">
                    <div class="mobile-title">手机、平板游戏界面</div>
                    <div id="leftJoystick" class="joystick">
                        <div class="joystick-label">左虚拟摇杆</div>
                        <div class="joystick-handle"></div>
                    </div>
                    <div id="rightJoystick" class="joystick">
                        <div class="joystick-label">右虚拟摇杆</div>
                        <div class="joystick-handle"></div>
                    </div>
                </div>
            </div>
            <canvas id="gameCanvas"></canvas>
        </div>
    </div>
```    <!-
- 管理员控制台界面 -->
    <div id="adminScreen" class="screen">
        <div class="admin-container">
            <h2>🏛️ 管理员控制台</h2>
            <div class="admin-tabs">
                <button onclick="showAdminTab('rooms')" class="tab-btn active">房间监控</button>
                <button onclick="showAdminTab('users')" class="tab-btn">用户管理</button>
                <button onclick="showAdminTab('equipment')" class="tab-btn">装备管理</button>
                <button onclick="showAdminTab('fence')" class="tab-btn">电子围栏</button>
            </div>

            <div id="adminFence" class="admin-tab-content">
                <h3>🚧 电子围栏设置</h3>
                <div class="fence-status">
                    <div class="form-group">
                        <label>围栏状态:</label>
                        <button id="fenceToggleBtn" onclick="toggleElectronicFence()" class="btn-warning">启用围栏</button>
                        <span id="fenceStatus" class="status-text">未启用</span>
                    </div>
                </div>

                <div class="fence-map-container">
                    <h4>🗺️ 在地图上绘制围栏</h4>
                    <div class="map-controls">
                        <button onclick="startDrawingFence()" id="drawFenceBtn" class="btn-primary">开始绘制</button>
                        <button onclick="clearFenceDrawing()" class="btn-warning">清空围栏</button>
                        <button onclick="applyDrawnFence()" class="btn-success">应用围栏</button>
                        <button onclick="setPresetFence('medium')" class="btn-secondary">默认围栏</button>
                    </div>

                    <div class="debug-controls"
                        style="margin-top: 10px; padding: 10px; border: 1px solid #ccc; background: #f9f9f9;">
                        <h5>🔧 调试工具</h5>
                        <button onclick="debugFenceSystem()" class="btn-info">调试围栏系统</button>
                        <button onclick="forceTestFence()" class="btn-warning">强制测试围栏</button>
                        <button onclick="testPlayerMovement()" class="btn-secondary">测试移动限制</button>
                        <button onclick="forceEnableFenceDetection()" class="btn-danger">强制启用围栏</button>
                    </div>

                    <div class="fence-map-wrapper">
                        <canvas id="fenceMapCanvas" width="400" height="400"></canvas>
                        <div class="map-legend">
                            <div class="legend-item">
                                <div class="legend-color" style="background: #90EE90;"></div>
                                <span>地图区域</span>
                            </div>
                            <div class="legend-item">
                                <div class="legend-color" style="background: #444;"></div>
                                <span>道路</span>
                            </div>
                            <div class="legend-item">
                                <div class="legend-color" style="background: #ff0000;"></div>
                                <span>围栏边界</span>
                            </div>
                            <div class="legend-item">
                                <div class="legend-color" style="background: #0066ff;"></div>
                                <span>绘制点</span>
                            </div>
                        </div>
                    </div>

                    <div class="drawing-instructions">
                        <h5>绘制说明:</h5>
                        <ul>
                            <li>🖱️ 点击地图添加围栏边界点</li>
                            <li>🔗 至少需要3个点形成围栏</li>
                            <li>🔄 围栏会自动闭合</li>
                            <li>✅ 点击"应用围栏"生效设置</li>
                            <li>🗑️ 点击"清空围栏"重新绘制</li>
                        </ul>
                    </div>
                </div>

                <div class="fence-info">
                    <h5>围栏功能:</h5>
                    <ul>
                        <li>🔴 红色边界线表示电子围栏</li>
                        <li>👥 所有玩家（包括管理员）都受围栏限制</li>
                        <li>⚠️ 围栏启用后立即生效并同步给所有玩家</li>
                        <li>🚫 已移除靠近围栏时的红墙显示</li>
                    </ul>
                </div>
            </div>

            <div class="admin-controls">
                <button onclick="showMain()" class="btn-primary">返回主页</button>
            </div>
        </div>
    </div>

    <!-- 消息提示 -->
    <div id="messagePopup" class="message-popup">
        <div class="message-content">
            <span id="messageText"></span>
            <button onclick="closeMessage()" class="btn-close">×</button>
        </div>
    </div>

    <!-- 加载提示 -->
    <div id="loadingOverlay" class="loading-overlay">
        <div class="loading-spinner"></div>
        <div class="loading-text">加载中...</div>
    </div>

    <!-- 脚本加载顺序很重要 -->
    <script src="js/critical-fix.js"></script>
    <script src="js/instant-fix.js"></script>
    <script src="js/emergency-fix.js"></script>
    <script src="js/socket.js"></script>
    <script src="js/fence-system.js"></script>
    <script src="js/game-settings.js"></script>
    <script src="js/main.js"></script>
    <script src="js/fence-complete-fix.js"></script>
    <script src="js/room-system-fix.js"></script>
    <script src="js/ultimate-fix.js"></script>
    <script src="js/controls.js"></script>
    <script src="js/settingsPanel.js"></script>
    <script src="js/debug.js"></script>
    <script src="js/system-test.js"></script>
    <script src="js/direct-fix.js"></script>
    <script src="js/final-complete-fix.js"></script>
    <script src="js/final-solution.js"></script>
    <script>
        // 初始化游戏后自动创建控制实例
        document.addEventListener('DOMContentLoaded', () => {
            if (window.gameInstance) {
                new PlayerControls(window.gameInstance);
                new GameSettings(window.gameInstance);
            }
        });
    </script>
    <script src="utils.js"></script>
</body>

</html>
```