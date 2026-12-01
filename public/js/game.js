// Состояние приложения
const App = {
    socket: null,
    currentScreen: 'login',
    playerName: '',
    roomCode: '',
    players: [],
    gameState: null,
    currentPlayer: null,
    chatInputVisible: false
};

let selectedCardSource = null; // Для хранения выбранной карты

// Подключение к серверу
function connectToServer() {
    if (App.socket && App.socket.connected) {
        return App.socket;
    }
    
    console.log('🔌 Подключаемся к серверу...');
    
    App.socket = io({
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 10000
    });
    
    App.socket.on('connect', () => {
        console.log('✅ Подключено к серверу, ID:', App.socket.id);
        updateConnectionStatus('connected');
        
        if (App.currentScreen === 'lobby' && App.roomCode) {
            console.log('🔄 Восстанавливаем комнату:', App.roomCode);
            App.socket.emit('get-room-state', App.roomCode);
        }
        
        if (App.currentScreen === 'lobby' && !App.roomCode) {
            showLoginScreen();
        }
    });
    
    App.socket.on('connect_error', (error) => {
        console.error('❌ Ошибка подключения:', error);
        updateConnectionStatus('disconnected');
        showError('Ошибка подключения к серверу');
    });
    
    App.socket.on('disconnect', (reason) => {
        console.log('❌ Отключились от сервера:', reason);
        updateConnectionStatus('disconnected');
        showMessage('Потеряно соединение с сервером. Переподключение...');
    });
    
    App.socket.on('reconnect', (attemptNumber) => {
        console.log('🔄 Переподключились после', attemptNumber, 'попыток');
        updateConnectionStatus('connected');
        showMessage('Соединение восстановлено!');
        
        if (App.currentScreen === 'lobby' && App.roomCode) {
            App.socket.emit('get-room-state', App.roomCode);
        }
    });
    
    App.socket.on('reconnect_error', (error) => {
        console.error('❌ Ошибка переподключения:', error);
        updateConnectionStatus('disconnected');
    });
    
    // Обработчики событий комнаты
    App.socket.on('room-created', handleRoomCreated);
    App.socket.on('room-joined', handleRoomJoined);
    App.socket.on('room-state', handleRoomState);
    App.socket.on('player-joined', handlePlayerJoined);
    App.socket.on('player-updated', handlePlayerUpdated);
    App.socket.on('player-left', handlePlayerLeft);
    App.socket.on('game-starting', handleGameStarting);
    App.socket.on('error', handleError);
    App.socket.on('left-room', (data) => {
        console.log('✅ Успешно покинули комнату:', data);
    });
    
    // Обработчики для синхронизации
    App.socket.on('black-deck-updated', handleBlackDeckUpdated);
    App.socket.on('hand-updated', handleHandUpdated);
    App.socket.on('turn-passed', handleTurnPassed);
    App.socket.on('life-updated', handleLifeUpdated);
    
    // Обработчик game-state-updated
    App.socket.on('game-state-updated', (data) => {
        console.log('🔄 Получено обновление состояния игры:', data);
        
        if (!App.gameState) return;
        
        // Обновляем колоду и биту
        if (data.deck) App.gameState.deck = data.deck;
        if (data.bita) App.gameState.bita = data.bita;
        if (data.specialSlots) App.gameState.specialSlots = data.specialSlots;
        
        // Обновляем карты игроков
        if (data.players) {
            data.players.forEach(updatedPlayer => {
                const player = App.gameState.players.find(p => p.socketId === updatedPlayer.socketId);
                if (player) {
                    // Сохраняем старый размер для сравнения
                    const oldCardCount = player.handCards ? player.handCards.filter(c => c).length : 0;
                    player.handCards = updatedPlayer.handCards;
                    
                    // Обновляем счетчик для этого игрока
                    updatePlayerCardCount(player.socketId);
                }
            });
        }
        
        // Обновляем отображение
        updateMainDeckDisplay();
        updatePersonalCards();
        
        // Снимаем выделение, если было
        clearSelectedCard();
    });

    // Обработчик перемешивания колоды
    App.socket.on('deck-reshuffled', () => {
        console.log('🔄 Колода перемешана из биты');
        showMessage('Колода перемешана!');
        updateMainDeckDisplay();
    });

    // Обработчики перемещения
    App.socket.on('move-started', (data) => {
        console.log('✅ Начато перемещение карты:', data);
    });

    App.socket.on('move-cancelled', () => {
        console.log('❌ Перемещение отменено');
        clearSelectedCard();
    });    

    // ===== ЧАТ =====
    App.socket.on('new-chat-message', handleNewChatMessage);
    App.socket.on('chat-history', handleChatHistory);
    
    return App.socket;
}

// Обработчики событий
function handleRoomCreated(data) {
    console.log('✅ Комната создана:', data);
    App.roomCode = data.roomCode;
    App.players = data.players;
    showLobbyScreen();
}

function handleRoomJoined(data) {
    console.log('✅ Присоединились к комнате:', data);
    App.roomCode = data.roomCode;
    App.players = data.players;
    showLobbyScreen();
}

function handleRoomState(data) {
    console.log('📊 Состояние комнаты:', data);
    App.players = data.players;
    updateLobbyUI();
}

function handlePlayerJoined(data) {
    console.log('👋 Игрок присоединился:', data);
    App.players = data.players;
    updateLobbyUI();
    showMessage(`👋 Новый игрок присоединился!`);
}

function handlePlayerUpdated(data) {
    console.log('🔄 Статус игроков:', data);
    App.players = data.players;
    updateLobbyUI();
}

function handlePlayerLeft(data) {
    console.log('👋 Игрок покинул:', data);
    App.players = data.players;
    updateLobbyUI();
    showMessage(`👋 Игрок покинул комнату`);
}

function handleGameStarting(data) {
    console.log('🎮 Игра начинается! Получены данные:', data);
    showMessage('Игра начинается!');
    
    App.players = data.players;
    
    if (data.gameState) {
        App.gameState = data.gameState;
        console.log('✅ Состояние игры получено от сервера:', App.gameState);
        
        App.currentPlayer = App.gameState.players.find(p => p.socketId === App.socket.id);
        
        // Заполняем черную колоду на клиенте
        App.gameState.blackDeckCards = shuffleArray([...GameConfig.BLACK_DECK_CARDS]);
    } else {
        console.warn('⚠️ Сервер не прислал gameState, генерируем на клиенте');
        App.gameState = createInitialGameState(App.players);
        App.currentPlayer = App.players.find(p => p.socketId === App.socket.id);
    }

    // Запрашиваем историю чата
    if (App.socket && App.roomCode) {
        App.socket.emit('get-chat-history', { roomCode: App.roomCode });
    }
    
    setTimeout(() => {
        showGameScreen();
    }, 2000);
}

function handleError(message) {
    console.error('❌ Ошибка:', message);
    showError(message);
    
    if (message === 'Комната не найдена') {
        if (App.currentScreen === 'lobby') {
            showLoginScreen();
        }
    }
}

// Обработчики игровых событий
function handleBlackDeckUpdated(data) {
    console.log('🔄 Получено обновление ЧК от сервера:', data);
    
    if (!App.gameState) return;
    
    App.gameState.blackBita = data.blackBita || [];
    App.gameState.blackDeckIndex = data.blackDeckIndex || 0;
    if (data.blackDeckCards) {
        App.gameState.blackDeckCards = data.blackDeckCards;
    }
    
    updateBlackBitaDisplay();
    updateBlackDeckDisplay();
}

