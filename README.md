
https://tellgeniewish.github.io/dos-echo/

# DOS-ECHO

1990년대 PC통신(하이텔) 느낌의 레트로 DOS 터미널. 서버와 DB 없이 GitHub Pages에서 동작합니다.

## 구성
- `index.html`, `style.css`, `script.js`: 인트로, SELECT MODE, SINGLE USER(문자 모자이크 큰 글자)
- `chat.js`: MULTI USER(채팅). 닉네임 → 대화실 메뉴 → 대화방. 메시지는 P2P(Trystero)로 주고받음
- `filter.js`, `dict.js`: 비속어 필터 (단어 대신 해시값만 저장)
- `vendor/trystero.js`: P2P 라이브러리 (MIT, `vendor/LICENSE-trystero.txt`)
- `fonts/`: Galmuri11, DosVGA(IBM VGA 8x16 변환, `LICENSE-DosVGA.txt`)

## 올리기
`.gitignore`가 `memo.txt`와 `.DS_Store`를 제외합니다. 나머지 파일(`fonts`, `vendor` 폴더 포함)을 모두 올리세요.

## 비속어 목록 고치기
1. `memo.txt`에 한 줄에 단어 하나씩 적기 (이 파일은 내 컴퓨터에만 둠)
2. `python3 build_dict.py` 실행 → `dict.js` 갱신
3. `dict.js`만 커밋

## 명령어
- SINGLE USER: `/CLEAR` `/HELP`, 그리고 `/MENU` `/QUIT` `/EXIT`(모두 SELECT MODE로)
- 대화방: `/HELP` `/USERS` `/BIG 글` `/SOUND` `/INVITE` `/CODE`, `/EXIT`(방 목록), `/MENU` `/QUIT`(SELECT MODE)
- 번호를 고르는 화면(대화실 메뉴, 도움말, 코드 입력)은 `P` `T` `H` 키만 사용 (도움말과 코드 입력은 `P`만)
- 하단 `+ / − / 1:1`: 큰 글자(채팅에서는 채팅 글자) 크기 조절, 기본 크기로 되돌리기
- 대화실 메뉴: 번호 입력 또는 터치, `P` 상위메뉴, `T` 초기화면, `H` 도움말

## 조절하는 값
- `style.css` `:root`의 `--gap-cut`: 환영문과 첫 메뉴 사이 거리
- `script.js`의 `MAX_HEIGHT_RATIO`: 짧은 문구의 큰 글자 최대 높이
- `chat.js` 맨 위의 `MAX_USERS`, `MAX_TEXT`, `SEND_INTERVAL`: 인원, 글자 수, 전송 간격
