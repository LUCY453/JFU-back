// 重新设计的房间系统API
const { v4: uuidv4 } = require('uuid');

class RoomSystemAPI {
    constructor(io) {
        this.io = io;
        this.rooms = new Map();
        this.playerRooms = new Map(); // 玩家ID -> 房间ID的映射
        this.setupSocketEvents();
        console.log('🏠 房间系统API已初始化');
    }

    setupSocketEvents() {
        this.io.on('connection', (socket) => {
            console.log(`👤 用户连接: ${socket.id}`);

            // 创建房间
            socket.on('createRoom', (data) => {
                this.handleCreateRoom(socket, data);
            });

            // 加入房间
            socket.on('joinRoom', (data) => {
                this.handleJoinRoom(socket, data);
            });

            // 离开房间
            socket.on('leaveRoom', (data) => {
                this.handleLeaveRoom(socket, data);
            });

            // 开始游戏
            socket.on('startGame', (data) => {
                this.handleStartGame(socket, data);
            });

            // 获取房间列表
            socket.on('getRooms', () => {
                this.handleGetRooms(socket);
            });

            // 房间聊天
            socket.on('roomChatMessage', (data) => {
                this.handleRoomChatMessage(socket, data);
            });

            // 游戏聊天
            socket.on('gameChatMessage', (data) => {
                this.handleGameChatMessage(socket, data);
            });

            // 玩家准备
            socket.on('playerReady', (data) => {
                this.handlePlayerReady(socket, data);
            });

            // 断开连接
            socket.on('disconnect', () => {
                this.handleDisconnect(socket);
            });
        });
    }

    // 处理创建房间
    handleCreateRoom(socket, data) {
        try {
            console.log('🏠 收到创建房间请求:', data);

            // 验证数据
            const { roomName, gameMode, maxPlayers, userId, username } = data;
            
            if (!roomName || !gameMode || !maxPlayers || !userId || !username) {
                socket.emit('error', '房间信息不完整');
                return;
            }

            if (roomName.length > 20) {
                socket.emit('error', '房间名称不能超过20个字符');
                return;
            }

            if (maxPlayers < 2 || maxPlayers > 10) {
                socket.emit('error', '房间人数必须在2-10之间');
                return;
            }

            // 检查玩家是否已在其他房间
            if (this.playerRooms.has(userId)) {
                const existingRoomId = this.playerRooms.get(userId);
                this.removePlayerFromRoom(userId, existingRoomId);
            }

            // 创建房间
            const roomId = uuidv4();
            const room = {
                id: roomId,
                name: roomName,
                gameMode: gameMode,
                maxPlayers: maxPlayers,
                host: userId,
                players: [{
                    id: userId,
                    username: username,
                    socketId: socket.id,
                    ready: false,
                    joinedAt: new Date()
                }],
                status: 'waiting',
                createdAt: new Date(),
                gameState: null
            };

            this.rooms.set(roomId, room);
            this.playerRooms.set(userId, roomId);
            socket.join(roomId);

            console.log(`✅ 房间创建成功: ${roomName} (${roomId})`);

            // 响应创建者
            socket.emit('roomCreated', {
                success: true,
                room: room,
                message: '房间创建成功'
            });

            // 广播房间列表更新
            this.broadcastRoomsList();

        } catch (error) {
            console.error('❌ 创建房间失败:', error);
            socket.emit('error', '创建房间失败: ' + error.message);
        }
    }

