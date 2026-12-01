// Конфигурация игрового поля 11x15
const GameConfig = {
    // Размеры поля
    GRID_COLS: 11,
    GRID_ROWS: 15, // 0-12 верхняя часть (13 рядов) + 13-14 нижняя часть (2 ряда)
    
    // Типы ячеек
    CELL_TYPES: {
        // Общие для всех
        SPECIAL: 'special',        // С - специальные карты
        BITA: 'bita',              // Б - основная бита
        DECK: 'deck',              // К - основная колода
        BLACK_DECK: 'blackDeck',   // ЧК - черная колода
        BLACK_BITA: 'blackBita',   // ЧБ - черная бита
        EMPTY: 'empty',            // 0 - пустая ячейка (только для красоты)
        
        // Привязанные к игрокам (видны всем)
        PLAYER_HAND_STATUS: 'playerHandStatus', // Р - рука/жизни (1-Р, 2-Р и т.д.)
        PLAYER_NAME: 'playerName',               // И - имя игрока (1-И, 2-И и т.д.)
        PLAYER_CHAR: 'playerChar',               // П - персонаж (1-П, 2-П и т.д.)
        
        // Персональные (видны только игроку)
        PERSONAL_CARD: 'personalCard',           // К1-К14 - карты в руке
        PERSONAL_SLOT: 'personalSlot',           // Л0-Л4 - доп ячейки
        PERSONAL_CHAR: 'personalChar',           // П - персонаж (в нижней части)
        PERSONAL_HAND_FLAG: 'personalHandFlag',  // Р - флаг руки (в нижней части)
        PERSONAL_TURN_BUTTON: 'personalTurnButton' // Х - кнопка передачи хода
    },
    
    // Роли персонажей (для ячейки П)
    CHARACTERS: {
        2: ['Ш', 'Б'],          // для 2 игроков
        3: ['Ш', 'Р', 'Б'],          // для 3 игроков
        4: ['Ш', 'Р', 'Б', 'Б'],          // для 4 игроков
        5: ['Ш', 'П', 'Р', 'Б', 'Б'],      // для 5 игроков
        6: ['Ш', 'П', 'Р', 'Б', 'Б', 'Б'],  // для 6 игроков
        7: ['Ш', 'П', 'П', 'Р', 'Б', 'Б', 'Б'],
        8: ['Ш', 'П', 'П', 'Р', 'Р', 'Б', 'Б', 'Б']
    },

    // Описания ролей (для отображения)
    ROLE_DESCRIPTIONS: {
        'Ш': { name: 'Шериф', description: 'Главный хранитель закона. Должен уничтожить всех бандитов и ренегата.' },
        'П': { name: 'Помощник', description: 'Помогает шерифу поддерживать порядок.' },
        'Р': { name: 'Ренегат', description: 'Охотится за головами. Должен остаться один на один с шерифом.' },
        'Б': { name: 'Бандит', description: 'Нарушает закон. Должен уничтожить шерифа.' }
    },
    
    // Роли по умолчанию (если количество игроков не подходит)
    DEFAULT_CHARACTERS: ['Ш', 'П', 'Р', 'Б', 'Б', 'Б', 'Б', 'Б'],
    
        // ПЕРСОНАЖИ (для ячеек 1-П, 2-П и т.д.)
    CHARACTER_IMAGES: {
        // Формат: 'номер_картинки.webp': { name: 'Имя персонажа', description: 'Описание' }
        '1.webp': { name: 'Бедовая Джейн', description: 'Может играть карты "Мимо" как карты "БЭНГ!" и наоборот' },
        '2.webp': { name: 'Туко', description: 'В фазе набора может взять первую карту с верху сброса' },
        '3.webp': { name: 'Хладнокровная Рози', description: 'Для нее все соперники находятся на расстоянии на 1 меньше обычного' },
        '4.webp': { name: 'Неуловимый Джо', description: 'Для всех соперников находится на расстоянии на 1 больше обычного' },
        '5.webp': { name: 'Джесси Джеймс', description: 'В фазе набора может вытянуть первую карту не из колоды, а с руки любого игрока' },
        '6.webp': { name: 'Большой Змей', description: 'Всякий раз, когда другой персонаж убит, забирает на руку все карты погибшего игрока (с руки и из игры)' },
        '7.webp': { name: 'Малыш Билли', description: 'В свой ход может сыграть сколько угодно карт "Бэнг!"' },
        '8.webp': { name: 'Том Кетчум', description: 'В любой момент игры может сбросить 2 карты, чтобы восстановить единицу здоровья' },
        '9.webp': { name: 'Ангельские Глазки', description: 'Чтобы отменить его попадание, нужны 2 карту "Мимо!"' },
        '10.webp': { name: 'Кит Карсон', description: 'В фазе набора тянет 3 карты из колоды, две из них оставляет на руке, а третью возвращает на верх колоды' },
        '11.webp': { name: 'Джанго', description: 'За каждую потерянную единицу здоровья тянет карту с руки соперника, из-за которого лишился здоровья' },
        '12.webp': { name: 'Дядя Уилл', description: 'Раз в свой ход может сыграть любую карту с руки как "Магазин"' },
        '13.webp': { name: 'Человек без имени', description: 'При каждом попадании в него может сделать проверку: если вытянет черву, попадание будет отменено' },
        '14.webp': { name: 'Сюзи Лафайет', description: 'Как только остается без карт на руке, тянет карту из колоды' },
        '15.webp': { name: 'Бутч Кесседи', description: 'Всякий раз, когда теряет единицу жизни, тянет карту из колоды' },
        '16.webp': { name: 'Бешенный Пёс', description: 'В фазе набора раскрывает вторую взятую карту. Если это черва или бубна, тянет еще одну карту' },
        '17.webp': { name: 'Счастливый Люк', description: 'Всякий раз, когда делает проверку, открывает 2 верхние карты колоды и выбирает одну из них' },
        '18.webp': { name: 'Джонни Киш', description: 'Всякий раз, когда вводит в игру карту, все остальные карты с таким же названием сбрасываются из игры' }
    },

    // Добавьте в GameConfig, например после BLACK_CARD_DESCRIPTIONS:
    ROLE_IMAGES: {
        'Ш': 'images/rols/sherif.webp',
        'П': 'images/rols/helper.webp',
        'Р': 'images/rols/renegat.webp',
        'Б': 'images/rols/bandit.webp'
    },
    
    MAIN_DECK_CARDS: Array.from({ length: 96 }, (_, i) => `images/main/${i + 1}.webp`),

    // Дополнения для имени (для ячейки 1-И)
    NAME_ADDONS: [
        { name: 'Хранитель', description: 'Может один раз за игру спасти любого игрока' },
        { name: 'Пророк', description: 'Видит на одну карту дальше в колоде' },
        { name: 'Торговец', description: 'Может обменяться картой с другим игроком' },
        { name: 'Странник', description: 'Может пропустить свой ход' },
        { name: 'Маг', description: 'Может посмотреть верхнюю карту черной колоды' },
        { name: 'Воин', description: 'Может забрать карту из биты вне очереди' }
    ],
    
    // Начальные значения
    DEFAULTS: {
        HAND_SIZE: 4,           // Количество жизней по умолчанию
        HAND_RAISED: false,     // Рука опущена по умолчанию
        MAX_HAND_SIZE: 5,       // Максимум жизней
        MIN_HAND_SIZE: 0        // Минимум жизней
    },
    
    // Пути к изображениям карт ЧК (140x100 webp)
    BLACK_DECK_CARDS: [
        'images/black/card1.webp',
        'images/black/card2.webp',
        'images/black/card3.webp',
        'images/black/card4.webp',
        'images/black/card5.webp',
        'images/black/card6.webp',
        'images/black/card7.webp',
        'images/black/card8.webp',
        'images/black/card9.webp',
        'images/black/card10.webp',
        'images/black/card11.webp',
        'images/black/card12.webp',
        'images/black/card13.webp',
        'images/black/card14.webp',
        'images/black/card15.webp',
        'images/black/card16.webp',
        'images/black/card17.webp',
        'images/black/card18.webp',
        'images/black/card19.webp',
        'images/black/card20.webp',
        'images/black/card21.webp',
        'images/black/card22.webp',
        'images/black/card23.webp',
        'images/black/card24.webp',
        'images/black/card25.webp',
        'images/black/card26.webp',
        'images/black/card27.webp',
        'images/black/card28.webp'
    ],
    
    // Описания для черных карт
    BLACK_CARD_DESCRIPTIONS: {
        'card1.webp': 'Братья по крови: В начале своего хода игрок может потерять единицу здоровья (но не последнюю!), чтобы другой непогибший игрок получил единицу здоровья',
        'card2.webp': 'За пригрошню карт: В начале своего хода игрок становится целью стольких карт "БЭНГ!", сколько у него на руке',
        'card3.webp': 'Заброшенная шахта: Все карты тянутся из сброса. В фазе сброса карты сбрасываются поверх колоды лицевой стороной вниз',
        'card4.webp': 'Законы Дикого Запада: В фазе набора игрок обязан показать вторую вытянутую карту. Если это возможно, разыграть её',
        'card5.webp': 'Засада: Растояние между игроками по умолчанию равно 1 и может быть изменено картами в игре и способностями персонажа',
        'card6.webp': 'Крепкий алкоголь: В свой ход игрок может пропустить фазу набора, чтобы восстановить единицу здоровья',
        'card7.webp': 'Лассо: эффекты карт перед игроками не действуют',
        'card8.webp': 'Мертвец: Игрок, который первый выбыл из игры, в начале своего хода, возвращается в игру с двумя единицами здоровья и двумя картами на руке',
        'card9.webp': 'Месть: В конце своего хода игрок тянет карту: если это черва он - делает ещё один ход. Но после него не тянет карту',
        'card10.webp': 'Пейот: Когда карта вступает в игру, игрок перед началом фазы набора должны угадать цвет карты. Если угадал - берёт карту. Если нет - скидывает в биту',
        'card11.webp': 'Ранчо: В конце фазы набора игрок может один раз сбросить с руки любое кол-во карт, чтобы вытянуть такое же кол-во карт из колоды',
        'card12.webp': 'Рикошет: "БЭНГ!" можно использовать как "Красотка", при этом от действия такой карты можно отбиться стольким же кол-вом карт "Мимо!", а также "Бочкой", "Бибилией" и свойствами персонажей',
        'card13.webp': 'Русская рулетка: Когда карта вступает в игру, все игроки начиная с ШЕРИФА сбрасывают по "МИМО" до тех пор, пока кто-то из игроков не сможет её сыграть. Этот игрок теряет 2 жизни и русская рулетка заканчивается. Синие карты, как и свойства персонажей, работают',
        'card14.webp': 'Снайпер: В свой ход можно сбросить сколько угодно раз две карты "БЭНГ!" за доп выстрел. 2 "БЭНГ!" = "+ Выстрел", но чтобы его отбить необходимо также 2 "МИМО!"',
        'card15.webp': 'Судья: Игрок не может выкладывать карты перед собой и другими игроками',
        'card16.webp': 'Братья Далтоны: Когда карта вступает в игру, каждый перед кем есть хотя бы одна синяя карта выбирает и сбрасывает одну из них',
        'card17.webp': 'Врач: Когда карта вступает в игру, игроки с наименьшим кол-вом XP востанавливают по единице здоровья',
        'card18.webp': 'Город Призрак: В свой ход выбывший игрок возвращается в игру на 1 ход. Тянет на руку три карты вместо двух и не может умереть',
        'card19.webp': 'Жажда: В фазе набора игрок тянет на руку одну карту, а не две.',
        'card20.webp': 'Золотая лихорадка: Право хода передаётся в другую сторону. эффекты карт по-прежнему разыгрываются по часовой стрелке',
        'card21.webp': 'Перестрелка: В свой ход игрок может сыграть вторую карту "БЭНГ!"',
        'card22.webp': 'Прибытие поезда: В свой ход игрок берёт одну добавочную карту в фазе набора',
        'card23.webp': 'Похмелье: Все персонажи теряют свои свойства',
        'card24.webp': 'Преподобный: Нельзя играть "ПИВО!"',
        'card25.webp': 'Проклятие: Масть всех карт - пики',
        'card26.webp': 'Проповедь: В свой ход нельзя играть карту "БЭНГ!"',
        'card27.webp': 'Ровно в полдень: В начале своего хода игрок теряет единицу здоровья',
        'card28.webp': 'Благословение: На 1 раунд масть всех карт - червы'
    }
};

