const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Поиск айпи компа
function getLocalIp() {
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();
    
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                console.log(`Найден адаптер: ${name} - ${net.address}`);
                
                if (net.address.startsWith('192.168.0.') || 
                    net.address.startsWith('192.168.1.')) {
                    return net.address;
                }
            }
        }
    }
    
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    
    return 'localhost';
}

// Раздаем статические файлы из папки public
app.use(express.static(path.join(__dirname, 'public')));

// Хранилище активных лобби
const lobbies = {};

// Генерация короткого кода комнаты
function generateRoomCode() {
    const chars = '0123456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

// ============= ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ (ДОЛЖНЫ БЫТЬ ОПРЕДЕЛЕНЫ ДО ИХ ИСПОЛЬЗОВАНИЯ) =============


// Функция для перемешивания массива
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// ============= КОНЕЦ ВСПОМОГАТЕЛЬНЫХ ФУНКЦИЙ =============

io.on('connection', (socket) => {
    console.log('✅ Новый игрок подключился:', socket.id);

    // Создание новой комнаты
    socket.on('create-room', (playerName) => {
        const roomCode = generateRoomCode();
        
        console.log(`📝 Создание комнаты ${roomCode} для игрока ${playerName} (${socket.id})`);
        
        lobbies[roomCode] = {
            code: roomCode,
            players: [{
                id: socket.id,
                name: playerName,
                ready: false,
                socketId: socket.id
            }],
            status: 'waiting',
            createdBy: socket.id,
            gameState: null // для хранения состояния игры
        };

        socket.join(roomCode);
        
        console.log(`✅ Комната ${roomCode} создана, игроков: 1`);
        
        socket.emit('room-created', {
            roomCode: roomCode,
            players: lobbies[roomCode].players
        });
    });

    // Подключение к существующей комнате
    socket.on('join-room', ({ roomCode, playerName }) => {
        console.log(`🔍 Попытка подключения к комнате ${roomCode} игроком ${playerName} (${socket.id})`);
        
        const room = lobbies[roomCode];
        
        if (!room) {
            console.log(`❌ Комната ${roomCode} не найдена`);
            socket.emit('error', 'Комната не найдена');
            return;
        }

        if (room.players.length >= 8) {
            console.log(`❌ Комната ${roomCode} заполнена`);
            socket.emit('error', 'Комната заполнена');
            return;
        }

        if (room.status === 'playing') {
            console.log(`❌ Игра в комнате ${roomCode} уже началась`);
            socket.emit('error', 'Игра уже началась');
            return;
        }

        const existingPlayer = room.players.find(p => p.socketId === socket.id);
        if (existingPlayer) {
            console.log(`👋 Игрок ${playerName} уже в комнате`);
            
            socket.join(roomCode);
            
            socket.emit('room-joined', {
                roomCode: roomCode,
                players: room.players
            });
            return;
        }

        const newPlayer = {
            id: socket.id,
            name: playerName,
            ready: false,
            socketId: socket.id
        };

        room.players.push(newPlayer);
        socket.join(roomCode);

        console.log(`✅ Игрок ${playerName} присоединился к комнате ${roomCode}`);
        console.log(`👥 Теперь в комнате ${room.players.length} игроков`);

        socket.emit('room-joined', {
            roomCode: roomCode,
            players: room.players
        });

        io.to(roomCode).emit('player-joined', {
            players: room.players
        });
    });

    // Получение состояния комнаты
    socket.on('get-room-state', (roomCode) => {
        console.log(`📊 Запрос состояния комнаты ${roomCode} от ${socket.id}`);
        
        const room = lobbies[roomCode];
        if (!room) {
            console.log(`❌ Комната ${roomCode} не найдена в get-room-state`);
            socket.emit('error', 'Комната не найдена');
            return;
        }

        const playerExists = room.players.some(p => p.socketId === socket.id);
        
        if (!playerExists) {
            console.log(`➕ Добавляем игрока ${socket.id} в комнату ${roomCode}`);
            
            let playerName = 'Игрок';
            if (room.players.length > 0) {
                playerName = `Игрок ${room.players.length + 1}`;
            }
            
            const newPlayer = {
                id: socket.id,
                name: playerName,
                ready: false,
                socketId: socket.id
            };
            room.players.push(newPlayer);
            socket.join(roomCode);
            
            console.log(`✅ Игрок ${playerName} добавлен в комнату ${roomCode} (восстановление)`);
            
            io.to(roomCode).emit('player-joined', {
                players: room.players
            });
        }

        socket.emit('room-state', {
            players: room.players
        });
    });

    // Игрок готов
    socket.on('player-ready', ({ roomCode }) => {
        const room = lobbies[roomCode];
        if (!room) return;

        const player = room.players.find(p => p.socketId === socket.id);
        if (player) {
            player.ready = !player.ready;
            console.log(`🟢 Игрок ${player.name} ${player.ready ? 'готов' : 'не готов'}`);
            
            io.to(roomCode).emit('player-updated', {
                players: room.players
            });

            checkAllReady(roomCode);
        }
    });

    // ============= ИГРОВЫЕ СОБЫТИЯ =============

    // Обновление ЧК/ЧБ
    socket.on('black-deck-click', ({ roomCode, blackBita, blackDeckIndex, blackDeckCards }) => {
        console.log(`🃏 Синхронизация ЧК/ЧБ в комнате ${roomCode}, карт в ЧБ: ${blackBita.length}`);
        
        const room = lobbies[roomCode];
        if (room && room.gameState) {
            // Сохраняем состояние на сервере
            room.gameState.blackBita = blackBita;
            room.gameState.blackDeckIndex = blackDeckIndex;
            room.gameState.blackDeckCards = blackDeckCards;
        }
        
        // Рассылаем всем в комнате (включая отправителя)
        io.to(roomCode).emit('black-deck-updated', {
            blackBita: blackBita,
            blackDeckIndex: blackDeckIndex,
            blackDeckCards: blackDeckCards
        });
    });

    // Переключение руки (поднята/опущена)
    socket.on('hand-toggle', ({ roomCode, handRaised }) => {
        console.log(`✋ Игрок ${socket.id} ${handRaised ? 'поднял' : 'опустил'} руку в комнате ${roomCode}`);
        
        const room = lobbies[roomCode];
        if (room && room.gameState) {
            const player = room.gameState.players.find(p => p.socketId === socket.id);
            if (player) {
                player.handRaised = handRaised;
            }
        }
        
        io.to(roomCode).emit('hand-updated', {
            playerId: socket.id,
            handRaised: handRaised
        });
    });

    // Обновление количества жизней
    socket.on('life-update', ({ roomCode, lifeCount }) => {
        console.log(`❤️ Игрок ${socket.id} установил жизни: ${lifeCount} в комнате ${roomCode}`);
        
        const room = lobbies[roomCode];
        if (room && room.gameState) {
            const player = room.gameState.players.find(p => p.socketId === socket.id);
            if (player) {
                player.handSize = lifeCount;
            }
        }
        
        io.to(roomCode).emit('life-updated', {
            playerId: socket.id,
            lifeCount: lifeCount
        });
    });

    // Передача хода
    socket.on('pass-turn', ({ roomCode, fromPlayer, toPlayer }) => {
        console.log(`🔄 Передача хода от ${fromPlayer} к ${toPlayer} в комнате ${roomCode}`);
        
        const room = lobbies[roomCode];
        if (room && room.gameState) {
            room.gameState.currentTurn = toPlayer;
            room.gameState.passingMode = false;
            
            const toPlayerData = room.players.find(p => p.socketId === toPlayer);
            
            io.to(roomCode).emit('turn-passed', {
                fromPlayer: fromPlayer,
                newTurn: toPlayer,
                playerName: toPlayerData ? toPlayerData.name : 'Игрок'
            });
        }
    });

    // Начать перемещение карты
    socket.on('start-card-move', ({ roomCode, from }) => {
        console.log(`🃏 Начало перемещения карты в комнате ${roomCode}:`, from);
        
        const room = lobbies[roomCode];
        if (!room || !room.gameState) return;
        
        // Проверяем, что ход текущего игрока
        if (room.gameState.currentTurn !== socket.id) {
            socket.emit('error', 'Сейчас не ваш ход');
            return;
        }
        
        // Проверяем, есть ли карта в источнике
        let hasCard = false;
        
        switch (from.zone) {
            case 'deck':
                hasCard = room.gameState.deck.length > 0;
                break;
            case 'bita':
                hasCard = room.gameState.bita.length > 0;
                break;
            case 'special':
                const slotId = `special-${from.row}-${from.col}`;
                hasCard = room.gameState.specialSlots[slotId] !== null;
                break;
            case 'hand':
                const player = room.gameState.players.find(p => p.socketId === socket.id);
                hasCard = player && player.handCards[from.index - 1] !== undefined;
                break;
        }
        
        if (!hasCard) {
            socket.emit('error', 'В этой ячейке нет карты');
            return;
        }
        
        // Устанавливаем состояние перемещения
        room.gameState.moveState = {
            active: true,
            from: from,
            playerId: socket.id
        };
        
        // Отправляем подтверждение только инициатору
        socket.emit('move-started', { from });
    });

    // Завершить перемещение карты
    socket.on('complete-card-move', ({ roomCode, to }) => {
        console.log(`🃏 Завершение перемещения карты в комнате ${roomCode}:`, to);
        
        const room = lobbies[roomCode];
        if (!room || !room.gameState) return;
        
        const moveState = room.gameState.moveState;
        
        // Проверяем, что это тот же игрок и есть активное перемещение
        if (!moveState.active || moveState.playerId !== socket.id) {
            socket.emit('error', 'Нет активного перемещения');
            return;
        }
        
        const from = moveState.from;
        
        // Проверяем, что источник и назначение разные
        if (from.zone === to.zone && 
            from.row === to.row && 
            from.col === to.col && 
            from.index === to.index) {
            socket.emit('error', 'Нельзя переместить карту в ту же ячейку');
            room.gameState.moveState = { active: false, from: null, playerId: null };
            return;
        }
        
        // Проверяем возможность помещения в целевую ячейку
        let canPlace = false;
        
        switch (to.zone) {
            case 'deck':
                canPlace = true; // В колоду можно всегда (добавляем в конец)
                break;
            case 'bita':
                canPlace = true; // В биту можно всегда
                break;
            case 'special':
                const toSlotId = `special-${to.row}-${to.col}`;
                canPlace = room.gameState.specialSlots[toSlotId] === null; // Только если пусто
                break;
            case 'hand':
                if (to.index >= 1 && to.index <= 14) {
                    const player = room.gameState.players.find(p => p.socketId === socket.id);
                    canPlace = player && player.handCards[to.index - 1] === undefined; // Только если пусто
                }
                break;
        }
        
        if (!canPlace) {
            socket.emit('error', 'Нельзя положить карту в эту ячейку');
            room.gameState.moveState = { active: false, from: null, playerId: null };
            return;
        }
        
        // Извлекаем карту из источника
        let movedCard = null;
        
        switch (from.zone) {
            case 'deck':
                if (room.gameState.deck.length > 0) {
                    movedCard = room.gameState.deck.pop();
                    movedCard.zone = to.zone;
                }
                break;
            case 'bita':
                if (room.gameState.bita.length > 0) {
                    movedCard = room.gameState.bita.pop();
                    movedCard.zone = to.zone;
                }
                break;
            case 'special':
                const fromSlotId = `special-${from.row}-${from.col}`;
                if (room.gameState.specialSlots[fromSlotId]) {
                    movedCard = room.gameState.specialSlots[fromSlotId];
                    movedCard.zone = to.zone;
                    room.gameState.specialSlots[fromSlotId] = null;
                }
                break;
            case 'hand':
                const player = room.gameState.players.find(p => p.socketId === socket.id);
                if (player && player.handCards[from.index - 1]) {
                    movedCard = player.handCards[from.index - 1];
                    movedCard.zone = to.zone;
                    player.handCards[from.index - 1] = undefined;
                }
                break;
        }
        
        if (!movedCard) {
            socket.emit('error', 'Не удалось взять карту');
            room.gameState.moveState = { active: false, from: null, playerId: null };
            return;
        }
        
        // Помещаем карту в назначение
        switch (to.zone) {
            case 'deck':
                room.gameState.deck.push(movedCard);
                break;
            case 'bita':
                room.gameState.bita.push(movedCard);
                break;
            case 'special':
                const toSlotId = `special-${to.row}-${to.col}`;
                room.gameState.specialSlots[toSlotId] = movedCard;
                break;
            case 'hand':
                const targetPlayer = room.gameState.players.find(p => p.socketId === socket.id);
                if (targetPlayer) {
                    targetPlayer.handCards[to.index - 1] = movedCard;
                }
                break;
        }
        
        // Проверяем, не опустела ли колода
        if (room.gameState.deck.length === 0 && room.gameState.bita.length > 0) {
            console.log('🔄 Колода пуста, перемешиваем биту');
            
            // Перемешиваем все карты из биты
            const reshuffledCards = shuffleArray([...room.gameState.bita]);
            
            // Очищаем биту и заполняем колоду
            room.gameState.bita = [];
            room.gameState.deck = reshuffledCards.map(card => {
                card.zone = 'deck';
                return card;
            });
            
            // Уведомляем о перемешивании
            io.to(roomCode).emit('deck-reshuffled');
        }
        
        // Сбрасываем состояние перемещения
        room.gameState.moveState = { active: false, from: null, playerId: null };
        
        // Отправляем обновленное состояние всем
        io.to(roomCode).emit('game-state-updated', {
            deck: room.gameState.deck.map(card => ({ id: card.id, image: card.image, zone: card.zone })),
            bita: room.gameState.bita.map(card => ({ id: card.id, image: card.image, zone: card.zone })),
            specialSlots: room.gameState.specialSlots,
            players: room.gameState.players.map(p => ({
                socketId: p.socketId,
                handCards: p.handCards.map(c => c ? { id: c.id, image: c.image } : null)
            }))
        });
    });

    // Отмена перемещения
    socket.on('cancel-card-move', ({ roomCode }) => {
        const room = lobbies[roomCode];
        if (!room || !room.gameState) return;
        
        room.gameState.moveState = { active: false, from: null, playerId: null };
        socket.emit('move-cancelled');
    });

    // ============= ЧАТ =============
    
    // Отправка сообщения в чат
    socket.on('chat-message', ({ roomCode, message }) => {
        console.log(`💬 Сообщение в чат комнаты ${roomCode} от ${socket.id}: ${message}`);
        
        const room = lobbies[roomCode];
        if (!room) return;
        
        // Находим отправителя
        const player = room.players.find(p => p.socketId === socket.id);
        if (!player) return;
        
        // Создаем объект сообщения
        const chatMessage = {
            id: `${Date.now()}-${Math.random()}`,
            playerId: socket.id,
            playerName: player.name,
            text: message,
            timestamp: Date.now()
        };
        
        // Сохраняем в истории
        if (!room.gameState) {
            room.gameState = { chatHistory: [] };
        }
        if (!room.gameState.chatHistory) {
            room.gameState.chatHistory = [];
        }
        room.gameState.chatHistory.push(chatMessage);
        
        // Ограничиваем историю
        if (room.gameState.chatHistory.length > 50) {
            room.gameState.chatHistory.shift();
        }
        
        // Отправляем всем в комнате
        io.to(roomCode).emit('new-chat-message', chatMessage);
    });
    
    // Запрос истории чата
    socket.on('get-chat-history', ({ roomCode }) => {
        console.log(`📜 Запрос истории чата для комнаты ${roomCode} от ${socket.id}`);
        
        const room = lobbies[roomCode];
        if (!room || !room.gameState) return;
        
        // Отправляем историю только запросившему
        if (room.gameState.chatHistory) {
            socket.emit('chat-history', room.gameState.chatHistory);
        }
    });

    // ============= КОНЕЦ ИГРОВЫХ СОБЫТИЙ =============

    // Отключение игрока
    socket.on('disconnect', () => {
        console.log('❌ Игрок отключился:', socket.id);
        
        let playerFound = false;
        
        for (const roomCode in lobbies) {
            const room = lobbies[roomCode];
            const playerIndex = room.players.findIndex(p => p.socketId === socket.id);
            
            if (playerIndex !== -1) {
                playerFound = true;
                const playerName = room.players[playerIndex].name;
                console.log(`👋 Игрок ${playerName} покидает комнату ${roomCode}`);
                
                room.players.splice(playerIndex, 1);
                
                // Если был gameState, удаляем игрока и оттуда
                if (room.gameState) {
                    const gamePlayerIndex = room.gameState.players.findIndex(p => p.socketId === socket.id);
                    if (gamePlayerIndex !== -1) {
                        room.gameState.players.splice(gamePlayerIndex, 1);
                    }
                }
                
                if (room.players.length > 0) {
                    io.to(roomCode).emit('player-left', {
                        players: room.players,
                        leftPlayerId: socket.id
                    });
                    console.log(`👥 В комнате ${roomCode} осталось ${room.players.length} игроков`);
                }
                
                if (room.players.length === 0) {
                    delete lobbies[roomCode];
                    console.log(`🗑️ Комната ${roomCode} удалена (пуста)`);
                }
                break;
            }
        }
        
        if (!playerFound) {
            console.log(`ℹ️ Игрок ${socket.id} не найден ни в одной комнате`);
        }
    });
    
    // Явный выход из комнаты
    socket.on('leave-room', ({ roomCode }) => {
        console.log(`🚪 Игрок ${socket.id} явно покидает комнату ${roomCode}`);
        
        const room = lobbies[roomCode];
        if (!room) {
            console.log(`ℹ️ Комната ${roomCode} не найдена при выходе`);
            socket.emit('left-room', { success: true });
            return;
        }
        
        const playerIndex = room.players.findIndex(p => p.socketId === socket.id);
        
        if (playerIndex !== -1) {
            const playerName = room.players[playerIndex].name;
            console.log(`👋 Игрок ${playerName} (${socket.id}) покидает комнату ${roomCode}`);
            
            room.players.splice(playerIndex, 1);
            
            // Удаляем из gameState
            if (room.gameState) {
                const gamePlayerIndex = room.gameState.players.findIndex(p => p.socketId === socket.id);
                if (gamePlayerIndex !== -1) {
                    room.gameState.players.splice(gamePlayerIndex, 1);
                }
            }
            
            socket.leave(roomCode);
            
            if (room.players.length === 0) {
                delete lobbies[roomCode];
                console.log(`🗑️ Комната ${roomCode} удалена (пуста после выхода)`);
            } else {
                io.to(roomCode).emit('player-left', {
                    players: room.players,
                    leftPlayerId: socket.id
                });
                console.log(`👥 В комнате ${roomCode} осталось ${room.players.length} игроков`);
            }
        }
        
        socket.emit('left-room', { success: true });
    });
});

// Проверка, все ли готовы
function checkAllReady(roomCode) {
    const room = lobbies[roomCode];
    if (!room || room.players.length < 2) return;

    const allReady = room.players.every(p => p.ready);
    
    if (allReady) {
        console.log(`🎯 Все готовы! Игра начинается в комнате ${roomCode} с ${room.players.length} игроками`);
        
        room.status = 'playing';
        
        // --- КОНФИГУРАЦИЯ ДЛЯ СЕРВЕРА (скопировано из gameConfig.js) ---
        
        // Роли для разного количества игроков
        const SERVER_CHARACTERS = {
            2: ['Ш', 'Б'],
            3: ['Ш', 'Р', 'Б'],
            4: ['Ш', 'Р', 'Б', 'Б'],
            5: ['Ш', 'П', 'Р', 'Б', 'Б'],
            6: ['Ш', 'П', 'Р', 'Б', 'Б', 'Б'],
            7: ['Ш', 'П', 'П', 'Р', 'Б', 'Б', 'Б'],
            8: ['Ш', 'П', 'П', 'Р', 'Р', 'Б', 'Б', 'Б']
        };
        
        // Список файлов персонажей (18 штук)
        const SERVER_CHARACTER_IMAGES = [
            '1.webp', '2.webp', '3.webp', '4.webp', '5.webp', '6.webp',
            '7.webp', '8.webp', '9.webp', '10.webp', '11.webp', '12.webp',
            '13.webp', '14.webp', '15.webp', '16.webp', '17.webp', '18.webp'
        ];
        
        // Добавки к имени (для ячейки 1-И)
        const SERVER_NAME_ADDONS = [
            { name: 'Хранитель', description: 'Может один раз за игру спасти любого игрока' },
            { name: 'Пророк', description: 'Видит на одну карту дальше в колоде' },
            { name: 'Торговец', description: 'Может обменяться картой с другим игроком' },
            { name: 'Странник', description: 'Может пропустить свой ход' },
            { name: 'Маг', description: 'Может посмотреть верхнюю карту черной колоды' },
            { name: 'Воин', description: 'Может забрать карту из биты вне очереди' }
        ];
        
        // --- ГЕНЕРАЦИЯ СОСТОЯНИЯ ---
        
        // 1. Получаем и перемешиваем РОЛИ
        let rolesArray;
        if (SERVER_CHARACTERS[room.players.length]) {
            rolesArray = SERVER_CHARACTERS[room.players.length];
        } else {
            console.warn(`Нет настроек для ${room.players.length} игроков, используем значения по умолчанию`);
            rolesArray = ['Ш', 'П', 'Р', 'Б', 'Б', 'Б', 'Б', 'Б'].slice(0, room.players.length);
        }
        
        const shuffledRoles = shuffleArray([...rolesArray]);
        console.log('Роли (сервер):', shuffledRoles);
        
        // 2. Перемешиваем ПЕРСОНАЖЕЙ
        const shuffledCharacters = shuffleArray([...SERVER_CHARACTER_IMAGES]);
        console.log('Персонажи (сервер):', shuffledCharacters.slice(0, room.players.length));
        
        // 3. Перемешиваем ДОБАВКИ К ИМЕНИ
        const shuffledNameAddons = shuffleArray([...SERVER_NAME_ADDONS]);
        
        // 4. Создаём массив игроков с серверными данными
        const serverPlayers = room.players.map((p, index) => ({
            ...p,
            position: index,
            handCards: [],
            handSize: 4,
            handRaised: false,
            role: shuffledRoles[index] || 'Б',
            characterImage: `images/characters/${shuffledCharacters[index % shuffledCharacters.length]}`,
            nameAddon: shuffledNameAddons[index % shuffledNameAddons.length] || null
        }));

        // 5. Создаём полное состояние игры на сервере
        const gameState = {
            players: serverPlayers,
            currentTurn: room.players[0]?.socketId || null,
            passingMode: false,
            
            // Основная колода - ВСЕ КАРТЫ перемешаны
            deck: shuffleArray([...Array.from({ length: 96 }, (_, i) => ({
                id: `main-${i + 1}-${Date.now()}-${Math.random()}`,
                number: i + 1,
                image: `images/main/${i + 1}.webp`,
                zone: 'deck'
            }))]),
            
            // Бита - пустая в начале
            bita: [],
            
            // Специальные ячейки (С) - пустой объект, будет заполняться динамически
            specialSlots: {},
            
            // Черные зоны
            blackBita: [],
            blackDeckIndex: 0,
            blackDeckCards: [],
            
            // Состояние перемещения карты
            moveState: {
                active: false,
                from: null,
                playerId: null
            },
            
            chatHistory: []
        };

        // Инициализируем специальные ячейки (все С на поле)
        // Вместо использования GridLayout, создаем слоты для всех возможных special ячеек
        // на основе известной структуры поля 11x13
        const specialPositions = [
            // Ряд 1: позиции 1,2,3,4,6,7,8,9 (колонки)
            [1,1], [1,2], [1,3], [1,4], [1,6], [1,7], [1,8], [1,9],
            // Ряд 2: те же позиции
            [2,1], [2,2], [2,3], [2,4], [2,6], [2,7], [2,8], [2,9],
            // Ряд 3: те же позиции
            [3,1], [3,2], [3,3], [3,4], [3,6], [3,7], [3,8], [3,9],
            // Ряд 5: позиции 1,2,8,9
            [5,1], [5,2], [5,8], [5,9],
            // Ряд 6: позиции 1,2,8,9
            [6,1], [6,2], [6,8], [6,9],
            // Ряд 7: позиции 1,2,8,9
            [7,1], [7,2], [7,8], [7,9],
            // Ряд 9: позиции 1,2,8,9
            [9,1], [9,2], [9,8], [9,9],
            // Ряд 10: позиции 1,2,8,9
            [10,1], [10,2], [10,8], [10,9],
            // Ряд 11: позиции 1,2,8,9
            [11,1], [11,2], [11,8], [11,9]
        ];

        specialPositions.forEach(([row, col]) => {
            const slotId = `special-${row}-${col}`;
            gameState.specialSlots[slotId] = null;
        });

        // Сохраняем состояние в лобби
        room.gameState = gameState;
        
        // Отправляем всем игрокам
        io.to(roomCode).emit('game-starting', {
            players: room.players,
            gameState: gameState
        });

        console.log('✅ Игровое состояние создано на сервере и отправлено клиентам.');
        console.log('👥 Распределение ролей:');
        serverPlayers.forEach(p => {
            console.log(`   ${p.name}: роль ${p.role}, персонаж ${p.characterImage.split('/').pop()}`);
        });
    }
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
    console.log(`📱 Доступен в локальной сети по адресу: http://${getLocalIp()}:${PORT}`);
    console.log(`📱 Доступен локально: http://localhost:${PORT}`);
});