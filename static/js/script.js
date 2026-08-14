const consoleEl = document.getElementById('console');

// ==========================================
// AUDIO
// ==========================================

const audioCtx = new (
    window.AudioContext ||
    window.webkitAudioContext
)();

function beep(freq = 800, duration = 50) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.frequency.value = freq;
    osc.type = 'square';

    gain.gain.value = 0.05;

    osc.start();

    setTimeout(() => {
        osc.stop();
    }, duration);
}


// ==========================================
// COMMAND HISTORY
// ==========================================

const commandHistory = [];

// -1 означает, что мы сейчас не просматриваем историю
let historyIndex = -1;

// Текст, который пользователь ввел до перехода
// по истории
let currentInput = '';


// ==========================================
// PRINT
// ==========================================

function print(text) {
    const div = document.createElement('div');

    div.className = 'line';

    consoleEl.appendChild(div);

    typeText(div, text);
}


function typeText(el, text, i = 0) {
    if (i < text.length) {
        el.textContent += text[i];

        beep(600, 10);

        setTimeout(
            () => typeText(el, text, i + 1),
            10
        );
    } else {
        consoleEl.scrollTop = consoleEl.scrollHeight;
    }
}


// ==========================================
// CREATE INPUT
// ==========================================

function createInput() {
    const wrapper = document.createElement('div');

    wrapper.className = 'input-line';


    // Prompt

    const prompt = document.createElement('span');

    prompt.className = 'prompt';

    prompt.textContent = 'C:\\> ';


    // Input

    const input = document.createElement('input');

    input.className = 'terminal-input';

    input.type = 'text';


    // ==========================================
    // DISABLE BROWSER AUTOCOMPLETE
    // ==========================================

    input.autocomplete = 'off';

    input.autocorrect = 'off';

    input.autocapitalize = 'off';

    input.spellcheck = false;

    // Некоторые браузеры игнорируют
    // autocomplete="off", поэтому используем
    // дополнительное значение.
    input.setAttribute(
        'autocomplete',
        'new-password'
    );


    wrapper.appendChild(prompt);

    wrapper.appendChild(input);

    consoleEl.appendChild(wrapper);


    // Focus

    input.focus();

    consoleEl.scrollTop = consoleEl.scrollHeight;


    // ==========================================
    // KEYBOARD
    // ==========================================

    input.addEventListener(
        'keydown',
        async (e) => {

            // ========================================
            // ARROW UP
            // ========================================

            if (e.key === 'ArrowUp') {
                e.preventDefault();

                if (commandHistory.length === 0) {
                    return;
                }


                // Если это первый переход по истории,
                // сохраняем текущий текст.

                if (historyIndex === -1) {
                    currentInput = input.value;
                }


                // Не выходим за пределы истории.

                if (
                    historyIndex <
                    commandHistory.length - 1
                ) {
                    historyIndex++;
                }


                // Берем команду с конца массива.

                input.value =
                    commandHistory[
                    commandHistory.length -
                    1 -
                    historyIndex
                    ];


                // Курсор в конец строки.

                input.setSelectionRange(
                    input.value.length,
                    input.value.length
                );

                return;
            }


            // ========================================
            // ARROW DOWN
            // ========================================

            if (e.key === 'ArrowDown') {
                e.preventDefault();


                if (historyIndex === -1) {
                    return;
                }


                historyIndex--;


                // Если дошли до конца истории,
                // возвращаем первоначальный ввод.

                if (historyIndex === -1) {
                    input.value = currentInput;
                } else {
                    input.value =
                        commandHistory[
                        commandHistory.length -
                        1 -
                        historyIndex
                        ];
                }


                // Курсор в конец строки.

                input.setSelectionRange(
                    input.value.length,
                    input.value.length
                );

                return;
            }


            // ========================================
            // ENTER
            // ========================================

            if (e.key === 'Enter') {
                e.preventDefault();

                const value = input.value.trim();


                // Убираем активный input.

                wrapper.remove();


                // Добавляем команду в историю,
                // только если она не пустая.

                if (value) {
                    commandHistory.push(value);
                }


                // Сбрасываем состояние истории.

                historyIndex = -1;

                currentInput = '';


                // Показываем введенную команду.

                print(
                    prompt.textContent + value
                );


                // Выполняем команду.

                await handleCommand(value);


                // Создаем новый input.

                createInput();
            }
        }
    );
}


// ==========================================
// COMMAND HANDLER
// ==========================================

async function handleCommand(cmd) {
    const args = cmd.split(' ');


    switch (args[0]) {

        // ========================================
        // LIST
        // ========================================

        case 'list': {
            const res = await fetch('/list');

            const data = await res.json();

            print(
                JSON.stringify(data, null, 2)
            );

            break;
        }


        // ========================================
        // ADD
        // ========================================

        case 'add': {
            const text =
                args.slice(1).join(' ');

            await fetch('/add', {
                method: 'POST',

                headers: {
                    'Content-Type':
                        'application/json'
                },

                body: JSON.stringify({
                    data: text
                })
            });

            print('DATA ADDED');

            break;
        }


        // ========================================
        // DELETE
        // ========================================

        case 'delete': {
            const id = args[1];

            await fetch(
                `/delete/${id}`,
                {
                    method: 'DELETE'
                }
            );

            print('DATA DELETED');

            break;
        }


        // ========================================
        // CHANGE
        // ========================================

        case 'change': {
            const id = args[1];

            const text =
                args.slice(2).join(' ');

            await fetch('/change', {
                method: 'POST',

                headers: {
                    'Content-Type':
                        'application/json'
                },

                body: JSON.stringify({
                    id,
                    data: text
                })
            });

            print('DATA UPDATED');

            break;
        }


        // ========================================
        // HELP
        // ========================================

        case 'help':
            print(
                'COMMANDS: list, add <text>, change <id> <text>, delete <id>'
            );

            break;


        // ========================================
        // EMPTY COMMAND
        // ========================================

        case '':
            break;


        // ========================================
        // UNKNOWN COMMAND
        // ========================================

        default:
            print('BAD COMMAND USE "help" FOR ASSISTANCE');
    }
}


// ==========================================
// BOOT SEQUENCE
// ==========================================

async function bootSequence() {

    const lines = [
        'IBM PERSONAL COMPUTER',
        'BIOS VERSION 1.10',
        '640K OK',
        'INITIALIZING...',
        'LOADING SYSTEM',
        ''
    ];


    for (let line of lines) {

        await new Promise(r => {

            const div =
                document.createElement('div');

            div.className = 'line';

            consoleEl.appendChild(div);


            let i = 0;


            function type() {

                if (i < line.length) {

                    div.textContent +=
                        line[i++];

                    beep(700, 10);

                    setTimeout(type, 20);

                } else {

                    consoleEl.scrollTop =
                        consoleEl.scrollHeight;

                    setTimeout(r, 200);
                }
            }


            type();
        });
    }


    createInput();
}


// ==========================================
// START
// ==========================================

bootSequence();
