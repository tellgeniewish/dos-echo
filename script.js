(() => {
    const screenEl = document.querySelector(".screen");
    const terminal = document.getElementById("terminal");
    const inputArea = document.getElementById("input-area");
    const headerCenter = document.querySelector(".topbar-center");
    const increaseButton = document.getElementById("increase-size");
    const decreaseButton = document.getElementById("decrease-size");
    const resetButton = document.getElementById("reset-size");

    const PROMPT = "C:\\USER\\INPUT>";
    const HELLO = "HELLO, WORLD!!";
    const WELCOME = "Welcome to the wonderful world of DOS-ECHO";
    const GRID_ROWS = 13;        // 글자 하나를 이루는 작은 문자의 세로 줄 수
    const GRID_BASELINE = 11;
    const LETTER_GAP = 2;        // 글자 사이 간격(칸)
    const MIN_CELL = 5;          // 작은 문자 한 칸의 최소 크기(px). 이보다 작아지면 줄바꿈
    const MAX_HEIGHT_RATIO = 0.3; // 짧은 문구가 화면 높이에서 차지하는 최대 비율
    const MIN_SCALE = 0.5;
    const MAX_SCALE = 2;
    const SCALE_STEP = 0.15;

    let mosaicScale = 1;
    let audioContext = null;
    let noiseBuffer = null;
    let lastKeySoundAt = 0;
    let receiveSoundOn = readSetting("dosecho.rx") !== "0";
    let activeRow = null;   // 지금 입력 중인 SINGLE USER 줄
    let selectLine = null;  // 지금 입력 중인 SELECT 줄
    let firstModeSelect = true;
    const glyphCache = new Map();
    const rows = [];

    function readSetting(key) {
        try { return window.localStorage.getItem(key); } catch (error) { return null; }
    }

    function writeSetting(key, value) {
        try { window.localStorage.setItem(key, value); } catch (error) { /* 저장 실패는 무시 */ }
    }

    const inChat = () => screenEl.classList.contains("in-chat");

    // The hidden textarea delegates Korean composition to the browser's native IME.
    const imeInput = document.createElement("textarea");
    imeInput.setAttribute("aria-label", "터미널 입력");
    imeInput.setAttribute("autocomplete", "off");
    imeInput.setAttribute("autocapitalize", "off");
    imeInput.setAttribute("spellcheck", "false");
    Object.assign(imeInput.style, {
        position: "fixed",
        left: "-10000px",
        top: "0",
        width: "2px",
        height: "2px",
        opacity: "0"
    });
    document.body.appendChild(imeInput);

    const wait = (milliseconds) => new Promise((resolve) => {
        window.setTimeout(resolve, milliseconds);
    });

    function scrollToElement(element, duration) {
        const terminalRect = terminal.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const target = terminal.scrollTop + elementRect.top - terminalRect.top - 12;
        const start = terminal.scrollTop;
        const distance = target - start;
        const startTime = performance.now();

        return new Promise((resolve) => {
            function animate(now) {
                const progress = Math.min(1, (now - startTime) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                terminal.scrollTop = start + distance * eased;
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            }
            requestAnimationFrame(animate);
        });
    }

    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

    function setHeader(text) {
        headerCenter.textContent = text;
    }

    async function typeIntro(target, text, cursor, speed) {
        cursor.classList.remove("is-hidden");
        for (const character of Array.from(text)) {
            target.textContent += character;
            // 브라우저 정책상 방문자가 한 번이라도 클릭/키 입력을 한 뒤에만 소리가 납니다.
            if (audioContext && audioContext.state === "running") playKeySound(character);
            await wait(speed);
        }
        cursor.classList.add("is-hidden");
    }

    async function blinkCursor(cursor) {
        cursor.classList.remove("is-hidden");
        cursor.classList.add("is-blinking");
        await wait(1350);
        cursor.classList.remove("is-blinking");
    }

    function buildIntro() {
        const section = document.createElement("section");
        section.className = "intro-screen";
        section.innerHTML =
            '<div class="ready-line">READY.</div>' +
            '<div class="intro-copy">' +
            '<div class="intro-line intro-title"><span class="hello-text"></span><span class="intro-cursor is-hidden"></span></div>' +
            '<div class="intro-line intro-subtitle"><span class="welcome-text"></span><span class="intro-cursor is-hidden"></span></div>' +
            "</div>";
        return section;
    }

    async function playIntro(section) {
        const readyLine = section.querySelector(".ready-line");
        const helloText = section.querySelector(".hello-text");
        const welcomeText = section.querySelector(".welcome-text");
        const [helloCursor, welcomeCursor] = section.querySelectorAll(".intro-cursor");

        await wait(250);
        readyLine.classList.add("is-visible", "is-blinking");
        await wait(1200);
        readyLine.classList.remove("is-blinking");
        readyLine.classList.add("is-visible");

        await wait(120);
        await typeIntro(helloText, HELLO, helloCursor, 95);
        await wait(200);
        await blinkCursor(welcomeCursor);
        await typeIntro(welcomeText, WELCOME, welcomeCursor, 48);
        await wait(3000);
    }

    async function runIntro() {
        await Promise.allSettled([
            document.fonts.load('12px "Galmuri11"', "가A"),
            document.fonts.load('16px "DosVGA"', "A"),
            document.fonts.load('bold 12px "Galmuri11"', "A")
        ]);
        await document.fonts.ready;

        const section = buildIntro();
        inputArea.appendChild(section);
        await playIntro(section);
        await showModeSelect();
    }

    // T 초기화면: 기록은 그대로 두고 아래에 인트로를 다시 붙입니다.
    async function replayIntro() {
        const section = buildIntro();
        inputArea.appendChild(section);
        await nextFrame();
        await scrollToElement(section, 700);
        await playIntro(section);
        await showModeSelect();
    }

    // ---- SELECT MODE -------------------------------------------------
    async function showModeSelect(autoChoice) {
        const chatApi = window.DosEchoChat;
        let auto = autoChoice;
        if (!auto && firstModeSelect && chatApi && chatApi.hasPending()) auto = "2"; // 초대 링크로 들어온 경우
        firstModeSelect = false;

        const element = document.createElement("div");
        element.className = "terminal-row mode-block";
        element.innerHTML =
            '<div class="menu-line">SELECT MODE:</div>' +
            '<button type="button" class="menu-item" data-choice="1"><span>1.</span><span>SINGLE USER</span></button>' +
            '<button type="button" class="menu-item" data-choice="2"><span>2.</span><span>MULTI USER (CHAT)</span></button>' +
            '<div class="menu-error" hidden></div>' +
            '<div class="command-line"><span class="prompt">SELECT:</span><span class="typed"></span><span class="cursor"></span></div>';
        inputArea.appendChild(element);

        const line = {
            element,
            typed: element.querySelector(".typed"),
            cursor: element.querySelector(".cursor"),
            error: element.querySelector(".menu-error"),
            buttons: element.querySelectorAll(".menu-item")
        };
        selectLine = line;
        imeInput.value = "";
        line.buttons.forEach((button) => {
            button.addEventListener("click", () => chooseMode(line, button.dataset.choice));
        });

        await nextFrame();
        await scrollToElement(element, 1700);
        if (selectLine !== line) return;

        if (auto) {
            await wait(500);
            if (selectLine !== line) return;
            line.typed.textContent = auto;
            await wait(600);
            if (selectLine === line) chooseMode(line, auto);
            return;
        }
        imeInput.focus({ preventScroll: true });
    }

    function chooseMode(line, choice) {
        if (selectLine !== line) return;
        selectLine = null;
        line.typed.textContent = choice;
        line.cursor.remove();
        line.error.hidden = true;
        line.buttons.forEach((button) => {
            button.disabled = true;
            if (button.dataset.choice === choice) button.classList.add("is-chosen");
        });
        imeInput.value = "";

        if (choice === "1") {
            startSingle();
        } else {
            imeInput.blur();
            if (window.DosEchoChat) window.DosEchoChat.open();
        }
    }

    function submitSelect() {
        const value = imeInput.value.trim();
        if (value === "1" || value === "2") {
            chooseMode(selectLine, value);
            return;
        }
        selectLine.error.hidden = false;
        selectLine.error.textContent = "ERROR: ENTER 1 OR 2.";
        selectLine.typed.textContent = "";
        imeInput.value = "";
        scrollToBottom();
    }

    function startSingle() {
        createInputRow();
        imeInput.value = "";
        imeInput.focus({ preventScroll: true });
        scrollToBottom();
    }

    // 채팅에서 기록 화면으로 돌아옵니다.
    async function showRecord(options = {}) {
        screenEl.classList.remove("in-chat");
        setHeader("초기화면");
        imeInput.value = "";
        await nextFrame();
        renderAllRows();
        if (options.replay) {
            await replayIntro();
        } else {
            await showModeSelect(options.auto);
        }
    }

    function createInputRow() {
        const element = document.createElement("div");
        element.className = "terminal-row";

        const commandLine = document.createElement("div");
        commandLine.className = "command-line";

        const prompt = document.createElement("span");
        prompt.className = "prompt";
        prompt.textContent = PROMPT;

        const typed = document.createElement("span");
        typed.className = "typed";

        const cursor = document.createElement("span");
        cursor.className = "cursor";
        commandLine.append(prompt, typed, cursor);

        const canvas = document.createElement("canvas");
        canvas.className = "mosaic";
        canvas.hidden = true;

        element.append(commandLine, canvas);
        inputArea.appendChild(element);

        const row = { element, typed, canvas, cursor, text: "", scale: mosaicScale };
        rows.push(row);
        activeRow = row;
        return row;
    }

    // 글자를 12px 비트맵 폰트로 그린 뒤, 켜진 픽셀의 좌표를 읽어옵니다.
    function getGlyph(character) {
        if (glyphCache.has(character)) return glyphCache.get(character);

        if (/\s/.test(character)) {
            const space = { width: 5, dots: [] };
            glyphCache.set(character, space);
            return space;
        }

        const weight = character.charCodeAt(0) < 128 ? "bold " : "";
        const font = `${weight}12px "Galmuri11", monospace`;
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.font = font;
        const width = Math.max(1, Math.ceil(context.measureText(character).width));
        canvas.width = width;
        canvas.height = GRID_ROWS;
        context.font = font;
        context.fillStyle = "#ffffff";
        context.fillText(character, 0, GRID_BASELINE);

        const pixels = context.getImageData(0, 0, width, GRID_ROWS).data;
        const dots = [];
        for (let y = 0; y < GRID_ROWS; y++) {
            for (let x = 0; x < width; x++) {
                if (pixels[(y * width + x) * 4 + 3] >= 110) dots.push([x, y]);
            }
        }
        const glyph = { width, dots };
        glyphCache.set(character, glyph);
        return glyph;
    }

    function lineColumns(characters) {
        return characters.reduce((sum, c) => sum + getGlyph(c).width + LETTER_GAP, -LETTER_GAP);
    }

    // 띄어쓰기 단위로 줄바꿈하고, 한 단어가 너무 길면 글자 단위로 나눕니다.
    function wrapText(text, maxColumns) {
        const lines = [];
        let line = [];
        const push = () => {
            while (line.length && /\s/.test(line[line.length - 1])) line.pop();
            if (line.length) lines.push(line);
            line = [];
        };
        (text.match(/\s+|\S+/g) || []).forEach((token) => {
            const characters = Array.from(token);
            if (lineColumns(line.concat(characters)) <= maxColumns) {
                line.push(...characters);
                return;
            }
            push();
            if (/^\s/.test(token)) return;
            characters.forEach((c) => {
                if (line.length && lineColumns(line.concat(c)) > maxColumns) push();
                line.push(c);
            });
        });
        push();
        return lines;
    }

    // 문자 모자이크를 canvas 에 그립니다. (SINGLE USER 출력과 채팅의 /BIG 이 함께 사용)
    function drawMosaic(canvas, text, width, options) {
        const maxCell = options.maxCell;
        const scale = options.scale || 1;
        // 기본 크기: 화면 가로를 꽉 채우되, 짧은 문구는 화면 높이에 맞춰 제한
        let cell = Math.min(maxCell, width / lineColumns(Array.from(text)));
        if (cell < MIN_CELL) {
            const wrapped = wrapText(text, Math.floor(width / MIN_CELL));
            cell = Math.min(maxCell, width / Math.max(...wrapped.map(lineColumns)));
        }
        // + / - 버튼 배율. 커져서 넘치면 자동으로 줄바꿈
        cell = Math.min(cell * scale, width / 14);

        const lines = wrapText(text, Math.floor(width / cell + 0.001));
        const height = lines.length * (GRID_ROWS + 1) * cell;
        const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
        canvas.width = Math.ceil(width * ratio);
        canvas.height = Math.ceil(height * ratio);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const context = canvas.getContext("2d");
        const size = cell * ratio;
        const tiles = new Map();
        const tileFor = (character) => {
            if (!tiles.has(character)) {
                const tile = document.createElement("canvas");
                tile.width = tile.height = Math.ceil(size);
                const t = tile.getContext("2d");
                t.fillStyle = "#ffffff";
                t.textAlign = "center";
                t.textBaseline = "middle";
                t.font = `${size}px "Galmuri11", monospace`;
                t.fillText(character, size / 2, size / 2);
                tiles.set(character, tile);
            }
            return tiles.get(character);
        };

        lines.forEach((line, lineIndex) => {
            let column = 0;
            const offset = (width / cell - lineColumns(line)) / 2; // 가운데 정렬
            line.forEach((character) => {
                const glyph = getGlyph(character);
                glyph.dots.forEach(([x, y]) => {
                    context.drawImage(
                        tileFor(character),
                        Math.round((offset + column + x) * size),
                        Math.round((lineIndex * (GRID_ROWS + 1) + y) * size)
                    );
                });
                column += glyph.width + LETTER_GAP;
            });
        });
    }

    function renderRow(row) {
        row.typed.textContent = row.text;
        const text = row.text.trim();
        const { canvas } = row;
        // "/" 로 시작하는 줄은 명령어라서 큰 글자로 그리지 않습니다.
        if (!text || text.startsWith("/")) {
            canvas.hidden = true;
            return;
        }
        const width = row.element.clientWidth;
        if (!width || !terminal.clientHeight) return;
        canvas.hidden = false;
        drawMosaic(canvas, text, width, {
            maxCell: (terminal.clientHeight * MAX_HEIGHT_RATIO) / GRID_ROWS,
            scale: row.scale
        });
    }

    function renderAllRows() {
        rows.forEach(renderRow);
    }

    function renderActiveLine() {
        if (!activeRow) return;
        activeRow.text = imeInput.value;
        renderRow(activeRow);
    }

    function unlockAudio() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioContext) audioContext = new AudioContextClass();
        if (audioContext.state !== "running") audioContext.resume().catch(() => {});
    }

    // 기계식 키보드의 "착" 하는 소리: 짧은 노이즈(클릭) + 낮은 울림(바닥 치는 소리)
    function playKeySound(character) {
        unlockAudio();
        if (!audioContext) return;

        const now = audioContext.currentTime;
        const heavy = character === " " || character === "Enter";

        if (!noiseBuffer) {
            const length = Math.floor(audioContext.sampleRate * 0.05);
            noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
            }
        }

        const click = audioContext.createBufferSource();
        click.buffer = noiseBuffer;
        click.playbackRate.value = (heavy ? 0.7 : 1) * (0.9 + Math.random() * 0.2);
        const filter = audioContext.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = heavy ? 1500 : 2800;
        filter.Q.value = 0.8;
        const clickGain = audioContext.createGain();
        clickGain.gain.value = 0.6;
        click.connect(filter).connect(clickGain).connect(audioContext.destination);
        click.start(now);

        const thump = audioContext.createOscillator();
        const thumpGain = audioContext.createGain();
        thump.type = "triangle";
        thump.frequency.setValueAtTime(heavy ? 130 : 210, now);
        thump.frequency.exponentialRampToValueAtTime(60, now + 0.04);
        thumpGain.gain.setValueAtTime(0.18, now);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        thump.connect(thumpGain).connect(audioContext.destination);
        thump.start(now);
        thump.stop(now + 0.05);
    }

    function playReceiveSound() {
        if (!receiveSoundOn) return;
        unlockAudio();
        if (!audioContext || audioContext.state !== "running") return;
        const now = audioContext.currentTime;
        [880, 1320].forEach((frequency, index) => {
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const start = now + index * 0.07;
            oscillator.type = "square";
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.05, start + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);
            oscillator.connect(gain).connect(audioContext.destination);
            oscillator.start(start);
            oscillator.stop(start + 0.08);
        });
    }

    function scrollToBottom() {
        const last = inputArea.lastElementChild;
        if (!last) return;
        const overflow = last.getBoundingClientRect().bottom - terminal.getBoundingClientRect().bottom;
        if (overflow > 0) terminal.scrollTop += overflow + 20;
    }

    function finalizeActiveRow() {
        if (!activeRow) return null;
        const row = activeRow;
        row.text = imeInput.value;
        renderRow(row);
        row.cursor.remove();
        activeRow = null;
        imeInput.value = "";
        return row;
    }

    function appendSystemLines(lines) {
        const block = document.createElement("div");
        block.className = "terminal-row sys-block";
        lines.forEach((text) => {
            const div = document.createElement("div");
            div.textContent = text;
            block.appendChild(div);
        });
        inputArea.appendChild(block);
    }

    // "/" 로 시작하는 줄은 명령어로 처리합니다.
    function runCommand(text) {
        const command = text.split(/\s+/)[0].toUpperCase();
        finalizeActiveRow();

        if (command === "/CLEAR") {
            inputArea.innerHTML = "";
            rows.length = 0;
            terminal.scrollTop = 0;
            startSingle();
            return;
        }
        if (command === "/MENU" || command === "/QUIT" || command === "/EXIT") {
            showModeSelect();
            return;
        }
        if (command === "/HELP") {
            appendSystemLines([
                "COMMANDS:",
                "/CLEAR   CLEAR THE SCREEN",
                "/MENU    BACK TO SELECT MODE  (/QUIT, /EXIT: SAME)",
                "/HELP    THIS LIST"
            ]);
        } else {
            appendSystemLines(["ERROR: UNKNOWN COMMAND. TYPE /HELP"]);
        }
        startSingle();
    }

    function commitLine() {
        if (!activeRow) return;
        const value = imeInput.value;
        if (value.trim().startsWith("/")) {
            runCommand(value.trim());
            return;
        }
        finalizeActiveRow();
        createInputRow();
        scrollToBottom();
        imeInput.focus({ preventScroll: true });
    }

    imeInput.addEventListener("input", (event) => {
        if (selectLine) {
            selectLine.typed.textContent = imeInput.value;
        } else {
            renderActiveLine();
        }
        // 키 이벤트 없이 글자가 들어오는 경우(일부 모바일 키보드, 음성 입력 등)
        if (performance.now() - lastKeySoundAt > 120 && event.inputType !== "insertLineBreak") {
            playKeySound(event.data || "");
        }
        scrollToBottom();
    });

    // 한글 조합 중에도 자판을 누를 때마다 소리가 나도록 keydown에서 재생합니다.
    imeInput.addEventListener("keydown", (event) => {
        if (!["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) {
            lastKeySoundAt = performance.now();
            playKeySound(event.key);
        }
        if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            if (selectLine) {
                submitSelect();
            } else {
                commitLine();
            }
        }
    });

    ["pointerdown", "touchend", "keydown"].forEach((type) => {
        document.addEventListener(type, unlockAudio, { capture: true });
    });

    const hasActiveInput = () => Boolean(selectLine || activeRow);

    terminal.addEventListener("click", () => {
        if (hasActiveInput() && !inChat() && !String(window.getSelection())) imeInput.focus({ preventScroll: true });
    });

    document.addEventListener("keydown", (event) => {
        if (!hasActiveInput() || inChat() || event.target === increaseButton || event.target === decreaseButton || event.target === resetButton || event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key !== "Tab" && document.activeElement !== imeInput) imeInput.focus({ preventScroll: true });
    });

    // 크기 조절은 지금 입력 중인 줄에만 적용합니다. 고른 크기는 다음 줄에도 이어집니다.
    // 채팅 화면에서는 채팅 글자 크기가 바뀝니다.
    function changeSize(step) {
        if (inChat()) {
            if (window.DosEchoChat) window.DosEchoChat.adjustSize(step > 0 ? 1 : -1);
            return;
        }
        mosaicScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((mosaicScale + step).toFixed(2))));
        if (activeRow) {
            activeRow.scale = mosaicScale;
            renderRow(activeRow);
            scrollToBottom();
            imeInput.focus({ preventScroll: true }); // 버튼을 누른 뒤에도 바로 이어서 타이핑
        }
    }

    // 1:1 — 기본 크기로 되돌립니다.
    function resetSize() {
        if (inChat()) {
            if (window.DosEchoChat) window.DosEchoChat.resetSize();
            return;
        }
        mosaicScale = 1;
        if (activeRow) {
            activeRow.scale = 1;
            renderRow(activeRow);
            scrollToBottom();
            imeInput.focus({ preventScroll: true });
        }
    }

    increaseButton.addEventListener("click", () => changeSize(SCALE_STEP));
    resetButton.addEventListener("click", resetSize);
    decreaseButton.addEventListener("click", () => changeSize(-SCALE_STEP));

    window.addEventListener("resize", renderAllRows);

    // 채팅 쪽(chat.js)에서 쓰는 기능들
    window.DosEcho = {
        GRID_ROWS,
        drawMosaic,
        setHeader,
        showRecord,
        playKeySound,
        playReceiveSound,
        unlockAudio,
        getReceiveSound: () => receiveSoundOn,
        setReceiveSound(on) {
            receiveSoundOn = Boolean(on);
            writeSetting("dosecho.rx", receiveSoundOn ? "1" : "0");
        }
    };

    unlockAudio(); // 자동 재생이 허용된 환경이면 인트로부터 소리가 납니다.
    runIntro();
})();