function handleHandUpdated(data) {
    console.log('✋ Обновление руки:', data);
    if (!App.gameState) return;
    
    const player = App.gameState.players.find(p => p.socketId === data.playerId);
    if (player) {
        player.handRaised = data.handRaised;
        updateHandDisplay(player);
    }
}

function handleTurnPassed(data) {
    console.log('🔄 Передан ход:', data);
    if (!App.gameState) return;
    
    App.gameState.currentTurn = data.newTurn;
    App.gameState.passingMode = false;
    
    updateTurnDisplay();
    showMessage(`Ход передан игроку ${data.playerName}`);
}

function handleLifeUpdated(data) {
    console.log('❤️ Обновление жизней:', data);
    if (!App.gameState) return;
    
    const player = App.gameState.players.find(p => p.socketId === data.playerId);
    if (player) {
        player.handSize = data.lifeCount;
        updateLifeDisplay(player);
    }
}

// ===== ОБРАБОТЧИКИ ЧАТА =====

function handleNewChatMessage(message) {
    console.log('💬 Новое сообщение чата:', message);
    
    if (!App.gameState) return;
    
    if (!App.gameState.chatHistory) {
        App.gameState.chatHistory = [];
    }
    App.gameState.chatHistory.push(message);
    
    if (App.gameState.chatHistory.length > 50) {
        App.gameState.chatHistory.shift();
    }
    
    if (App.chatInputVisible) {
        updateChatMessages();
    } else {
        showChatNotification(message.playerName);
    }
}

function handleChatHistory(history) {
    console.log('📜 Получена история чата:', history);
    if (!App.gameState) return;
    
    App.gameState.chatHistory = history || [];
    
    if (App.chatInputVisible) {
        updateChatMessages();
    }
}

// Обновление статуса подключения
function updateConnectionStatus(status) {
    const statusEl = document.getElementById('connection-status');
    if (!statusEl) return;
    
    statusEl.className = 'connection-status ' + status;
    statusEl.textContent = status === 'connected' ? '🟢 Подключено' : '🔴 Отключено';
}

// Функции для работы с экранами
function showLoginScreen() {
    console.log('🏠 Переход на экран входа');
    
    if (App.chatInputVisible) {
        const chatCell = document.querySelector('.grid-cell.chat');
        if (chatCell) {
            hideChatInput(chatCell);
        }
    }
    
    if (App.roomCode && App.socket && App.socket.connected) {
        console.log('🚪 Отправляем сигнал о выходе из комнаты:', App.roomCode);
        App.socket.emit('leave-room', { roomCode: App.roomCode });
    }
    
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    App.currentScreen = 'login';
    
    App.roomCode = '';
    App.players = [];
    App.gameState = null;
    App.currentPlayer = null;
    
    document.getElementById('player-name').value = App.playerName || '';
    document.getElementById('room-code').value = '';
    
    console.log('🧹 Данные комнаты очищены');
    
    document.removeEventListener('click', handleDocumentClick);
}

function showLobbyScreen() {
    console.log('🏠 Переход в лобби комнаты:', App.roomCode);
    
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('lobby-screen').classList.remove('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    App.currentScreen = 'lobby';
    
    document.getElementById('room-code-display').textContent = App.roomCode;
    updateLobbyUI();
    
    document.removeEventListener('click', handleDocumentClick);
}

function showGameScreen() {
    console.log('🎮 Переход на игровой экран');
    
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    App.currentScreen = 'game';
    
    renderGameGrid();
    setupGameEventListeners();
    
    document.removeEventListener('click', handleDocumentClick);
}

// Обновление UI лобби
function updateLobbyUI() {
    const playersGrid = document.getElementById('players-grid');
    if (!playersGrid) return;
    
    playersGrid.innerHTML = '';
    
    if (!App.players || App.players.length === 0) {
        playersGrid.innerHTML = '<div class="no-players">Ожидание игроков...</div>';
        return;
    }
    
    console.log('👥 Обновление лобби, игроков:', App.players.length);
    
    App.players.forEach((player, index) => {
        const playerCard = document.createElement('div');
        playerCard.className = `player-card ${player.ready ? 'ready' : ''}`;
        playerCard.style.animationDelay = `${index * 0.1}s`;
        
        playerCard.innerHTML = `
            <div class="player-name">${escapeHtml(player.name)}</div>
            <div class="player-status">${player.ready ? '✓ Готов' : '⏳ Ожидание'}</div>
            ${index === 0 ? '<div class="player-host">👑 Хозяин</div>' : ''}
        `;
        
        playersGrid.appendChild(playerCard);
    });
    
    const readyButton = document.getElementById('ready-button');
    if (readyButton && App.socket) {
        const currentPlayer = App.players.find(p => p.socketId === App.socket.id);
        if (currentPlayer) {
            readyButton.textContent = currentPlayer.ready ? 'Не готов' : 'Готов';
            readyButton.classList.toggle('ready', currentPlayer.ready);
        }
    }
}

// Защита от XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Вспомогательные функции
function showError(message) {
    const errorEl = document.getElementById('error-message');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
        console.log('🔊 Ошибка:', message);
        setTimeout(() => {
            errorEl.classList.add('hidden');
        }, 5000);
    } else {
        alert(message);
    }
}

function showMessage(message) {
    const msgEl = document.getElementById('game-message');
    if (msgEl) {
        msgEl.textContent = message;
        msgEl.classList.remove('hidden');
        setTimeout(() => {
            msgEl.classList.add('hidden');
        }, 3000);
    }
}

// Отрисовка игрового поля
function renderGameGrid() {
    const topGrid = document.getElementById('top-grid');
    const bottomGrid = document.getElementById('bottom-grid');
    
    if (!topGrid || !bottomGrid) return;
    
    topGrid.innerHTML = '';
    bottomGrid.innerHTML = '';
    
    // Отрисовка верхней части (ряды 0-12)
    for (let row = 0; row < 13; row++) {
        for (let col = 0; col < 11; col++) {
            const cell = createTopGridCell(row, col);
            topGrid.appendChild(cell);
        }
    }
    
    // Отрисовка нижней части (ряды 13-14)
    for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 11; col++) {
            const cell = createBottomGridCell(row, col);
            bottomGrid.appendChild(cell);
        }
    }
    
    styleEmptyRows();
    
    if (App.gameState) {
        updateAllDisplays();
    }

    setTimeout(() => {
        setupGameEventListeners();
    }, 100);
}