    // 处理加入房间
    handleJoinRoom(socket, data) {
        try {
            console.log('👥 收到加入房间请求:', data);

            const { roomId, userId, username } = data;
            
            if (!roomId || !userId || !username) {
                socket.emit('error', '加入房间信息不完整');
                return;
            }

            const room = this.rooms.get(roomId);
            if (!room) {
                socket.emit('error', '房间不存在');
                return;
            }

            if (room.status !== 'waiting') {
                socket.emit('error', '房间不在等待状态');
                return;
            }

            if (room.players.length >= room.maxPlayers) {
                socket.emit('error', '房间已满');
                return;
            }

            // 检查玩家是否已在房间中
            if (room.players.find(p => p.id === userId)) {
                socket.emit('error', '您已在房间中');
                return;
            }

            // 检查玩家是否在其他房间
            if (this.playerRooms.has(userId)) {
                const existingRoomId = this.playerRooms.get(userId);
                if (existingRoomId !== roomId) {
                    this.removePlayerFromRoom(userId, existingRoomId);
                }
            }

            // 添加玩家到房间
            const newPlayer = {
                id: userId,
                username: username,
                socketId: socket.id,
                ready: false,
                joinedAt: new Date()
            };

            room.players.push(newPlayer);
            this.playerRooms.set(userId, roomId);
            socket.join(roomId);

            console.log(`✅ 玩家 ${username} 加入房间 ${room.name}`);

            // 响应加入者
            socket.emit('roomJoined', {
                success: true,
                room: room,
                message: '成功加入房间'
            });

            // 通知房间内其他玩家
            socket.to(roomId).emit('playerJoined', {
                room: room,
                newPlayer: newPlayer,
                message: `${username} 加入了房间`
            });

            // 广播房间列表更新
            this.broadcastRoomsList();

        } catch (error) {
            console.error('❌ 加入房间失败:', error);
            socket.emit('error', '加入房间失败: ' + error.message);
        }
    }

    // 处理离开房间
    handleLeaveRoom(socket, data) {
        try {
            console.log('👋 收到离开房间请求:', data);

            const { roomId, userId } = data;
            
            if (!roomId || !userId) {
                return;
            }

            this.removePlayerFromRoom(userId, roomId, socket);

        } catch (error) {
            console.error('❌ 离开房间失败:', error);
        }
    }

    // 处理开始游戏
    handleStartGame(socket, data) {
        try {
            console.log('🎮 收到开始游戏请求:', data);

            const { roomId } = data;
            
            if (!roomId) {
                socket.emit('error', '房间ID缺失');
                return;
            }

            const room = this.rooms.get(roomId);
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

            // 检查玩家数量
            if (room.players.length < 2) {
                socket.emit('error', '至少需要2名玩家才能开始游戏');
                return;
            }

            // 设置房间状态为游戏中
            room.status = 'playing';

            // 初始化游戏状态
            const gameState = this.initializeGameState(room);
            room.gameState = gameState;

            console.log(`🎮 房间 ${room.name} 游戏开始`);

            // 通知房间内所有玩家
            this.io.to(roomId).emit('gameStarted', {
                success: true,
                gameState: gameState,
                message: '游戏开始！'
            });

            // 广播房间列表更新
            this.broadcastRoomsList();

            // 设置游戏计时器
            this.startGameTimer(roomId);

        } catch (error) {
            console.error('❌ 开始游戏失败:', error);
            socket.emit('error', '开始游戏失败: ' + error.message);
        }
    }

    // 处理获取房间列表
    handleGetRooms(socket) {
        try {
            const roomsList = this.getRoomsList();
            socket.emit('roomsUpdated', roomsList);
        } catch (error) {
            console.error('❌ 获取房间列表失败:', error);
            socket.emit('error', '获取房间列表失败');
        }
    }

    // 处理房间聊天消息
    handleRoomChatMessage(socket, data) {
        try {
            const { roomId, username, message } = data;
            
            if (!roomId || !username || !message) {
                return;
            }

            const room = this.rooms.get(roomId);
            if (!room) {
                return;
            }

            // 验证玩家在房间中
            const player = room.players.find(p => p.socketId === socket.id);
            if (!player) {
                return;
            }

            // 广播聊天消息给房间内所有玩家
            this.io.to(roomId).emit('roomChatMessage', {
                username: username,
                message: message,
                timestamp: new Date()
            });

        } catch (error) {
            console.error('❌ 房间聊天消息处理失败:', error);
        }
    }

    // 处理游戏聊天消息
    handleGameChatMessage(socket, data) {
        try {
            const { username, message } = data;
            
            if (!username || !message) {
                return;
            }

            // 广播给所有连接的客户端（游戏中的聊天）
            this.io.emit('gameChatMessage', {
                username: username,
                message: message,
                timestamp: new Date()
            });

        } catch (error) {
            console.error('❌ 游戏聊天消息处理失败:', error);
        }
    }