// Разметка поля в соответствии с ASCII схемой
const GridLayout = {
    // Верхняя часть (ряды 0-12, колонки 0-10) - видна всем
    top: [
        // Ряд 0: 0	0	7-Р	7-И	7-П	0	8-П	8-И	8-Р	0	0
        [
            { type: 'empty' },                          // 0
            { type: 'empty' },                          // 0
            { type: 'playerHandStatus', player: 6 },    // 7-Р (игрок 7)
            { type: 'playerName', player: 6 },          // 7-И (игрок 7)
            { type: 'playerChar', player: 6 },          // 7-П (игрок 7)
            { type: 'empty' },                          // 0
            { type: 'playerChar', player: 7 },          // 8-П (игрок 8)
            { type: 'playerName', player: 7 },          // 8-И (игрок 8)
            { type: 'playerHandStatus', player: 7 },    // 8-Р (игрок 8)
            { type: 'empty' },                          // 0
            { type: 'empty' }                            // 0
        ],
        
        // Ряд 1: 1-Р	С	С	С	С	0	С	С	С	С	2-Р
        [
            { type: 'playerHandStatus', player: 0 },    // 1-Р (игрок 1)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerHandStatus', player: 1 }     // 2-Р (игрок 2)
        ],
        
        // Ряд 2: 1-И	С	С	С	С	0	С	С	С	С	2-И
        [
            { type: 'playerName', player: 0 },           // 1-И (игрок 1)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerName', player: 1 }            // 2-И (игрок 2)
        ],
        
        // Ряд 3: 1-П	С	С	С	С	0	С	С	С	С	2-П
        [
            { type: 'playerChar', player: 0 },           // 1-П (игрок 1)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerChar', player: 1 }            // 2-П (игрок 2)
        ],
        
        // Ряд 4: 0	0	0	0	0	0	0	0	0	0	0 (разделитель, только для красоты)
        [
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' },
            { type: 'empty' },
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }
        ],
        
        // Ряд 5: 5-П	С	С	0	0	0	0	0	С	С	6-П
        [
            { type: 'playerChar', player: 4 },           // 5-П (игрок 5)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerChar', player: 5 }            // 6-П (игрок 6)
        ],
        
        // Ряд 6: 5-И	С	С	0	0	0	0	0	С	С	6-И
        [
            { type: 'playerName', player: 4 },           // 5-И (игрок 5)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerName', player: 5 }            // 6-И (игрок 6)
        ],
        
        // Ряд 7: 5-Р	С	С	0	К	0	Б	0	С	С	6-Р
        [
            { type: 'playerHandStatus', player: 4 },     // 5-Р (игрок 5)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'deck' },                            // К - основная колода
            { type: 'empty' },                           // 0
            { type: 'bita' },                            // Б - основная бита
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerHandStatus', player: 5 }      // 6-Р (игрок 6)
        ],
        
        // Ряд 8: 0	0	0	0	0	0	0	0	0	0	0 (разделитель, только для красоты)
        [
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' },
            { type: 'empty' },
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }
        ],
        
        // Ряд 9: 4-Р	С	С	0	0	0	0	0	С	С	3-Р
        [
            { type: 'playerHandStatus', player: 3 },     // 4-Р (игрок 4)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerHandStatus', player: 2 }      // 3-Р (игрок 3)
        ],
        
        // Ряд 10: 4-И	С	С	0	ЧК	0	ЧБ	0	С	С	3-И
        [
            { type: 'playerName', player: 3 },           // 4-И (игрок 4)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'blackDeck' },                       // ЧК - черная колода
            { type: 'empty' },                           // 0
            { type: 'blackBita' },                       // ЧБ - черная бита
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerName', player: 2 }            // 3-И (игрок 3)
        ],
        
        // Ряд 11: 4-П	С	С	0	0	0	0	0	С	С	3-П
        [
            { type: 'playerChar', player: 3 },           // 4-П (игрок 4)
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'empty' },                           // 0
            { type: 'special' },                         // С
            { type: 'special' },                         // С
            { type: 'playerChar', player: 2 }            // 3-П (игрок 3)
        ],
        
        // Ряд 12: дополнительный ряд для полного соответствия 11x13
        // (в ASCII схеме его нет, но в коде используется 12 рядов)
        [
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' },
            { type: 'empty' },
            { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }, { type: 'empty' }
        ]
    ],
    
    // Нижняя часть (персональная) - ряды 13-14, видны только текущему игроку
    bottom: [
        // Ряд 13: К1	К2	К3	К4	К5	К6	К7	Л1	Л2	П	Р
        [
            { type: 'personalCard', index: 1 },   // К1
            { type: 'personalCard', index: 2 },   // К2
            { type: 'personalCard', index: 3 },   // К3
            { type: 'personalCard', index: 4 },   // К4
            { type: 'personalCard', index: 5 },   // К5
            { type: 'personalCard', index: 6 },   // К6
            { type: 'personalCard', index: 7 },   // К7
            { type: 'personalSlot', index: 2 },   // Л1 - пустой (запасная)
            { type: 'chat', index: 1},                      // ЧАТ Л2
            { type: 'personalChar' },             // П - персонаж (роль)
            { type: 'personalHandFlag' }          // Р - флаг поднятой руки
        ],
        
        // Ряд 14: К8	К9	К10	К11	К12	К13	К14	Л3	Л4	Л0	Х
        [
            { type: 'personalCard', index: 8 },   // К8
            { type: 'personalCard', index: 9 },   // К9
            { type: 'personalCard', index: 10 },  // К10
            { type: 'personalCard', index: 11 },  // К11
            { type: 'personalCard', index: 12 },  // К12
            { type: 'personalCard', index: 13 },  // К13
            { type: 'personalCard', index: 14 },  // К14
            { type: 'personalSlot', index: 3 },   // Л3 - пустой (запасная)
            { type: 'personalSlot', index: 4 },   // Л4 - пустой (запасная)
            { type: 'personalSlot', index: 0 },   // Л0 - для изменения жизней!
            { type: 'personalTurnButton' }        // Х - кнопка передачи хода
        ]
    ]
};