// Создание ячейки верхней сетки
function createTopGridCell(row, col) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell';
    cell.dataset.row = row;
    cell.dataset.col = col;
    
    const cellConfig = GridLayout.top[row][col];
    
    switch(cellConfig.type) {
        case 'playerHandStatus':
            cell.classList.add('player-area', 'player-hand-status');
            cell.dataset.player = cellConfig.player;
            updateHandStatusCell(cell, cellConfig.player);
            break;
            
        case 'playerName':
            cell.classList.add('player-area', 'player-name-cell');
            cell.dataset.player = cellConfig.player;
            updateNameCell(cell, cellConfig.player);
            break;
            
        case 'playerChar':
            cell.classList.add('player-area', 'player-char-cell');
            cell.dataset.player = cellConfig.player;
            updateCharCell(cell, cellConfig.player);
            break;
            
        case 'special':
            cell.classList.add('special');
            cell.textContent = 'С';
            cell.dataset.row = row;
            cell.dataset.col = col;
            cell.dataset.specialIndex = `${row}-${col}`;
            break;
            
        case 'bita':
            cell.classList.add('bita');
            cell.textContent = 'Б';
            cell.dataset.zone = 'bita';
            break;
            
        case 'deck':
            cell.classList.add('deck');
            cell.textContent = 'К';
            cell.dataset.zone = 'deck';
            break;
            
        case 'blackDeck':
            cell.classList.add('black-deck');
            cell.dataset.zone = 'blackDeck';
            updateBlackDeckCell(cell);
            break;
            
        case 'blackBita':
            cell.classList.add('black-bita');
            cell.dataset.zone = 'blackBita';
            cell.dataset.bitaIndex = col - 6;
            updateBlackBitaCell(cell);
            break;
            
        case 'empty':
            cell.style.background = 'rgba(0,0,0,0.3)';
            if (row === 4 || row === 8) {
                cell.classList.add('empty-row');
            }
            break;
    }
    
    return cell;
}

// Создание ячейки нижней сетки
function createBottomGridCell(row, col) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell personal';
    cell.dataset.personalRow = row;
    cell.dataset.personalCol = col;
    
    const cellConfig = GridLayout.bottom[row][col];
    
    switch(cellConfig.type) {
        case 'personalCard':
            cell.classList.add('personal-card-slot');
            cell.textContent = `К${cellConfig.index}`;
            cell.dataset.cardIndex = cellConfig.index;
            cell.dataset.zone = 'hand';
            break;
            
        case 'personalSlot':
            cell.classList.add('personal-slot');
            if (cellConfig.index === 0) {
                cell.textContent = '❤️';
                cell.dataset.slotType = 'life';
                cell.dataset.lifeValue = 4;
                cell.addEventListener('click', showLifeMenu);
                cell.title = 'Изменить количество жизней';
            } else {
                cell.textContent = '';
                cell.dataset.slotType = 'empty';
                cell.style.background = 'rgba(255, 255, 255, 0.05)';
                cell.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }
            break;
            
        case 'chat':
            cell.classList.add('chat', 'chat-icon');
            cell.textContent = '💬';
            cell.dataset.tooltip = 'Нажмите для чата';
            cell.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleChatInput();
            });
            break;
            
        case 'personalChar':
            cell.classList.add('personal-char');
            updatePersonalRoleCell(cell);
            break;
            
        case 'personalHandFlag':
            cell.classList.add('personal-flag');
            cell.textContent = '✋';
            cell.style.background = 'rgba(255,255,0,0.2)';
            cell.dataset.handRaised = 'false';
            cell.addEventListener('click', toggleHandRaised);
            cell.title = 'Поднять/опустить руку';
            break;
            
        case 'personalTurnButton':
            cell.classList.add('personal-turn');
            cell.innerHTML = '<button class="turn-button">Х</button>';
            cell.querySelector('button').addEventListener('click', enterTurnPassingMode);
            cell.title = 'Передать ход';
            break;
    }
    
    return cell;
}

// Обновление ячейки с ролью в инвентаре
function updatePersonalRoleCell(cell) {
    if (!App.gameState || !App.currentPlayer) return;
    
    const player = App.gameState.players.find(p => p.socketId === App.socket.id);
    if (!player) return;
    
    const role = player.role;
    const roleInfo = GameConfig.ROLE_DESCRIPTIONS[role] || { name: 'Неизвестно', description: '' };
    
    const roleImages = {
        'Ш': 'sherif.webp',
        'П': 'helper.webp',
        'Р': 'renegat.webp',
        'Б': 'bandit.webp'
    };
    
    if (roleImages[role]) {
        cell.style.backgroundImage = `url('images/rols/${roleImages[role]}')`;
        cell.style.backgroundSize = 'cover';
        cell.style.backgroundPosition = 'center';
        cell.style.backgroundRepeat = 'no-repeat';
        cell.textContent = '';
    } else {
        cell.textContent = role;
    }
    
    cell.dataset.role = role;
    cell.title = `${roleInfo.name}: ${roleInfo.description}`;
    
    cell.addEventListener('click', (e) => {
        e.stopPropagation();
        showRoleDescription(cell, roleInfo.name, roleInfo.description);
    });
}

// Показ описания роли
function showRoleDescription(cell, name, description) {
    const oldDescription = document.querySelector('.role-description');
    if (oldDescription) {
        oldDescription.remove();
    }
    
    const descriptionEl = document.createElement('div');
    descriptionEl.className = 'role-description';
    descriptionEl.innerHTML = `<strong>${name}</strong><br>${description}`;
    
    const rect = cell.getBoundingClientRect();
    const gameTable = document.querySelector('.game-table');
    const tableRect = gameTable.getBoundingClientRect();
    
    descriptionEl.style.position = 'absolute';
    descriptionEl.style.left = `${rect.left - tableRect.left + rect.width/2}px`;
    descriptionEl.style.top = `${rect.top - tableRect.top - 60}px`;
    descriptionEl.style.transform = 'translateX(-50%)';
    
    gameTable.appendChild(descriptionEl);
    
    const closeHandler = (event) => {
        if (!descriptionEl.contains(event.target) && !event.target.closest('.personal-char')) {
            descriptionEl.remove();
            document.removeEventListener('click', closeHandler);
        }
    };
    
    setTimeout(() => {
        document.addEventListener('click', closeHandler);
    }, 0);
}

// Обновление содержимого ячеек
function updateHandStatusCell(cell, playerIndex) {
    if (!App.gameState || !App.players[playerIndex]) return;
    
    const player = App.gameState.players[playerIndex];
    cell.textContent = player.handSize || 4;
    
    if (player.handRaised) {
        cell.classList.add('hand-raised');
    } else {
        cell.classList.remove('hand-raised');
    }
}

// Обновление ячейки с именем
function updateNameCell(cell, playerIndex) {
    if (!App.players[playerIndex]) return;
    
    const player = App.players[playerIndex];
    const gamePlayer = App.gameState?.players[playerIndex];
    
    let name = player.name;
    if (name.length > 5) {
        name = name.substring(0, 5);
    }
    
    const isSheriff = gamePlayer?.role === 'Ш';
    
    let cardCount = 0;
    if (gamePlayer && gamePlayer.handCards) {
        cardCount = gamePlayer.handCards.filter(card => card !== undefined && card !== null).length;
    }
    
    cell.textContent = `${name} ${isSheriff ? '👑' : ''} ${cardCount}`;
    cell.dataset.cardCount = cardCount;
    cell.title = player.name;
}

