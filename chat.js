// MULTI USER(채팅): 닉네임 → 대화실 메뉴(박스) → 대화방. 메시지는 P2P(Trystero)로 주고받습니다.
(() => {
    const E = window.DosEcho;
    const Filter = window.DosFilter || { has: () => false };

    const APP_ID = "dos-echo-v1";
    const MAX_USERS = 6;
    const MAX_TEXT = 200;
    const MAX_BIG = 20;
    const SEND_INTERVAL = 1000;
    const SUGGEST_URL = "https://docs.google.com/forms/d/e/1FAIpQLScXQgatzT4bC58cJZUHmsVjOiFNvQY1nUTkNkGVwHdFiPYAsw/viewform";
    const REPORT_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdcz9coqDCdpj6YlQmkAlO1JFd7yLg_eQCRTG4wfiT--rZUDA/viewform";
    const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    const BOXES = [
        { title: "일반 대화실", items: [[1, "자유로운 대화실"], [2, "취업 준비 대화실"], [3, "개발/코딩 대화실"], [4, "심야 아무 말 대화실"]] },
        { title: "취미 대화실", items: [[11, "음악"], [12, "영화"], [13, "드라마"], [14, "뮤지컬"], [15, "게임"]] },
        { title: "지역별 대화실", items: [[21, "서울특별시"], [22, "부산광역시"], [23, "대구광역시"], [24, "인천광역시"], [25, "광주광역시"], [26, "대전광역시"], [27, "울산광역시"]] },
        { title: "비밀 대화실", items: [[31, "방 만들기"], [32, "코드로 입장"]] },
        { title: "건의 / 안내", items: [[41, "건의함 (우체통)"], [42, "신고센터"], [43, "이용안내(도움말)"], [99, "SINGLE USER로"]] }
    ];

    const ROOM_TITLES = {};
    BOXES.slice(0, 3).forEach((box, boxIndex) => {
        box.items.forEach(([number, name]) => {
            ROOM_TITLES[number] = boxIndex === 0 ? name : `${name} 대화실`;
        });
    });

    const screenEl = document.querySelector(".screen");
    const body = document.getElementById("chat-body");
    const hintEl = document.getElementById("chat-hint");
    const noteEl = document.getElementById("chat-note");
    const promptEl = document.getElementById("chat-prompt");
    const typedEl = document.getElementById("chat-typed");
    const chatScreen = document.getElementById("chat-screen");

    let chatFontSize = window.innerWidth <= 700 ? 20 : 24;
    let myNick = "";
    let onSubmit = null;
    let session = null;     // 지금 들어가 있는 방
    let pendingRoom = parseRoomHash();

    // ---- 저장소 --------------------------------------------------------
    const store = {
        get(key) {
            try { return window.localStorage.getItem(key); } catch (error) { return null; }
        },
        set(key, value) {
            try { window.localStorage.setItem(key, value); } catch (error) { /* 저장 실패는 무시 */ }
        }
    };

    // ---- 입력 줄 (한글 조합을 위해 숨겨진 input 사용) --------------------
    // 좁은 <input> 은 한글 조합 중 커서가 맨 앞으로 튀는 문제가 있어 <textarea> 를 씁니다.
    const input = document.createElement("textarea");
    input.rows = 1;
    input.setAttribute("aria-label", "채팅 입력");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("enterkeyhint", "send");
    input.maxLength = 400;
    Object.assign(input.style, { position: "fixed", left: "-10000px", top: "0", width: "2px", height: "2px", opacity: "0" });
    document.body.appendChild(input);

    let lastKeySoundAt = 0;

    input.addEventListener("input", (event) => {
        typedEl.textContent = input.value;
        if (performance.now() - lastKeySoundAt > 120 && event.inputType !== "insertLineBreak") {
            E.playKeySound(event.data || "");
        }
    });

    input.addEventListener("keydown", (event) => {
        if (!["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) {
            lastKeySoundAt = performance.now();
            E.playKeySound(event.key);
        }
        if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            const value = input.value;
            input.value = "";
            typedEl.textContent = "";
            if (onSubmit) onSubmit(value);
        }
    });

    const chatActive = () => screenEl.classList.contains("in-chat");

    chatScreen.addEventListener("click", () => {
        if (!String(window.getSelection())) input.focus({ preventScroll: true });
    });

    document.addEventListener("keydown", (event) => {
        if (!chatActive() || event.metaKey || event.ctrlKey || event.altKey || event.key === "Tab") return;
        if (document.activeElement !== input) input.focus({ preventScroll: true });
    });

    // ---- 화면 도우미 -----------------------------------------------------
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    let baseNote = "";
    let flashTimer = 0;

    function flashNote(text) {
        window.clearTimeout(flashTimer);
        noteEl.textContent = text;
        noteEl.classList.add("is-flash");
        flashTimer = window.setTimeout(() => {
            noteEl.textContent = baseNote;
            noteEl.classList.remove("is-flash");
        }, 3000);
    }

    function setScreen(options) {
        E.setHeader(options.header);
        promptEl.textContent = options.prompt || ">";
        hintEl.textContent = options.hint || "";
        window.clearTimeout(flashTimer);
        noteEl.classList.remove("is-flash");
        baseNote = options.note || "";
        noteEl.textContent = baseNote;
        screenEl.classList.toggle("ip-on", Boolean(options.ip));
        onSubmit = options.onSubmit || null;
        body.innerHTML = "";
        body.scrollTop = 0;
        input.value = "";
        typedEl.textContent = "";
        input.focus({ preventScroll: true });
    }

    function addLine(text, className) {
        const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
        const line = el("div", `chat-line ${className || ""}`, text);
        body.appendChild(line);
        trimLog();
        if (nearBottom) body.scrollTop = body.scrollHeight;
        return line;
    }

    function trimLog() {
        while (body.childElementCount > 400) body.removeChild(body.firstElementChild);
    }

    function stamp() {
        const now = new Date();
        return `[${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}]`;
    }

    function randomIndex(max) {
        const values = new Uint32Array(1);
        window.crypto.getRandomValues(values);
        return values[0] % max;
    }

    // ---- 진입 ------------------------------------------------------------
    function open() {
        screenEl.classList.add("in-chat");
        applyFontSize();
        showNick();
    }

    function leaveToRecord(options) {
        leaveRoom();
        input.blur();
        E.showRecord(options);
    }

    // ---- 닉네임 ------------------------------------------------------------
    function generateNick() {
        return `USER_${String(1000 + randomIndex(9000))}`;
    }

    function checkNick(value) {
        const length = Array.from(value).length;
        if (length < 2 || length > 12 || !/^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9_]+$/.test(value)) {
            return "ERROR: 2-12 CHARS. LETTERS, NUMBERS, _ ONLY.";
        }
        if (Filter.has(value)) return "THIS NAME CANNOT BE USED.";
        return "";
    }

    function showNick() {
        const saved = store.get("dosecho.nick");
        const fallback = saved && !checkNick(saved) ? saved : generateNick();
        setScreen({
            header: "접속",
            prompt: ">",
            maxLen: 12,
            onSubmit(raw) {
                const value = raw.trim() || fallback;
                const problem = checkNick(value);
                if (problem) {
                    error.textContent = problem;
                    return;
                }
                myNick = value;
                store.set("dosecho.nick", value);
                afterNick();
            }
        });
        body.appendChild(el("div", "chat-title", "DOS-ECHO  CHATTING"));
        body.appendChild(el("div", "chat-line", "ENTER YOUR NICKNAME:"));
        body.appendChild(el("div", "chat-line dim", `(2-12 CHARS. ENTER = ${fallback})`));
        const error = el("div", "chat-line chat-error", "");
        body.appendChild(error);
    }

    function afterNick() {
        if (!store.get("dosecho.ipok")) {
            showNotice();
        } else {
            proceed();
        }
    }

    function proceed() {
        if (pendingRoom) {
            const target = pendingRoom;
            pendingRoom = null;
            if (target.kind === "public") {
                enterRoom({ kind: "public", id: target.id });
            } else {
                enterRoom({ kind: "private", code: target.code, mode: "join" });
            }
            return;
        }
        showMenu();
    }

    function showNotice() {
        setScreen({
            header: "접속",
            prompt: ">",
            hint: "PRESS ENTER TO CONTINUE.",
            onSubmit() {
                store.set("dosecho.ipok", "1");
                proceed();
            }
        });
        body.appendChild(el("div", "chat-title", "NOTICE"));
        [
            "PEERS IN A ROOM CAN SEE YOUR IP ADDRESS.",
            "SHARE SECRET ROOM CODES ONLY WITH PEOPLE YOU TRUST.",
            "",
            "같은 방에 있는 사용자는 서로의 IP 주소를 볼 수 있어요.",
            "비밀 대화실 코드는 믿을 수 있는 사람에게만 알려주세요."
        ].forEach((text) => body.appendChild(el("div", "chat-line", text || "\u00a0")));
    }

    // ---- 대화실 메뉴(박스) -----------------------------------------------
    function showMenu(statusText) {
        leaveRoom();
        setScreen({
            header: "대화실 [분류]",
            prompt: ">>",
            hint: "[P] 상위메뉴    [T] 초기화면    [H] 도움말",
            note: "번호 입력 후 ENTER",
            ip: true,
            onSubmit: handleMenuInput
        });

        const top = el("div", "chat-title");
        top.append(el("span", "", "DOS-ECHO  CHATTING"), el("span", "dim", `${myNick}`));
        body.appendChild(top);

        const grid = el("div", "menu-grid");
        BOXES.forEach((box) => {
            const boxEl = el("div", "box");
            boxEl.appendChild(el("div", "box-title", box.title));
            box.items.forEach(([number, name]) => {
                const button = el("button", "menu-item");
                button.type = "button";
                button.append(el("span", "menu-num", `${number}.`), el("span", "", name));
                button.addEventListener("click", () => selectItem(number));
                boxEl.appendChild(button);
            });
            grid.appendChild(boxEl);
        });
        body.appendChild(grid);
        if (statusText) flashNote(statusText);
    }

    function handleMenuInput(raw) {
        const value = raw.trim().toUpperCase();
        if (!value) return;
        if (value === "P") return leaveToRecord();
        if (value === "T") return leaveToRecord({ replay: true });
        if (value === "H") return showGuide();
        if (/^\d{1,2}$/.test(value)) return selectItem(Number(value));
        flashNote("ERROR: ENTER A NUMBER, P, T OR H.");
    }

    function selectItem(number) {
        if (ROOM_TITLES[number]) return enterRoom({ kind: "public", id: number });
        if (number === 31) return enterRoom({ kind: "private", code: generateCode(), mode: "create" });
        if (number === 32) return showCodeEntry();
        if (number === 41) return openForm(SUGGEST_URL, "MAILBOX");
        if (number === 42) return openForm(REPORT_URL, "REPORT CENTER");
        if (number === 43) return showGuide();
        if (number === 99) return leaveToRecord({ auto: "1" });
        flashNote("ERROR: INVALID SELECTION.");
    }

    function openForm(url, label) {
        window.open(url, "_blank", "noopener,noreferrer");
        flashNote(`SYSTEM: OPENING ${label} IN A NEW TAB...`);
    }

    // ---- 이용안내 ------------------------------------------------------------
    function showGuide() {
        setScreen({
            header: "이용안내(도움말)",
            prompt: ">",
            hint: "[P] 상위메뉴",
            ip: true,
            onSubmit(raw) {
                const value = raw.trim().toUpperCase();
                if (value === "P") return showMenu();
                if (value) flashNote("ONLY [P] WORKS ON THIS SCREEN.");
            }
        });
        body.appendChild(el("div", "chat-title", "이용안내(도움말)"));
        [
            "1. 닉네임만 정하면 바로 대화할 수 있어요. 회원가입은 필요 없어요.",
            "2. 대화는 서버를 거치지 않고 사용자끼리 직접 오가요(P2P). 대화 기록은 남지 않고, 모두 나가면 방도 사라져요.",
            "3. 한 방에는 최대 6명까지 들어올 수 있어요.",
            "4. 같은 방에 있는 사용자는 서로의 IP 주소를 볼 수 있어요. 비밀 대화실 코드는 믿을 수 있는 사람에게만 알려주세요.",
            "5. 비속어와 선정적인 표현은 입력이 막혀요. 불편한 일이 있으면 신고센터(42)로 알려주세요.",
            "6. 회사나 학교처럼 막힌 네트워크에서는 연결이 안 될 수 있어요.",
            "",
            "COMMANDS (IN A ROOM):",
            "/HELP    COMMAND LIST",
            "/USERS   WHO IS HERE",
            "/BIG 글   SEND BIG LETTERS (MAX 20)",
            "/SOUND   RECEIVE BEEP ON/OFF",
            "/INVITE  COPY A LINK FOR A FRIEND",
            "/EXIT    BACK TO THE ROOM LIST",
            "/MENU    BACK TO SELECT MODE  (/QUIT: SAME)",
            "",
            "COMMANDS (SINGLE USER):",
            "/CLEAR   CLEAR THE SCREEN",
            "/MENU    BACK TO SELECT MODE  (/QUIT, /EXIT: SAME)",
            "",
            "NUMBER SCREENS (ROOM LIST, HELP, ROOM CODE): [P] [T] [H] KEYS ONLY."
        ].forEach((text) => body.appendChild(el("div", "chat-line guide-line", text || "\u00a0")));
    }

    // ---- 비밀 대화실 코드 ------------------------------------------------------
    function generateCode() {
        let code = "";
        for (let i = 0; i < 6; i += 1) code += CODE_CHARS[randomIndex(CODE_CHARS.length)];
        return code;
    }

    function showCodeEntry() {
        setScreen({
            header: "비밀 대화실",
            prompt: ">",
            hint: "[P] 상위메뉴",
            ip: true,
            onSubmit(raw) {
                const value = raw.trim().toUpperCase();
                if (value === "P") return showMenu();
                if (value.startsWith("/")) {
                    flashNote("ENTER THE ROOM CODE OR [P].");
                    return;
                }
                if (!/^[A-Z2-9]{6}$/.test(value)) {
                    error.textContent = "ERROR: INVALID CODE. (6 LETTERS/NUMBERS)";
                    return;
                }
                enterRoom({ kind: "private", code: value, mode: "join" });
            }
        });
        body.appendChild(el("div", "chat-title", "비밀 대화실"));
        body.appendChild(el("div", "chat-line", "ROOM CODE:"));
        const error = el("div", "chat-line chat-error", "");
        body.appendChild(error);
    }

    // ---- 대화방 -----------------------------------------------------------------
    function leaveRoom() {
        if (!session) return;
        const current = session;
        session = null;
        current.timers.forEach((timer) => window.clearTimeout(timer));
        current.alive = false;
        try {
            const result = current.room && current.room.leave();
            if (result && result.catch) result.catch(() => {});
        } catch (error) { /* 이미 나간 방 */ }
    }

    function roomId(config) {
        return config.kind === "public" ? `pub-${config.id}` : `prv-${config.code}`;
    }

    function enterRoom(config, attempt = 0) {
        leaveRoom();
        const isPrivate = config.kind === "private";
        const title = isPrivate ? "비밀 대화실" : ROOM_TITLES[config.id];

        setScreen({
            header: title,
            prompt: "C:\\DOS-ECHO\\CHAT>",
            note: "/HELP 명령어    /EXIT 방 목록",
            ip: true,
            onSubmit: handleRoomInput
        });

        const current = {
            config,
            title,
            alive: true,
            room: null,
            selfId: "",
            myName: myNick,
            peers: new Map(),
            timers: [],
            lastSent: 0,
            recv: new Map(),
            bigs: [],
            awaitChoice: false,
            attempt,
            hello: null,
            msg: null
        };
        session = current;

        body.appendChild(el("div", "chat-title", `[ ${title} ]`));
        if (isPrivate) {
            body.appendChild(el("div", "chat-line", `ROOM CODE: ${config.code}`));
            if (config.mode === "create") {
                body.appendChild(el("div", "chat-line dim", "SHARE THIS CODE WITH YOUR FRIEND. (/INVITE COPIES A LINK)"));
            }
        }
        addLine("SYSTEM: CONNECTING...", "sys");

        if (!window.DosNet || !window.DosNet.available()) {
            addLine("SYSTEM: P2P MODULE FAILED TO LOAD. RELOAD THE PAGE.", "sys chat-error");
            return;
        }

        try {
            current.room = window.DosNet.joinRoom({ appId: APP_ID, identity: "none", maxUsers: MAX_USERS }, roomId(config));
        } catch (error) {
            addLine("SYSTEM: COULD NOT START P2P.", "sys chat-error");
            return;
        }

        wireRoom(current);
    }

    async function wireRoom(current) {
        const room = current.room;

        try {
            const self = await room.getSelf();
            current.selfId = self.peerId;
        } catch (error) {
            if (current.alive) addLine("SYSTEM: COULD NOT START P2P.", "sys chat-error");
            return;
        }
        if (!current.alive) return;

        current.hello = room.makeAction("hello");
        current.msg = room.makeAction("msg");

        current.hello.onMessage((data, context) => onHello(current, context.peerId, data));
        current.msg.onMessage((data, context) => onMessage(current, context.peerId, data));

        room.onPeerJoin(({ peerId }) => {
            if (!current.alive) return;
            current.hello.send({ n: current.myName }, { target: peerId }).catch(() => {});
        });

        room.onPeerLeave(({ peerId }) => {
            if (!current.alive) return;
            const peer = current.peers.get(peerId);
            if (peer) {
                current.peers.delete(peerId);
                addLine(`SYSTEM: ${peer.name} HAS LEFT.`, "sys");
            }
        });

        let connectWarned = false;
        room.onError((error) => {
            if (!current.alive) return;
            if (error.code === "room-full" && current.peers.size === 0) {
                addLine(`SYSTEM: ROOM IS FULL. (MAX ${MAX_USERS})`, "sys chat-error");
                current.timers.push(window.setTimeout(() => { if (session === current) showMenu(); }, 1800));
            } else if (error.code === "peer-connect-failed" && !connectWarned) {
                connectWarned = true;
                addLine(`SYSTEM: FOUND SOMEONE BUT COULD NOT CONNECT. ${current.room.hasTurn() ? "CHECK THE RELAY (TURN) SETTINGS." : "A RELAY (TURN) SERVER MAY BE NEEDED FOR THIS NETWORK."}`, "sys");
            }
        });

        addLine(`SYSTEM: ${current.myName} HAS JOINED.`, "sys");
        startWaiting(current);

        current.timers.push(window.setTimeout(() => {
            if (session !== current || current.peers.size > 0) return;
            const open = current.room.status().reduce((sum, item) => sum + item.open, 0);
            if (open === 0) {
                addLine("SYSTEM: CANNOT REACH THE CONNECTION SERVERS. YOUR NETWORK MAY BLOCK THEM. TYPE /NET FOR DETAILS.", "sys chat-error");
            }
        }, 7000));
    }

    function startWaiting(current) {
        const { config } = current;

        // 방을 만들 때: 같은 코드를 이미 누가 쓰고 있으면 새 코드로 다시 시도
        if (config.kind === "private" && config.mode === "create") {
            current.timers.push(window.setTimeout(() => {
                if (session !== current) return;
                if (current.peers.size > 0 && current.attempt < 3) {
                    enterRoom({ kind: "private", code: generateCode(), mode: "create" }, current.attempt + 1);
                    return;
                }
                if (current.peers.size === 0) addLine("SYSTEM: WAITING FOR OTHERS...", "sys");
            }, 2200));
            return;
        }

        // 코드로 입장할 때: 10초 안에 아무도 없으면 다시 시도할지 묻기
        if (config.kind === "private" && config.mode === "join") {
            current.timers.push(window.setTimeout(() => {
                if (session !== current || current.peers.size > 0) return;
                current.awaitChoice = true;
                addLine("SYSTEM: NO ONE FOUND IN THIS ROOM.", "sys chat-error");
                addLine("CHECK THE CODE OR WAIT FOR YOUR FRIEND.", "sys");
                addLine("[1] RETRY   [2] BACK", "sys");
            }, 10000));
            return;
        }

        current.timers.push(window.setTimeout(() => {
            if (session === current && current.peers.size === 0) {
                addLine("SYSTEM: NO ONE ELSE IS HERE YET. TYPE /INVITE TO COPY A LINK FOR A FRIEND.", "sys");
            }
        }, 2500));
    }

    function cleanName(value) {
        return String(value === undefined || value === null ? "" : value).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
    }

    function uniqueName(current, base) {
        const used = new Set(Array.from(current.peers.values()).map((peer) => peer.name));
        if (!used.has(base)) return base;
        const stem = Array.from(base).slice(0, 12).join("");
        for (let i = 2; i < 100; i += 1) {
            const candidate = `${stem}_${i}`;
            if (!used.has(candidate)) return candidate;
        }
        return `${stem}_${Date.now() % 1000}`;
    }

    function onHello(current, peerId, data) {
        if (!current.alive || !data || typeof data !== "object") return;
        let name = cleanName(data.n);
        if (!name) return;
        if (Filter.has(name)) name = `USER_${peerId.slice(0, 3).toUpperCase()}`;

        const previous = current.peers.get(peerId);
        current.peers.set(peerId, { name });
        current.awaitChoice = false;

        if (!previous) {
            addLine(`SYSTEM: ${name} HAS JOINED.`, "sys");
            E.playReceiveSound();
        } else if (previous.name !== name) {
            addLine(`SYSTEM: ${previous.name} IS NOW ${name}.`, "sys");
        }

        // 같은 방에 같은 이름이 있으면, 한쪽(id 가 더 큰 쪽)만 임시 이름으로 바꿉니다.
        if (name === current.myName && peerId < current.selfId) {
            const renamed = uniqueName(current, current.myName);
            current.myName = renamed;
            addLine(`SYSTEM: NAME TAKEN. YOU ARE NOW ${renamed} IN THIS ROOM.`, "sys");
            current.hello.send({ n: renamed }).catch(() => {});
        }
    }

    function sanitizeText(value, limit) {
        return String(value).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit);
    }

    function onMessage(current, peerId, data) {
        if (!current.alive || !data || typeof data !== "object") return;
        if (data.t !== "m" && data.t !== "b") return;
        if (typeof data.x !== "string") return;

        // 너무 빠르게 오는 메시지는 무시 (3초에 6개 초과)
        const now = Date.now();
        const stamps = (current.recv.get(peerId) || []).filter((time) => now - time < 3000);
        if (stamps.length >= 6) return;
        stamps.push(now);
        current.recv.set(peerId, stamps);

        const peer = current.peers.get(peerId);
        const name = peer ? peer.name : "USER";
        const big = data.t === "b";
        const text = sanitizeText(data.x, big ? MAX_BIG : MAX_TEXT);
        if (!text.trim()) return;

        if (Filter.has(text)) {
            printMessage(name, "[BLOCKED]", false);
        } else {
            printMessage(name, text, big);
        }
        E.playReceiveSound();
    }

    function printMessage(name, text, big) {
        const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
        const line = el("div", "chat-line chat-msg");
        line.append(el("span", "chat-time", `${stamp()} `), el("span", "chat-name", name), el("span", "", "> "));
        if (!big) {
            line.append(el("span", "chat-text", text));
            body.appendChild(line);
        } else {
            body.appendChild(line);
            const canvas = el("canvas", "chat-big");
            body.appendChild(canvas);
            if (session) session.bigs.push({ canvas, text });
            drawBig(canvas, text);
        }
        trimLog();
        if (nearBottom || name === (session && session.myName)) body.scrollTop = body.scrollHeight;
    }

    function drawBig(canvas, text) {
        const width = body.clientWidth - 40;
        if (width < 80 || !body.clientHeight) return;
        E.drawMosaic(canvas, text, width, { maxCell: (body.clientHeight * 0.45) / E.GRID_ROWS, scale: 1 });
    }

    function redrawBigs() {
        if (!session || !chatActive()) return;
        session.bigs = session.bigs.filter((item) => item.canvas.isConnected);
        session.bigs.forEach((item) => drawBig(item.canvas, item.text));
    }

    window.addEventListener("resize", redrawBigs);

    // ---- 입력 처리 ---------------------------------------------------------------
    function handleRoomInput(raw) {
        const current = session;
        if (!current) return;
        const text = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
        if (!text) return;

        if (current.awaitChoice && current.peers.size === 0 && (text === "1" || text === "2")) {
            if (text === "1") {
                enterRoom(current.config, current.attempt);
            } else {
                showMenu();
            }
            return;
        }

        if (text.startsWith("/")) return runChatCommand(current, text);
        sendText(current, "m", text);
    }

    function sendText(current, kind, text) {
        if (!current.msg) {
            addLine("SYSTEM: NOT CONNECTED YET.", "sys");
            return;
        }
        const limit = kind === "b" ? MAX_BIG : MAX_TEXT;
        if (Array.from(text).length > limit) {
            addLine(kind === "b" ? `ERROR: /BIG IS MAX ${MAX_BIG} CHARS.` : `ERROR: MESSAGE TOO LONG. (MAX ${MAX_TEXT})`, "sys chat-error");
            return;
        }
        if (Filter.has(text)) {
            addLine("ERROR: THIS MESSAGE CANNOT BE SENT.", "sys chat-error");
            return;
        }
        const now = Date.now();
        if (now - current.lastSent < SEND_INTERVAL) {
            addLine("ERROR: SLOW DOWN.", "sys chat-error");
            return;
        }
        current.lastSent = now;
        current.msg.send({ t: kind, x: text }).catch(() => {});
        printMessage(current.myName, text, kind === "b");
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(() => true, () => false);
        }
        return Promise.resolve(false);
    }

    function runChatCommand(current, text) {
        const [rawCommand, ...rest] = text.split(/\s+/);
        const command = rawCommand.toUpperCase();
        const argument = rest.join(" ").trim();

        if (command === "/EXIT") return showMenu();
        if (command === "/MENU" || command === "/QUIT") return leaveToRecord();

        if (command === "/HELP") {
            [
                "COMMANDS:",
                "/USERS   WHO IS HERE",
                "/BIG 글   SEND BIG LETTERS (MAX 20)",
                "/SOUND   RECEIVE BEEP ON/OFF",
                "/INVITE  COPY A LINK FOR A FRIEND",
                "/CODE    SHOW THE ROOM CODE (SECRET ROOM)",
                "/NET     CONNECTION STATUS",
                "/EXIT    BACK TO THE ROOM LIST",
                "/MENU    BACK TO SELECT MODE  (/QUIT: SAME)"
            ].forEach((line) => addLine(line, "sys"));
            return;
        }

        if (command === "/USERS") {
            const names = [current.myName, ...Array.from(current.peers.values()).map((peer) => peer.name)];
            addLine(`SYSTEM: USERS (${names.length}/${MAX_USERS}): ${names.join(", ")}`, "sys");
            return;
        }

        if (command === "/SOUND") {
            const next = argument.toUpperCase() === "ON" ? true : argument.toUpperCase() === "OFF" ? false : !E.getReceiveSound();
            E.setReceiveSound(next);
            if (next) {
                E.playReceiveSound(); // 어떤 소리인지 바로 들려줍니다.
                addLine("SYSTEM: RECEIVE BEEP ON. IT BEEPS WHEN SOMEONE ELSE SENDS A MESSAGE.", "sys");
            } else {
                addLine("SYSTEM: RECEIVE BEEP OFF.", "sys");
            }
            addLine("(THE TYPING SOUND IS NOT AFFECTED.)", "sys dim");
            return;
        }

        if (command === "/BIG") {
            if (!argument) {
                addLine("USAGE: /BIG TEXT", "sys");
                return;
            }
            sendText(current, "b", argument);
            return;
        }

        if (command === "/NET") {
            const status = current.room.status();
            addLine("SYSTEM: CONNECTION SERVERS (OPEN/TOTAL):", "sys");
            status.forEach((item) => addLine(`  ${item.name.toUpperCase().padEnd(8)} ${item.open}/${item.total}`, "sys"));
            addLine(`  RELAY (TURN): ${current.room.hasTurn() ? "ON" : "OFF"}`, "sys");
            addLine(`  PEERS: ${current.peers.size}   MY ID: ${current.selfId.slice(0, 6)}`, "sys");
            return;
        }

        if (command === "/CODE") {
            addLine(current.config.kind === "private" ? `SYSTEM: ROOM CODE ${current.config.code}` : "SYSTEM: THIS IS A PUBLIC ROOM.", "sys");
            return;
        }

        if (command === "/INVITE") {
            const key = current.config.kind === "private" ? current.config.code : String(current.config.id);
            const link = `${window.location.origin}${window.location.pathname}#room=${key}`;
            copyText(link).then((ok) => {
                if (session !== current) return;
                addLine(ok ? "SYSTEM: LINK COPIED. SEND IT TO A FRIEND." : `SYSTEM: COPY THIS LINK: ${link}`, "sys");
            });
            return;
        }

        addLine("ERROR: UNKNOWN COMMAND. TYPE /HELP", "sys chat-error");
    }

    // ---- 초대 링크(#room=...) --------------------------------------------------------
    function parseRoomHash() {
        const match = /^#room=([A-Za-z0-9]{1,8})$/.exec(window.location.hash || "");
        if (!match) return null;
        const key = match[1];
        if (/^\d{1,2}$/.test(key) && ROOM_TITLES[Number(key)]) return { kind: "public", id: Number(key) };
        if (/^[A-Za-z2-9]{6}$/.test(key)) return { kind: "private", code: key.toUpperCase() };
        return null;
    }

    // ---- 글자 크기(+ / −) --------------------------------------------------------------
    function applyFontSize() {
        screenEl.style.setProperty("--chat-fs", `${chatFontSize}px`);
    }

    function adjustSize(direction) {
        chatFontSize = Math.min(38, Math.max(16, chatFontSize + direction * 2));
        applyFontSize();
        redrawBigs();
    }

    function resetSize() {
        chatFontSize = window.innerWidth <= 700 ? 20 : 24;
        applyFontSize();
        redrawBigs();
    }

    window.DosEchoChat = {
        open,
        adjustSize,
        resetSize,
        hasPending: () => Boolean(pendingRoom)
    };
})();