// Начальное состояние игры
function createInitialGameState(players) {
    const numPlayers = players.length;
    
    // Получаем массив ролей для данного количества игроков
    let rolesArray;
    if (GameConfig.CHARACTERS[numPlayers]) {
        rolesArray = GameConfig.CHARACTERS[numPlayers];
    } else {
        console.warn(`Нет настроек для ${numPlayers} игроков, используем значения по умолчанию`);
        rolesArray = GameConfig.DEFAULT_CHARACTERS.slice(0, numPlayers);
    }
    
    // Перемешиваем роли, чтобы они распределились случайно
    const shuffledRoles = shuffleArray([...rolesArray]);
    
    // Получаем список доступных персонажей (картинки)
    const availableCharacters = Object.keys(GameConfig.CHARACTER_IMAGES);
    const shuffledCharacters = shuffleArray([...availableCharacters]);
    
    // Создаем массив черных карт (копируем из конфига)
    const blackDeckCards = [...GameConfig.BLACK_DECK_CARDS];
    
    return {
        players: players.map((p, index) => ({
            ...p,
            position: index,                       // позиция за столом (0-7)
            handCards: [],                          // К1-К14 - карты в руке
            handSize: GameConfig.DEFAULTS.HAND_SIZE, // 1-Р - количество жизней
            handRaised: GameConfig.DEFAULTS.HAND_RAISED, // флаг поднятой руки
            role: shuffledRoles[index] || 'Б',       // РОЛЬ (для ячейки П в инвентаре)
            characterImage: `images/characters/${shuffledCharacters[index % shuffledCharacters.length]}`, // ПЕРСОНАЖ (для ячеек 1-П, 2-П)
            nameAddon: GameConfig.NAME_ADDONS[Math.floor(Math.random() * GameConfig.NAME_ADDONS.length)]
        })),
        
        // Общие зоны
        deck: shuffleDeck(generateDeck()),          // К - основная колода
        bita: [],                                    // Б - бита
        specialSlots: Array(20).fill(null),         // С - специальные ячейки (все С на поле)
        
        // Черные зоны
        blackDeckCards: blackDeckCards,              // ЧК - все черные карты
        blackDeckIndex: 0,                           // индекс текущей карты для показа
        blackBita: [],                               // ЧБ - черная бита (массив карт)
        
        // Текущее состояние
        currentTurn: players[0]?.socketId || null,   // кто ходит (по умолчанию первый игрок)
        passingMode: false,                           // режим передачи хода
        
        // История действий для визуализации
        lastAction: null
    };
}

// Вспомогательная функция для перемешивания массива
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Вспомогательные функции
function generateDeck() {
    const suits = ['♥', '♦', '♣', '♠'];
    const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'];
    const deck = [];
    
    for (const suit of suits) {
        for (const value of values) {
            deck.push({ 
                value, 
                suit, 
                id: `${value}${suit}-${Date.now()}-${Math.random()}`,
                image: `images/main/${value}${suit}.webp` // если будут картинки
            });
        }
    }
    return deck;
}

function shuffleDeck(deck) {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}