// Обновление ячейки с персонажем
function updateCharCell(cell, playerIndex) {
    if (!App.gameState || !App.gameState.players[playerIndex]) return;
    
    const player = App.gameState.players[playerIndex];
    
    if (player.characterImage) {
        cell.style.backgroundImage = `url('${player.characterImage}')`;
        cell.style.backgroundSize = 'cover';
        cell.style.backgroundPosition = 'center';
        cell.style.backgroundRepeat = 'no-repeat';
        cell.textContent = '';
        
        const fileName = player.characterImage.split('/').pop();
        const characterData = GameConfig.CHARACTER_IMAGES[fileName] || { name: 'Неизвестный', description: 'Нет описания' };
        
        cell.dataset.characterName = characterData.name;
        cell.dataset.characterDescription = characterData.description;
        
        cell.addEventListener('click', (e) => {
            e.stopPropagation();
            showCharacterDescription(cell, characterData.name, characterData.description);
        });
    } else {
        cell.textContent = `${playerIndex + 1}-П`;
    }
}

// ИСПРАВЛЕННАЯ функция показа описания персонажа с проверкой границ
function showCharacterDescription(cell, name, description) {
    const oldDescription = document.querySelector('.character-description');
    if (oldDescription) {
        oldDescription.remove();
    }
    
    const descriptionEl = document.createElement('div');
    descriptionEl.className = 'character-description';
    descriptionEl.innerHTML = `<strong>${name}</strong><br>${description}`;
    
    const rect = cell.getBoundingClientRect();
    const gameTable = document.querySelector('.game-table');
    const tableRect = gameTable.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    
    // Ширина описания
    const descriptionWidth = 250;
    
    // Рассчитываем позицию по горизонтали
    let leftPos = rect.left - tableRect.left + (rect.width / 2) - (descriptionWidth / 2);
    
    // Проверяем, не выходит ли описание за правый край
    const descriptionRightPos = leftPos + descriptionWidth;
    if (descriptionRightPos > viewportWidth - 20) {
        leftPos = rect.right - tableRect.left - descriptionWidth;
    }
    
    // Проверяем, не выходит ли описание за левый край
    if (leftPos < 10) {
        leftPos = 10;
    }
    
    // Рассчитываем позицию по вертикали
    let topPos = rect.top - tableRect.top - 60;
    
    // Проверяем, не выходит ли описание за верхний край
    if (topPos < 10) {
        topPos = rect.bottom - tableRect.top + 10;
    }
    
    descriptionEl.style.position = 'absolute';
    descriptionEl.style.left = leftPos + 'px';
    descriptionEl.style.top = topPos + 'px';
    descriptionEl.style.width = descriptionWidth + 'px';
    
    gameTable.appendChild(descriptionEl);
    
    const closeHandler = (event) => {
        if (!descriptionEl.contains(event.target) && !event.target.closest('.player-char-cell')) {
            descriptionEl.remove();
            document.removeEventListener('click', closeHandler);
        }
    };
    
    setTimeout(() => {
        document.addEventListener('click', closeHandler);
    }, 0);
}

// Обновление черных зон
function updateBlackDeckCell(cell) {
    if (!App.gameState) return;
    
    const cardsLeft = App.gameState.blackDeckCards.length - App.gameState.blackDeckIndex;
    
    if (cardsLeft > 0) {
        cell.style.background = '#2d2d2d';
        cell.classList.add('has-card');
        
        let badge = cell.querySelector('.card-count-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'card-count-badge';
            cell.appendChild(badge);
        }
        badge.textContent = cardsLeft;
    } else {
        cell.style.background = 'rgba(0,0,0,0.5)';
        cell.classList.remove('has-card');
        const badge = cell.querySelector('.card-count-badge');
        if (badge) badge.remove();
    }
}

function updateBlackBitaCell(cell) {
    if (!App.gameState || !App.gameState.blackBita || App.gameState.blackBita.length === 0) {
        cell.innerHTML = '';
        cell.style.background = 'rgba(0,0,0,0.3)';
        cell.style.backgroundImage = '';
        cell.classList.remove('has-card', 'card-filled');
        cell.removeEventListener('click', handleBlackBitaClick);
        cell.style.cursor = 'default';
        return;
    }
    
    const bitaIndex = parseInt(cell.dataset.bitaIndex || 0);
    if (bitaIndex === 0) {
        const lastCard = App.gameState.blackBita[App.gameState.blackBita.length - 1];
        
        cell.style.backgroundImage = `url('${lastCard.image}')`;
        cell.style.backgroundSize = 'cover';
        cell.style.backgroundPosition = 'center';
        cell.style.backgroundRepeat = 'no-repeat';
        
        cell.classList.add('has-card', 'card-filled');
        cell.dataset.cardImage = lastCard.image;
        cell.dataset.cardIndex = lastCard.index;
        
        cell.addEventListener('click', handleBlackBitaClick);
        cell.style.cursor = 'pointer';
    } else {
        cell.style.background = 'rgba(0,0,0,0.3)';
        cell.style.cursor = 'default';
    }
}

function handleBlackBitaClick(event) {
    const cell = event.currentTarget;
    const cardImage = cell.dataset.cardImage;
    
    if (!cardImage) return;
    
    const fileName = cardImage.split('/').pop();
    const description = GameConfig.BLACK_CARD_DESCRIPTIONS[fileName] || 'Нет описания';
    
    showCardDescription(cell, description);
    event.stopPropagation();
}

function showCardDescription(cell, text) {
    const oldDescription = document.querySelector('.card-description');
    if (oldDescription) {
        oldDescription.remove();
    }
    
    const descriptionEl = document.createElement('div');
    descriptionEl.className = 'card-description';
    descriptionEl.textContent = text;
    descriptionEl.dataset.type = 'card-description';
    
    const rect = cell.getBoundingClientRect();
    const gameTable = document.querySelector('.game-table');
    const tableRect = gameTable.getBoundingClientRect();
    
    descriptionEl.style.position = 'absolute';
    descriptionEl.style.left = `${rect.left - tableRect.left + rect.width/2}px`;
    descriptionEl.style.top = `${rect.top - tableRect.top - 40}px`;
    descriptionEl.style.transform = 'translateX(-50%)';
    
    gameTable.appendChild(descriptionEl);
    
    setupDescriptionCloseHandler();
}

function setupDescriptionCloseHandler() {
    document.removeEventListener('click', handleDocumentClick);
    document.addEventListener('click', handleDocumentClick);
}

function handleDocumentClick(event) {
    const description = document.querySelector('.card-description');
    if (!description) return;
    
    if (!description.contains(event.target) && !event.target.closest('.grid-cell.black-bita.has-card')) {
        description.remove();
        document.removeEventListener('click', handleDocumentClick);
    }
}

// Функция для показа следующей карты в ЧБ
function showNextBlackDeckCard() {
    if (!App.gameState) return;
    
    if (App.gameState.blackDeckIndex >= App.gameState.blackDeckCards.length) {
        console.log('🔄 ЧК пуста, возвращаем карты из ЧБ обратно');
        
        const allCards = App.gameState.blackBita.map(card => card.image);
        
        for (let i = allCards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allCards[i], allCards[j]] = [allCards[j], allCards[i]];
        }
        
        App.gameState.blackDeckCards = allCards;
        App.gameState.blackDeckIndex = 0;
        App.gameState.blackBita = [];
    } else {
        const blackDeckCards = App.gameState.blackDeckCards;
        const currentIndex = App.gameState.blackDeckIndex;
        
        const cardImage = blackDeckCards[currentIndex];
        const newCard = {
            image: cardImage,
            index: currentIndex,
            id: `black-card-${currentIndex}-${Date.now()}`
        };
        
        if (!App.gameState.blackBita) {
            App.gameState.blackBita = [];
        }
        
        App.gameState.blackBita.push(newCard);
        App.gameState.blackDeckIndex = currentIndex + 1;
    }
    
    if (App.socket && App.roomCode) {
        App.socket.emit('black-deck-click', {
            roomCode: App.roomCode,
            blackBita: App.gameState.blackBita,
            blackDeckIndex: App.gameState.blackDeckIndex,
            blackDeckCards: App.gameState.blackDeckCards
        });
    }
    
    updateBlackBitaDisplay();
    updateBlackDeckDisplay();
}

