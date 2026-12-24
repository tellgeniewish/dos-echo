# 🖥️ DOS-ECHO: 입력한 글자가 문자로 쌓여 큰 글자가 되는, 1990년대 PC통신 감성의 레트로 DOS 터미널

<img width="1470" height="803" alt="DOS-ECHO 인트로" src="https://github.com/user-attachments/assets/a5ff4f52-b21b-42e2-9b8a-1f00ba7057d3" />

## 📌 프로젝트 소개

> **“작은 문자들을 촘촘히 쌓아 하나의 큰 글자를 만드는 레트로 터미널 + 회원가입 없는 P2P 채팅”**

오래된 컴퓨터를 켰을 때 나타나는 **DOS 부팅 화면**과 1990년대 **하이텔 대화방**의 감성을 웹으로 옮겼습니다.

입력한 글자를 그대로 보여주는 대신, 같은 문자 수백 개를 촘촘하게 배치해 **하나의 큰 글자 모양**으로 출력합니다.

채팅은 서버나 회원가입 없이, 닉네임만 정하면 **브라우저끼리 직접(P2P) 연결**되어 바로 대화할 수 있습니다.

## 🚀 배포 주소

> 🌐 [**DOS-ECHO 바로가기**](https://tellgeniewish.github.io/dos-echo/)

## 👫 개발자 소개

| 지니(김현진) |
| :---: |
| <a href="https://github.com/tellgeniewish"><img src="https://github.com/tellgeniewish.png" width="120" alt="tellgeniewish"></a> |
| [@tellgeniewish](https://github.com/tellgeniewish) |
| 기획 · 디자인 · 개발 (1인) |

## ✨ 주요 기능

### 1. 부팅 인트로

`READY.`가 세 번 깜빡인 뒤 `HELLO, WORLD!!`와 환영 문구가 타이핑되고, 3초 뒤 모드 선택 화면으로 부드럽게 내려갑니다. 글자는 IBM VGA 비트맵 폰트에 픽셀 격자와 형광 번짐 효과를 더했습니다.

### 2. SINGLE USER: 문자 모자이크

입력한 글자를 12픽셀 비트맵 폰트로 그린 뒤, 켜진 픽셀 하나하나를 **같은 글자**로 바꿔 큰 글자를 만듭니다. 화면 가로를 꽉 채우고, 길어지면 자동으로 줄바꿈됩니다.

<img width="1470" height="799" alt="image" src="https://github.com/user-attachments/assets/a9ef6186-7176-4d38-9855-40defc8e4a3f" />

### 3. MULTI USER: 하이텔풍 대화실

닉네임을 정하면 하이텔 대화방처럼 번호를 골라 들어가는 **박스 메뉴**가 나타납니다. 번호 입력과 터치 모두 지원합니다.

<img width="1280" height="720" alt="03-chat-menu" src="https://github.com/user-attachments/assets/9d031eda-1841-4940-903d-a940dca094d3" />

| 분류 | 대화실 |
| --- | --- |
| 일반 대화실 | 자유로운 / 취업 준비 / 개발·코딩 / 심야 아무 말 |
| 취미 대화실 | 음악 / 영화 / 드라마 / 뮤지컬 / 게임 |
| 지역별 대화실 | 서울 / 부산 / 대구 / 인천 / 광주 / 대전 / 울산 |
| 비밀 대화실 | 6자리 코드로 만든 방. 코드를 아는 사람만 입장 |
| 건의 · 안내 | 건의함(우체통) / 신고센터 / 이용안내(도움말) |

### 4. 대화방

`/BIG 글`로 문자 모자이크 큰 글자를 모두에게 보낼 수 있습니다. 타자음과 수신음, 초대 링크(`/INVITE`), 비속어 필터를 지원합니다.

<img width="1280" height="860" alt="04-chat-room" src="https://github.com/user-attachments/assets/d0394218-b2a9-4406-b663-ecc81179b3a3" />

### 5. 그 밖의 특징

- CRT 모니터를 닮은 **미세한 노이즈와 스캔라인**
- 헤더(`SYSTEM 2027` / 화면 이름 / 주소)와 푸터(`+ / − / 1:1`, `1945–2027`) **고정**, 본문만 스크롤
- `+ / − / 1:1`로 큰 글자(채팅에서는 채팅 글자) 크기 조절과 기본 크기 복귀
- 모바일과 데스크톱 **반응형**

## 🎮 사용 방법

사이트에 접속하면 인트로가 끝난 뒤 `SELECT MODE`가 나타납니다. `1`(SINGLE USER) 또는 `2`(MULTI USER)를 입력하거나 눌러서 고르세요.

### 명령어

| 위치 | 명령어 | 설명 |
| --- | --- | --- |
| SINGLE USER | `/CLEAR` | 화면 지우기 |
| SINGLE USER | `/MENU` `/QUIT` `/EXIT` | `SELECT MODE`로 돌아가기 |
| 대화방 | `/HELP` | 명령어 목록 |
| 대화방 | `/USERS` | 방에 있는 사람 보기 |
| 대화방 | `/BIG 글` | 큰 글자 보내기 (최대 20자) |
| 대화방 | `/SOUND` | 수신음 켜기·끄기 |
| 대화방 | `/INVITE` | 친구에게 보낼 초대 링크 복사 |
| 대화방 | `/CODE` | 비밀 대화실 코드 보기 |
| 대화방 | `/NET` | 연결 상태 확인 |
| 대화방 | `/EXIT` | 방 목록으로 |
| 대화방 | `/MENU` `/QUIT` | `SELECT MODE`로 |

번호를 고르는 화면(대화실 메뉴, 이용안내, 코드 입력)에서는 `P`(상위메뉴), `T`(초기화면), `H`(도움말) 키만 사용합니다. 이용안내와 코드 입력에서는 `P`만 동작합니다.

### 로컬에서 실행하기

별도 설치 없이 정적 파일만으로 동작합니다. 아래 중 하나로 열어보세요.

```bash
python3 -m http.server 5500
# 브라우저에서 http://localhost:5500 접속
```

VS Code의 **Live Server** 확장으로 `index.html`을 열어도 됩니다.

## 💻 사용 기술 스택

| 분류 | 기술 |
| --- | --- |
| Language | HTML5, CSS3, JavaScript (프레임워크 없이 순수 JS) |
| P2P 통신 | Trystero (WebRTC) |
| 서로 찾기 (시그널링) | Nostr · BitTorrent · MQTT 공용 서버 3종 동시 사용 |
| 연결 중계 | Metered TURN (무료 요금제) |
| 폰트 | Galmuri11, IBM VGA 8x16 (DosVGA), VT323 |
| 도구 | Python 3 (비속어 해시 목록 생성) |
| 배포 | GitHub Pages |

## 🧩 동작 방식

서버나 DB 없이, 브라우저끼리 직접 메시지를 주고받습니다.

```mermaid
flowchart LR
    A["브라우저 A"] -->|"① 서로 찾기"| S["공용 중개 서버<br/>Nostr · BitTorrent · MQTT"]
    B["브라우저 B"] -->|"① 서로 찾기"| S
    A <-->|"② 직접 연결 (WebRTC)"| B
    A -.->|"③ 막히면"| T["TURN 중계 서버"]
    T -.-> B
```

1. **서로 찾기:** 같은 방 코드를 가진 브라우저끼리 공용 중개 서버에서 서로를 찾습니다. 한 곳이 죽어 있어도 연결되도록 3종을 동시에 사용하고, 같은 메시지는 중복 제거합니다.
2. **직접 연결:** 찾은 뒤에는 WebRTC로 브라우저끼리 직접 연결합니다. 대화는 서버를 거치지 않고, 암호화되어 전달됩니다.
3. **중계:** 휴대폰 데이터나 일부 공유기처럼 직접 연결이 막히면 TURN 서버가 대신 전달합니다.

### 비속어 필터

금지어 목록은 단어 그대로 저장하지 않고 **해시값만** 저장해(`dict.js`), 코드를 열어도 단어가 바로 읽히지 않습니다. 원본 목록(`memo.txt`)은 저장소에 올리지 않고, 수정할 때는 `python3 build_dict.py`로 `dict.js`를 다시 만듭니다.

## ⚠️ 알아둘 점

- **대화 기록이 남지 않습니다.** 모두 나가면 방과 대화가 사라지고, 늦게 들어온 사람은 이전 대화를 볼 수 없습니다.
- **같은 방 사람끼리는 서로의 IP 주소가 보입니다.** 비밀 대화실 코드는 믿을 수 있는 사람에게만 알려주세요.
- **방 인원은 최대 6명입니다.** 서버가 없어 입장하는 쪽이 확인하는 방식이라, 거의 동시에 들어오면 한두 명 초과할 수 있습니다.
- 공용 중개 서버에 의존하므로, 네트워크 환경에 따라 연결되지 않을 수 있습니다. 방에서 `/NET`으로 상태를 확인할 수 있습니다.

## 📚 git 컨벤션

### 브랜치 전략

**개인 프로젝트라 `master` 브랜치 하나로 관리합니다.**

### 커밋 메세지 규칙

**Gitmoji 사용**

| 이모지 | 타입 | 설명 |
| --- | --- | --- |
| 🎉 | Init | 프로젝트 시작 |
| ✨ | Feat | 새로운 기능 추가 |
| 🐛 | Bug | 오류 수정 |
| 🔊 | Sound | 효과음 조정 |
| 🎨 | Style | 화면 · 디자인 수정 |
| ♻️ | Refactor | 코드 리팩토링 |
| 📝 | Docs | 문서 수정 |

### 커밋 메세지 형식

```
이모지 한글 제목

ex) ✨ 멀티 유저 채팅 기능 추가 (P2P 대화실)
```

## 🗂️ 폴더 구조

```
dos-echo
├── index.html          # 화면 뼈대
├── style.css           # 스타일 (CRT 질감, 박스 메뉴, 픽셀 격자)
├── script.js           # 인트로, SELECT MODE, SINGLE USER, 문자 모자이크
├── chat.js             # MULTI USER: 닉네임 · 대화실 메뉴 · 대화방
├── net.js              # 중개 네트워크 3종 통합, 중복 제거
├── turn-config.js      # 연결 중계(TURN) 서버 설정
├── filter.js           # 비속어 검사
├── dict.js             # 비속어 목록 (해시값만 저장)
├── build_dict.py       # 비속어 목록 → dict.js 변환 스크립트
├── fonts
│   ├── Galmuri11.woff2
│   ├── Galmuri11-Bold.woff2
│   ├── DosVGA.woff2
│   └── LICENSE*.txt
└── vendor
    ├── trystero.js     # P2P 라이브러리 번들
    └── LICENSE-trystero.txt
```

## 🔧 조절하는 값

| 파일 | 값 | 설명 |
| --- | --- | --- |
| `style.css` | `--gap-cut` | 환영문과 첫 메뉴 사이 거리 |
| `script.js` | `MAX_HEIGHT_RATIO` | 짧은 문구의 큰 글자 최대 높이 |
| `script.js` | `exponentialRampToValueAtTime(…)` | 수신음 크기 |
| `chat.js` | `MAX_USERS` `MAX_TEXT` `SEND_INTERVAL` | 방 인원, 메시지 글자 수, 전송 간격 |

## 🙏 사용한 오픈소스

| 이름 | 용도 | 라이선스 |
| --- | --- | --- |
| [Trystero](https://github.com/dmotz/trystero) | WebRTC P2P 연결 | MIT |
| [Galmuri](https://github.com/quiple/galmuri) | 한글 비트맵 폰트 | SIL OFL 1.1 |
| [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) (VileR) | IBM VGA 8x16 글꼴 (DosVGA로 변환) | CC BY-SA 4.0 |
| [VT323](https://fonts.google.com/specimen/VT323) | 터미널 글꼴 | SIL OFL 1.1 |
| [Metered](https://www.metered.ca/) | TURN 중계 서버 (무료 요금제) | 서비스 약관 |