    // 处理玩家准备
    handlePlayerReady(socket, data) {
        try {
            const { roomId, userId, ready } = data;
            
            if (!roomId || !userId) {
                return;
            }

            const room = this.rooms.get(roomId);
            if (!room) {
                return;
            }

            const player = room.players.find(p => p.id === userId);
            if (!player) {
                return;
            }

            player.ready = ready !== undefined ? ready : !player.ready;

            console.log(`${player.username} 准备状态: ${player.ready}`);

            // 通知房间内所有玩家
            this.io.to(roomId).emit('playerReady', {
                room: room,
                playerId: userId,
                ready: player.ready
            });

        } catch (error) {
            console.error('❌ 玩家准备状态处理失败:', error);
        }
    }

    // 处理断开连接
    handleDisconnect(socket) {
        try {
            console.log(`👤 用户断开连接: ${socket.id}`);

            // 查找玩家所在的房间
            for (const [roomId, room] of this.rooms.entries()) {
                const playerIndex = room.players.findIndex(p => p.socketId === socket.id);
                if (playerIndex !== -1) {
                    const player = room.players[playerIndex];
                    this.removePlayerFromRoom(player.id, roomId);
                    break;
                }
            }

        } catch (error) {
            console.error('❌ 处理断开连接失败:', error);
        }
    }

    // 从房间中移除玩家
    removePlayerFromRoom(userId, roomId, socket = null) {
        try {
            const room = this.rooms.get(roomId);
            if (!room) {
                return;
            }

            const playerIndex = room.players.findIndex(p => p.id === userId);
            if (playerIndex === -1) {
                return;
            }

            const player = room.players[playerIndex];
            room.players.splice(playerIndex, 1);
            this.playerRooms.delete(userId);

            if (socket) {
                socket.leave(roomId);
            }

            console.log(`👋 玩家 ${player.username} 离开房间 ${room.name}`);

            // 如果房间为空，删除房间
            if (room.players.length === 0) {
                this.rooms.delete(roomId);
                console.log(`🗑️ 房间 ${room.name} 已删除（无玩家）`);
            } else {
                // 如果离开的是房主，转移房主权限
                if (room.host === userId) {
                    room.host = room.players[0].id;
                    console.log(`👑 房主权限转移给 ${room.players[0].username}`);
                }

                // 通知房间内其他玩家
                this.io.to(roomId).emit('playerLeft', {
                    room: room,
                    leftPlayer: player,
                    message: `${player.username} 离开了房间`
                });
            }

            // 广播房间列表更新
            this.broadcastRoomsList();

        } catch (error) {
            console.error('❌ 移除玩家失败:', error);
        }
    }

    // 初始化游戏状态
    initializeGameState(room) {
        const gameState = {
            mode: room.gameMode,
            timeLeft: 600, // 10分钟
            status: 'playing',
            players: room.players.map((player, index) => {
                let role = 'runner';
                
                // 根据游戏模式分配角色
                if (room.gameMode === 'classic') {
                    // 怀旧局：随机选择一个抓捕者
                    if (index === Math.floor(Math.random() * room.players.length)) {
                        role = 'catcher';
                    }
                } else if (room.gameMode === 'infection') {
                    // 感染赛：随机选择一个感染者和一个医生
                    if (index === 0) role = 'catcher';
                    if (index === 1 && room.players.length > 2) role = 'medic';
                } else if (room.gameMode === 'bodyguard') {
                    // 保镖局：随机选择VIP、保镖和抓捕者
                    if (index === 0) role = 'vip';
                    if (index === 1) role = 'bodyguard';
                    if (index === room.players.length - 1) role = 'catcher';
                }

                // 给每个玩家分配一张加速卡
                const speedCards = 1;
                // 如果是感染赛模式且是医疗兵，分配一个抗毒血清
                const antidoteSerum = (room.gameMode === 'infection' && role === 'medic') ? 1 : 0;

                return {
                    id: player.id,
                    username: player.username,
                    role: role,
                    lives: role === 'catcher' ? 0 : 3,
                    safeZoneUses: role === 'bodyguard' ? 0 : 2,
                    position: this.getRandomSpawnPosition(),
                    rotation: { x: 0, y: 0, z: 0 },
                    caught: false,
                    ready: true,
                    speedCards: speedCards,
                    antidoteSerum: antidoteSerum
                };
            }),
            startTime: new Date(),
            shopItems: [
                { id: 'speedCard', name: '加速卡', price: 50, description: '提高1倍速度' },
                { id: 'antidoteSerum', name: '抗毒血清', price: 100, description: '救治被感染的人' }
            ]
        };

        return gameState;
    }