// Функция для перемешивания черной колоды
function shuffleBlackDeck() {
    if (!App.gameState) return;
    
    const shuffled = [...App.gameState.blackDeckCards];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    App.gameState.blackDeckCards = shuffled;
    App.gameState.blackDeckIndex = 0;
    
    console.log('🔄 Черная колода перемешана');
}

// Обновление отображения
function updateBlackBitaDisplay() {
    const blackBitaCells = document.querySelectorAll('.grid-cell.black-bita');
    blackBitaCells.forEach(cell => updateBlackBitaCell(cell));
}

function updateBlackDeckDisplay() {
    const blackDeckCells = document.querySelectorAll('.grid-cell.black-deck');
    blackDeckCells.forEach(cell => updateBlackDeckCell(cell));
}

// Обновление всего отображения
function updateAllDisplays() {
    for (let row = 0; row < 13; row++) {
        for (let col = 0; col < 11; col++) {
            const cell = document.querySelector(`.grid-cell[data-row="${row}"][data-col="${col}"]`);
            if (!cell) continue;
            
            const cellConfig = GridLayout.top[row][col];
            
            switch(cellConfig.type) {
                case 'playerHandStatus':
                    updateHandStatusCell(cell, cellConfig.player);
                    break;
                case 'playerName':
                    updateNameCell(cell, cellConfig.player);
                    break;
                case 'playerChar':
                    updateCharCell(cell, cellConfig.player);
                    break;
                case 'blackDeck':
                    updateBlackDeckCell(cell);
                    break;
                case 'blackBita':
                    updateBlackBitaCell(cell);
                    break;
            }
        }
    }
    
    updateMainDeckDisplay();
    updatePersonalCards();
    updatePersonalRoleCell(document.querySelector('.personal-char'));
    updateTurnDisplay();
}

// Функция для обработки клика по ячейке с картой
function handleCardCellClick(event) {
    const cell = event.currentTarget;
    console.log('Клик по ячейке:', cell.classList, cell.dataset);

    if (!App.gameState) return;
    
    const isMyTurn = App.gameState.currentTurn === App.socket.id;
    if (!isMyTurn) {
        showMessage('Сейчас не ваш ход');
        return;
    }
    
    const cellData = getCellData(cell);
    
    if (!cellData) return;
    
    if (!selectedCardSource) {
        if (!cellHasCard(cellData)) {
            showMessage('В этой ячейке нет карты');
            return;
        }
        
        selectedCardSource = cellData;
        cell.classList.add('selected-card');
        showMessage('Теперь выберите, куда переместить карту');
        
        App.socket.emit('start-card-move', {
            roomCode: App.roomCode,
            from: cellData
        });
        
        return;
    }
    
    if (selectedCardSource) {
        if (isSameCell(selectedCardSource, cellData)) {
            cancelCardMove();
            return;
        }
        
        if (!canPlaceCard(cellData)) {
            showMessage('Нельзя положить карту в эту ячейку');
            return;
        }
        
        App.socket.emit('complete-card-move', {
            roomCode: App.roomCode,
            to: cellData
        });
        
        clearSelectedCard();
    }
}

// Получить данные ячейки
function getCellData(cell) {
    if (cell.classList.contains('deck')) {
        return { zone: 'deck' };
    }
    
    if (cell.classList.contains('bita')) {
        return { zone: 'bita' };
    }
    
    if (cell.classList.contains('special')) {
        return { 
            zone: 'special',
            row: cell.dataset.row,
            col: cell.dataset.col
        };
    }
    
    if (cell.classList.contains('personal-card-slot')) {
        return {
            zone: 'hand',
            index: parseInt(cell.dataset.cardIndex)
        };
    }
    
    return null;
}

// ИСПРАВЛЕННАЯ проверка наличия карты в ячейке
function cellHasCard(cellData) {
    if (!App.gameState) return false;
    
    switch (cellData.zone) {
        case 'deck':
            return App.gameState.deck && App.gameState.deck.length > 0;
        case 'bita':
            return App.gameState.bita && App.gameState.bita.length > 0;
        case 'special':
            const slotId = `special-${cellData.row}-${cellData.col}`;
            return App.gameState.specialSlots && App.gameState.specialSlots[slotId] !== null && App.gameState.specialSlots[slotId] !== undefined;
        case 'hand':
            const player = App.gameState.players.find(p => p.socketId === App.socket.id);
            return player && player.handCards[cellData.index - 1] !== undefined && player.handCards[cellData.index - 1] !== null;
        default:
            return false;
    }
}

// Проверка возможности помещения карты
function canPlaceCard(cellData) {
    if (!App.gameState) return false;
    
    switch (cellData.zone) {
        case 'deck':
            return true;
        case 'bita':
            return true;
        case 'special':
            const slotId = `special-${cellData.row}-${cellData.col}`;
            return !App.gameState.specialSlots[slotId];
        case 'hand':
            const player = App.gameState.players.find(p => p.socketId === App.socket.id);
            return player && !player.handCards[cellData.index - 1];
        default:
            return false;
    }
}

// Проверка, одинаковые ли ячейки
function isSameCell(cell1, cell2) {
    return cell1.zone === cell2.zone &&
           cell1.row === cell2.row &&
           cell1.col === cell2.col &&
           cell1.index === cell2.index;
}

// Отмена перемещения
function cancelCardMove() {
    if (selectedCardSource) {
        const selectedCell = findCellByData(selectedCardSource);
        if (selectedCell) {
            selectedCell.classList.remove('selected-card');
        }
        
        selectedCardSource = null;
        showMessage('Перемещение отменено');
        
        if (App.socket && App.roomCode) {
            App.socket.emit('cancel-card-move', { roomCode: App.roomCode });
        }
    }
}

// Найти ячейку по данным
function findCellByData(cellData) {
    switch (cellData.zone) {
        case 'deck':
            return document.querySelector('.grid-cell.deck');
        case 'bita':
            return document.querySelector('.grid-cell.bita');
        case 'special':
            return document.querySelector(`.grid-cell[data-row="${cellData.row}"][data-col="${cellData.col}"]`);
        case 'hand':
            return document.querySelector(`.personal-card-slot[data-card-index="${cellData.index}"]`);
        default:
            return null;
    }
}

// Очистить выделение
function clearSelectedCard() {
    if (selectedCardSource) {
        const selectedCell = findCellByData(selectedCardSource);
        if (selectedCell) {
            selectedCell.classList.remove('selected-card');
        }
        selectedCardSource = null;
    }
}

