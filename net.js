// 여러 중개 네트워크(Nostr, BitTorrent 추적 서버, MQTT)를 동시에 사용합니다.
// - 한 네트워크가 죽어 있어도 다른 네트워크로 서로를 찾을 수 있습니다.
// - 네트워크마다 상대방의 ID가 다르므로, 접속할 때 서로 고유 번호(sid)를 교환해 같은 사람으로 합칩니다.
// - 같은 메시지가 여러 경로로 와도 한 번만 전달합니다.
(() => {
    const RELAY_CONFIG = { nostr: { redundancy: 8 } };

    function newId() {
        const values = new Uint32Array(2);
        window.crypto.getRandomValues(values);
        return values[0].toString(36) + values[1].toString(36);
    }

    function turnServers() {
        const list = window.DOSECHO_TURN;
        return Array.isArray(list) ? list.filter((item) => item && item.urls) : [];
    }

    function joinRoom(baseConfig, roomId) {
        const turn = turnServers();
        const config = turn.length ? { ...baseConfig, turnConfig: turn } : baseConfig;
        const strategies = window.TrysteroStrategies || {};
        const mySid = newId();
        const rooms = new Map();      // 네트워크 이름 -> 방
        const sidOf = new Map();      // "네트워크:전송용peerId" -> sid
        const peerNets = new Map();   // sid -> Map(네트워크 이름 -> 전송용 peerId)
        const handlers = { join: [], leave: [], error: [] };
        const seen = new Set();
        const seenOrder = [];

        Object.keys(strategies).forEach((name) => {
            let room;
            try {
                const roomConfig = RELAY_CONFIG[name] ? { ...config, relayConfig: RELAY_CONFIG[name] } : config;
                room = strategies[name].joinRoom(roomConfig, roomId);
            } catch (error) {
                return;
            }
            rooms.set(name, room);

            const handshake = room.makeAction("sid");
            room.onPeerJoin(({ peerId }) => {
                Promise.resolve(handshake.send({ s: mySid }, { target: peerId })).catch(() => {});
            });

            handshake.onMessage((data, context) => {
                const sid = data && data.s;
                if (typeof sid !== "string" || !sid || sid.length > 32 || sid === mySid) return;
                sidOf.set(`${name}:${context.peerId}`, sid);
                let nets = peerNets.get(sid);
                const isNew = !nets;
                if (!nets) {
                    nets = new Map();
                    peerNets.set(sid, nets);
                }
                nets.set(name, context.peerId);
                if (isNew) handlers.join.forEach((handler) => handler({ peerId: sid }));
            });

            room.onPeerLeave(({ peerId }) => {
                const key = `${name}:${peerId}`;
                const sid = sidOf.get(key);
                if (!sid) return;
                sidOf.delete(key);
                const nets = peerNets.get(sid);
                if (!nets) return;
                if (nets.get(name) === peerId) nets.delete(name);
                if (nets.size === 0) {
                    peerNets.delete(sid);
                    handlers.leave.forEach((handler) => handler({ peerId: sid }));
                }
            });

            room.onError((error) => handlers.error.forEach((handler) => handler(error)));
        });

        function remember(id) {
            if (seen.has(id)) return false;
            seen.add(id);
            seenOrder.push(id);
            if (seenOrder.length > 1500) seen.delete(seenOrder.shift());
            return true;
        }

        return {
            async getSelf() {
                if (rooms.size === 0) throw new Error("no network");
                return { peerId: mySid };
            },

            makeAction(actionName) {
                const senders = new Map();
                const listeners = [];
                rooms.forEach((room, name) => {
                    const action = room.makeAction(actionName);
                    senders.set(name, action.send);
                    action.onMessage((envelope, context) => {
                        if (!envelope || typeof envelope !== "object" || typeof envelope.i !== "string") return;
                        const sid = sidOf.get(`${name}:${context.peerId}`);
                        if (!sid) return; // 아직 누구인지 모르는 상대의 메시지는 무시
                        if (!remember(envelope.i)) return;
                        listeners.forEach((listener) => listener(envelope.d, { peerId: sid }));
                    });
                });
                return {
                    send(data, options) {
                        const envelope = { i: newId(), d: data };
                        const target = options && options.target;
                        const jobs = [];
                        senders.forEach((send, name) => {
                            if (target) {
                                const nets = peerNets.get(target);
                                const transportId = nets && nets.get(name);
                                if (!transportId) return;
                                jobs.push(Promise.resolve(send(envelope, { ...options, target: transportId })).catch(() => {}));
                            } else {
                                jobs.push(Promise.resolve(send(envelope, options)).catch(() => {}));
                            }
                        });
                        return Promise.all(jobs).then(() => {});
                    },
                    onMessage(listener) { listeners.push(listener); }
                };
            },

            onPeerJoin(handler) { handlers.join.push(handler); },
            onPeerLeave(handler) { handlers.leave.push(handler); },
            onError(handler) { handlers.error.push(handler); },

            hasTurn: () => turn.length > 0,

            // 네트워크별 중개 서버 연결 상태 (/NET 명령어용)
            status() {
                return Array.from(rooms.keys()).map((name) => {
                    let open = 0;
                    let total = 0;
                    try {
                        const sockets = strategies[name].getRelaySockets();
                        Object.values(sockets).forEach((socket) => {
                            total += 1;
                            if (socket.readyState === 1) open += 1;
                        });
                    } catch (error) { /* 상태를 읽을 수 없음 */ }
                    return { name, open, total };
                });
            },

            leave() {
                rooms.forEach((room) => {
                    try {
                        const result = room.leave();
                        if (result && result.catch) result.catch(() => {});
                    } catch (error) { /* 이미 나간 방 */ }
                });
                rooms.clear();
            }
        };
    }

    window.DosNet = { joinRoom, available: () => Object.keys(window.TrysteroStrategies || {}).length > 0 };
})();