    // 获取随机出生位置
    getRandomSpawnPosition() {
        return {
            x: Math.random() * 100 - 50,
            y: 0,
            z: Math.random() * 100 - 50
        };
    }

    // 开始游戏计时器
    startGameTimer(roomId) {
        const room = this.rooms.get(roomId);
        if (!room || !room.gameState) {
            return;
        }

        const timer = setInterval(() => {
            if (!this.rooms.has(roomId)) {
                clearInterval(timer);
                return;
            }

            const currentRoom = this.rooms.get(roomId);
            if (!currentRoom.gameState || currentRoom.status !== 'playing') {
                clearInterval(timer);
                return;
            }

            currentRoom.gameState.timeLeft -= 1;

            // 广播时间更新
            this.io.to(roomId).emit('timeUpdate', {
                timeLeft: currentRoom.gameState.timeLeft
            });

            // 游戏结束
            if (currentRoom.gameState.timeLeft <= 0) {
                this.endGame(roomId, 'time_up');
                clearInterval(timer);
            }

        }, 1000);
    }

    // 结束游戏
    endGame(roomId, reason = 'time_up') {
        const room = this.rooms.get(roomId);
        if (!room) {
            return;
        }

        room.status = 'finished';
        
        // 计算获胜者
        const winners = this.calculateWinners(room.gameState, reason);

        console.log(`🏁 房间 ${room.name} 游戏结束，原因: ${reason}`);

        // 通知所有玩家游戏结束
        this.io.to(roomId).emit('gameEnded', {
            reason: reason,
            winners: winners,
            gameState: room.gameState
        });

        // 5秒后重置房间
        setTimeout(() => {
            if (this.rooms.has(roomId)) {
                const currentRoom = this.rooms.get(roomId);
                currentRoom.status = 'waiting';
                currentRoom.gameState = null;
                currentRoom.players.forEach(p => p.ready = false);

                this.io.to(roomId).emit('roomReset', {
                    room: currentRoom
                });

                this.broadcastRoomsList();
            }
        }, 5000);
    }

    // 计算获胜者
    calculateWinners(gameState, reason) {
        if (!gameState) return [];

        switch (gameState.mode) {
            case 'classic':
                if (reason === 'time_up') {
                    return gameState.players.filter(p => p.role === 'runner').map(p => p.id);
                }
                break;
            case 'infection':
                if (reason === 'time_up') {
                    return gameState.players.filter(p => p.role === 'runner' || p.role === 'medic').map(p => p.id);
                }
                break;
            case 'bodyguard':
                if (reason === 'time_up') {
                    return gameState.players.filter(p => p.role === 'vip' || p.role === 'bodyguard').map(p => p.id);
                }
                break;
        }
        return [];
    }

    // 获取房间列表
    getRoomsList() {
        const roomsList = [];
        
        for (const room of this.rooms.values()) {
            roomsList.push({
                id: room.id,
                name: room.name,
                gameMode: room.gameMode,
                players: room.players.length,
                maxPlayers: room.maxPlayers,
                status: room.status,
                createdAt: room.createdAt
            });
        }

        return roomsList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    // 广播房间列表更新
    broadcastRoomsList() {
        const roomsList = this.getRoomsList();
        this.io.emit('roomsUpdated', roomsList);
    }

    // 获取房间统计信息
    getStats() {
        return {
            totalRooms: this.rooms.size,
            totalPlayers: Array.from(this.rooms.values()).reduce((sum, room) => sum + room.players.length, 0),
            playingRooms: Array.from(this.rooms.values()).filter(room => room.status === 'playing').length,
            waitingRooms: Array.from(this.rooms.values()).filter(room => room.status === 'waiting').length
        };
    }
}

module.exports = RoomSystemAPI;