// Обновить отображение основной колоды
function updateMainDeckDisplay() {
    if (!App.gameState) return;
    
    const deckCell = document.querySelector('.grid-cell.deck');
    const bitaCell = document.querySelector('.grid-cell.bita');
    
    if (deckCell) {
        const cardsLeft = App.gameState.deck ? App.gameState.deck.length : 0;
        deckCell.innerHTML = '';
        deckCell.textContent = 'К';
        
        if (cardsLeft > 0) {
            deckCell.classList.add('has-card');
            
            let badge = deckCell.querySelector('.card-count-badge');
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'card-count-badge';
                deckCell.appendChild(badge);
            }
            badge.textContent = cardsLeft;
        } else {
            deckCell.classList.remove('has-card');
            const badge = deckCell.querySelector('.card-count-badge');
            if (badge) badge.remove();
        }
    }
    
    if (bitaCell) {
        const cardsInBita = App.gameState.bita ? App.gameState.bita.length : 0;
        
        if (cardsInBita > 0) {
            const lastCard = App.gameState.bita[App.gameState.bita.length - 1];
            bitaCell.style.backgroundImage = `url('${lastCard.image}')`;
            bitaCell.style.backgroundSize = 'cover';
            bitaCell.style.backgroundPosition = 'center';
            bitaCell.classList.add('has-card', 'card-filled');
            bitaCell.textContent = '';
            
            let badge = bitaCell.querySelector('.card-count-badge');
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'card-count-badge';
                bitaCell.appendChild(badge);
            }
            badge.textContent = cardsInBita;
        } else {
            bitaCell.style.backgroundImage = '';
            bitaCell.classList.remove('has-card', 'card-filled');
            bitaCell.textContent = 'Б';
            const badge = bitaCell.querySelector('.card-count-badge');
            if (badge) badge.remove();
        }
    }
    
    document.querySelectorAll('.grid-cell.special').forEach(cell => {
        const row = cell.dataset.row;
        const col = cell.dataset.col;
        const slotId = `special-${row}-${col}`;
        const card = App.gameState.specialSlots ? App.gameState.specialSlots[slotId] : null;
        
        if (card) {
            cell.style.backgroundImage = `url('${card.image}')`;
            cell.style.backgroundSize = 'cover';
            cell.style.backgroundPosition = 'center';
            cell.classList.add('has-card', 'card-filled');
            cell.textContent = '';
        } else {
            cell.style.backgroundImage = '';
            cell.classList.remove('has-card', 'card-filled');
            cell.textContent = 'С';
        }
    });
}

// Обновление персональных карт
function updatePersonalCards() {
    if (!App.gameState || !App.currentPlayer) return;
    
    const player = App.gameState.players.find(p => p.socketId === App.socket.id);
    if (!player) return;
    
    for (let i = 1; i <= 14; i++) {
        const cell = document.querySelector(`.personal-card-slot[data-card-index="${i}"]`);
        if (!cell) continue;
        
        const card = player.handCards[i - 1];
        
        if (card) {
            cell.style.backgroundImage = `url('${card.image}')`;
            cell.style.backgroundSize = 'cover';
            cell.style.backgroundPosition = 'center';
            cell.classList.add('filled', 'has-card', 'card-filled');
            cell.textContent = '';
            cell.dataset.cardImage = card.image;
        } else {
            cell.style.backgroundImage = '';
            cell.classList.remove('filled', 'has-card', 'card-filled');
            cell.textContent = `К${i}`;
            cell.dataset.cardImage = '';
        }
    }
    
    // Обновляем счетчик текущего игрока
    updatePlayerCardCount(player.socketId);
}

function updateTurnDisplay() {
    if (!App.gameState || !App.gameState.currentTurn) return;
    
    document.querySelectorAll('.player-name-cell').forEach(cell => {
        cell.classList.remove('current-turn');
    });
    
    const currentPlayer = App.gameState.players.find(p => p.socketId === App.gameState.currentTurn);
    if (currentPlayer) {
        const cells = document.querySelectorAll(`.player-name-cell[data-player="${currentPlayer.position}"]`);
        cells.forEach(cell => cell.classList.add('current-turn'));
    }
    
    const turnButton = document.querySelector('.personal-turn button');
    if (turnButton) {
        const isMyTurn = App.gameState.currentTurn === App.socket.id;
        turnButton.disabled = !isMyTurn;
        turnButton.classList.toggle('active', App.gameState.passingMode);
    }
}

function updateHandDisplay(player) {
    const cells = document.querySelectorAll(`.player-hand-status[data-player="${player.position}"]`);
    cells.forEach(cell => {
        if (player.handRaised) {
            cell.classList.add('hand-raised');
        } else {
            cell.classList.remove('hand-raised');
        }
    });
}

function updateLifeDisplay(player) {
    const cells = document.querySelectorAll(`.player-hand-status[data-player="${player.position}"]`);
    cells.forEach(cell => {
        cell.textContent = player.handSize;
    });
}

// НОВАЯ функция обновления счетчика карт на руке игрока
function updatePlayerCardCount(playerId) {
    if (!App.gameState) return;
    
    const player = App.gameState.players.find(p => p.socketId === playerId);
    if (!player) return;
    
    const cardCount = player.handCards.filter(card => card !== undefined && card !== null).length;
    
    const playerIndex = player.position;
    const nameCell = document.querySelector(`.player-name-cell[data-player="${playerIndex}"]`);
    
    if (nameCell) {
        let baseName = player.name;
        if (baseName.length > 5) {
            baseName = baseName.substring(0, 5);
        }
        
        const isSheriff = player.role === 'Ш';
        const sheriffIcon = isSheriff ? ' 👑' : '';
        
        nameCell.textContent = `${baseName}${sheriffIcon} ${cardCount}`;
        nameCell.dataset.cardCount = cardCount;
    }
    
    return cardCount;
}

// Обработчики действий игрока
function toggleHandRaised(event) {
    if (!App.gameState || !App.currentPlayer) return;
    
    const cell = event.currentTarget;
    const newState = cell.dataset.handRaised === 'false';
    
    cell.dataset.handRaised = newState;
    cell.style.background = newState ? 'rgba(255,255,0,0.5)' : 'rgba(255,255,0,0.2)';
    
    const player = App.gameState.players.find(p => p.socketId === App.socket.id);
    if (player) {
        player.handRaised = newState;
        
        if (App.socket && App.roomCode) {
            App.socket.emit('hand-toggle', {
                roomCode: App.roomCode,
                handRaised: newState
            });
        }
        
        updateAllDisplays();
    }
}

function enterTurnPassingMode() {
    if (!App.gameState || App.gameState.currentTurn !== App.socket.id) {
        showMessage('Сейчас не ваш ход');
        return;
    }
    
    App.gameState.passingMode = !App.gameState.passingMode;
    
    const turnButton = document.querySelector('.personal-turn button');
    turnButton.classList.toggle('active', App.gameState.passingMode);
    
    if (App.gameState.passingMode) {
        showMessage('Нажмите на имя игрока, кому передать ход');
    }
}

function passTurn(targetPlayerId) {
    if (!App.gameState || !App.gameState.passingMode) return;
    
    const targetPlayer = App.gameState.players.find(p => p.socketId === targetPlayerId);
    if (!targetPlayer || targetPlayerId === App.socket.id) {
        showMessage('Нельзя передать ход самому себе');
        return;
    }
    
    if (App.socket && App.roomCode) {
        App.socket.emit('pass-turn', {
            roomCode: App.roomCode,
            fromPlayer: App.socket.id,
            toPlayer: targetPlayerId
        });
    }
    
    App.gameState.passingMode = false;
    document.querySelector('.personal-turn button').classList.remove('active');
}

// ===== ФУНКЦИИ ЧАТА =====

function sendChatMessage(text) {
    if (!text.trim() || !App.socket || !App.roomCode) return;
    
    App.socket.emit('chat-message', {
        roomCode: App.roomCode,
        message: text.trim()
    });
}

function toggleChatInput() {
    const chatCell = document.querySelector('.grid-cell.chat');
    if (!chatCell) return;
    
    if (App.chatInputVisible) {
        hideChatInput(chatCell);
    } else {
        showChatInput(chatCell);
    }
}

function showChatInput(chatCell) {
    const oldContainer = document.querySelector('.chat-container');
    if (oldContainer) {
        oldContainer.remove();
    }
    
    const chatContainer = document.createElement('div');
    chatContainer.className = 'chat-container';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'chat-close-btn';
    closeBtn.innerHTML = '✕';
    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        hideChatInput(chatCell);
    });
    
    const messagesDiv = document.createElement('div');
    messagesDiv.className = 'chat-messages';
    
    if (App.gameState && App.gameState.chatHistory) {
        App.gameState.chatHistory.forEach(msg => {
            const msgEl = document.createElement('div');
            msgEl.className = `chat-message ${msg.playerId === App.socket.id ? 'own' : ''}`;
            msgEl.innerHTML = `<span class="chat-sender">${escapeHtml(msg.playerName)}:</span> <span class="chat-text">${escapeHtml(msg.text)}</span>`;
            messagesDiv.appendChild(msgEl);
        });
    }
    
    const inputContainer = document.createElement('div');
    inputContainer.className = 'chat-input-container';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'chat-input';
    input.placeholder = 'Введите сообщение...';
    input.maxLength = 200;
    
    const sendBtn = document.createElement('button');
    sendBtn.className = 'chat-send-btn';
    sendBtn.textContent = '➤';
    
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (input.value.trim()) {
                sendChatMessage(input.value);
                input.value = '';
                
                setTimeout(() => {
                    messagesDiv.scrollTop = messagesDiv.scrollHeight;
                }, 50);
            }
        }
    });
    
    sendBtn.addEventListener('click', () => {
        if (input.value.trim()) {
            sendChatMessage(input.value);
            input.value = '';
            
            setTimeout(() => {
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
            }, 50);
        }
    });
    
    inputContainer.appendChild(input);
    inputContainer.appendChild(sendBtn);
    
    chatContainer.appendChild(closeBtn);
    chatContainer.appendChild(messagesDiv);
    chatContainer.appendChild(inputContainer);
    
    document.body.appendChild(chatContainer);
    
    chatCell.classList.remove('has-notification');
    const badge = chatCell.querySelector('.notification-badge');
    if (badge) badge.remove();
    
    App.chatInputVisible = true;
    
    setTimeout(() => input.focus(), 100);
    
    setTimeout(() => {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }, 50);
    
    setTimeout(() => {
        document.addEventListener('click', function closeHandler(e) {
            const chatContainer = document.querySelector('.chat-container');
            const chatCell = document.querySelector('.grid-cell.chat');
            
            if (!chatContainer || !App.chatInputVisible) {
                document.removeEventListener('click', closeHandler);
                return;
            }
            
            if (!chatContainer.contains(e.target) && e.target !== chatCell && !chatCell.contains(e.target)) {
                hideChatInput(chatCell);
                document.removeEventListener('click', closeHandler);
            }
        });
    }, 100);
}

function hideChatInput(chatCell) {
    const chatContainer = document.querySelector('.chat-container');
    if (chatContainer) {
        chatContainer.remove();
    }
    
    chatCell.innerHTML = '💬';
    chatCell.classList.add('chat-icon');
    chatCell.dataset.tooltip = 'Нажмите для чата';
    
    App.chatInputVisible = false;
}

function updateChatMessages() {
    const chatContainer = document.querySelector('.chat-container');
    if (!chatContainer) return;
    
    const messagesDiv = chatContainer.querySelector('.chat-messages');
    if (!messagesDiv || !App.gameState || !App.gameState.chatHistory) return;
    
    messagesDiv.innerHTML = '';
    
    App.gameState.chatHistory.forEach(msg => {
        const msgEl = document.createElement('div');
        msgEl.className = `chat-message ${msg.playerId === App.socket.id ? 'own' : ''}`;
        msgEl.innerHTML = `<span class="chat-sender">${escapeHtml(msg.playerName)}:</span> <span class="chat-text">${escapeHtml(msg.text)}</span>`;
        messagesDiv.appendChild(msgEl);
    });
    
    setTimeout(() => {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }, 50);
}

function showChatNotification(senderName) {
    const chatCell = document.querySelector('.grid-cell.chat');
    if (!chatCell) return;
    
    chatCell.classList.add('has-notification');
    
    let badge = chatCell.querySelector('.notification-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'notification-badge';
        chatCell.appendChild(badge);
    }
    
    const currentCount = parseInt(badge.textContent) || 0;
    badge.textContent = currentCount + 1;
    
    setTimeout(() => {
        chatCell.classList.remove('has-notification');
        const oldBadge = chatCell.querySelector('.notification-badge');
        if (oldBadge) oldBadge.remove();
    }, 3000);
}

// Настройка обработчиков событий на игровом экране
function setupGameEventListeners() {
    const blackDeckCells = document.querySelectorAll('.grid-cell.black-deck');
    blackDeckCells.forEach(cell => {
        cell.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('👆 Клик по ЧК');
            
            if (App.gameState.currentTurn === App.socket.id) {
                showNextBlackDeckCard();
            } else {
                showMessage('Сейчас не ваш ход');
            }
        });
        
        cell.addEventListener('mouseenter', () => {
            if (App.gameState && App.gameState.blackDeckIndex < App.gameState.blackDeckCards.length) {
                cell.style.transform = 'scale(1.05)';
                cell.style.transition = 'transform 0.2s';
                cell.style.zIndex = '10';
            }
        });
        
        cell.addEventListener('mouseleave', () => {
            cell.style.transform = '';
            cell.style.zIndex = '';
        });
    });

    const cardCells = document.querySelectorAll(
        '.grid-cell.deck, .grid-cell.bita, .grid-cell.special, .personal-card-slot'
    );
    
    cardCells.forEach(cell => {
        cell.addEventListener('click', handleCardCellClick);
        
        cell.addEventListener('mouseenter', () => {
            if (!App.gameState) return;
            
            const cellData = getCellData(cell);
            if (cellData && cellHasCard(cellData)) {
                cell.style.transform = 'scale(1.02)';
                cell.style.transition = 'transform 0.2s';
                cell.style.zIndex = '10';
                cell.style.boxShadow = '0 0 15px gold';
            }
        });
        
        cell.addEventListener('mouseleave', () => {
            cell.style.transform = '';
            cell.style.zIndex = '';
            cell.style.boxShadow = '';
        });
    });
    
    document.addEventListener('click', (e) => {
        if (selectedCardSource && !e.target.closest('.grid-cell')) {
            cancelCardMove();
        }
    });    
    
    document.querySelectorAll('.player-name-cell').forEach(cell => {
        cell.addEventListener('click', () => {
            if (App.gameState?.passingMode) {
                const playerIndex = cell.dataset.player;
                const targetPlayer = App.gameState.players[playerIndex];
                if (targetPlayer) {
                    passTurn(targetPlayer.socketId);
                }
            }
        });
    });
    
    document.querySelectorAll('.personal-slot[data-slot-type="life"]').forEach(slot => {
        slot.addEventListener('click', showLifeMenu);
    });
}

// Функция показа меню жизней
function showLifeMenu(event) {
    const slot = event.currentTarget;
    const currentValue = parseInt(slot.dataset.lifeValue) || 4;
    
    const oldMenu = document.querySelector('.life-menu');
    if (oldMenu) {
        oldMenu.remove();
    }
    
    const menu = document.createElement('div');
    menu.className = 'life-menu';
    
    const rect = slot.getBoundingClientRect();
    const gameTable = document.querySelector('.game-table');
    const tableRect = gameTable.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    
    let leftPos = rect.left - tableRect.left;
    let topPos = rect.top - tableRect.top - 100;
    
    const menuWidth = 220;
    const menuRightPos = leftPos + menuWidth;
    
    if (menuRightPos > viewportWidth - 20) {
        leftPos = rect.right - tableRect.left - menuWidth;
    }
    
    if (leftPos < 10) {
        leftPos = 10;
    }
    
    if (topPos < 10) {
        topPos = rect.bottom - tableRect.top + 10;
    }
    
    menu.style.left = `${leftPos}px`;
    menu.style.top = `${topPos}px`;
    
    for (let i = 0; i <= 5; i++) {
        const option = document.createElement('div');
        option.className = `life-option ${i === currentValue ? 'selected' : ''}`;
        option.textContent = i;
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            setLifeValue(slot, i);
            menu.remove();
        });
        menu.appendChild(option);
    }
    
    const closeMenu = (e) => {
        if (!menu.contains(e.target) && e.target !== slot) {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        }
    };
    
    setTimeout(() => {
        document.addEventListener('click', closeMenu);
    }, 0);
    
    gameTable.appendChild(menu);
}

// Функция установки значения жизней
function setLifeValue(slot, value) {
    slot.dataset.lifeValue = value;
    
    if (App.gameState && App.currentPlayer) {
        const player = App.gameState.players.find(p => p.socketId === App.socket.id);
        if (player) {
            player.handSize = value;
            
            if (App.socket && App.roomCode) {
                App.socket.emit('life-update', {
                    roomCode: App.roomCode,
                    lifeCount: value
                });
            }
            
            updateAllDisplays();
            showMessage(`❤️ Жизней: ${value}`);
        }
    }
}

// Стилизация пустых рядов
function styleEmptyRows() {
    const emptyCells = document.querySelectorAll('.grid-cell[data-row="4"], .grid-cell[data-row="8"]');
    emptyCells.forEach(cell => {
        cell.style.height = '10px';
        cell.style.minHeight = '10px';
        cell.style.background = 'transparent';
        cell.style.border = 'none';
    });
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Приложение запущено');
    
    const savedName = localStorage.getItem('playerName');
    if (savedName) {
        App.playerName = savedName;
        document.getElementById('player-name').value = savedName;
    }
    
    connectToServer();
    
    const playerNameInput = document.getElementById('player-name');
    const roomCodeInput = document.getElementById('room-code');
    const createBtn = document.getElementById('create-room');
    const joinBtn = document.getElementById('join-room');
    const readyButton = document.getElementById('ready-button');
    const copyButton = document.getElementById('copy-room-code');
    const leaveButton = document.getElementById('leave-room');
    const backToLobbyBtn = document.getElementById('back-to-lobby-from-game');
    
    createBtn.addEventListener('click', () => {
        const playerName = playerNameInput.value.trim();
        if (!playerName) {
            showError('Введите имя до 5 символов');
            playerNameInput.focus();
            return;
        }
        if (playerName.length > 20) {
            showError('Имя не должно быть длиннее 20 символов');
            return;
        }
        App.playerName = playerName;
        localStorage.setItem('playerName', playerName);
        console.log('📝 Создание комнаты для игрока:', playerName);
        App.socket.emit('create-room', playerName);
    });
    
    joinBtn.addEventListener('click', () => {
        const playerName = playerNameInput.value.trim();
        const roomCode = roomCodeInput.value.trim().toUpperCase();
        
        if (!playerName) {
            showError('Введите имя до 5 символов');
            playerNameInput.focus();
            return;
        }
        if (playerName.length > 20) {
            showError('Имя не должно быть длиннее 20 символов');
            return;
        }
        if (!roomCode) {
            showError('Введите код комнаты');
            roomCodeInput.focus();
            return;
        }
        if (roomCode.length !== 4) {
            showError('Код комнаты должен быть 4 символа');
            return;
        }
        
        App.playerName = playerName;
        App.roomCode = roomCode;
        localStorage.setItem('playerName', playerName);
        
        console.log('🔍 Попытка подключения к комнате:', roomCode);
        App.socket.emit('join-room', {
            roomCode: roomCode,
            playerName: playerName
        });
    });
    
    readyButton.addEventListener('click', () => {
        if (!App.roomCode) {
            showError('Нет активной комнаты');
            return;
        }
        console.log('🟢 Переключение готовности');
        App.socket.emit('player-ready', { roomCode: App.roomCode });
    });
    
    copyButton.addEventListener('click', () => {
        if (!App.roomCode) return;
        navigator.clipboard.writeText(App.roomCode).then(() => {
            const originalText = copyButton.textContent;
            copyButton.textContent = '✓ Скопировано!';
            copyButton.style.background = '#48bb78';
            setTimeout(() => {
                copyButton.textContent = originalText;
                copyButton.style.background = '#4299e1';
            }, 2000);
        }).catch(err => {
            console.error('Ошибка копирования:', err);
            showError('Не удалось скопировать код');
        });
    });
    
    leaveButton.addEventListener('click', () => {
        console.log('👋 Покидаем комнату');
        showLoginScreen();
    });
    
    if (backToLobbyBtn) {
        backToLobbyBtn.addEventListener('click', () => {
            console.log('👋 Возврат из игры в лобби');
            showLobbyScreen();
        });
    }
    
    playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            createBtn.click();
        }
    });
    
    roomCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            joinBtn.click();
        }
    });
    
    roomCodeInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
    
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            console.log('📱 Вкладка скрыта');
        } else {
            console.log('📱 Вкладка активна');
            if (App.currentScreen === 'lobby' && App.roomCode && App.socket && App.socket.connected) {
                App.socket.emit('get-room-state', App.roomCode);
            }
        }
    });
    
    window.addEventListener('beforeunload', (e) => {
        if (App.currentScreen === 'lobby' || App.currentScreen === 'game') {
            e.preventDefault();
            e.returnValue = 'Вы уверены, что хотите покинуть игру?';
        }
    });
});

window.addEventListener('error', (event) => {
    console.error('❌ Глобальная ошибка:', event.error);
    showError('Произошла ошибка. Проверьте консоль.');
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('❌ Необработанная ошибка промиса:', event.reason);
    showError('Произошла ошибка. Проверьте консоль.');
});